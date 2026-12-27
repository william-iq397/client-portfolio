import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { EditorialImage } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';
import { playPinTick } from '../../lib/atelierAudio';
import { INK_EASE } from './AtelierPrimitives';
import type { Project } from '../../types/portfolio';

interface PolaroidCardProps {
  project: Project;
  mediaUrl: string;
  mediaAlt: string;
  mimeType?: string;
  driveFileId?: string;
  focalPoint?: { x: number; y: number };
  cropSettings?: Project['media'][number]['cropSettings'];
  categoriesText?: string;
  index: number;
  tiltDeg?: number;
  pinVariant?: 'brass' | 'paperclip';
  aspectRatio?: string;
  preferredWidth?: number;
}

const DEFAULT_TILTS = [-2.4, 1.8, -1.3, 2.2, -1.9, 1.4];

export const PolaroidCard: React.FC<PolaroidCardProps> = ({
  project,
  mediaUrl,
  mediaAlt,
  mimeType,
  driveFileId,
  focalPoint,
  cropSettings,
  categoriesText,
  index,
  tiltDeg,
  pinVariant,
  aspectRatio = '4:3',
  preferredWidth = 640,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { canHover, constrained } = useNetworkQuality();
  const [hovered, setHovered] = useState(false);

  const restTilt = tiltDeg ?? DEFAULT_TILTS[index % DEFAULT_TILTS.length];
  const resolvedPin = pinVariant ?? (index % 3 === 1 ? 'paperclip' : 'brass');
  const isVideo = isVideoMedia(mimeType, mediaUrl);
  const videoMedia = project.media.find((m) => isVideoMedia(m.mimeType, m.originalUrl));
  const hoverVideoUrl = isVideo ? mediaUrl : videoMedia?.originalUrl;
  const canPlayHoverVideo = Boolean(hoverVideoUrl && canHover && !constrained && hovered);

  return (
    <motion.article
      initial={prefersReducedMotion ? false : { opacity: 0, y: 22, rotate: restTilt * 1.4 }}
      whileInView={{ opacity: 1, y: 0, rotate: restTilt }}
      viewport={{ once: true, amount: 0.14 }}
      whileHover={
        prefersReducedMotion
          ? undefined
          : { rotate: 0, y: -8, scale: 1.028, transition: { duration: 0.28, ease: INK_EASE } }
      }
      transition={{ duration: 0.65, delay: Math.min(index * 0.06, 0.28), ease: INK_EASE }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative will-change-transform"
    >
      {/* Hardware Fastener: Brass Thumbtack OR Bent Paperclip */}
      {resolvedPin === 'brass' ? (
        <span
          aria-hidden="true"
          className="atelier-brass-pin absolute -top-2.5 left-1/2 -translate-x-1/2 z-20 w-4 h-4 rounded-full pointer-events-none"
        />
      ) : (
        <svg
          aria-hidden="true"
          width="26"
          height="54"
          viewBox="0 0 26 54"
          fill="none"
          className="absolute -top-6 right-5 z-20 pointer-events-none drop-shadow-[0_2px_3px_rgba(22,35,54,0.28)]"
        >
          <path
            d="M8 15V41C8 46.5 12.2 50 16.5 50C20.8 50 24 46.5 24 41V11C24 5.5 19.6 2 14.5 2C9.4 2 5 5.5 5 11V37C5 40.4 7.6 42.8 10.6 42.8C13.6 42.8 16 40.4 16 37V17"
            stroke="#8E969E"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M8 15V41C8 46.5 12.2 50 16.5 50C20.8 50 24 46.5 24 41V11C24 5.5 19.6 2 14.5 2C9.4 2 5 5.5 5 11V37"
            stroke="#F2F4F6"
            strokeOpacity="0.65"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </svg>
      )}

      <Link
        to={`/work/${project.slug}`}
        onClick={() => playPinTick()}
        className="group block atelier-polaroid p-3 pb-5 md:p-3.5 md:pb-6 transition-shadow duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#162336]"
      >
        <div className="relative overflow-hidden bg-[#EAE0CD]">
          <EditorialImage
            src={mediaUrl}
            alt={mediaAlt}
            mimeType={mimeType}
            driveFileId={driveFileId}
            aspectRatio={aspectRatio}
            focalPoint={focalPoint}
            cropSettings={cropSettings}
            preferredWidth={preferredWidth}
            variant="atelier"
            videoInteractive={false}
            className="group-hover:scale-[1.03]"
          />

          {/* Lazy hover-only muted video overlay */}
          {canPlayHoverVideo && hoverVideoUrl && (
            <video
              src={hoverVideoUrl}
              autoPlay
              muted
              loop
              playsInline
              className="absolute inset-0 w-full h-full object-cover z-10 pointer-events-none"
            />
          )}
        </div>

        {/* Polaroid Chin Caption */}
        <div className="pt-4 px-1 flex items-baseline justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif-editorial text-xl md:text-[22px] leading-snug font-medium text-[#162336] group-hover:text-[#243854] transition-colors truncate">
              {project.title}
            </h3>
            {(categoriesText || project.client) && (
              <p className="mt-1 text-[11px] text-[#6C6255] truncate">
                {[categoriesText, project.client].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
          {project.year && (
            <span className="font-mono-tabular text-[11px] text-[#556B84] shrink-0">
              {project.year}
            </span>
          )}
        </div>
      </Link>
    </motion.article>
  );
};
