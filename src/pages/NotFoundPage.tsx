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
    applyNoIndexSeo('Page Not Found');
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setSettings(data.siteSettings);
        const brand = data.siteSettings.studioName || data.siteSettings.designerName;
        applyNoIndexSeo(brand ? `Not Found, ${brand}` : 'Page Not Found', data.siteSettings);
      })
      .catch(() => {
        // Keep fallback SEO
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="emergence-root min-h-screen flex flex-col bg-[#E4E4E4] text-[#121212] font-emergence">
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="max-w-md w-full text-center space-y-5">
          <p className="text-xs tracking-[0.28em] text-[#6E6E6E]">404</p>
          <h1 className="text-5xl sm:text-6xl font-extralight tracking-[0.06em] text-[#121212]">
            Not found
          </h1>
          <p className="text-sm font-light text-[#4F4F4F] leading-relaxed">
            This page does not exist or may have been moved.
          </p>
          <div className="pt-4">
            <Link
              to="/"
              className="emergence-link inline-flex items-center gap-2 text-xs tracking-[0.22em] uppercase text-[#121212]"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[1.35]" />
              <span>Return home</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
