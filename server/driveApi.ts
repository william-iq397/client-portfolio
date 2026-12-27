import express, { Express, Request, Response } from 'express';
import crypto from 'crypto';
import { buildRobotsTxt, buildSitemapXml } from './seo';

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;
const SESSION_ID_REGEX = /^[a-f0-9]{16,64}$/;
const CONTENT_RANGE_REGEX = /^bytes (\d+)-(\d+)\/(\d+)$/;
const DRIVE_UPLOAD_URI_PREFIX = 'https://www.googleapis.com/upload/drive/v3/files';

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/ogg',
  'video/x-m4v',
]);

const MAX_SINGLE_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_RESUMABLE_UPLOAD_BYTES = 500 * 1024 * 1024;
const MAX_CHUNK_BYTES = 16 * 1024 * 1024;
const SESSION_TTL_MS = 30 * 60 * 1000;

interface ResumableUploadSession {
  uploadUri: string;
  mimeType: string;
  totalSize: number;
  tokenHash: string;
  expiresAt: number;
}

const uploadSessions = new Map<string, ResumableUploadSession>();
const SESSION_KEY = crypto
  .createHash('sha256')
  .update(process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'))
  .digest();

function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [id, sess] of uploadSessions.entries()) {
    if (sess.expiresAt < now) {
      uploadSessions.delete(id);
    }
  }
}

function sealSession(session: ResumableUploadSession): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', SESSION_KEY, iv);
  const payload = Buffer.from(JSON.stringify(session), 'utf8');
  const encrypted = Buffer.concat([cipher.update(payload), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]).toString('base64url');
}

function unsealSession(token: string): ResumableUploadSession | null {
  try {
    const raw = Buffer.from(token, 'base64url');
    if (raw.length <= 28) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const encrypted = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', SESSION_KEY, iv);
    decipher.setAuthTag(tag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(decrypted) as Partial<ResumableUploadSession>;
    if (
      typeof parsed.uploadUri !== 'string' ||
      !parsed.uploadUri.startsWith(DRIVE_UPLOAD_URI_PREFIX) ||
      typeof parsed.mimeType !== 'string' ||
      !isAllowedMediaMime(parsed.mimeType) ||
      typeof parsed.totalSize !== 'number' ||
      !Number.isFinite(parsed.totalSize) ||
      typeof parsed.tokenHash !== 'string' ||
      typeof parsed.expiresAt !== 'number' ||
      parsed.expiresAt < Date.now()
    ) {
      return null;
    }
    return parsed as ResumableUploadSession;
  } catch {
    return null;
  }
}

function isAllowedMediaMime(mime: string): boolean {
  return ALLOWED_IMAGE_MIMES.has(mime) || ALLOWED_VIDEO_MIMES.has(mime);
}

function buildPublicMediaUrl(fileId: string, mimeType: string): string {
  return mimeType.startsWith('video/')
    ? `/api/drive/public/${fileId}?kind=video`
    : `/api/drive/public/${fileId}`;
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 10 && token.length < 4096 ? token : null;
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[\r\n"\\/<>:*?|]/g, '_').trim();
  return cleaned.slice(0, 180) || 'artwork';
}

async function grantAnyoneReaderPermission(fileId: string, token: string): Promise<void> {
  try {
    await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}/permissions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role: 'reader', type: 'anyone' }),
    });
  } catch (permErr) {
    console.warn('Could not set anyone-reader permission on Drive file:', permErr);
  }
}

