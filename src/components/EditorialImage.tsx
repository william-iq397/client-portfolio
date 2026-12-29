import React, { useEffect, useState } from 'react';
import { Maximize2, Play } from 'lucide-react';
import type { AspectRatioPreset, CropSettings, FocalPoint } from '../types/portfolio';
import { isVideoMedia } from '../services/driveService';
import { useNetworkQuality } from '../hooks/useNetworkQuality';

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
  /** Desired image width in px for Drive proxy resizing (defaults to 1200). */
  preferredWidth?: number;
  /** Visual placeholder theme; defaults to 'light' so admin previews remain intact. */
  variant?: 'light' | 'atelier' | 'chess' | 'emergence';
  /** Optional click handler to expand image in lightbox. */
  onExpand?: () => void;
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

export function optimizeMediaUrl(src: string, width: number, isVideo = false): string {
  if (!src || isVideo) return src;
  if (!src.includes('/api/drive/public/')) return src;
  if (/[?&]w=\d+/.test(src)) return src;
  const sep = src.includes('?') ? '&' : '?';
  return `${src}${sep}w=${Math.round(width)}`;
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
  preferredWidth = 1200,
  variant = 'light',
  onExpand,
}) => {
  const { constrained } = useNetworkQuality();
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);
  const [videoActivated, setVideoActivated] = useState(false);

  const isVideo = isVideoMedia(mimeType, src);
  const effectiveWidth = constrained ? Math.min(preferredWidth, 640) : preferredWidth;
  const optimizedSrc = optimizeMediaUrl(src, effectiveWidth, isVideo);
  const resolvedDriveId = extractDriveFileId(driveFileId, src);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
    setUseDriveEmbed(false);
    setVideoActivated(false);
  }, [optimizedSrc, mimeType, driveFileId]);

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

  const isAtelier = variant === 'atelier';
  const isChess = variant === 'chess';
  const isEmergence = variant === 'emergence';
  const showDeferredVideoButton = isVideo && constrained && !videoActivated;

  return (
    <figure className={`group ${containerClassName}`}>
      <div
        className={`relative w-full overflow-hidden ${
          isEmergence
            ? 'bg-[#D8D8D8]'
            : isChess
            ? 'bg-[#12161B]'
            : isAtelier
            ? 'bg-[#EAE0CD]'
            : 'bg-[#ECE8DF]'
        }`}
        style={wrapperStyle}
      >
        {/* Shimmer skeleton while image loads */}
        {!failed && !isVideo && !loaded && (
          <div
            className={`absolute inset-0 pointer-events-none ${
              isEmergence
                ? 'emergence-skeleton'
                : isChess
                ? 'chess-skeleton'
                : isAtelier
                ? 'atelier-skeleton'
                : 'bg-[#ECE8DF] animate-pulse'
            }`}
            aria-hidden="true"
          />
        )}

        {!failed && optimizedSrc ? (
          isVideo ? (
            showDeferredVideoButton ? (
              <button
                type="button"
                onClick={() => setVideoActivated(true)}
                className={`w-full h-full min-h-[200px] flex flex-col items-center justify-center gap-3 cursor-pointer ${
                  isEmergence
                    ? 'bg-[#D8D8D8] text-[#121212]'
                    : isChess
                    ? 'bg-[#0C0F13] text-[#E8E3D9]'
                    : 'bg-[#162336] text-[#F3EBDD]'
                }`}
                aria-label={`Play video: ${alt}`}
              >
                <span
                  className={`w-12 h-12 rounded-full border flex items-center justify-center ${
                    isEmergence
                      ? 'border-[#121212]/45 text-[#121212]'
                      : isChess
                      ? 'border-[#F4F2ED]/60 text-[#F4F2ED]'
                      : 'border-[#F3EBDD]/45'
                  }`}
                >
                  <Play className="w-5 h-5 ml-0.5" />
                </span>
                <span className="text-xs tracking-wide opacity-80">Tap to play video</span>
              </button>
            ) : useDriveEmbed && resolvedDriveId ? (
              <iframe
                src={`https://drive.google.com/file/d/${resolvedDriveId}/preview`}
                title={alt || 'Portfolio video'}
                allow="autoplay; fullscreen"
                className={`w-full h-full min-h-[240px] border-0 ${
                  isEmergence ? 'bg-[#D8D8D8]' : isChess ? 'bg-[#080A0C]' : 'bg-[#162336]'
                }`}
              />
            ) : (
              <video
                src={optimizedSrc}
                aria-label={alt}
                controls={videoInteractive}
                autoPlay={!videoInteractive || videoActivated}
                muted={!videoInteractive}
                loop={!videoInteractive}
                playsInline
                preload="metadata"
                onError={handleVideoError}
                style={mediaStyle}
                className={`w-full h-full ${
                  isEmergence ? 'bg-[#D8D8D8]' : isChess ? 'bg-[#080A0C]' : 'bg-[#162336]'
                } ${className}`}
              />
            )
          ) : (
            <img
              src={optimizedSrc}
              alt={alt}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              style={mediaStyle}
              className={`w-full h-full transition-[transform,opacity] duration-700 ease-out ${
                loaded ? 'opacity-100' : 'opacity-0'
              } ${className}`}
            />
          )
        ) : (
          <div
            className={`w-full h-full min-h-[220px] flex flex-col items-center justify-center p-6 text-center ${
              isEmergence
                ? 'bg-[#DCDCDC] border border-[#121212]/10'
                : isChess
                ? 'bg-gradient-to-br from-[#12161B] via-[#0E1115] to-[#171B1F] border border-[#E8E3D9]/10'
                : isAtelier
                ? 'bg-gradient-to-br from-[#EFE5D4] via-[#E6DAC4] to-[#D9CAB0] border border-[#162336]/12'
                : 'bg-gradient-to-br from-[#ECE8DF] via-[#E3DED3] to-[#D9D3C5] border border-[#171717]/10'
            }`}
          >
            <span
              className={`text-[11px] uppercase tracking-[0.18em] mb-2 ${
                isEmergence
                  ? 'font-emergence text-[#4F4F4F]'
                  : isChess
                  ? 'font-mono-tabular text-[#F4F2ED]'
                  : isAtelier
                  ? 'font-mono-tabular text-[#556B84]'
                  : 'font-mono-tabular text-[#92908A]'
              }`}
            >
              {isVideo ? 'Video Unavailable' : 'Artwork Unavailable'}
            </span>
            <p
              className={`text-lg max-w-xs text-balance ${
                isEmergence
                  ? 'font-emergence font-light text-[#121212]/80'
                  : isChess
                  ? 'font-serif-editorial text-[#E8E3D9]/80'
                  : isAtelier
                  ? 'font-serif-editorial text-[#162336]/80'
                  : 'font-serif-editorial text-[#171717]/80'
              }`}
            >
              {alt || 'Portfolio media reference'}
            </p>
          </div>
        )}

        {/* Optional expand trigger for lightbox */}
        {onExpand && !isVideo && !failed && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExpand();
            }}
            aria-label={`Inspect ${alt}`}
            className={`absolute bottom-3 right-3 w-8 h-8 flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer ${
              isEmergence
                ? 'bg-[#F4F4F4]/92 border border-[#121212]/25 text-[#121212] hover:bg-[#121212] hover:text-[#F4F4F4]'
                : isChess
                ? 'bg-[#0A0A0A]/85 border border-[#F4F2ED]/55 text-[#F4F2ED] hover:bg-[#F4F2ED] hover:text-[#0A0A0A]'
                : 'rounded-full bg-[#162336]/75 text-[#F3EBDD]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {caption && (
        <figcaption
          className={`mt-2.5 text-xs leading-relaxed ${
            isEmergence
              ? 'font-emergence text-[#4F4F4F]'
              : isChess
              ? 'text-[#9D968A]'
              : isAtelier
              ? 'text-[#5C4E3E]'
              : 'text-[#6E6C66]'
          }`}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
};

