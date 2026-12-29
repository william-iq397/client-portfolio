import { isVideoMedia } from '../../services/driveService';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { EMPTY_SITE_SETTINGS, EMPTY_HOMEPAGE_CONTENT, EMPTY_ABOUT_CONTENT, fetchPublicPortfolio, getCachedPublicPortfolio, type PublicPortfolioBundle } from '../../services/portfolioService';
import { applySiteSeo } from '../../lib/seo';
import type { Project } from '../../types/portfolio';

const empty: PublicPortfolioBundle = {
  siteSettings: EMPTY_SITE_SETTINGS, homepageContent: EMPTY_HOMEPAGE_CONTENT,
  aboutContent: EMPTY_ABOUT_CONTENT, categories: [], projects: [], media: [], isFromFirestore: false,
};
const PortfolioContext = createContext<PublicPortfolioBundle>(empty);
export const usePortfolio = () => useContext(PortfolioContext);

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(() => getCachedPublicPortfolio() || empty);
  useEffect(() => {
    let active = true;
    let pending = false;
    const refresh = () => {
      if (pending) return;
      pending = true;
      fetchPublicPortfolio().then(bundle => {
        if (active) {
          setData(bundle);
          applySiteSeo(bundle.siteSettings, bundle.homepageContent, bundle.aboutContent);
        }
      }).catch(() => { /* Preserve cached content when Firestore is unavailable. */ })
        .finally(() => { pending = false; });
    };
    refresh();
    const timer = window.setInterval(refresh, 300000);
    window.addEventListener('focus', refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return <PortfolioContext.Provider value={data}>{children}</PortfolioContext.Provider>;
}

export function projectCover(project: Project, data: PublicPortfolioBundle): string {
  return project.coverImageUrl || data.media.find(m => m.id === project.coverMediaId)?.originalUrl ||
    project.media?.[0]?.originalUrl || '';
}

export function ProjectCover({ project, data, className = '' }: { project: Project; data: PublicPortfolioBundle; className?: string }) {
  const url = projectCover(project, data);
  if (!url) return null;
  const asset = data.media.find(m => m.id === project.coverMediaId || m.originalUrl === url);
  const ref = project.media?.find(m => m.originalUrl === url);
  const mime = asset?.mimeType || ref?.mimeType;
  const focal = asset?.focalPoint || ref?.focalPoint;
  const crop = asset?.cropSettings || ref?.cropSettings;
  const style = {
    objectFit: crop?.objectFit || 'cover',
    objectPosition: focal ? `${focal.x}% ${focal.y}%` : '50% 50%',
  } as const;
  return isVideoMedia(mime, url)
    ? <video src={url} className={className} style={style} muted playsInline preload="metadata" aria-label={project.title} />
    : <img src={url} alt="" loading="lazy" className={className} style={style} />;
}
