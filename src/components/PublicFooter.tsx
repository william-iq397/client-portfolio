import React from 'react';
import { Link } from 'react-router-dom';
import type { SiteSettings } from '../types/portfolio';

interface PublicFooterProps {
  settings: SiteSettings;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ settings }) => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#171717]/12 bg-[#F5F3EE] text-[#171717]">
      <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-10 md:py-14 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="font-serif-editorial text-lg font-medium">{settings.studioName}</p>
          <p className="text-xs text-[#6E6C66]">
            {[settings.location || 'Copenhagen · London · New York', settings.footerNote]
              .filter(Boolean)
              .join(' — ')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs text-[#6E6C66]">
          {settings.email && (
            <a
              href={`mailto:${settings.email}`}
              className="hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              {settings.email}
            </a>
          )}
          {settings.instagramUrl && (
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              Instagram
            </a>
          )}
          {settings.behanceUrl && (
            <a
              href={settings.behanceUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              Behance
            </a>
          )}
          {settings.linkedinUrl && (
            <a
              href={settings.linkedinUrl}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#171717] transition-colors whitespace-nowrap"
            >
              LinkedIn
            </a>
          )}
          <span className="text-[#171717]/20" aria-hidden="true">
            |
          </span>
          <Link
            to="/admin"
            className="text-[#6E6C66] hover:text-[#6B272B] transition-colors whitespace-nowrap"
          >
            Studio CMS
          </Link>
        </div>

        <p className="font-mono-tabular text-[11px] text-[#92908A]">
          © {year} {settings.designerName}
        </p>
      </div>
    </footer>
  );
};
