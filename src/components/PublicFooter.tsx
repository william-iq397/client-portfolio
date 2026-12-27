import React from 'react';
import { Link } from 'react-router-dom';
import type { SiteSettings } from '../types/portfolio';

interface PublicFooterProps {
  settings: SiteSettings;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ settings }) => {
  const year = new Date().getFullYear();
  const metaLine = [settings.location, settings.footerNote].filter(Boolean).join(' — ');
  const copyrightName = settings.designerName || settings.studioName;

  return (
    <footer className="border-t border-[#162336]/14 bg-[#ECE2D0] text-[#162336]">
      <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-10 md:py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        {(settings.studioName || metaLine) && (
          <div className="space-y-1">
            {settings.studioName && (
              <p className="font-ink-script text-2xl md:text-3xl leading-none text-[#162336]">
                {settings.studioName}
              </p>
            )}
            {metaLine && <p className="text-xs text-[#5C4E3E]">{metaLine}</p>}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#5C4E3E]">
          {settings.email && (
            <a
              href={`mailto:${settings.email}`}
              className="hover:text-[#162336] transition-colors whitespace-nowrap"
            >
              {settings.email}
            </a>
          )}
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#162336] transition-colors whitespace-nowrap"
            >
              Instagram
            </a>
          )}
          {settings.behanceUrl && (
            <a
              href={settings.behanceUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#162336] transition-colors whitespace-nowrap"
            >
              Behance
            </a>
          )}
          {settings.linkedinUrl && (
            <a
              href={settings.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#162336] transition-colors whitespace-nowrap"
            >
              LinkedIn
            </a>
          )}
          <span className="text-[#162336]/20" aria-hidden="true">
            |
          </span>
          <Link
            to="/admin"
            className="text-[#5C4E3E] hover:text-[#7E2A2B] transition-colors whitespace-nowrap"
          >
            Dashboard
          </Link>
        </div>

        {copyrightName && (
          <p className="font-mono-tabular text-[11px] text-[#6C6255]">
            © {year} {copyrightName}
          </p>
        )}
      </div>
    </footer>
  );
};

