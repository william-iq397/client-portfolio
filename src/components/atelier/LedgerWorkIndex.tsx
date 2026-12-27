import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { optimizeMediaUrl } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';
import { playPinTick } from '../../lib/atelierAudio';
import { INK_EASE } from './AtelierPrimitives';
import type { Project } from '../../types/portfolio';

interface LedgerRowItem {
  project: Project;
  mediaUrl: string;
  mimeType?: string;
  categoriesText: string;
}

interface LedgerWorkIndexProps {
  items: LedgerRowItem[];
}

export const LedgerWorkIndex: React.FC<LedgerWorkIndexProps> = ({ items }) => {
  const prefersReducedMotion = useReducedMotion();
  const { canHover } = useNetworkQuality();
  const [hovered, setHovered] = useState<{ item: LedgerRowItem; y: number } | null>(null);

  return (
    <div className="relative border-y border-[#162336]/18 divide-y divide-[#162336]/12">
      {items.map((item, idx) => {
        const isVideo = isVideoMedia(item.mimeType, item.mediaUrl);
        return (
          <Link
            key={item.project.id}
            to={`/work/${item.project.slug}`}
            onClick={() => playPinTick()}
            onMouseEnter={(e) => {
              if (!canHover) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const parentRect = e.currentTarget.parentElement?.getBoundingClientRect();
              setHovered({
                item,
                y: parentRect ? rect.top - parentRect.top + rect.height / 2 : 0,
              });
            }}
            onMouseLeave={() => setHovered(null)}
            className="group py-5 md:py-6 px-2 grid grid-cols-12 gap-4 items-baseline hover:bg-[#EAE0CD]/45 transition-colors"
          >
            <span className="col-span-2 sm:col-span-1 font-mono-tabular text-[11px] text-[#556B84]">
              {String(idx + 1).padStart(2, '0')}
            </span>
            <span className="col-span-7 sm:col-span-5 font-serif-editorial text-xl md:text-2xl text-[#162336] group-hover:text-[#243854] group-hover:translate-x-1 transition-all truncate">
              {item.project.title}
            </span>
            <span className="hidden sm:block sm:col-span-3 text-xs text-[#6C6255] truncate">
              {item.categoriesText}
            </span>
            <span className="hidden sm:block sm:col-span-2 text-xs text-[#5C4E3E] truncate">
              {item.project.client}
            </span>
            <span className="col-span-3 sm:col-span-1 flex items-center justify-end gap-1 font-mono-tabular text-[11px] text-[#556B84]">
              <span>{item.project.year}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
            </span>

            {isVideo && (
              <span className="sr-only">Contains video</span>
            )}
          </Link>
        );
      })}

      {/* Floating Mini Polaroid Preview on Desktop Hover */}
      <AnimatePresence>
        {canHover && hovered && !isVideoMedia(hovered.item.mimeType, hovered.item.mediaUrl) && (
          <motion.div
            key={hovered.item.project.id}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.9, rotate: -3 }}
            animate={{ opacity: 1, scale: 1, rotate: -2 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.22, ease: INK_EASE }}
            style={{ top: hovered.y }}
            className="hidden lg:block pointer-events-none absolute right-24 -translate-y-1/2 z-30 w-52 atelier-polaroid p-2 pb-4"
          >
            <img
              src={optimizeMediaUrl(hovered.item.mediaUrl, 480, false)}
              alt=""
              className="w-full aspect-[4/3] object-cover bg-[#EAE0CD]"
              referrerPolicy="no-referrer"
            />
            <p className="mt-2 font-serif-editorial text-sm text-[#162336] truncate">
              {hovered.item.project.title}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
