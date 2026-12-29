import { usePortfolio } from './PortfolioContext';
import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { EMERGENCE_PAGES } from './emergenceData';
import {
  DarkOrbArtifact,
  FacetedStarArtifact,
  ObsidianLensArtifact,
  SpikyStarArtifact,
} from './emergenceArtifacts';

/**
 * Pure black (#000000) Emergence footer matching the video (0:43, 1:14).
 */
export const EmergenceFooter: React.FC<{ shopMode?: boolean }> = ({ shopMode = false }) => {
  const { siteSettings: settings, homepageContent: home } = usePortfolio();
  const brand = settings.logoText || settings.studioName || settings.designerName || 'Home';
  const socials = [
    ['Instagram', settings.instagramUrl], ['Behance', settings.behanceUrl],
    ['LinkedIn', settings.linkedinUrl],
    ['WhatsApp', settings.whatsapp ? 'https://wa.me/' + settings.whatsapp.replace(/\D/g, '') : ''],
  ];
  return <footer className="relative z-30 w-full bg-[#000000] text-[#F4F4F4] font-emergence py-16 sm:py-24 px-6 sm:px-10 md:px-14">
    <div className={shopMode ? 'max-w-[1160px] mx-auto space-y-6 text-center' : 'max-w-sm space-y-6'}>
      {settings.logoImageUrl && <img src={settings.logoImageUrl} alt="" className="w-16 h-16 object-contain" />}
      <p className="text-2xl sm:text-3xl font-light tracking-[0.22em] uppercase text-white">{brand}</p>
      {home.contactHeading && <h2 className="text-xl font-light">{home.contactHeading}</h2>}
      {home.contactSubcopy && <p className="text-sm font-light leading-[1.8] text-[#D8D8D8]">{home.contactSubcopy}</p>}
      {home.contactAvailability && <p className="text-sm">{home.contactAvailability}</p>}
      {settings.email && <p><a className="emergence-link text-sm" href={'mailto:' + settings.email}>{settings.email}</a></p>}
      {settings.phone && <p><a className="emergence-link text-sm" href={'tel:' + settings.phone}>{settings.phone}</a></p>}
      {settings.location && <p className="text-sm">{settings.location}</p>}
      <div className="flex flex-wrap gap-4 text-sm">
        {socials.map(([label, url]) => url ? <a key={label} href={url} target="_blank" rel="noopener noreferrer" className="emergence-link">{label}</a> : null)}
      </div>
      {settings.footerNote && <p className="text-xs text-[#D8D8D8]">{settings.footerNote}</p>}
    </div>
  </footer>;
};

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
  { label: 'story', path: '/story', render: () => <SpikyStarArtifact className="w-14 h-14" /> },
  { label: 'projects', path: '/projects', render: () => <ObsidianLensArtifact className="w-11 h-14" /> },
  { label: 'contact', path: '/contact', render: () => <FacetedStarArtifact className="w-14 h-14" /> },
  { label: 'about', path: '/about', render: () => <DarkOrbArtifact className="w-14 h-14" /> },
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
