import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ProjectLayoutRenderer } from '../components/ProjectLayoutRenderer';
import { EditorialImage } from '../components/EditorialImage';
import {
  EmergenceLightbox,
  type EmergenceLightboxSlide,
} from '../components/emergence/EmergenceLightbox';
import { isVideoMedia } from '../services/driveService';
import {
  EMPTY_SITE_SETTINGS,
  fetchPublicPortfolio,
  getCachedPublicPortfolio,
  type PublicPortfolioBundle,
} from '../services/portfolioService';
import { applyNoIndexSeo, applyProjectSeo } from '../lib/seo';
import type { Project } from '../types/portfolio';

export const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const initialCache = getCachedPublicPortfolio();
  const [bundle, setBundle] = useState<PublicPortfolioBundle | null>(initialCache);
  const [loaded, setLoaded] = useState<boolean>(Boolean(initialCache));
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    let mounted = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setBundle(data);
        setLoaded(true);
      })
      .catch(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, [slug]);

  const projects = bundle?.projects || [];
  const categories = bundle?.categories || [];
  const media = bundle?.media || [];
  const settings = bundle?.siteSettings || EMPTY_SITE_SETTINGS;

  const projectIndex = useMemo(
    () => projects.findIndex((p) => p.slug === slug),
    [projects, slug]
  );

  const project: Project | undefined =
    projectIndex >= 0 ? projects[projectIndex] : undefined;

  const categoryLookup = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const lightboxSlides: EmergenceLightboxSlide[] = useMemo(() => {
    if (!project) return [];
    const slides: EmergenceLightboxSlide[] = [];
    const seen = new Set<string>();

    const add = (url?: string, alt?: string, caption?: string, mimeType?: string) => {
      if (!url || seen.has(url) || isVideoMedia(mimeType, url)) return;
      seen.add(url);
      slides.push({
        url,
        alt: alt || project.title,
        caption: caption || alt || project.title,
      });
    };

    if (project.layout && project.layout.length > 0) {
      for (const block of project.layout) {
        for (const item of block.images) {
          add(item.url, item.alt, item.caption, item.mimeType);
        }
      }
    }
    const coverAsset = media.find(m => m.id === project.coverMediaId);
    add(project.coverImageUrl || coverAsset?.originalUrl, project.title, project.subtitle, coverAsset?.mimeType);
    if (project.media && project.media.length > 0) {
      for (const ref of project.media) {
        add(ref.originalUrl, ref.alt, ref.alt, ref.mimeType);
      }
    }
    return slides;
  }, [project, media]);

  const openLightboxByUrl = (url: string) => {
    const idx = lightboxSlides.findIndex((s) => s.url === url);
    if (idx >= 0) {
      setLightboxIndex(idx);
    }
  };

  useEffect(() => {
    if (!loaded) return;
    if (project) {
      const catNames = project.categoryIds
        .map((id) => categoryLookup.get(id))
        .filter((name): name is string => Boolean(name));
      applyProjectSeo(project, settings, catNames);
    } else {
      const brand = settings.studioName || settings.designerName;
      applyNoIndexSeo(brand ? `Not Found, ${brand}` : 'Not Found', settings);
    }
  }, [loaded, project, settings, categoryLookup]);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#E4E4E4]">
        <div className="w-6 h-6 border border-[#121212]/20 border-t-[#121212] rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="emergence-root min-h-screen flex flex-col bg-[#E4E4E4] text-[#121212] font-emergence">
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="text-center max-w-md space-y-5">
            <p className="text-xs tracking-[0.26em] text-[#6E6E6E]">404</p>
            <h1 className="text-4xl sm:text-5xl font-extralight tracking-[0.04em] text-[#121212]">
              Project not found
            </h1>
            <p className="text-sm font-light text-[#4F4F4F]">
              This project may have been removed or unpublished.
            </p>
            <div className="pt-4">
              <Link
                to="/"
                className="emergence-link inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#121212]"
              >
                <ArrowLeft className="w-3.5 h-3.5 stroke-[1.35]" />
                <span>Return home</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const coverAsset = media.find(m => m.id === project.coverMediaId || m.originalUrl === project.coverImageUrl);
  const coverUrl = project.coverImageUrl || coverAsset?.originalUrl || '';
  const layoutUrls = new Set((project.layout || []).flatMap(block => block.images.map(image => image.url)));
  const extraMedia = (project.media || []).filter(ref => ref.originalUrl && ref.originalUrl !== coverUrl && !layoutUrls.has(ref.originalUrl))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const prevProject =
    projectIndex > 0 ? projects[projectIndex - 1] : projects[projects.length - 1];
  const nextProject =
    projectIndex < projects.length - 1 ? projects[projectIndex + 1] : projects[0];

  const relatedProjects = projects
    .filter(
      (p) =>
        p.id !== project.id &&
        p.categoryIds.some((cid) => project.categoryIds.includes(cid))
    )
    .slice(0, 2);

  const fallbackRelated =
    relatedProjects.length > 0
      ? relatedProjects
      : projects.filter((p) => p.id !== project.id).slice(0, 2);

  const categoriesText = project.categoryIds
    .map((id) => categoryLookup.get(id))
    .filter(Boolean)
    .join(', ');

  const metaParts = [categoriesText, project.client, project.year].filter(Boolean);
  const brandName = (
    settings.logoText ||
    settings.studioName ||
    settings.designerName ||
    ''
  ).trim();

  return (
    <div className="emergence-root min-h-screen flex flex-col bg-[#E4E4E4] text-[#121212] font-emergence">
      {/* Quiet 3-zone top bar */}
      <header className="sticky top-0 z-30 h-16 px-5 sm:px-10 md:px-14 flex items-center justify-between bg-[#E4E4E4]/94 backdrop-blur-sm border-b border-[#121212]/12">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="emergence-link inline-flex items-center gap-2 text-xs tracking-[0.2em] uppercase text-[#121212] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[1.35]" />
          <span>Back</span>
        </button>

        {brandName && (
          <Link
            to="/"
            className="hidden sm:inline text-xs tracking-[0.24em] uppercase text-[#4F4F4F] hover:text-[#121212] transition-colors"
          >
            {brandName}
          </Link>
        )}

        <span className="text-xs tracking-[0.18em] tabular-nums text-[#6E6E6E]">
          {projectIndex + 1} / {projects.length}
        </span>
      </header>

      <main className="flex-1">
        {/* Monograph Header */}
        <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-16 sm:pt-24 pb-14 border-b border-[#121212]/12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {metaParts.length > 0 && (
              <p className="text-xs sm:text-sm font-light tracking-[0.14em] uppercase text-[#4F4F4F]">
                {metaParts.join(' · ')}
              </p>
            )}

            <h1 className="text-4xl sm:text-6xl md:text-[68px] font-extralight tracking-[0.02em] text-[#121212] text-balance leading-[1.06] max-w-4xl">
              {project.title}
            </h1>

            {(project.subtitle || project.description || project.brief || project.services?.length) && (
              <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
                <div className="md:col-span-8 space-y-4">
                  {project.subtitle && (
                    <p className="text-lg sm:text-xl font-light text-[#1F1F1F] leading-relaxed">
                      {project.subtitle}
                    </p>
                  )}
                  {project.description && (
                    <p className="text-sm sm:text-base font-light text-[#3A3A3A] leading-[1.85] max-w-2xl">
                      {project.description}
                    </p>
                  )}
                  {project.brief && (
                    <p className="text-sm font-light text-[#4F4F4F] leading-[1.85] max-w-2xl">
                      {project.brief}
                    </p>
                  )}
                </div>

                {Boolean(project.services?.length) && (
                  <div className="md:col-span-4 md:pl-8 md:border-l md:border-[#121212]/12 space-y-2">
                    <span className="block text-[11px] tracking-[0.22em] uppercase text-[#6E6E6E]">
                      Scope
                    </span>
                    <p className="text-sm font-light text-[#2B2B2B] leading-relaxed">
                      {project.services.join(', ')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </section>

        {/* Cover and media selected in the dashboard */}
        {coverUrl && !layoutUrls.has(coverUrl) && (
          <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 py-14 sm:py-20">
            <div className="bg-[#F4F4F4] p-3 sm:p-5">
              <EditorialImage
                src={coverUrl} alt={project.title} mimeType={coverAsset?.mimeType}
                driveFileId={coverAsset?.driveFileId} aspectRatio={project.coverAspectRatio || '16:9'}
                cropSettings={coverAsset?.cropSettings} focalPoint={coverAsset?.focalPoint}
                preferredWidth={1400} variant="emergence" videoInteractive
                onExpand={() => openLightboxByUrl(coverUrl)}
              />
            </div>
          </div>
        )}
        {project.layout?.length > 0 && (
          <ProjectLayoutRenderer blocks={project.layout} variant="emergence" onOpenImage={openLightboxByUrl} />
        )}
        {extraMedia.length > 0 && <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 py-12 space-y-12">
          {extraMedia.map(ref => <EditorialImage key={ref.id} src={ref.originalUrl}
            alt={ref.alt || project.title} mimeType={ref.mimeType} driveFileId={ref.driveFileId}
            aspectRatio={ref.cropSettings?.aspectRatio || 'original'} cropSettings={ref.cropSettings}
            focalPoint={ref.focalPoint} caption={ref.alt} variant="emergence" preferredWidth={1400}
            onExpand={() => openLightboxByUrl(ref.originalUrl)} />)}
        </div>}

        {/* Minimal Prev / Next Links */}
        {projects.length > 1 && (
          <nav
            aria-label="Project Navigation"
            className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 border-t border-[#121212]/12 py-12 grid grid-cols-1 sm:grid-cols-2 gap-8"
          >
            {prevProject && (
              <Link
                to={`/work/${prevProject.slug}`}
                className="group flex flex-col items-start gap-1.5"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#6E6E6E]">
                  <ArrowLeft className="w-3.5 h-3.5 stroke-[1.35]" />
                  <span>Previous</span>
                </span>
                <span className="text-2xl sm:text-3xl font-light text-[#121212] group-hover:opacity-55 transition-opacity">
                  {prevProject.title}
                </span>
              </Link>
            )}

            {nextProject && (
              <Link
                to={`/work/${nextProject.slug}`}
                className="group flex flex-col items-start sm:items-end sm:text-right gap-1.5"
              >
                <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#6E6E6E]">
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
                </span>
                <span className="text-2xl sm:text-3xl font-light text-[#121212] group-hover:opacity-55 transition-opacity">
                  {nextProject.title}
                </span>
              </Link>
            )}
          </nav>
        )}

        {/* Related Works */}
        {fallbackRelated.length > 0 && (
          <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 border-t border-[#121212]/12 py-16 sm:py-24">
            <p className="text-[11px] tracking-[0.26em] uppercase text-[#6E6E6E] mb-10">
              More work
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {fallbackRelated.map((rel) => {
                const relAsset = rel.coverMediaId
                  ? media.find((m) => m.id === rel.coverMediaId)
                  : undefined;
                return (
                  <Link
                    key={rel.id}
                    to={`/work/${rel.slug}`}
                    className="group block space-y-4"
                  >
                    <div className="bg-[#F4F4F4] p-2.5 sm:p-4 transition-colors group-hover:bg-[#FFFFFF]">
                      <div className="overflow-hidden bg-[#DCDCDC]">
                        <EditorialImage
                          src={rel.coverImageUrl || rel.media[0]?.originalUrl || ''}
                          alt={rel.title}
                          mimeType={relAsset?.mimeType || rel.media[0]?.mimeType}
                          driveFileId={relAsset?.driveFileId || rel.media[0]?.driveFileId}
                          aspectRatio="16:9"
                          preferredWidth={720}
                          variant="emergence"
                          className="group-hover:scale-[1.02]"
                          videoInteractive={false}
                        />
                      </div>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 border-b border-[#121212]/12 pb-2">
                      <h3 className="text-xl font-light text-[#121212] group-hover:opacity-55 transition-opacity">
                        {rel.title}
                      </h3>
                      {rel.year && (
                        <span className="text-xs tabular-nums text-[#6E6E6E]">
                          {rel.year}
                        </span>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <EmergenceLightbox
        slides={lightboxSlides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
};
