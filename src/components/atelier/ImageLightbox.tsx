import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { optimizeMediaUrl } from '../EditorialImage';
import { playNibScratch } from '../../lib/atelierAudio';
import { INK_EASE } from './AtelierPrimitives';

export interface LightboxSlide {
  url: string;
  alt: string;
  caption?: string;
}

interface ImageLightboxProps {
  slides: LightboxSlide[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (idx: number) => void;
}

export const ImageLightbox: React.FC<ImageLightboxProps> = ({
  slides,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const isOpen = activeIndex !== null && slides.length > 0;
  const current = isOpen && activeIndex !== null ? slides[activeIndex] : null;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight' && slides.length > 1) {
        playNibScratch();
        onChangeIndex((activeIndex + 1) % slides.length);
      }
      if (e.key === 'ArrowLeft' && slides.length > 1) {
        playNibScratch();
        onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [isOpen, activeIndex, slides.length, onClose, onChangeIndex]);

  return (
    <AnimatePresence>
      {isOpen && current && activeIndex !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={current.alt || 'Image viewer'}
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#121D2D]/90 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="fixed top-5 right-5 z-50 w-10 h-10 rounded-full bg-[#FAF6EE]/12 text-[#FBF6EC] hover:bg-[#FAF6EE]/25 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playNibScratch();
                  onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
                }}
                aria-label="Previous image"
                className="fixed left-4 md:left-8 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-[#FAF6EE]/12 text-[#FBF6EC] hover:bg-[#FAF6EE]/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  playNibScratch();
                  onChangeIndex((activeIndex + 1) % slides.length);
                }}
                aria-label="Next image"
                className="fixed right-4 md:right-8 top-1/2 -translate-y-1/2 z-50 w-10 h-10 rounded-full bg-[#FAF6EE]/12 text-[#FBF6EC] hover:bg-[#FAF6EE]/25 flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <motion.div
            key={current.url}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.3, ease: INK_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="max-w-5xl max-h-[88vh] flex flex-col items-center atelier-polaroid p-3 pb-5 md:p-4 md:pb-6"
          >
            <img
              src={optimizeMediaUrl(current.url, 1800, false)}
              alt={current.alt}
              referrerPolicy="no-referrer"
              className="max-h-[72vh] w-auto object-contain bg-[#EAE0CD]"
            />
            <div className="w-full mt-3 px-1 flex items-center justify-between gap-4 text-xs text-[#5C4E3E]">
              <span className="font-serif-editorial text-base text-[#162336] truncate">
                {current.caption || current.alt}
              </span>
              <span className="font-mono-tabular shrink-0">
                {activeIndex + 1} / {slides.length}
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
