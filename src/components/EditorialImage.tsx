import React, { useEffect, useState } from 'react';
import type { AspectRatioPreset, CropSettings, FocalPoint } from '../types/portfolio';
import { isVideoMedia } from '../services/driveService';

interface EditorialImageProps {
  src: string;
  alt: string;
  mimeType?: string;
  driveFileId?: string;
  aspectRatio?: AspectRatioPreset | string;
  customWidth?: string;
  customHeight?: string;
  objectFit?: 'cover' | 'contain';
  focalPoint?: FocalPoint;
  cropSettings?: CropSettings;
  className?: string;
  containerClassName?: string;
  priority?: boolean;
  caption?: string;
  videoInteractive?: boolean;
}

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{5,128}$/;

const ASPECT_RATIO_MAP: Record<string, string> = {
  '1:1': '1 / 1',
  '4:5': '4 / 5',
  '3:2': '3 / 2',
  '16:9': '16 / 9',
  '4/3': '4 / 3',
  '3/4': '3 / 4',
  '16/9': '16 / 9',
  '1/1': '1 / 1',
};

function extractDriveFileId(driveFileId?: string, src?: string): string | null {
  if (driveFileId && DRIVE_ID_REGEX.test(driveFileId)) return driveFileId;
  if (!src) return null;
  const m = /\/api\/drive\/public\/([a-zA-Z0-9_-]{5,128})/.exec(src);
  return m ? m[1] : null;
}

export const EditorialImage: React.FC<EditorialImageProps> = ({
  src,
  alt,
  mimeType,
  driveFileId,
  aspectRatio = 'original',
  customWidth,
  customHeight,
  objectFit,
  focalPoint,
  cropSettings,
  className = '',
  containerClassName = '',
  priority = false,
  caption,
  videoInteractive = true,
}) => {
  const [failed, setFailed] = useState(false);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);

  useEffect(() => {
    setFailed(false);
    setUseDriveEmbed(false);
  }, [src, mimeType, driveFileId]);

  const isVideo = isVideoMedia(mimeType, src);
  const resolvedDriveId = extractDriveFileId(driveFileId, src);

  const resolvedFit = objectFit || cropSettings?.objectFit || 'cover';
  const resolvedFocal = focalPoint || { x: 50, y: 50 };
  const activeRatioKey =
    cropSettings?.aspectRatio && cropSettings.aspectRatio !== 'original'
      ? cropSettings.aspectRatio
      : aspectRatio;

  let computedAspectRatio: string | undefined = ASPECT_RATIO_MAP[activeRatioKey];
  if (activeRatioKey === 'custom' && cropSettings?.customWidth && cropSettings?.customHeight) {
    computedAspectRatio = `${cropSettings.customWidth} / ${cropSettings.customHeight}`;
  } else if (isVideo && !computedAspectRatio) {
    computedAspectRatio = '16 / 9';
  }

  const wrapperStyle: React.CSSProperties = {};
  if (computedAspectRatio && !customHeight) {
    wrapperStyle.aspectRatio = computedAspectRatio;
  }
  if (customWidth) {
    wrapperStyle.width = customWidth;
    wrapperStyle.maxWidth = '100%';
  }
  if (customHeight) {
    wrapperStyle.height = customHeight;
  }

  // Non-destructive crop transform when croppedAreaPercentages is configured (images only)
  const pct = cropSettings?.croppedAreaPercentages;
  const hasExplicitCrop =
    !isVideo &&
    pct &&
    pct.width > 0 &&
    pct.height > 0 &&
    (pct.width < 99.5 || pct.height < 99.5);

  const mediaStyle: React.CSSProperties = {
    objectFit: resolvedFit,
    objectPosition: `${resolvedFocal.x}% ${resolvedFocal.y}%`,
  };

  if (hasExplicitCrop && pct && resolvedFit === 'cover') {
    const scaleX = 100 / pct.width;
    const scaleY = 100 / pct.height;
    const scale = Math.max(scaleX, scaleY, 1);
    const centerX = pct.x + pct.width / 2;
    const centerY = pct.y + pct.height / 2;
    mediaStyle.objectPosition = `${centerX}% ${centerY}%`;
    mediaStyle.transform = `scale(${Math.min(scale, 3).toFixed(3)})`;
    mediaStyle.transformOrigin = `${centerX}% ${centerY}%`;
  }

  const handleVideoError = () => {
    if (resolvedDriveId && !useDriveEmbed) {
      setUseDriveEmbed(true);
    } else {
      setFailed(true);
    }
  };

  return (
    <figure className={`group ${containerClassName}`}>
      <div
        className="relative w-full overflow-hidden bg-[#ECE8DF]"
        style={wrapperStyle}
      >
        {!failed && src ? (
          isVideo ? (
            useDriveEmbed && resolvedDriveId ? (
              <iframe
                src={`https://drive.google.com/file/d/${resolvedDriveId}/preview`}
                title={alt || 'Portfolio video'}
                allow="autoplay; fullscreen"
                className="w-full h-full min-h-[240px] border-0 bg-[#171717]"
              />
            ) : (
              <video
                src={src}
                aria-label={alt}
                controls={videoInteractive}
                autoPlay={!videoInteractive}
                muted={!videoInteractive}
                loop={!videoInteractive}
                playsInline
                preload="metadata"
                onError={handleVideoError}
                style={mediaStyle}
                className={`w-full h-full bg-[#171717] ${className}`}
              />
            )
          ) : (
            <img
              src={src}
              alt={alt}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setFailed(true)}
              style={mediaStyle}
              className={`w-full h-full transition-transform duration-700 ease-out ${className}`}
            />
          )
        ) : (
          <div className="w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#ECE8DF] via-[#E3DED3] to-[#D9D3C5] border border-[#171717]/10">
            <span className="font-mono-tabular text-[11px] uppercase tracking-widest text-[#92908A] mb-2">
              {isVideo ? 'Video Unavailable' : 'Artwork Unavailable'}
            </span>
            <p className="font-serif-editorial text-lg text-[#171717]/80 max-w-xs text-balance">
              {alt || 'Portfolio media reference'}
            </p>
          </div>
        )}
      </div>
      {caption && (
        <figcaption className="mt-2.5 text-xs text-[#6E6C66] leading-relaxed">
          {caption}
        </figcaption>
      )}
    </figure>
  );
};
