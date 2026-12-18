import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { ProjectLayoutRenderer } from '../components/ProjectLayoutRenderer';
import { EditorialImage } from '../components/EditorialImage';
import {
  EMPTY_SITE_SETTINGS,
  fetchPublicPortfolio,
  PublicPortfolioBundle,
} from '../services/portfolioService';
import { applyNoIndexSeo, applyProjectSeo } from '../lib/seo';
import type { Project } from '../types/portfolio';

export const ProjectDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();

  const [bundle, setBundle] = useState<PublicPortfolioBundle | null>(null);
  const [loaded, setLoaded] = useState(false);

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
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[#171717]/20 border-t-[#6B272B] rounded-full animate-spin" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex flex-col">
        <PublicNavbar logoText={settings.logoText} activeSection="work" />
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="text-center max-w-md">
            <p className="font-mono-tabular text-xs text-[#6B272B] mb-3">404</p>
            <h1 className="font-serif-editorial text-4xl font-medium mb-4">
              Project not found
            </h1>
            <p className="text-sm text-[#6E6C66] mb-8">
              This project may have been removed or saved as a draft.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors"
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
    <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex flex-col">
      <PublicNavbar logoText={settings.logoText} activeSection="work" />

      <main className="flex-1">
        {/* Header */}
        <header className="pt-10 md:pt-16 pb-12 md:pb-16 border-b border-[#171717]/12">
          <div className="max-w-[1380px] mx-auto px-6 md:px-12">
            <button
              type="button"
              onClick={() => navigate('/#work')}
              className="inline-flex items-center gap-2 text-xs font-medium text-[#6E6C66] hover:text-[#171717] transition-colors mb-10 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
              <div className="lg:col-span-7">
                {metaParts.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6E6C66] mb-4">
                    <span>{metaParts.join(' · ')}</span>
                  </div>
                )}
                <h1 className="font-serif-editorial text-4xl md:text-6xl font-medium tracking-tight text-balance mb-4">
                  {project.title}
                </h1>
                {project.subtitle && (
                  <p className="text-base md:text-lg text-[#6E6C66] max-w-xl leading-relaxed">
                    {project.subtitle}
                  </p>
                )}
              </div>

              <div className="lg:col-span-5 space-y-6 pt-2">
                {project.description && (
                  <div>
                    <p className="text-xs font-medium text-[#92908A] mb-2">Overview</p>
                    <p className="text-sm text-[#171717]/85 leading-relaxed">
                      {project.description}
                    </p>
                  </div>
                )}

                {project.brief && (
                  <div>
                    <p className="text-xs font-medium text-[#92908A] mb-2">Brief</p>
                    <p className="text-sm text-[#6E6C66] leading-relaxed">{project.brief}</p>
                  </div>
                )}

                {(project.client || project.services.length > 0) && (
                  <div className="pt-4 border-t border-[#171717]/10 grid grid-cols-2 gap-6 text-xs">
                    {project.client && (
                      <div>
                        <span className="block text-[#92908A] mb-1">Client</span>
                        <span className="font-medium text-[#171717]">{project.client}</span>
                      </div>
                    )}
                    {project.services.length > 0 && (
                      <div>
                        <span className="block text-[#92908A] mb-1">Deliverables</span>
                        <span className="text-[#171717]">{project.services.join(' · ')}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Custom Layout Composition Blocks */}
        {project.layout && project.layout.length > 0 ? (
          <ProjectLayoutRenderer blocks={project.layout} />
        ) : project.coverImageUrl ? (
          <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-12 md:py-16">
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
                  aspectRatio={project.coverAspectRatio || '3:2'}
                  videoInteractive
                />
              );
            })()}
          </div>
        ) : null}

        {/* Previous / Next Navigation */}
        {projects.length > 1 && (
          <nav
            className="border-t border-[#171717]/12 bg-[#ECE8DF]/40"
            aria-label="Project Navigation"
          >
            <div className="max-w-[1380px] mx-auto px-6 md:px-12 py-10 grid grid-cols-1 sm:grid-cols-2 gap-8">
              {prevProject && (
                <Link
                  to={`/work/${prevProject.slug}`}
                  className="group flex flex-col items-start"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6E6C66] group-hover:text-[#6B272B] mb-2">
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </span>
                  <span className="font-serif-editorial text-2xl font-medium text-[#171717] group-hover:text-[#6B272B] transition-colors">
                    {prevProject.title}
                  </span>
                </Link>
              )}

              {nextProject && (
                <Link
                  to={`/work/${nextProject.slug}`}
                  className="group flex flex-col items-start sm:items-end sm:text-right"
                >
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#6E6C66] group-hover:text-[#6B272B] mb-2">
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                  <span className="font-serif-editorial text-2xl font-medium text-[#171717] group-hover:text-[#6B272B] transition-colors">
                    {nextProject.title}
                  </span>
                </Link>
              )}
            </div>
          </nav>
        )}

        {/* Related Projects */}
        {fallbackRelated.length > 0 && (
          <section className="py-16 md:py-20 border-t border-[#171717]/12">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <p className="text-xs font-medium text-[#92908A] mb-8">Related Works</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
                {fallbackRelated.map((rel) => {
                  const relAsset = rel.coverMediaId
                    ? media.find((m) => m.id === rel.coverMediaId)
                    : undefined;
                  return (
                    <Link key={rel.id} to={`/work/${rel.slug}`} className="group block">
                      <EditorialImage
                        src={rel.coverImageUrl || rel.media[0]?.originalUrl || ''}
                        alt={rel.title}
                        mimeType={relAsset?.mimeType || rel.media[0]?.mimeType}
                        driveFileId={relAsset?.driveFileId || rel.media[0]?.driveFileId}
                        aspectRatio="3:2"
                        className="group-hover:scale-[1.02]"
                        videoInteractive={false}
                      />
                      <div className="mt-3 flex items-center justify-between gap-4">
                        <h3 className="font-serif-editorial text-2xl font-medium group-hover:text-[#6B272B] transition-colors">
                          {rel.title}
                        </h3>
                        {rel.year && (
                          <span className="font-mono-tabular text-xs text-[#92908A]">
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
  );
};
