import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { EMPTY_SITE_SETTINGS, fetchPublicPortfolio } from '../services/portfolioService';
import { applyNoIndexSeo } from '../lib/seo';
import type { SiteSettings } from '../types/portfolio';

export const NotFoundPage: React.FC = () => {
  const [, setSettings] = useState<SiteSettings>(EMPTY_SITE_SETTINGS);

  useEffect(() => {
    let mounted = true;
    applyNoIndexSeo('404 — Not Found');
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setSettings(data.siteSettings);
        const brand = data.siteSettings.studioName || data.siteSettings.designerName;
        applyNoIndexSeo(brand ? `404 — ${brand}` : '404 — Not Found', data.siteSettings);
      })
      .catch(() => {
        // Keep fallback SEO
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#111111]">
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="max-w-md w-full text-center space-y-5">
          <p className="font-mono-tabular text-[10px] tracking-[0.28em] uppercase text-[#111111]/45">
            404
          </p>
          <h1 className="font-serif-editorial text-5xl sm:text-6xl font-light text-[#111111]">
            Off the Board
          </h1>
          <p className="text-sm text-[#111111]/55 leading-relaxed">
            This square does not exist.
          </p>
          <div className="pt-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#111111] border-b border-[#111111] pb-1 hover:opacity-55 transition-opacity"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Board</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
