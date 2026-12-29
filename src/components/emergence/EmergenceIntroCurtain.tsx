import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HomepageContent, SiteSettings } from '../../types/portfolio';

interface EmergenceIntroCurtainProps {
  visible: boolean;
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  onDismiss: () => void;
}

const BAND_COUNT = 10;

export const EmergenceIntroCurtain: React.FC<EmergenceIntroCurtainProps> = ({
  visible,
  siteSettings,
  homepageContent,
  onDismiss,
}) => {
  const brand = (
    siteSettings.studioName ||
    siteSettings.designerName ||
    siteSettings.logoText ||
    homepageContent.heroHeading ||
    ''
  ).trim();
  const subtitle = (homepageContent.heroKicker || siteSettings.location || '').trim();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="emergence-intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45, delay: 0.25 } }}
          onClick={onDismiss}
          role="dialog"
          aria-label="Opening curtain"
          className="fixed inset-0 z-[100] flex items-center justify-center cursor-pointer overflow-hidden bg-[#E4E4E4]"
        >
          {/* Vertical architectural curtain strips that glide apart smoothly */}
          <div className="absolute inset-0 grid grid-cols-10 pointer-events-none" aria-hidden="true">
            {Array.from({ length: BAND_COUNT }).map((_, i) => {
              const goingUp = i % 2 === 0;
              return (
                <motion.div
                  key={i}
                  initial={{ y: '0%' }}
                  exit={{ y: goingUp ? '-102%' : '102%' }}
                  transition={{
                    duration: 0.72,
                    delay: Math.abs(i - (BAND_COUNT - 1) / 2) * 0.032,
                    ease: [0.76, 0, 0.24, 1],
                  }}
                  className="h-full border-r border-[#121212]/[0.06] last:border-r-0"
                  style={{
                    backgroundColor: i % 2 === 0 ? '#E4E4E4' : '#DCDCDC',
                  }}
                />
              );
            })}
          </div>

          {/* Centered minimal identity reveal */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 flex flex-col items-center text-center px-6 gap-4"
          >
            {siteSettings.logoImageUrl && (
              <img
                src={siteSettings.logoImageUrl}
                alt={brand || 'Studio mark'}
                referrerPolicy="no-referrer"
                className="h-10 sm:h-12 w-auto object-contain mb-1"
              />
            )}

            {/* Vertical loom rule */}
            <div className="flex items-end gap-1.5 h-7" aria-hidden="true">
              {[0.55, 1, 0.7, 0.9, 0.45].map((scale, idx) => (
                <motion.span
                  key={idx}
                  initial={{ scaleY: 0.15, opacity: 0.25 }}
                  animate={{ scaleY: scale, opacity: 0.85 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.08 + idx * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  style={{ transformOrigin: 'bottom center' }}
                  className="w-[1.5px] h-full bg-[#121212]"
                />
              ))}
            </div>

            {brand && (
              <h1 className="font-emergence text-2xl sm:text-4xl font-light tracking-[0.22em] uppercase text-[#121212]">
                {brand}
              </h1>
            )}

            {subtitle && (
              <p className="font-emergence text-[11px] sm:text-xs font-light tracking-[0.28em] uppercase text-[#4F4F4F]">
                {subtitle}
              </p>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
