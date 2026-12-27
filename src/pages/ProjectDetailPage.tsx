import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { ProjectLayoutRenderer } from '../components/ProjectLayoutRenderer';
import { EditorialImage } from '../components/EditorialImage';
import {
  AtelierFloatingControls,
  InkCursorAtmosphere,
  InkFilterDefs,
  InkReveal,
  InkSectionDivider,
  InkUnderlineFlourish,
} from '../components/atelier/AtelierPrimitives';
import { ImageLightbox, LightboxSlide } from '../components/atelier/ImageLightbox';
import { isVideoMedia } from '../services/driveService';
import {
  EMPTY_SITE_SETTINGS,
  fetchPublicPortfolio,
  getCachedPublicPortfolio,
  PublicPortfolioBundle,
} from '../services/portfolioService';
import { applyNoIndexSeo, applyProjectSeo } from '../lib/seo';
import { playPinTick } from '../lib/atelierAudio';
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

  const lightboxSlides: LightboxSlide[] = useMemo(() => {
    if (!project) return [];
    const slides: LightboxSlide[] = [];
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
      playPinTick();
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
      <div className="atelier-root min-h-screen flex items-center justify-center">
        <div className="w-7 h-7 border-2 border-[#162336]/20 border-t-[#162336] rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="atelier-root min-h-screen flex flex-col">
        <PublicNavbar logoText={settings.logoText} activeSection="work" />
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="text-center max-w-md atelier-polaroid p-10">
            <p className="font-mono-tabular text-xs text-[#7E2A2B] mb-3">404</p>
            <h1 className="font-serif-editorial italic text-4xl font-medium text-[#162336] mb-4">
              Project not found
            </h1>
            <p className="text-sm text-[#5C4E3E] mb-8">
              This project may have been removed or saved as a draft.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </Link>
          </div>
        </main>
        <PublicFooter settings={settings} />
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
    <div className="atelier-root atelier-desk-frame relative min-h-screen flex flex-col">
      <InkFilterDefs />
      <InkCursorAtmosphere />
      <AtelierFloatingControls />

      <div className="relative z-10 flex flex-col flex-1 atelier-paper-border">
        <PublicNavbar logoText={settings.logoText} activeSection="work" />

        <main className="flex-1">
          {/* Header */}
          <header className="pt-10 md:pt-16 pb-12 md:pb-16 atelier-drafting-grid">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <button
                type="button"
                onClick={() => navigate('/#work')}
                className="inline-flex items-center gap-2 text-xs font-medium text-[#5C4E3E] hover:text-[#162336] transition-colors mb-10 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Archive</span>
              </button>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
                <InkReveal className="lg:col-span-7">
                  {metaParts.length > 0 && (
                    <div className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#556B84] mb-4">
                      {metaParts.join(' · ')}
                    </div>
                  )}
                  <h1 className="font-serif-editorial italic text-4xl md:text-6xl font-medium tracking-tight text-[#162336] text-balance">
                    {project.title}
                  </h1>
                  <InkUnderlineFlourish className="mt-3 mb-5" />
                  {project.subtitle && (
                    <p className="text-base md:text-lg text-[#3E4856] max-w-xl leading-relaxed">
                      {project.subtitle}
                    </p>
                  )}
                </InkReveal>

                <InkReveal delay={0.1} className="lg:col-span-5 space-y-6 pt-2">
                  {project.description && (
                    <div>
                      <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#556B84] mb-2">
                        Overview
                      </p>
                      <p className="text-sm text-[#162336]/90 leading-relaxed">
                        {project.description}
                      </p>
                    </div>
                  )}

                  {project.brief && (
                    <div>
                      <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#556B84] mb-2">
                        Brief
                      </p>
                      <p className="text-sm text-[#4B5360] leading-relaxed">{project.brief}</p>
                    </div>
                  )}

                  {(project.client || project.services.length > 0) && (
                    <div className="pt-4 border-t border-[#162336]/14 grid grid-cols-2 gap-6 text-xs">
                      {project.client && (
                        <div>
                          <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6255] mb-1">
                            Client
                          </span>
                          <span className="font-medium text-[#162336]">{project.client}</span>
                        </div>
                      )}
                      {project.services.length > 0 && (
                        <div>
                          <span className="block font-mono-tabular text-[10px] uppercase tracking-wider text-[#6C6255] mb-1">
                            Deliverables
                          </span>
                          <span className="text-[#162336]">{project.services.join(' · ')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </InkReveal>
              </div>
            </div>
          </header>

          <InkSectionDivider variant="wash" />

          {/* Custom Layout Composition Blocks */}
          {project.layout && project.layout.length > 0 ? (
            <ProjectLayoutRenderer blocks={project.layout} onOpenImage={openLightboxByUrl} />
          ) : project.coverImageUrl ? (
            <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-12 md:py-16">
              {(() => {
                const coverAsset = project.coverMediaId
                  ? media.find((m) => m.id === project.coverMediaId)
                  : undefined;
                return (
                  <div className="atelier-polaroid p-3 md:p-4">
                    <EditorialImage
                      src={project.coverImageUrl}
                      alt={project.title}
                      mimeType={coverAsset?.mimeType}
                      driveFileId={coverAsset?.driveFileId}
                      aspectRatio={project.coverAspectRatio || '3:2'}
                      preferredWidth={1400}
                      variant="atelier"
                      videoInteractive
                      onExpand={() => openLightboxByUrl(project.coverImageUrl!)}
                    />
                  </div>
                );
              })()}
            </div>
          ) : null}

          {/* Previous / Next Navigation */}
          {projects.length > 1 && (
            <>
              <InkSectionDivider variant="arc" />
              <nav aria-label="Project Navigation">
                <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
                  {prevProject && (
                    <Link
                      to={`/work/${prevProject.slug}`}
                      onClick={() => playPinTick()}
                      className="group flex flex-col items-start"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#556B84] group-hover:text-[#7E2A2B] mb-2">
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Previous</span>
                      </span>
                      <span className="font-serif-editorial italic text-2xl md:text-3xl font-medium text-[#162336] group-hover:text-[#243854] transition-colors">
                        {prevProject.title}
                      </span>
                    </Link>
                  )}

                  {nextProject && (
                    <Link
                      to={`/work/${nextProject.slug}`}
                      onClick={() => playPinTick()}
                      className="group flex flex-col items-start sm:items-end sm:text-right"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-wider text-[#556B84] group-hover:text-[#7E2A2B] mb-2">
                        <span>Next</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                      <span className="font-serif-editorial italic text-2xl md:text-3xl font-medium text-[#162336] group-hover:text-[#243854] transition-colors">
                        {nextProject.title}
                      </span>
                    </Link>
                  )}
                </div>
              </nav>
            </>
          )}

          {/* Related Projects */}
          {fallbackRelated.length > 0 && (
            <section className="py-16 md:py-20 border-t border-[#162336]/12">
              <div className="max-w-[1380px] mx-auto px-6 md:px-12">
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-10">
                  Related Works
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
                  {fallbackRelated.map((rel, idx) => {
                    const relAsset = rel.coverMediaId
                      ? media.find((m) => m.id === rel.coverMediaId)
                      : undefined;
                    return (
                      <Link
                        key={rel.id}
                        to={`/work/${rel.slug}`}
                        className={`group block atelier-polaroid p-3 pb-5 transition-transform duration-300 hover:rotate-0 hover:-translate-y-1 ${
                          idx % 2 === 0 ? '-rotate-[1deg]' : 'rotate-[1deg]'
                        }`}
                      >
                        <EditorialImage
                          src={rel.coverImageUrl || rel.media[0]?.originalUrl || ''}
                          alt={rel.title}
                          mimeType={relAsset?.mimeType || rel.media[0]?.mimeType}
                          driveFileId={relAsset?.driveFileId || rel.media[0]?.driveFileId}
                          aspectRatio="3:2"
                          preferredWidth={640}
                          variant="atelier"
                          className="group-hover:scale-[1.02]"
                          videoInteractive={false}
                        />
                        <div className="mt-3 px-1 flex items-center justify-between gap-4">
                          <h3 className="font-serif-editorial text-2xl font-medium text-[#162336] group-hover:text-[#243854] transition-colors">
                            {rel.title}
                          </h3>
                          {rel.year && (
                            <span className="font-mono-tabular text-xs text-[#556B84]">
                              {rel.year}
                            </span>
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </main>

        <PublicFooter settings={settings} />
      </div>

      <ImageLightbox
        slides={lightboxSlides}
        activeIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
};

