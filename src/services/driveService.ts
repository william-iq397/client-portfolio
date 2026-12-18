import type { DriveFileItem, DriveFolder } from '../types/portfolio';

const CHUNK_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB (multiple of 256 KB; safely under Vercel 4.5 MB request limit)
const SINGLE_UPLOAD_THRESHOLD = 3.5 * 1024 * 1024; // 3.5 MB

export function isVideoMedia(mimeType?: string, url?: string): boolean {
  if (mimeType && mimeType.toLowerCase().startsWith('video/')) return true;
  if (!url) return false;
  return (
    /[?&]kind=video\b/i.test(url) ||
    /\.(mp4|webm|mov|m4v|ogg)(\?|#|$)/i.test(url)
  );
}

async function authHeaders(token: string) {
  return {
    Authorization: `Bearer ${token}`,
  };
}

export async function listDriveFolders(token: string): Promise<DriveFolder[]> {
  const res = await fetch('/api/drive/folders', {
    headers: await authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load Drive folders');
  return data.folders || [];
}

export async function createDriveFolder(token: string, name: string): Promise<DriveFolder> {
  const res = await fetch('/api/drive/folders', {
    method: 'POST',
    headers: {
      ...(await authHeaders(token)),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to create Drive folder');
  return data.folder;
}

export async function listDriveFiles(token: string, folderId?: string): Promise<DriveFileItem[]> {
  const qs = folderId ? `?folderId=${encodeURIComponent(folderId)}` : '';
  const res = await fetch(`/api/drive/files${qs}`, {
    headers: await authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to load Drive files');
  return data.files || [];
}

export async function uploadDriveMedia(
  token: string,
  file: File,
  folderId?: string,
  onProgress?: (percent: number) => void
): Promise<{ file: DriveFileItem; publicUrl: string }> {
  const mimeType = file.type || (file.name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'image/jpeg');

  if (file.size <= SINGLE_UPLOAD_THRESHOLD) {
    const res = await fetch('/api/drive/upload', {
      method: 'POST',
      headers: {
        ...(await authHeaders(token)),
        'Content-Type': mimeType,
        'X-File-Name': encodeURIComponent(file.name),
        ...(folderId ? { 'X-Folder-Id': folderId } : {}),
      },
      body: file,
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to upload media to Drive');
    onProgress?.(100);
    return data;
  }

  // Initiate resumable session for large videos (up to 500 MB)
  const sessionRes = await fetch('/api/drive/upload-session', {
    method: 'POST',
    headers: {
      ...(await authHeaders(token)),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      fileName: file.name,
      mimeType,
      totalSize: file.size,
      folderId: folderId || '',
    }),
  });
  const sessionData = await sessionRes.json();
  if (!sessionRes.ok || !sessionData.sessionId) {
    throw new Error(sessionData.error || 'Failed to start Drive upload session');
  }

  const sessionId: string = sessionData.sessionId;
  const sessionToken: string = sessionData.sessionToken || '';
  let offset = 0;

  while (offset < file.size) {
    const end = Math.min(offset + CHUNK_SIZE_BYTES, file.size);
    const chunkBlob = file.slice(offset, end);
    const rangeHeader = `bytes ${offset}-${end - 1}/${file.size}`;

    const chunkRes = await fetch(`/api/drive/upload-chunk/${encodeURIComponent(sessionId)}`, {
      method: 'PUT',
      headers: {
        ...(await authHeaders(token)),
        'Content-Type': 'application/octet-stream',
        'X-Upload-Range': rangeHeader,
        ...(sessionToken ? { 'X-Upload-Session-Token': sessionToken } : {}),
      },
      body: chunkBlob,
    });

    const chunkData = await chunkRes.json();
    if (!chunkRes.ok) {
      throw new Error(chunkData.error || 'Failed while uploading media chunk to Drive');
    }

    offset = end;
    onProgress?.(Math.min(100, Math.round((offset / file.size) * 100)));

    if (chunkData.done) {
      return {
        file: chunkData.file,
        publicUrl: chunkData.publicUrl,
      };
    }
  }

  throw new Error('Upload completed without receiving file metadata from Google Drive');
}

export const uploadDriveImage = uploadDriveMedia;

export async function replaceDriveMedia(
  token: string,
  fileId: string,
  file: File
): Promise<{ file: DriveFileItem; publicUrl: string }> {
  const res = await fetch(`/api/drive/files/${encodeURIComponent(fileId)}`, {
    method: 'PATCH',
    headers: {
      ...(await authHeaders(token)),
      'Content-Type': file.type || 'image/jpeg',
    },
    body: file,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to replace Drive media');
  return data;
}

export const replaceDriveImage = replaceDriveMedia;

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(`/api/drive/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: await authHeaders(token),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Failed to delete Drive file');
}

export async function checkDriveFileStatus(
  token: string,
  fileId: string
): Promise<{ available: boolean; reason?: string }> {
  const res = await fetch(`/api/drive/status/${encodeURIComponent(fileId)}`, {
    headers: await authHeaders(token),
  });
  const data = await res.json();
  return { available: Boolean(data.available), reason: data.reason };
}

export async function fetchDriveBlobUrl(token: string, fileId: string): Promise<string> {
  const res = await fetch(`/api/drive/media/${encodeURIComponent(fileId)}`, {
    headers: await authHeaders(token),
  });
  if (!res.ok) throw new Error('Drive media unavailable');
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
