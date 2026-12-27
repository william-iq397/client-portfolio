import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import { playNibScratch } from '../lib/atelierAudio';

interface PublicNavbarProps {
  logoText: string;
  activeSection?: string;
  visibleSections?: string[];
}

const NAV_ITEMS = [
  { id: 'featured', label: 'Featured' },
  { id: 'work', label: 'Work' },
  { id: 'about', label: 'About' },
  { id: 'services', label: 'Services' },
  { id: 'contact', label: 'Contact' },
];

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  logoText,
  activeSection = 'hero',
  visibleSections,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollYProgress } = useScroll();
  const inkProgress = useSpring(scrollYProgress, { stiffness: 180, damping: 32, restDelta: 0.001 });

  const items = visibleSections
    ? NAV_ITEMS.filter((item) => visibleSections.includes(item.id))
    : NAV_ITEMS;

  const showContactCta = !visibleSections || visibleSections.includes('contact');

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
    playNibScratch();
    if (location.pathname !== '/') {
      navigate(`/#${sectionId}`);
      setTimeout(() => {
        const el = document.getElementById(sectionId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return;
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F3EBDD]/90 backdrop-blur-md border-b border-[#162336]/12">
      <div className="max-w-[1380px] mx-auto px-6 md:px-12 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('hero')}
          className="font-ink-script text-3xl md:text-[2.1rem] leading-none text-[#162336] hover:text-[#243854] transition-colors whitespace-nowrap shrink-0 cursor-pointer pt-1"
        >
          {logoText}
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        {items.length > 0 && (
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
            {items.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1.5 ${
                    isActive
                      ? 'text-[#162336]'
                      : 'text-[#6C6255] hover:text-[#162336]'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <motion.span
                      layoutId="atelier-nav-ink-underline"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#162336]"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}

        {/* Zone 3: Single primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {showContactCta && (
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hidden md:inline-flex items-center px-5 py-2 text-xs font-medium tracking-wide bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get in Touch
            </button>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 text-[#162336] hover:text-[#243854] transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Live fountain-ink scroll progress hairline */}
      <motion.div
        style={{ scaleX: inkProgress }}
        className="h-[2px] bg-gradient-to-r from-[#162336] via-[#243854] to-[#A98340] origin-left"
        aria-hidden="true"
      />

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && items.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden border-t border-[#162336]/12 bg-[#F3EBDD] px-6 py-5 space-y-1 shadow-lg"
          >
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className="block w-full text-left py-2.5 text-sm font-medium text-[#162336] hover:text-[#7E2A2B] border-b border-[#162336]/10 cursor-pointer"
              >
                {item.label}
              </button>
            ))}
            {showContactCta && (
              <div className="pt-3">
                <button
                  type="button"
                  onClick={() => handleNavClick('contact')}
                  className="w-full py-2.5 text-xs font-medium tracking-wide bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors cursor-pointer"
                >
                  Get in Touch
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

