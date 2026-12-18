import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crop,
  Film,
  FolderPlus,
  HardDrive,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DriveFileItem, DriveFolder, MediaAsset, SiteSettings } from '../../types/portfolio';
import {
  checkDriveFileStatus,
  createDriveFolder,
  deleteDriveFile,
  isVideoMedia,
  listDriveFiles,
  listDriveFolders,
  replaceDriveMedia,
  uploadDriveMedia,
} from '../../services/driveService';
import {
  deleteMediaAsset,
  safeId,
  saveMediaAsset,
  saveSiteSettings,
} from '../../services/portfolioService';
import { ConfirmDialog } from '../ConfirmDialog';
import { EditorialImage } from '../EditorialImage';
import { ImageCropEditorModal } from './ImageCropEditorModal';

interface MediaDriveManagerProps {
  accessToken: string | null;
  userId: string;
  media: MediaAsset[];
  settings: SiteSettings;
  onRefreshToken: () => Promise<void>;
  onReload: () => Promise<void>;
  onSettingsUpdated: (next: SiteSettings) => void;
}

const ACCEPTED_MEDIA_TYPES =
  'image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,video/ogg';

export const MediaDriveManager: React.FC<MediaDriveManagerProps> = ({
  accessToken,
  userId,
  media,
  settings,
  onRefreshToken,
  onReload,
  onSettingsUpdated,
}) => {
  const [folders, setFolders] = useState<DriveFolder[]>([]);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [loadingDrive, setLoadingDrive] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [editingAsset, setEditingAsset] = useState<MediaAsset | null>(null);
  const [availabilityMap, setAvailabilityMap] = useState<Record<string, boolean>>({});
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  // Confirm dialogs
  const [deleteTarget, setDeleteTarget] = useState<MediaAsset | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<{ asset: MediaAsset; file: File } | null>(null);
  const [mutating, setMutating] = useState(false);

  const loadDriveContext = async () => {
    if (!accessToken) return;
    setLoadingDrive(true);
    setErrorMsg(null);
    try {
      const [folderList, fileList] = await Promise.all([
        listDriveFolders(accessToken),
        listDriveFiles(accessToken, settings.driveFolderId || undefined),
      ]);
      setFolders(folderList);
      setDriveFiles(fileList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to reach Google Drive');
    } finally {
      setLoadingDrive(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      void loadDriveContext();
    }
  }, [accessToken, settings.driveFolderId]);

  const handleSelectFolder = async (folderId: string) => {
    const folder = folders.find((f) => f.id === folderId);
    const updated: SiteSettings = {
      ...settings,
      driveFolderId: folderId,
      driveFolderName: folder?.name || 'Selected Folder',
    };
    await saveSiteSettings(updated);
    onSettingsUpdated(updated);
    setNotice(`Active Drive folder set to "${updated.driveFolderName}".`);
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accessToken || !newFolderName.trim()) return;
    setErrorMsg(null);
    try {
      const folder = await createDriveFolder(accessToken, newFolderName.trim());
      setFolders((prev) => [folder, ...prev]);
      const updated: SiteSettings = {
        ...settings,
        driveFolderId: folder.id,
        driveFolderName: folder.name,
      };
      await saveSiteSettings(updated);
      onSettingsUpdated(updated);
      setNewFolderName('');
      setNotice(`Created and selected Google Drive folder "${folder.name}".`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create folder');
    }
  };

  const readMediaDimensions = (file: File): Promise<{ width: number; height: number }> =>
    new Promise((resolve) => {
      const objUrl = URL.createObjectURL(file);
      if (file.type.startsWith('video/') || /\.(mp4|webm|mov|m4v|ogg)$/i.test(file.name)) {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () => {
          resolve({ width: video.videoWidth || 1920, height: video.videoHeight || 1080 });
          URL.revokeObjectURL(objUrl);
        };
        video.onerror = () => {
          resolve({ width: 1920, height: 1080 });
          URL.revokeObjectURL(objUrl);
        };
        video.src = objUrl;
        return;
      }

      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 900 });
        URL.revokeObjectURL(objUrl);
      };
      img.onerror = () => {
        resolve({ width: 1200, height: 900 });
        URL.revokeObjectURL(objUrl);
      };
      img.src = objUrl;
    });

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!accessToken) {
      setErrorMsg('Please connect Google Drive first to upload images or videos.');
      return;
    }
    setUploading(true);
    setUploadProgress(null);
    setErrorMsg(null);
    setNotice(null);
    try {
      const fileArray = Array.from(files);
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadProgress(`Uploading ${file.name} (${i + 1}/${fileArray.length})... 0%`);
        const dims = await readMediaDimensions(file);
        const uploaded = await uploadDriveMedia(
          accessToken,
          file,
          settings.driveFolderId || undefined,
          (pct) => {
            setUploadProgress(`Uploading ${file.name} (${i + 1}/${fileArray.length})... ${pct}%`);
          }
        );

        const resolvedMime =
          uploaded.file.mimeType ||
          file.type ||
          (file.name.toLowerCase().endsWith('.mov') ? 'video/quicktime' : 'image/jpeg');
        const isVid = resolvedMime.startsWith('video/');

        const asset: MediaAsset = {
          id: safeId('media'),
          source: 'drive',
          driveFileId: uploaded.file.id,
          driveFolderId: settings.driveFolderId || '',
          originalUrl: uploaded.publicUrl,
          fileName: uploaded.file.name,
          mimeType: resolvedMime,
          alt: uploaded.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
          width:
            uploaded.file.videoMediaMetadata?.width ||
            uploaded.file.imageMediaMetadata?.width ||
            dims.width,
          height:
            uploaded.file.videoMediaMetadata?.height ||
            uploaded.file.imageMediaMetadata?.height ||
            dims.height,
          focalPoint: { x: 50, y: 50 },
          cropSettings: {
            aspectRatio: isVid ? '16:9' : 'original',
            zoom: 1,
            crop: { x: 0, y: 0 },
            objectFit: 'cover',
          },
          sortOrder: media.length + 1 + i,
          isPublic: true,
          ownerId: userId,
        };
        await saveMediaAsset(asset, userId, true);
      }
      await onReload();
      await loadDriveContext();
      setNotice(`Uploaded ${fileArray.length} media file(s) to Google Drive and synced metadata.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress(null);
    }
  };

  const handleImportExistingDriveFile = async (file: DriveFileItem) => {
    const alreadyExists = media.some((m) => m.driveFileId === file.id);
    if (alreadyExists) {
      setNotice(`"${file.name}" is already linked in your CMS media library.`);
      return;
    }
    const isVid = (file.mimeType || '').startsWith('video/');
    const asset: MediaAsset = {
      id: safeId('media'),
      source: 'drive',
      driveFileId: file.id,
      driveFolderId: settings.driveFolderId || '',
      originalUrl: isVid
        ? `/api/drive/public/${file.id}?kind=video`
        : `/api/drive/public/${file.id}`,
      fileName: file.name,
      mimeType: file.mimeType,
      alt: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
      width:
        file.videoMediaMetadata?.width ||
        file.imageMediaMetadata?.width ||
        (isVid ? 1920 : 1200),
      height:
        file.videoMediaMetadata?.height ||
        file.imageMediaMetadata?.height ||
        (isVid ? 1080 : 900),
      focalPoint: { x: 50, y: 50 },
      cropSettings: {
        aspectRatio: isVid ? '16:9' : 'original',
        zoom: 1,
        crop: { x: 0, y: 0 },
        objectFit: 'cover',
      },
      sortOrder: media.length + 1,
      isPublic: true,
      ownerId: userId,
    };
    await saveMediaAsset(asset, userId, true);
    await onReload();
    setNotice(`Imported "${file.name}" from Google Drive into portfolio library.`);
  };

  const handleVerifyDriveFiles = async () => {
    if (!accessToken) {
      setErrorMsg('Connect Google Drive to verify file availability.');
      return;
    }
    setCheckingAvailability(true);
    const nextMap: Record<string, boolean> = {};
    const driveAssets = media.filter((m) => m.source === 'drive' && m.driveFileId);
    for (const asset of driveAssets) {
      if (!asset.driveFileId) continue;
      const status = await checkDriveFileStatus(accessToken, asset.driveFileId);
      nextMap[asset.id] = status.available;
    }
    setAvailabilityMap(nextMap);
    setCheckingAvailability(false);
    setNotice(`Verified ${driveAssets.length} Google Drive media reference(s).`);
  };

  const confirmDeleteAsset = async () => {
    if (!deleteTarget) return;
    setMutating(true);
    try {
      if (deleteTarget.source === 'drive' && deleteTarget.driveFileId && accessToken) {
        await deleteDriveFile(accessToken, deleteTarget.driveFileId);
      }
      await deleteMediaAsset(deleteTarget.id);
      await onReload();
      if (accessToken) await loadDriveContext();
      setNotice(`Removed "${deleteTarget.fileName}" from library.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete media asset');
    } finally {
      setMutating(false);
      setDeleteTarget(null);
    }
  };

  const confirmReplaceAsset = async () => {
    if (!replaceTarget || !accessToken) return;
    setMutating(true);
    try {
      const { asset, file } = replaceTarget;
      const dims = await readMediaDimensions(file);
      let nextUrl = asset.originalUrl;
      if (asset.driveFileId) {
        const res = await replaceDriveMedia(accessToken, asset.driveFileId, file);
        nextUrl = res.publicUrl;
      }
      await saveMediaAsset(
        {
          ...asset,
          fileName: file.name,
          mimeType: file.type || asset.mimeType,
          originalUrl: nextUrl,
          width: dims.width,
          height: dims.height,
        },
        userId,
        false
      );
      await onReload();
      setNotice(`Replaced "${asset.fileName}" with "${file.name}" in Google Drive.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to replace media');
    } finally {
      setMutating(false);
      setReplaceTarget(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Drive Connection & Folder Control */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <HardDrive className="w-5 h-5 text-[#6B272B] mt-0.5 shrink-0" />
            <div>
              <h3 className="font-serif-editorial text-2xl font-medium text-[#171717]">
                Google Drive Media &amp; Video Storage
              </h3>
              <p className="text-xs text-[#6E6C66] mt-0.5">
                {accessToken
                  ? `Connected · Active Folder: ${settings.driveFolderName || 'Drive Root'}`
                  : 'Connect Google Drive to browse folders, upload images and videos, and verify Drive files.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!accessToken ? (
              <button
                type="button"
                onClick={onRefreshToken}
                className="px-4 py-2 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] transition-colors cursor-pointer"
              >
                Connect Google Drive
              </button>
            ) : (
              <button
                type="button"
                onClick={handleVerifyDriveFiles}
                disabled={checkingAvailability}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingAvailability ? 'animate-spin' : ''}`} />
                <span>Verify Drive Files</span>
              </button>
            )}
          </div>
        </div>

        {accessToken && (
          <div className="pt-4 border-t border-[#171717]/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
            <div className="lg:col-span-5">
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                Dedicated Portfolio Folder
              </label>
              <select
                value={settings.driveFolderId || ''}
                onChange={(e) => handleSelectFolder(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              >
                <option value="">All Drive Images &amp; Videos (Root)</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <form onSubmit={handleCreateFolder} className="lg:col-span-7 flex gap-2">
              <div className="flex-1">
                <label className="block text-xs font-medium text-[#171717] mb-1.5">
                  Or Create New Folder
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Studio Portfolio Artworks"
                  className="w-full px-3 py-2 text-xs bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!newFolderName.trim()}
                className="self-end inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-40"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Create</span>
              </button>
            </form>
          </div>
        )}

        {/* Upload Dropzone */}
        <label className="block border border-dashed border-[#171717]/30 bg-[#ECE8DF]/40 hover:bg-[#ECE8DF]/70 transition-colors p-6 text-center cursor-pointer">
          <input
            type="file"
            multiple
            accept={ACCEPTED_MEDIA_TYPES}
            disabled={!accessToken || uploading}
            onChange={(e) => {
              void handleUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <Upload className="w-5 h-5 mx-auto text-[#6B272B] mb-2" />
          <p className="text-xs font-medium text-[#171717]">
            {uploading
              ? uploadProgress || 'Uploading media to Google Drive...'
              : accessToken
              ? 'Click to upload images or videos directly to Google Drive'
              : 'Connect Google Drive above to upload new images or videos'}
          </p>
          <p className="text-[11px] text-[#6E6C66] mt-1">
            Images (JPEG, PNG, WebP, AVIF up to 15 MB) &amp; Videos (MP4, WebM, MOV up to 500 MB via chunked resumable upload)
          </p>
        </label>

        {notice && <p className="text-xs text-[#171717] bg-[#ECE8DF] px-3.5 py-2">{notice}</p>}
        {errorMsg && <p className="text-xs text-[#6B272B] font-medium">{errorMsg}</p>}
      </div>

      {/* Unlinked Files in Selected Drive Folder */}
      {accessToken && driveFiles.length > 0 && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-xs font-medium uppercase tracking-wider text-[#6E6C66]">
              Google Drive Folder Contents ({driveFiles.length})
            </h4>
            {loadingDrive && <span className="text-xs text-[#92908A]">Syncing...</span>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {driveFiles.map((df) => {
              const linked = media.some((m) => m.driveFileId === df.id);
              const isVid = (df.mimeType || '').startsWith('video/');
              return (
                <div
                  key={df.id}
                  className="border border-[#171717]/12 p-2.5 bg-[#ECE8DF]/30 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-[10px] font-mono-tabular uppercase text-[#6B272B]">
                      {isVid && <Film className="w-3 h-3" />}
                      <span>{isVid ? 'Video' : 'Image'}</span>
                    </div>
                    <p className="text-[11px] font-medium text-[#171717] truncate" title={df.name}>
                      {df.name}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={linked}
                    onClick={() => handleImportExistingDriveFile(df)}
                    className={`w-full py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                      linked
                        ? 'bg-[#ECE8DF] text-[#6E6C66] cursor-default'
                        : 'bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B]'
                    }`}
                  >
                    {linked ? 'In Library' : 'Import to CMS'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Portfolio Media Library */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif-editorial text-2xl font-medium">
            Portfolio Media Library ({media.length})
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {media.map((asset) => {
            const availStatus = availabilityMap[asset.id];
            const isVid = isVideoMedia(asset.mimeType, asset.originalUrl);
            return (
              <div
                key={asset.id}
                className="border border-[#171717]/15 bg-[#F5F3EE] flex flex-col justify-between"
              >
                <div>
                  <EditorialImage
                    src={asset.originalUrl}
                    alt={asset.alt}
                    mimeType={asset.mimeType}
                    driveFileId={asset.driveFileId}
                    aspectRatio={asset.cropSettings?.aspectRatio || (isVid ? '16:9' : '4:3')}
                    focalPoint={asset.focalPoint}
                    cropSettings={asset.cropSettings}
                    videoInteractive
                  />
                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-[#171717] truncate">
                        {asset.fileName}
                      </p>
                      <span className="font-mono-tabular text-[11px] text-[#6E6C66] shrink-0">
                        {isVid ? 'Video' : 'Image'} · {asset.source === 'drive' ? 'Drive' : 'Studio'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#6E6C66] font-mono-tabular">
                      <span>
                        {asset.width}×{asset.height}
                      </span>
                      <span>
                        Ratio: {asset.cropSettings?.aspectRatio || 'original'}
                      </span>
                    </div>
                    {availStatus === false && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#6B272B] font-medium pt-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>File deleted or unavailable in Google Drive</span>
                      </div>
                    )}
                    {availStatus === true && (
                      <div className="flex items-center gap-1.5 text-[11px] text-[#171717]/70 pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Drive file verified</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-4 py-3 border-t border-[#171717]/10 flex items-center justify-between gap-2 bg-[#ECE8DF]/30">
                  <button
                    type="button"
                    onClick={() => setEditingAsset(asset)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#6B272B] cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>{isVid ? 'Frame & Ratio' : 'Crop & Frame'}</span>
                  </button>

                  <div className="flex items-center gap-3">
                    {asset.source === 'drive' && accessToken && !isVid && (
                      <label className="text-xs text-[#6E6C66] hover:text-[#171717] cursor-pointer">
                        <input
                          type="file"
                          accept={ACCEPTED_MEDIA_TYPES}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) setReplaceTarget({ asset, file: f });
                            e.target.value = '';
                          }}
                        />
                        Replace
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asset)}
                      className="p-1 text-[#6E6C66] hover:text-[#6B272B] transition-colors cursor-pointer"
                      aria-label={`Delete ${asset.fileName}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {editingAsset && (
        <ImageCropEditorModal
          asset={editingAsset}
          onSave={async (updated) => {
            await saveMediaAsset(updated, userId, false);
            await onReload();
            setNotice(`Saved display framing for "${updated.fileName}".`);
          }}
          onClose={() => setEditingAsset(null)}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Media Asset?"
        description={
          deleteTarget?.source === 'drive'
            ? `Permanently delete "${deleteTarget?.fileName}" from Google Drive and remove its metadata from Firestore? This cannot be undone.`
            : `Remove "${deleteTarget?.fileName}" from your media library?`
        }
        confirmLabel="Delete Media"
        loading={mutating}
        onConfirm={confirmDeleteAsset}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(replaceTarget)}
        title="Replace File in Google Drive?"
        description={`Replace the existing Drive file "${replaceTarget?.asset.fileName}" with "${replaceTarget?.file.name}"? Existing project references will update automatically.`}
        confirmLabel="Replace File"
        danger={false}
        loading={mutating}
        onConfirm={confirmReplaceAsset}
        onCancel={() => setReplaceTarget(null)}
      />
    </div>
  );
};
