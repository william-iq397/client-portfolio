import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react';
import type { SlideFrame } from './emergenceData';

interface FramedSlideshowProps {
  slides: SlideFrame[];
  title?: string;
  aspectClass?: string;
  onInspect?: (slide: SlideFrame, index: number) => void;
}

/**
 * Emergence signature gallery plate framed in #F4F4F4 on #E4E4E4
 * with clean horizontal crossfade/slide transitions and ‹ 1 / N › controls.
 */
export const FramedSlideshow: React.FC<FramedSlideshowProps> = ({
  slides,
  title,
  aspectClass = 'aspect-[4/3]',
  onInspect,
}) => {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);

  if (!slides.length) return null;

  const safeIndex = ((index % slides.length) + slides.length) % slides.length;
  const current = slides[safeIndex];

  const go = (delta: number) => {
    if (slides.length <= 1) return;
    setDirection(delta);
    setIndex((prev) => (prev + delta + slides.length) % slides.length);
  };

  return (
    <div className="space-y-3">
      <div
        className={`relative bg-[#F4F4F4] p-2.5 sm:p-4 overflow-hidden group ${aspectClass}`}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(1);
          if (e.key === 'ArrowLeft') go(-1);
        }}
      >
        <div className="relative w-full h-full overflow-hidden bg-[#DCDCDC]">
          <AnimatePresence initial={false} mode="wait" custom={direction}>
            <motion.div
              key={current.id}
              custom={direction}
              initial={{ opacity: 0.25, x: direction > 0 ? 28 : -28 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0.25, x: direction > 0 ? -28 : 28 }}
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => onInspect?.(current, safeIndex)}
              className={`w-full h-full ${onInspect ? 'cursor-zoom-in' : ''}`}
            >
              <img
                src={current.src}
                alt={current.alt}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                style={{
                  objectPosition: current.objectPosition || '50% 50%',
                  transform: current.scale && current.scale !== 1 ? `scale(${current.scale})` : undefined,
                  filter: current.filter,
                }}
                className="w-full h-full object-cover transition-transform duration-700 ease-out"
              />
            </motion.div>
          </AnimatePresence>

          {onInspect && (
            <button
              type="button"
              onClick={() => onInspect(current, safeIndex)}
              aria-label={`Inspect ${current.alt}`}
              className="absolute top-3 right-3 w-8 h-8 bg-[#F4F4F4]/92 text-[#121212] flex items-center justify-center opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5 stroke-[1.35]" />
            </button>
          )}
        </div>
      </div>

      {/* Emergence signature bottom counter & caption */}
      <div className="flex items-center justify-between gap-4 border-b border-[#121212]/12 pb-2.5">
        <div className="min-w-0">
          {(current.caption || title) && (
            <p className="font-emergence text-xs sm:text-sm font-light tracking-[0.04em] text-[#3A3A3A] truncate">
              {current.caption || title}
            </p>
          )}
        </div>

        {slides.length > 1 && (
          <div className="shrink-0 flex items-center gap-2 text-[#121212]">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Previous slide"
              className="w-7 h-7 flex items-center justify-center text-[#4F4F4F] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 stroke-[1.35]" />
            </button>
            <span className="font-emergence text-xs tracking-[0.14em] tabular-nums text-[#3A3A3A] min-w-[40px] text-center">
              {safeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Next slide"
              className="w-7 h-7 flex items-center justify-center text-[#4F4F4F] hover:text-[#121212] transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4 stroke-[1.35]" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
