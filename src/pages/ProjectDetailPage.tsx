import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ProjectLayoutRenderer } from '../components/ProjectLayoutRenderer';
import { EditorialImage } from '../components/EditorialImage';
import {
  DarkImageLightbox,
  type DarkLightboxSlide,
} from '../components/DarkImageLightbox';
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

  const lightboxSlides: DarkLightboxSlide[] = useMemo(() => {
    if (!project) return [];
    const slides: DarkLightboxSlide[] = [];
    if (project.layout && project.layout.length > 0) {
      for (const block of project.layout) {
        for (const item of block.images) {
          if (item.url && !isVideoMedia(item.mimeType, item.url)) {
            slides.push({
              url: item.url,
              alt: item.alt || project.title,
              caption: item.caption || item.alt || project.title,
            });
          }
        }
      }
    } else if (project.coverImageUrl) {
      const coverAsset = project.coverMediaId
        ? media.find((m) => m.id === project.coverMediaId)
        : undefined;
      if (!isVideoMedia(coverAsset?.mimeType, project.coverImageUrl)) {
        slides.push({
          url: project.coverImageUrl,
          alt: project.title,
          caption: project.subtitle || project.title,
        });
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
      applyNoIndexSeo(brand ? `Not Found — ${brand}` : '404', settings);
    }
  }, [loaded, project, settings, categoryLookup]);

  if (!loaded) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F5F2]">
        <div className="w-6 h-6 border-2 border-[#111111]/15 border-t-[#111111] rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#111111]">
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="text-center max-w-md space-y-5">
            <p className="font-mono-tabular text-[10px] tracking-[0.26em] uppercase text-[#111111]/45">
              404
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-light text-[#111111]">
              Project not found
            </h1>
            <p className="text-sm text-[#111111]/55">
              This project may have been removed or unpublished.
            </p>
            <div className="pt-4">
              <Link
                to="/"
                className="inline-flex items-center gap-2 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#111111] border-b border-[#111111] pb-1 hover:opacity-55 transition-opacity"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Return</span>
              </Link>
            </div>
          </div>
        </main>
      </div>
    );
  }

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
    .join(' · ');

  const metaParts = [categoriesText, project.year, project.client].filter(Boolean);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F5F2] text-[#111111]">
      {/* Minimal unbordered floating back arrow */}
      <button
        type="button"
        onClick={() => navigate('/')}
        aria-label="Return to board"
        className="fixed top-6 left-6 sm:top-9 sm:left-10 z-30 w-10 h-10 flex items-center justify-center text-[#111111]/65 hover:text-[#111111] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-5 h-5 stroke-[1.35]" />
      </button>

      <main className="flex-1">
        {/* Quiet Classic Header */}
        <section className="max-w-[1160px] mx-auto px-6 sm:px-10 md:px-14 pt-24 sm:pt-32 pb-14 border-b border-[#111111]/12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-6"
          >
            {metaParts.length > 0 && (
              <p className="font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-[#111111]/45">
                {metaParts.join(' · ')}
              </p>
            )}

            <h1 className="font-serif-editorial text-4xl sm:text-6xl md:text-7xl font-light tracking-tight text-[#111111] text-balance leading-[1.04] max-w-4xl">
              {project.title}
            </h1>

            {(project.subtitle || project.description || project.brief) && (
              <div className="pt-4 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12">
                <div className="md:col-span-7 space-y-4">
                  {project.subtitle && (
                    <p className="text-lg sm:text-xl font-light text-[#111111]/78 leading-relaxed">
                      {project.subtitle}
                    </p>
                  )}
                  {project.description && (
                    <p className="text-sm sm:text-base text-[#111111]/65 leading-[1.8] max-w-2xl">
                      {project.description}
                    </p>
                  )}
                  {project.brief && (
                    <p className="text-sm text-[#111111]/55 leading-[1.8] max-w-2xl">
                      {project.brief}
                    </p>
                  )}
                </div>

                {project.services.length > 0 && (
                  <div className="md:col-span-5 md:pl-8 md:border-l md:border-[#111111]/12 space-y-2">
                    <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#111111]/40">
                      Scope
                    </span>
                    <p className="text-sm text-[#111111]/75 leading-relaxed">
                      {project.services.join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </section>

        {/* Project Media Blocks */}
        {project.layout && project.layout.length > 0 ? (
          <ProjectLayoutRenderer blocks={project.layout} onOpenImage={openLightboxByUrl} />
        ) : project.coverImageUrl ? (
          <div className="max-w-[1160px] mx-auto px-6 sm:px-10 md:px-14 py-14 sm:py-20">
            {(() => {
              const coverAsset = project.coverMediaId
                ? media.find((m) => m.id === project.coverMediaId)
                : undefined;
              return (
                <EditorialImage
                  src={project.coverImageUrl}
                  alt={project.title}
                  mimeType={coverAsset?.mimeType}
                  driveFileId={coverAsset?.driveFileId}
                  aspectRatio={project.coverAspectRatio || '16:9'}
                  preferredWidth={1400}
                  variant="light"
                  videoInteractive
                  onExpand={() => openLightboxByUrl(project.coverImageUrl!)}
                />
              );
            })()}
          </div>
        ) : null}

        {/* Minimal Prev / Next Links */}
        {projects.length > 1 && (
          <nav
            aria-label="Project Navigation"
            className="max-w-[1160px] mx-auto px-6 sm:px-10 md:px-14 border-t border-[#111111]/12 py-12 grid grid-cols-1 sm:grid-cols-2 gap-8"
          >
            {prevProject && (
              <Link
                to={`/work/${prevProject.slug}`}
                className="group flex flex-col items-start gap-1.5"
              >
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#111111]/45">
                  <ArrowLeft className="w-3 h-3" />
                  <span>Previous</span>
                </span>
                <span className="font-serif-editorial text-2xl sm:text-3xl font-light text-[#111111] group-hover:opacity-55 transition-opacity">
                  {prevProject.title}
                </span>
              </Link>
            )}

            {nextProject && (
              <Link
                to={`/work/${nextProject.slug}`}
                className="group flex flex-col items-start sm:items-end sm:text-right gap-1.5"
              >
                <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-[#111111]/45">
                  <span>Next</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
                <span className="font-serif-editorial text-2xl sm:text-3xl font-light text-[#111111] group-hover:opacity-55 transition-opacity">
                  {nextProject.title}
                </span>
              </Link>
            )}
          </nav>
        )}

        {/* Related Works */}
        {fallbackRelated.length > 0 && (
          <section className="max-w-[1160px] mx-auto px-6 sm:px-10 md:px-14 border-t border-[#111111]/12 py-16 sm:py-24">
            <p className="font-mono-tabular text-[10px] uppercase tracking-[0.24em] text-[#111111]/45 mb-10">
              More Work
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
                    className="group block space-y-3"
                  >
                    <div className="overflow-hidden bg-[#EAE8E3]">
                      <EditorialImage
                        src={rel.coverImageUrl || rel.media[0]?.originalUrl || ''}
                        alt={rel.title}
                        mimeType={relAsset?.mimeType || rel.media[0]?.mimeType}
                        driveFileId={relAsset?.driveFileId || rel.media[0]?.driveFileId}
                        aspectRatio="16:9"
                        preferredWidth={720}
                        variant="light"
                        className="group-hover:scale-[1.02]"
                        videoInteractive={false}
                      />
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <h3 className="font-serif-editorial text-2xl font-light text-[#111111] group-hover:opacity-55 transition-opacity">
                        {rel.title}
                      </h3>
                      {rel.year && (
                        <span className="font-mono-tabular text-[10px] text-[#111111]/45">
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

      <DarkImageLightbox
        slides={lightboxSlides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
};