async function pipeUpstreamBody(upstreamRes: globalThis.Response, res: Response): Promise<void> {
  if (!upstreamRes.body) {
    res.end();
    return;
  }
  const reader = upstreamRes.body.getReader();
  try {
    while (true) {
      if (res.destroyed || res.writableEnded) {
        await reader.cancel().catch(() => {});
        break;
      }
      const { done, value } = await reader.read();
      if (done) break;
      if (value && value.byteLength > 0) {
        const canContinue = res.write(value);
        if (!canContinue) {
          await new Promise<void>((resolve) => {
            res.once('drain', resolve);
            res.once('close', resolve);
          });
        }
      }
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }
}

export function registerDriveRoutes(app: Express): void {
  // JSON parser for folder and upload-session metadata endpoints
  app.use('/api/drive/folders', express.json({ limit: '100kb' }));
  app.use('/api/drive/upload-session', express.json({ limit: '100kb' }));

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  // Dynamic CMS-driven robots.txt & sitemap.xml
  app.get('/robots.txt', async (req: Request, res: Response) => {
    try {
      const txt = await buildRobotsTxt(req);
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(txt);
    } catch {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.send('User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n');
    }
  });

  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    try {
      const xml = await buildSitemapXml(req);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch {
      res.status(500).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
    }
  });

  // 1. List Drive folders
  app.get('/api/drive/folders', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    try {
      const q = encodeURIComponent(
        "mimeType = 'application/vnd.google-apps.folder' and trashed = false"
      );
      const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime)&orderBy=modifiedTime%20desc&pageSize=50`;
      const driveRes = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await driveRes.json();
      if (!driveRes.ok) {
        res.status(driveRes.status).json({ error: data.error?.message || 'Drive API error' });
        return;
      }
      res.json({ folders: data.files || [] });
    } catch (err) {
      console.error('Drive list folders error:', err);
      res.status(500).json({ error: 'Failed to list Google Drive folders' });
    }
  });

  // 2. Create dedicated portfolio folder
  app.post('/api/drive/folders', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    if (!rawName || rawName.length > 120) {
      res.status(400).json({ error: 'Folder name must be between 1 and 120 characters' });
      return;
    }
    try {
      const driveRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id,name', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: rawName,
          mimeType: 'application/vnd.google-apps.folder',
        }),
      });
      const data = await driveRes.json();
      if (!driveRes.ok) {
        res.status(driveRes.status).json({ error: data.error?.message || 'Failed to create folder' });
        return;
      }
      res.status(201).json({ folder: data });
    } catch (err) {
      console.error('Drive create folder error:', err);
      res.status(500).json({ error: 'Failed to create Google Drive folder' });
    }
  });

  // 3. List image and video files in folder (or across portfolio)
  app.get('/api/drive/files', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    const folderId = typeof req.query.folderId === 'string' ? req.query.folderId.trim() : '';
    if (folderId && !DRIVE_ID_REGEX.test(folderId)) {
      res.status(400).json({ error: 'Invalid folder ID format' });
      return;
    }
    try {
      const queryParts = [
        "(mimeType contains 'image/' or mimeType contains 'video/')",
        'trashed = false',
      ];
      if (folderId) {
        queryParts.push(`'${folderId}' in parents`);
      }
      const q = encodeURIComponent(queryParts.join(' and '));
      const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,mimeType,size,imageMediaMetadata,videoMediaMetadata,thumbnailLink,webViewLink,modifiedTime,parents)&orderBy=modifiedTime%20desc&pageSize=60`;
      const driveRes = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await driveRes.json();
      if (!driveRes.ok) {
        res.status(driveRes.status).json({ error: data.error?.message || 'Drive list error' });
        return;
      }
      res.json({ files: data.files || [] });
    } catch (err) {
      console.error('Drive list files error:', err);
      res.status(500).json({ error: 'Failed to list Google Drive files' });
    }
  });

  // 4. Single-shot upload for images & smaller videos (<= 15 MB) directly to Drive
  app.post(
    '/api/drive/upload',
    express.raw({ type: ['image/*', 'video/*', 'application/octet-stream'], limit: '16mb' }),
    async (req: Request, res: Response) => {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Missing Google Drive access token' });
        return;
      }

      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!isAllowedMediaMime(contentType)) {
        res.status(400).json({
          error:
            'Unsupported file type. Upload JPEG, PNG, WebP, GIF, AVIF images or MP4, WebM, MOV, OGG videos.',
        });
        return;
      }

      const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (bodyBuffer.length === 0 || bodyBuffer.length > MAX_SINGLE_UPLOAD_BYTES) {
        res.status(400).json({ error: 'Single upload must be between 1 byte and 15 MB' });
        return;
      }

      const rawName = typeof req.headers['x-file-name'] === 'string'
        ? decodeURIComponent(req.headers['x-file-name'])
        : 'artwork';
      const fileName = sanitizeFileName(rawName);
      const folderId = typeof req.headers['x-folder-id'] === 'string'
        ? req.headers['x-folder-id'].trim()
        : '';

      if (folderId && !DRIVE_ID_REGEX.test(folderId)) {
        res.status(400).json({ error: 'Invalid target folder ID' });
        return;
      }

      try {
        const metadata: Record<string, unknown> = {
          name: fileName,
          mimeType: contentType,
        };
        if (folderId) {
          metadata.parents = [folderId];
        }

        const boundary = `-------portfolio_drive_${Date.now()}`;
        const metaPart = Buffer.from(
          `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`
        );
        const mediaHeader = Buffer.from(
          `--${boundary}\r\nContent-Type: ${contentType}\r\n\r\n`
        );
        const closePart = Buffer.from(`\r\n--${boundary}--`);
        const multipartBody = Buffer.concat([metaPart, mediaHeader, bodyBuffer, closePart]);

        const uploadRes = await fetch(
          'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,imageMediaMetadata,videoMediaMetadata,thumbnailLink,webViewLink',
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': `multipart/related; boundary=${boundary}`,
              'Content-Length': String(multipartBody.length),
            },
            body: new Uint8Array(multipartBody),
          }
        );

        const fileData = await uploadRes.json();
        if (!uploadRes.ok) {
          res.status(uploadRes.status).json({ error: fileData.error?.message || 'Upload failed' });
          return;
        }

        await grantAnyoneReaderPermission(fileData.id, token);

        res.status(201).json({
          file: fileData,
          publicUrl: buildPublicMediaUrl(fileData.id, fileData.mimeType || contentType),
        });
      } catch (err) {
        console.error('Drive upload error:', err);
        res.status(500).json({ error: 'Failed to upload media to Google Drive' });
      }
    }
  );

  // 4b. Initiate chunked resumable upload session for large videos (up to 500 MB)
  app.post('/api/drive/upload-session', async (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }

    const rawName = typeof req.body?.fileName === 'string' ? req.body.fileName : 'video.mp4';
    const fileName = sanitizeFileName(rawName);
    const mimeType =
      typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim().toLowerCase() : '';
    const totalSize = Number(req.body?.totalSize);
    const folderId = typeof req.body?.folderId === 'string' ? req.body.folderId.trim() : '';

    if (!isAllowedMediaMime(mimeType)) {
      res.status(400).json({ error: 'Unsupported media file type.' });
      return;
    }
    if (!Number.isFinite(totalSize) || totalSize <= 0 || totalSize > MAX_RESUMABLE_UPLOAD_BYTES) {
      res.status(400).json({ error: 'File size must be between 1 byte and 500 MB.' });
      return;
    }
    if (folderId && !DRIVE_ID_REGEX.test(folderId)) {
      res.status(400).json({ error: 'Invalid target folder ID' });
      return;
    }

    try {
      const metadata: Record<string, unknown> = {
        name: fileName,
        mimeType,
      };
      if (folderId) {
        metadata.parents = [folderId];
      }

      const initRes = await fetch(
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,mimeType,size,imageMediaMetadata,videoMediaMetadata,thumbnailLink,webViewLink',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json; charset=UTF-8',
            'X-Upload-Content-Type': mimeType,
            'X-Upload-Content-Length': String(totalSize),
          },
          body: JSON.stringify(metadata),
        }
      );

      if (!initRes.ok) {
        const errData = await initRes.json().catch(() => ({}));
        res.status(initRes.status).json({
          error: errData.error?.message || 'Failed to initiate resumable Drive upload',
        });
        return;
      }

      const uploadUri = initRes.headers.get('location') || '';
      if (!uploadUri.startsWith(DRIVE_UPLOAD_URI_PREFIX)) {
        res.status(502).json({ error: 'Invalid upload location returned by Google Drive' });
        return;
      }

      const sessionData: ResumableUploadSession = {
        uploadUri,
        mimeType,
        totalSize,
        tokenHash: hashToken(token),
        expiresAt: Date.now() + SESSION_TTL_MS,
      };

      const sessionId = crypto.randomBytes(16).toString('hex');
      uploadSessions.set(sessionId, sessionData);
      const sessionToken = sealSession(sessionData);

      res.status(201).json({ sessionId, sessionToken });
    } catch (err) {
      console.error('Drive upload-session error:', err);
      res.status(500).json({ error: 'Failed to start Drive upload session' });
    }
  });

  // 4c. Forward chunks to Google Drive resumable upload URI
  app.put(
    '/api/drive/upload-chunk/:sessionId',
    express.raw({ type: ['image/*', 'video/*', 'application/octet-stream'], limit: '17mb' }),
    async (req: Request, res: Response) => {
      cleanupExpiredSessions();
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Missing Google Drive access token' });
        return;
      }

      const { sessionId } = req.params;
      if (!SESSION_ID_REGEX.test(sessionId)) {
        res.status(400).json({ error: 'Invalid upload session ID' });
        return;
      }

      const sealedToken =
        typeof req.headers['x-upload-session-token'] === 'string'
          ? req.headers['x-upload-session-token'].trim()
          : '';
      const session =
        uploadSessions.get(sessionId) || (sealedToken ? unsealSession(sealedToken) : null);

      if (!session) {
        res.status(404).json({ error: 'Upload session expired or not found' });
        return;
      }

      const suppliedHash = Buffer.from(hashToken(token), 'hex');
      const expectedHash = Buffer.from(session.tokenHash, 'hex');
      if (
        suppliedHash.length !== expectedHash.length ||
        !crypto.timingSafeEqual(suppliedHash, expectedHash)
      ) {
        res.status(403).json({ error: 'Session does not belong to current Drive authorization' });
        return;
      }

      const rangeHeader = typeof req.headers['x-upload-range'] === 'string'
        ? req.headers['x-upload-range'].trim()
        : '';
      const rangeMatch = CONTENT_RANGE_REGEX.exec(rangeHeader);
      if (!rangeMatch) {
        res.status(400).json({ error: 'Missing or invalid X-Upload-Range header' });
        return;
      }

      const start = Number(rangeMatch[1]);
      const end = Number(rangeMatch[2]);
      const total = Number(rangeMatch[3]);
      const chunkBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);

      if (
        total !== session.totalSize ||
        start < 0 ||
        end < start ||
        end >= total ||
        chunkBuffer.length !== end - start + 1 ||
        chunkBuffer.length > MAX_CHUNK_BYTES
      ) {
        res.status(400).json({ error: 'Invalid chunk byte range' });
        return;
      }

      try {
        const chunkRes = await fetch(session.uploadUri, {
          method: 'PUT',
          headers: {
            'Content-Type': session.mimeType,
            'Content-Length': String(chunkBuffer.length),
            'Content-Range': `bytes ${start}-${end}/${total}`,
          },
          body: new Uint8Array(chunkBuffer),
        });

        if (chunkRes.status === 308) {
          res.json({ done: false });
          return;
        }

        const fileData = await chunkRes.json().catch(() => ({}));
        if (!chunkRes.ok) {
          uploadSessions.delete(sessionId);
          res.status(chunkRes.status).json({
            error: fileData.error?.message || 'Chunked Drive upload failed',
          });
          return;
        }

        uploadSessions.delete(sessionId);
        await grantAnyoneReaderPermission(fileData.id, token);

        res.status(201).json({
          done: true,
          file: fileData,
          publicUrl: buildPublicMediaUrl(fileData.id, fileData.mimeType || session.mimeType),
        });
      } catch (err) {
        console.error('Drive chunk upload error:', err);
        res.status(502).json({ error: 'Failed while uploading chunk to Google Drive' });
      }
    }
  );

  // 5. Replace an existing Drive file's binary content
  app.patch(
    '/api/drive/files/:fileId',
    express.raw({ type: ['image/*', 'video/*', 'application/octet-stream'], limit: '16mb' }),
    async (req: Request, res: Response) => {
      const token = extractBearerToken(req);
      if (!token) {
        res.status(401).json({ error: 'Missing Google Drive access token' });
        return;
      }
      const { fileId } = req.params;
      if (!DRIVE_ID_REGEX.test(fileId)) {
        res.status(400).json({ error: 'Invalid Drive file ID' });
        return;
      }

      const contentType = (req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      if (!isAllowedMediaMime(contentType)) {
        res.status(400).json({ error: 'Unsupported media MIME type' });
        return;
      }

      const bodyBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (bodyBuffer.length === 0 || bodyBuffer.length > MAX_SINGLE_UPLOAD_BYTES) {
        res.status(400).json({ error: 'Replacement media must be between 1 byte and 15 MB' });
        return;
      }

      try {
        const updateRes = await fetch(
          `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=id,name,mimeType,size,imageMediaMetadata,videoMediaMetadata,thumbnailLink,webViewLink`,
          {
            method: 'PATCH',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': contentType,
              'Content-Length': String(bodyBuffer.length),
            },
            body: new Uint8Array(bodyBuffer),
          }
        );
        const data = await updateRes.json();
        if (!updateRes.ok) {
          res.status(updateRes.status).json({ error: data.error?.message || 'Replace failed' });
          return;
        }
        res.json({
          file: data,
          publicUrl: buildPublicMediaUrl(data.id, data.mimeType || contentType),
        });
      } catch (err) {
        console.error('Drive replace error:', err);
        res.status(500).json({ error: 'Failed to replace Google Drive file' });
      }
    }
  );

  // 6. Delete Drive file
  app.delete('/api/drive/files/:fileId', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    const { fileId } = req.params;
    if (!DRIVE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Drive file ID' });
      return;
    }
    try {
      const delRes = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!delRes.ok && delRes.status !== 404) {
        const data = await delRes.json().catch(() => ({}));
        res.status(delRes.status).json({ error: data.error?.message || 'Delete failed' });
        return;
      }
      res.json({ deleted: true, fileId });
    } catch (err) {
      console.error('Drive delete error:', err);
      res.status(500).json({ error: 'Failed to delete Google Drive file' });
    }
  });

  // 7. Check Drive file availability
  app.get('/api/drive/status/:fileId', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    const { fileId } = req.params;
    if (!DRIVE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Drive file ID' });
      return;
    }
    try {
      const checkRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?fields=id,name,trashed,mimeType,imageMediaMetadata,videoMediaMetadata`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (checkRes.status === 404) {
        res.json({ available: false, reason: 'deleted' });
        return;
      }
      if (!checkRes.ok) {
        res.json({ available: false, reason: 'unavailable' });
        return;
      }
      const data = await checkRes.json();
      if (data.trashed) {
        res.json({ available: false, reason: 'trashed', file: data });
        return;
      }
      res.json({ available: true, file: data });
    } catch {
      res.json({ available: false, reason: 'error' });
    }
  });

  // 8. Authenticated media stream for admin preview
  app.get('/api/drive/media/:fileId', async (req: Request, res: Response) => {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Missing Google Drive access token' });
      return;
    }
    const { fileId } = req.params;
    if (!DRIVE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Drive file ID' });
      return;
    }
    try {
      const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
      if (typeof req.headers.range === 'string') {
        headers.Range = req.headers.range;
      }
      const mediaRes = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        { headers }
      );
      if (!mediaRes.ok && mediaRes.status !== 206) {
        res.status(mediaRes.status).json({ error: 'Media unavailable' });
        return;
      }
      const contentType = (mediaRes.headers.get('content-type') || '').toLowerCase();
      if (!contentType.startsWith('image/') && !contentType.startsWith('video/')) {
        res.status(415).json({ error: 'Unsupported media stream content' });
        return;
      }
      res.status(mediaRes.status);
      res.setHeader('Content-Type', contentType);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'private, max-age=300');
      const contentLength = mediaRes.headers.get('content-length');
      const contentRange = mediaRes.headers.get('content-range');
      const acceptRanges = mediaRes.headers.get('accept-ranges');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      if (contentRange) res.setHeader('Content-Range', contentRange);
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      await pipeUpstreamBody(mediaRes, res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to stream Drive media' });
      }
    }
  });

  // 9. Public image & video streaming proxy for Drive-hosted portfolio assets
  const ALLOWED_WIDTHS = [480, 640, 800, 960, 1200, 1600, 1800, 2000];
  const MAX_CACHE_ENTRIES = 36;
  const MAX_CACHE_BYTES = 900 * 1024;
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  interface CachedImageEntry {
    buffer: Buffer;
    contentType: string;
    etag: string;
    expiresAt: number;
  }
  const imageCache = new Map<string, CachedImageEntry>();

  const pickTargetWidth = (raw: unknown): number => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return 1200;
    for (const w of ALLOWED_WIDTHS) {
      if (parsed <= w) return w;
    }
    return 2000;
  };

  const getCachedImage = (key: string): CachedImageEntry | null => {
    const entry = imageCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      imageCache.delete(key);
      return null;
    }
    // Refresh LRU position
    imageCache.delete(key);
    imageCache.set(key, entry);
    return entry;
  };

  const setCachedImage = (key: string, entry: CachedImageEntry) => {
    if (entry.buffer.byteLength > MAX_CACHE_BYTES) return;
    if (imageCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = imageCache.keys().next().value;
      if (oldestKey) imageCache.delete(oldestKey);
    }
    imageCache.set(key, entry);
  };

  const fetchWithTimeout = async (
    url: string,
    init: RequestInit,
    timeoutMs: number
  ): Promise<globalThis.Response> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  };

  app.get('/api/drive/public/:fileId', async (req: Request, res: Response) => {
    const { fileId } = req.params;
    if (!DRIVE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Drive file ID' });
      return;
    }

    const isVideoHint = req.query.kind === 'video' || typeof req.headers.range === 'string';
    const targetWidth = pickTargetWidth(req.query.w);
    const cacheKey = `${fileId}:w${targetWidth}`;

    if (!isVideoHint) {
      const cached = getCachedImage(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', cached.contentType);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader(
          'Cache-Control',
          'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800'
        );
        res.setHeader('ETag', cached.etag);
        if (req.headers['if-none-match'] === cached.etag) {
          res.status(304).end();
          return;
        }
        res.setHeader('Content-Length', String(cached.buffer.byteLength));
        res.status(200).send(cached.buffer);
        return;
      }
    }

    const upstreamHeaders: Record<string, string> = {};
    if (typeof req.headers.range === 'string') {
      upstreamHeaders.Range = req.headers.range;
    }

    try {
      const imageCandidates = [
        `https://lh3.googleusercontent.com/d/${fileId}=w${targetWidth}`,
        `https://drive.google.com/thumbnail?id=${fileId}&sz=w${targetWidth}`,
        `https://drive.google.com/uc?export=view&id=${fileId}`,
      ];
      const videoCandidates = [
        `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
        `https://drive.google.com/uc?export=download&confirm=t&id=${fileId}`,
      ];

      const candidates = isVideoHint
        ? videoCandidates
        : [...imageCandidates, ...videoCandidates];

      for (const candidateUrl of candidates) {
        let mediaRes: globalThis.Response;
        try {
          mediaRes = await fetchWithTimeout(
            candidateUrl,
            { redirect: 'follow', headers: upstreamHeaders },
            isVideoHint ? 15000 : 8000
          );
        } catch {
          continue;
        }

        const rawCt = (mediaRes.headers.get('content-type') || '').toLowerCase();
        const isImage = rawCt.startsWith('image/');
        const isVideo = rawCt.startsWith('video/');
        const isBinaryVideoFallback =
          isVideoHint && rawCt.startsWith('application/octet-stream');

        if (
          (mediaRes.ok || mediaRes.status === 206) &&
          (isImage || isVideo || isBinaryVideoFallback)
        ) {
          const finalCt = isBinaryVideoFallback ? 'video/mp4' : rawCt;
          res.setHeader('Content-Type', finalCt);
          res.setHeader('X-Content-Type-Options', 'nosniff');

          if (isImage && mediaRes.status === 200) {
            const arrayBuf = await mediaRes.arrayBuffer();
            const buffer = Buffer.from(arrayBuf);
            const etag = `W/"${fileId}-${targetWidth}-${buffer.byteLength}"`;
            setCachedImage(cacheKey, {
              buffer,
              contentType: finalCt,
              etag,
              expiresAt: Date.now() + CACHE_TTL_MS,
            });
            res.setHeader(
              'Cache-Control',
              'public, max-age=86400, s-maxage=604800, stale-while-revalidate=604800'
            );
            res.setHeader('ETag', etag);
            if (req.headers['if-none-match'] === etag) {
              res.status(304).end();
              return;
            }
            res.setHeader('Content-Length', String(buffer.byteLength));
            res.status(200).send(buffer);
            return;
          }

          res.status(mediaRes.status);
          res.setHeader(
            'Cache-Control',
            'public, max-age=3600, stale-while-revalidate=86400'
          );
          const contentLength = mediaRes.headers.get('content-length');
          const contentRange = mediaRes.headers.get('content-range');
          const acceptRanges = mediaRes.headers.get('accept-ranges') || 'bytes';
          if (contentLength) res.setHeader('Content-Length', contentLength);
          if (contentRange) res.setHeader('Content-Range', contentRange);
          if (isVideo || isVideoHint) res.setHeader('Accept-Ranges', acceptRanges);

          await pipeUpstreamBody(mediaRes, res);
          return;
        }
      }
      res.status(404).json({ error: 'Media unavailable or private in Google Drive' });
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to fetch Drive media' });
      }
    }
  });
}

export function createDriveApiApp(): Express {
  const app = express();
  app.set('trust proxy', 1);
  registerDriveRoutes(app);
  return app;
}
