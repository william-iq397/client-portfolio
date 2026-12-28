import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { optimizeMediaUrl } from './EditorialImage';

export interface DarkLightboxSlide {
  url: string;
  alt: string;
  caption?: string;
}

interface DarkImageLightboxProps {
  slides: DarkLightboxSlide[];
  activeIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export const DarkImageLightbox: React.FC<DarkImageLightboxProps> = ({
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
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [isOpen, activeIndex, slides.length, onClose, onChangeIndex]);

  const current = isOpen && activeIndex !== null ? slides[activeIndex] : null;

  return (
    <AnimatePresence>
      {current && activeIndex !== null && (
        <motion.div
          key="dark-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={onClose}
          className="fixed inset-0 z-[80] bg-[#060709]/96 flex flex-col items-center justify-center p-5 sm:p-10"
          role="dialog"
          aria-modal="true"
          aria-label={current.alt || 'Image viewer'}
        >
          <div className="absolute top-5 inset-x-5 sm:inset-x-8 flex items-center justify-between">
            <span className="font-mono-tabular text-[10px] tracking-[0.26em] uppercase text-[#F4F2ED]">
              {String(activeIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close image viewer"
              className="w-10 h-10 flex items-center justify-center border border-[#E8E3D9]/20 text-[#E8E3D9] hover:border-[#F4F2ED] hover:text-[#F4F2ED] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <motion.img
            key={current.url}
            src={optimizeMediaUrl(current.url, 1800, false)}
            alt={current.alt}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.28 }}
            onClick={(e) => e.stopPropagation()}
            referrerPolicy="no-referrer"
            className="max-h-[78vh] max-w-[92vw] object-contain border border-[#F4F2ED]/25 shadow-2xl"
          />

          {current.caption && (
            <p className="mt-5 font-serif-editorial text-lg text-[#E8E3D9]/85 text-center max-w-xl">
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
                className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center border border-[#E8E3D9]/20 bg-[#080A0C]/80 text-[#E8E3D9] hover:border-[#F4F2ED] hover:text-[#F4F2ED] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onChangeIndex((activeIndex + 1) % slides.length);
                }}
                aria-label="Next image"
                className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 w-11 h-11 flex items-center justify-center border border-[#E8E3D9]/20 bg-[#080A0C]/80 text-[#E8E3D9] hover:border-[#F4F2ED] hover:text-[#F4F2ED] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
