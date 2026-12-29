import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ArrowUpRight, Play } from 'lucide-react';
import { optimizeMediaUrl } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import type { MediaAsset, Project } from '../../types/portfolio';

interface EmergenceSlideshowCardProps {
  project: Project;
  media: MediaAsset[];
  categoryNames: string[];
  featured?: boolean;
  onOpen: (project: Project) => void;
}

interface SlideItem {
  url: string;
  alt: string;
  isVideo: boolean;
}

export const EmergenceSlideshowCard: React.FC<EmergenceSlideshowCardProps> = ({
  project,
  media,
  categoryNames,
  featured = false,
  onOpen,
}) => {
  const slides = useMemo<SlideItem[]>(() => {
    const list: SlideItem[] = [];
    const seen = new Set<string>();

    const push = (url?: string, alt?: string, mimeType?: string) => {
      if (!url || seen.has(url)) return;
      seen.add(url);
      list.push({
        url,
        alt: alt || project.title,
        isVideo: isVideoMedia(mimeType, url),
      });
    };

    if (project.coverImageUrl) {
      const coverAsset = project.coverMediaId
        ? media.find((m) => m.id === project.coverMediaId)
        : undefined;
      push(project.coverImageUrl, project.title, coverAsset?.mimeType);
    }

    if (project.layout?.length) {
      for (const block of project.layout) {
        for (const item of block.images) {
          push(item.url, item.alt || project.title, item.mimeType);
        }
      }
    }

    if (project.media?.length) {
      for (const ref of project.media) {
        push(ref.originalUrl, ref.alt || project.title, ref.mimeType);
      }
    }

    return list.slice(0, 12);
  }, [project, media]);

  const [index, setIndex] = useState(0);
  const safeIndex = slides.length > 0 ? index % slides.length : 0;
  const activeSlide = slides[safeIndex];

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) return;
    setIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (slides.length <= 1) return;
    setIndex((prev) => (prev + 1) % slides.length);
  };

  const metaLine = [
    project.client,
    project.year,
    categoryNames.slice(0, 2).join(', '),
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col"
    >
      {/* Signature Emergence #F4F4F4 Gallery Plate */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen(project)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(project);
          }
        }}
        className={`relative bg-[#F4F4F4] p-2.5 sm:p-4 cursor-pointer transition-colors duration-300 hover:bg-[#FFFFFF] focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212] ${
          featured ? 'aspect-[16/10]' : 'aspect-[4/3]'
        }`}
      >
        <div className="relative w-full h-full overflow-hidden bg-[#DCDCDC]">
          {activeSlide ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSlide.url}
                initial={{ opacity: 0.25, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0.25 }}
                transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                className="w-full h-full"
              >
                {activeSlide.isVideo ? (
                  <div className="relative w-full h-full bg-[#1C1C1C] flex flex-col items-center justify-center gap-3 text-[#F4F4F4]">
                    <span className="w-12 h-12 border border-[#F4F4F4]/55 flex items-center justify-center">
                      <Play className="w-5 h-5 ml-0.5 stroke-[1.3]" />
                    </span>
                    <span className="font-emergence text-[11px] tracking-[0.2em] uppercase text-[#D0D0D0]">
                      Motion Film
                    </span>
                  </div>
                ) : (
                  <img
                    src={optimizeMediaUrl(activeSlide.url, featured ? 1320 : 960, false)}
                    alt={activeSlide.alt}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.025]"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-[#D8D8D8] px-6 text-center">
              <span className="font-emergence text-lg font-light tracking-[0.06em] text-[#4F4F4F]">
                {project.title}
              </span>
            </div>
          )}

          {/* Subtle hover open cue */}
          <span
            aria-hidden="true"
            className="absolute top-3 right-3 w-8 h-8 bg-[#F4F4F4]/90 text-[#121212] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          >
            <ArrowUpRight className="w-4 h-4 stroke-[1.3]" />
          </span>
        </div>
      </div>

      {/* Caption & Emergence signature ‹ 1 / N › slideshow bar */}
      <div className="pt-4 pb-2 flex items-start justify-between gap-4 border-b border-[#121212]/12">
        <div className="min-w-0 space-y-1">
          <button
            type="button"
            onClick={() => onOpen(project)}
            className="emergence-link font-emergence text-lg sm:text-xl font-light tracking-[0.03em] text-[#121212] text-left cursor-pointer hover:opacity-70 transition-opacity"
          >
            {project.title}
          </button>
          {metaLine && (
            <p className="font-emergence text-xs font-light tracking-[0.08em] text-[#4F4F4F] truncate">
              {metaLine}
            </p>
          )}
        </div>

        {slides.length > 1 && (
          <div
            className="shrink-0 flex items-center gap-2 text-[#121212] pt-1"
            aria-label={`${project.title} slideshow controls`}
          >
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous slide"
              className="w-7 h-7 flex items-center justify-center text-[#4F4F4F] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 stroke-[1.35]" />
            </button>
            <span className="font-emergence text-xs tracking-[0.12em] tabular-nums text-[#4F4F4F] min-w-[38px] text-center">
              {safeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next slide"
              className="w-7 h-7 flex items-center justify-center text-[#4F4F4F] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 stroke-[1.35]" />
            </button>
          </div>
        )}
      </div>
    </motion.article>
  );
};
