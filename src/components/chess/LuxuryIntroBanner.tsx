import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { HomepageContent, SiteSettings } from '../../types/portfolio';

interface LuxuryIntroBannerProps {
  visible: boolean;
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  onDismiss?: () => void;
}

function readSsrMeta(attr: 'name' | 'property', key: string): string {
  if (typeof document === 'undefined') return '';
  return document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`)?.content?.trim() || '';
}

/**
 * 1.5-second obsidian & brushed-gold entrance curtain reflecting the live
 * brand identity stored in the dashboard before revealing the 3D chessboard.
 */
export const LuxuryIntroBanner: React.FC<LuxuryIntroBannerProps> = ({
  visible,
  siteSettings,
  homepageContent,
  onDismiss,
}) => {
  const ssrBrand = useMemo(
    () => readSsrMeta('property', 'og:site_name') || readSsrMeta('name', 'author'),
    []
  );

  const primaryTitle = (
    siteSettings.studioName ||
    siteSettings.designerName ||
    ssrBrand ||
    siteSettings.logoText ||
    ''
  ).trim();

  const secondaryLine = (
    (siteSettings.designerName &&
    siteSettings.studioName &&
    siteSettings.designerName !== siteSettings.studioName
      ? siteSettings.designerName
      : '') ||
    siteSettings.location ||
    homepageContent.heroKicker ||
    siteSettings.footerNote ||
    ''
  ).trim();

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="luxury-intro-curtain"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
          onClick={onDismiss}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 select-none overflow-hidden"
          style={{
            background:
              'radial-gradient(circle at 50% 48%, #12151f 0%, #090a0f 48%, #050507 100%)',
          }}
          aria-live="polite"
          aria-label={primaryTitle || 'Loading portfolio'}
        >
          {/* Warm brushed-gold ambient halo behind the crest */}
          <motion.div
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute w-[420px] h-[420px] sm:w-[560px] sm:h-[560px]"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(245, 176, 65, 0.11) 0%, rgba(245, 176, 65, 0.03) 36%, transparent 70%)',
            }}
            aria-hidden="true"
          />

          <div className="relative flex flex-col items-center text-center max-w-2xl">
            {/* Emblem: custom dashboard logo if uploaded, otherwise sculpted obsidian & gold Crown crest */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 flex items-center justify-center"
            >
              {siteSettings.logoImageUrl ? (
                <img
                  src={siteSettings.logoImageUrl}
                  alt={primaryTitle || 'Studio emblem'}
                  referrerPolicy="no-referrer"
                  className="h-10 sm:h-12 w-auto object-contain opacity-95"
                />
              ) : (
                <div className="flex items-center gap-4">
                  <span
                    className="w-8 sm:w-12 h-px"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, rgba(245, 176, 65, 0.55) 100%)',
                    }}
                    aria-hidden="true"
                  />
                  <svg
                    width="34"
                    height="34"
                    viewBox="0 0 40 40"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    aria-hidden="true"
                  >
                    <path
                      d="M11 31.5h18v2.5H11v-2.5Zm2.2-3.5 1.9-11.2c.35-2.1-.45-4.3-2.1-5.8l2.5-1.2 2.9 2.7 1.5-4.8 1.5 4.8 2.9-2.7 2.5 1.2c-1.65 1.5-2.45 3.7-2.1 5.8L26.8 28H13.2Z"
                      stroke="#F5B041"
                      strokeWidth="1.25"
                      strokeLinejoin="round"
                      fill="#F5B041"
                      fillOpacity="0.09"
                    />
                    <circle cx="20" cy="6.2" r="1.4" fill="#F5B041" />
                  </svg>
                  <span
                    className="w-8 sm:w-12 h-px"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(245, 176, 65, 0.55) 0%, transparent 100%)',
                    }}
                    aria-hidden="true"
                  />
                </div>
              )}
            </motion.div>

            {/* Live identity display name */}
            {primaryTitle && (
              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.62, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif-editorial text-4xl sm:text-5xl md:text-6xl font-normal tracking-tight text-[#F2F0EB] leading-[1.06] text-balance"
              >
                {primaryTitle}
              </motion.h1>
            )}

            {/* Quiet natural subtitle */}
            {secondaryLine && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="mt-3 font-sans-swiss text-xs sm:text-sm text-white/55 tracking-[0.02em]"
              >
                {secondaryLine}
              </motion.p>
            )}

            {/* Precision 1.5s brushed-gold hairline */}
            <div className="mt-8 w-36 sm:w-48 h-px bg-white/10 overflow-hidden">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ duration: 1.38, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-left"
                style={{
                  background:
                    'linear-gradient(90deg, rgba(245, 176, 65, 0.35) 0%, #F5B041 65%, #FCE6B4 100%)',
                }}
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
