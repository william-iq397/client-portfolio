import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { EMPTY_SITE_SETTINGS, fetchPublicPortfolio } from '../services/portfolioService';
import { applyNoIndexSeo } from '../lib/seo';
import type { SiteSettings } from '../types/portfolio';

export const NotFoundPage: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(EMPTY_SITE_SETTINGS);

  useEffect(() => {
    let mounted = true;
    applyNoIndexSeo('404 — Page Not Found');
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setSettings(data.siteSettings);
        const brand = data.siteSettings.studioName || data.siteSettings.designerName;
        applyNoIndexSeo(brand ? `404 — ${brand}` : '404 — Page Not Found', data.siteSettings);
      })
      .catch(() => {
        // Keep noindex title fallback
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="atelier-root min-h-screen flex flex-col">
      <PublicNavbar logoText={settings.logoText} visibleSections={[]} />
      <main className="flex-1 flex items-center justify-center px-6 py-24 atelier-drafting-grid">
        <div className="max-w-lg text-center atelier-polaroid p-10 md:p-14 -rotate-[1deg]">
          <p className="font-mono-tabular text-xs tracking-widest text-[#7E2A2B] mb-3">404</p>
          <h1 className="font-serif-editorial italic text-5xl font-medium tracking-tight text-[#162336] mb-4">
            Page Missing
          </h1>
          <p className="text-sm text-[#5C4E3E] leading-relaxed mb-8">
            This sheet could not be found in the studio archive.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 text-xs font-medium bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return Home</span>
          </Link>
        </div>
      </main>
      <PublicFooter settings={settings} />
    </div>
  );
};
