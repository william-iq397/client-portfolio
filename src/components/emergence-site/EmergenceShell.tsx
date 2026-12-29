import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Instagram, Menu, X } from 'lucide-react';
import { EMERGENCE_PAGES } from './emergenceData';
import {
  DarkOrbArtifact,
  EmStampBadge,
  FacetedStarArtifact,
  ObsidianLensArtifact,
  SpikyStarArtifact,
} from './emergenceArtifacts';

/**
 * Pure black (#000000) Emergence footer matching the video (0:43, 1:14).
 */
export const EmergenceFooter: React.FC<{ shopMode?: boolean }> = ({ shopMode = false }) => (
  <footer className="relative z-30 w-full bg-[#000000] text-[#F4F4F4] font-emergence py-16 sm:py-24 px-6 sm:px-10 md:px-14">
    <div className="max-w-[1160px] mx-auto space-y-10">
      {shopMode ? (
        <div className="flex flex-col sm:flex-row items-center justify-center gap-14 sm:gap-24 py-6">
          <div className="flex flex-col items-center gap-3">
            <EmStampBadge variant="bowl" className="w-20 h-20" />
            <span className="text-xs font-light tracking-[0.18em] text-[#E4E4E4]">xoromat</span>
            <a
              href="https://www.instagram.com/xoromat/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="xoromat Instagram"
              className="text-[#E4E4E4]/80 hover:text-white transition-colors"
            >
              <Instagram className="w-4 h-4 stroke-[1.4]" />
            </a>
          </div>
          <div className="flex flex-col items-center gap-3">
            <EmStampBadge variant="berq" className="w-20 h-20" />
            <span className="text-xs font-light tracking-[0.18em] text-[#E4E4E4]">BERQ studio</span>
            <a
              href="https://www.instagram.com/berq_studio/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="berq_studio Instagram"
              className="text-[#E4E4E4]/80 hover:text-white transition-colors"
            >
              <Instagram className="w-4 h-4 stroke-[1.4]" />
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-6 max-w-sm">
          <p className="text-2xl sm:text-3xl font-light tracking-[0.22em] uppercase text-[#FFFFFF]">
            EMERGENCE
          </p>
          <p className="text-sm font-light leading-[1.8] text-[#D8D8D8]">
            If you need to contact us, you can write here.
          </p>
          <p>
            <a
              href="mailto:emergenceeproject@gmail.com"
              className="emergence-link text-sm font-light tracking-[0.04em] text-[#FFFFFF]"
            >
              emergenceeproject@gmail.com
            </a>
          </p>

          <div className="pt-4 space-y-3">
            <EmStampBadge variant="bowl" className="w-20 h-20" />
            <div className="space-y-1 text-xs font-light text-[#E4E4E4]">
              <p className="tracking-[0.1em]">xoromat</p>
              <p>
                <a
                  href="mailto:xoromlidaf@gmail.com"
                  className="emergence-link text-[#D4D4D4] hover:text-white"
                >
                  xoromlidaf@gmail.com
                </a>
              </p>
              <a
                href="https://www.instagram.com/xoromat/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="inline-flex pt-2 text-[#E4E4E4] hover:opacity-65 transition-opacity"
              >
                <Instagram className="w-5 h-5 stroke-[1.4]" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  </footer>
);

interface EmergencePageShellProps {
  pageNum: number;
  direction?: number;
  showHeader?: boolean;
  showFooter?: boolean;
  shopFooter?: boolean;
  onStepPage: (path: string) => void;
  children: React.ReactNode;
}

const ARTIFACT_MENU = [
  { label: 'story', path: '/story', render: () => <SpikyStarArtifact className="w-10 h-10" /> },
  { label: 'projects', path: '/projects', render: () => <ObsidianLensArtifact className="w-8 h-10" /> },
  { label: 'shop', path: '/shop', render: () => <FacetedStarArtifact className="w-10 h-10" /> },
  { label: 'about', path: '/about', render: () => <DarkOrbArtifact className="w-10 h-10" /> },
];

/**
 * Shared minimal Emergence shell featuring ONLY the authentic floating top-left
 * 3-bar hamburger trigger (`≡`) seen throughout the video (0:38, 0:55, 1:21).
 */
export const EmergencePageShell: React.FC<EmergencePageShellProps> = ({
  pageNum,
  showHeader = true,
  showFooter = true,
  shopFooter = false,
  onStepPage,
  children,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navigate = (path: string) => {
    setMenuOpen(false);
    onStepPage(path);
  };

  return (
    <div className="emergence-root min-h-screen w-full bg-[#E4E4E4] text-[#121212] font-emergence flex flex-col">
      {showHeader && (
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="fixed top-5 left-5 sm:top-7 sm:left-7 z-40 w-10 h-10 flex items-center justify-center text-[#EBEBEB] mix-blend-difference hover:opacity-60 transition-opacity cursor-pointer"
        >
          <Menu className="w-6 h-6 stroke-[1.6]" />
        </button>
      )}

      {/* Full-screen minimal #E4E4E4 artifact navigation overlay */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="em-hamburger-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-[105] bg-[#E4E4E4] text-[#121212] flex flex-col items-center justify-center p-6"
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation"
          >
            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              aria-label="Close menu"
              className="fixed top-5 left-5 sm:top-7 sm:left-7 w-10 h-10 flex items-center justify-center text-[#121212] hover:opacity-55 cursor-pointer"
            >
              <X className="w-6 h-6 stroke-[1.4]" />
            </button>

            <div className="flex flex-col items-center gap-7">
              {ARTIFACT_MENU.map((item) => {
                const active = EMERGENCE_PAGES.find((p) => p.pageNum === pageNum)?.path === item.path;
                return (
                  <button
                    key={item.path}
                    type="button"
                    onClick={() => navigate(item.path)}
                    className={`group flex flex-col items-center gap-1.5 cursor-pointer transition-opacity ${
                      active ? 'opacity-100' : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <span className="transition-transform duration-300 group-hover:scale-110">
                      {item.render()}
                    </span>
                    <span className="text-sm font-light tracking-[0.18em] lowercase">
                      {item.label}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => navigate('/')}
                className="pt-4 emergence-link text-xs font-light tracking-[0.26em] uppercase text-[#4F4F4F] hover:text-[#121212] cursor-pointer"
              >
                home
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex-1">{children}</div>

      {showFooter && <EmergenceFooter shopMode={shopFooter} />}
    </div>
  );
};
