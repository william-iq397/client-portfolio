import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { optimizeMediaUrl } from '../EditorialImage';

export interface EmergenceLightboxSlide {
  url: string;
  alt: string;
  caption?: string;
}

interface EmergenceLightboxProps {
  slides: EmergenceLightboxSlide[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export const EmergenceLightbox: React.FC<EmergenceLightboxProps> = ({
  slides,
  activeIndex,
  onClose,
  onChangeIndex,
}) => {
  const isOpen = activeIndex !== null && slides.length > 0;

  useEffect(() => {
    if (!isOpen || activeIndex === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') onChangeIndex((activeIndex + 1) % slides.length);
      if (e.key === 'ArrowLeft')
        onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, slides.length, onClose, onChangeIndex]);

  const current = isOpen && activeIndex !== null ? slides[activeIndex] : null;

  return (
    <AnimatePresence>
      {current && activeIndex !== null && (
        <motion.div
          key="emergence-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={onClose}
          className="fixed inset-0 z-[120] bg-[#E4E4E4]/97 flex flex-col items-center justify-center p-5 sm:p-10 font-emergence"
          role="dialog"
          aria-modal="true"
          aria-label={current.alt || 'Image viewer'}
        >
          {/* Minimal gallery top bar */}
          <div className="absolute top-5 inset-x-5 sm:inset-x-10 flex items-center justify-between">
            <span className="text-xs tracking-[0.2em] tabular-nums text-[#4F4F4F]">
              {activeIndex + 1} / {slides.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close image viewer"
              className="w-10 h-10 flex items-center justify-center text-[#121212] hover:opacity-50 transition-opacity cursor-pointer"
            >
              <X className="w-5 h-5 stroke-[1.25]" />
            </button>
          </div>

          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#F4F4F4] p-2 sm:p-4 max-w-[92vw] max-h-[78vh] flex items-center justify-center"
          >
            <motion.img
              key={current.url}
              src={optimizeMediaUrl(current.url, 1800, false)}
              alt={current.alt}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              referrerPolicy="no-referrer"
              className="max-h-[72vh] max-w-[86vw] object-contain"
            />
          </div>

          {current.caption && (
            <p className="mt-5 text-sm font-light tracking-[0.04em] text-[#4F4F4F] text-center max-w-xl">
              {current.caption}
            </p>
          )}

          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
                }}
                aria-label="Previous image"
                className="absolute left-3 sm:left-8 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#121212]/70 hover:text-[#121212] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6 stroke-[1.25]" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex + 1) % slides.length);
                }}
                aria-label="Next image"
                className="absolute right-3 sm:right-8 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center text-[#121212]/70 hover:text-[#121212] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6 stroke-[1.25]" />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
