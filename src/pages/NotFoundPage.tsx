import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { DEFAULT_SITE_SETTINGS } from '../data/defaultPortfolioData';
import { fetchPublicPortfolio } from '../services/portfolioService';
import { applyNoIndexSeo } from '../lib/seo';
import type { SiteSettings } from '../types/portfolio';

export const NotFoundPage: React.FC = () => {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let mounted = true;
    applyNoIndexSeo('404 — Page Not Found');
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setSettings(data.siteSettings);
        applyNoIndexSeo(
          `404 — ${data.siteSettings.studioName || data.siteSettings.designerName}`,
          data.siteSettings
        );
      })
      .catch(() => {
        // Keep noindex title fallback
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex flex-col">
      <PublicNavbar logoText={settings.logoText} />
      <main className="flex-1 flex items-center justify-center px-6 py-24">
        <div className="max-w-lg text-center">
          <p className="font-mono-tabular text-xs tracking-widest text-[#6B272B] mb-3">
            404 — ARCHIVE ENTRY MISSING
          </p>
          <h1 className="font-serif-editorial text-5xl font-medium tracking-tight mb-4">
            Page Not Found
          </h1>
          <p className="text-sm text-[#6E6C66] leading-relaxed mb-8">
            The requested portfolio route does not exist or has been relocated.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Portfolio</span>
          </Link>
        </div>
      </main>
      <PublicFooter settings={settings} />
    </div>
  );
};
