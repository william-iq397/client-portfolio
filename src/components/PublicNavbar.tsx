import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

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

  const items = visibleSections
    ? NAV_ITEMS.filter((item) => visibleSections.includes(item.id))
    : NAV_ITEMS;

  const showContactCta = !visibleSections || visibleSections.includes('contact');

  const handleNavClick = (sectionId: string) => {
    setMobileOpen(false);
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
    <header className="sticky top-0 z-40 bg-[#F5F3EE]/95 backdrop-blur-sm border-b border-[#171717]/10">
      <div className="max-w-[1380px] mx-auto px-6 md:px-12 h-16 flex items-center justify-between gap-8">
        {/* Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNavClick('hero')}
          className="font-serif-editorial text-xl md:text-2xl font-medium tracking-tight text-[#171717] hover:text-[#6B272B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {logoText}
        </button>

        {/* Nav Links (only for sections populated from dashboard) */}
        {items.length > 0 && (
          <nav className="hidden md:flex items-center gap-8" aria-label="Primary Navigation">
            {items.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`relative text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 ${
                    isActive
                      ? 'text-[#6B272B]'
                      : 'text-[#6E6C66] hover:text-[#171717]'
                  }`}
                >
                  {item.label}
                  <span
                    className={`absolute left-0 right-0 bottom-0 h-[1px] bg-[#6B272B] transition-transform duration-200 origin-left ${
                      isActive ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </button>
              );
            })}
          </nav>
        )}

        {/* Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          {showContactCta && (
            <button
              type="button"
              onClick={() => handleNavClick('contact')}
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-medium tracking-wide bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Get in Touch
            </button>
          )}

          {items.length > 0 && (
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden p-2 text-[#171717] hover:text-[#6B272B] transition-colors cursor-pointer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && items.length > 0 && (
        <div className="md:hidden border-t border-[#171717]/10 bg-[#F5F3EE] px-6 py-5 space-y-1">
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#171717] hover:text-[#6B272B] border-b border-[#171717]/8 cursor-pointer"
            >
              {item.label}
            </button>
          ))}
          {showContactCta && (
            <div className="pt-3">
              <button
                type="button"
                onClick={() => handleNavClick('contact')}
                className="w-full py-2.5 text-xs font-medium tracking-wide bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
              >
                Get in Touch
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
