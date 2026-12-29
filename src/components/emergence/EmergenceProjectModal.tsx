import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { ProjectLayoutRenderer } from '../ProjectLayoutRenderer';
import { EditorialImage } from '../EditorialImage';
import {
  EmergenceLightbox,
  type EmergenceLightboxSlide,
} from './EmergenceLightbox';
import { isVideoMedia } from '../../services/driveService';
import type { Category, MediaAsset, Project } from '../../types/portfolio';

interface EmergenceProjectModalProps {
  project: Project | null;
  projects: Project[];
  categories: Category[];
  media: MediaAsset[];
  onClose: () => void;
  onSelectProject: (project: Project) => void;
}

export const EmergenceProjectModal: React.FC<EmergenceProjectModalProps> = ({
  project,
  projects,
  categories,
  media,
  onClose,
  onSelectProject,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    setLightboxIndex(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && lightboxIndex === null) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [project, lightboxIndex, onClose]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const lightboxSlides = useMemo<EmergenceLightboxSlide[]>(() => {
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

    if (project.layout?.length) {
      for (const block of project.layout) {
        for (const item of block.images) {
          add(item.url, item.alt, item.caption, item.mimeType);
        }
      }
    }
    if (project.coverImageUrl) {
      const coverAsset = project.coverMediaId
        ? media.find((m) => m.id === project.coverMediaId)
        : undefined;
      add(project.coverImageUrl, project.title, project.subtitle, coverAsset?.mimeType);
    }
    if (project.media?.length) {
      for (const ref of project.media) {
        add(ref.originalUrl, ref.alt, ref.alt, ref.mimeType);
      }
    }

    return slides;
  }, [project, media]);

  const openLightboxByUrl = (url: string) => {
    const idx = lightboxSlides.findIndex((s) => s.url === url);
    if (idx >= 0) setLightboxIndex(idx);
  };

  const currentIdx = project ? projects.findIndex((p) => p.id === project.id) : -1;
  const prevProject =
    currentIdx >= 0 && projects.length > 1
      ? projects[(currentIdx - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    currentIdx >= 0 && projects.length > 1
      ? projects[(currentIdx + 1) % projects.length]
      : null;

  const categoryLabels = project
    ? project.categoryIds.map((id) => categoryMap.get(id)).filter(Boolean).join(', ')
    : '';

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          key="emergence-project-modal"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-[90] bg-[#E4E4E4] text-[#121212] font-emergence flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label={project.title}
        >
          {/* Quiet sticky monograph bar */}
          <header className="shrink-0 h-16 px-5 sm:px-10 md:px-14 flex items-center justify-between border-b border-[#121212]/12 bg-[#E4E4E4]/95">
            <div className="flex items-center gap-4 min-w-0">
              <span className="text-xs tracking-[0.2em] tabular-nums text-[#4F4F4F] whitespace-nowrap">
                {currentIdx >= 0 ? `${currentIdx + 1} / ${projects.length}` : ''}
              </span>
              <span className="hidden sm:inline text-xs font-light tracking-[0.12em] uppercase text-[#4F4F4F] truncate">
                {project.title}
              </span>
            </div>

            <div className="flex items-center gap-5">
              <Link
                to={`/work/${project.slug}`}
                className="emergence-link text-xs tracking-[0.18em] uppercase text-[#121212] hover:opacity-60 transition-opacity whitespace-nowrap"
              >
                <span>Open page</span>
                <ArrowUpRight className="w-3.5 h-3.5 stroke-[1.35]" />
              </Link>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close project"
                className="w-9 h-9 flex items-center justify-center text-[#121212] hover:opacity-50 transition-opacity cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[1.25]" />
              </button>
            </div>
          </header>

          {/* Scrollable gallery monograph body */}
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-y-auto emergence-scroll"
          >
            <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-12 sm:pt-20 pb-12 border-b border-[#121212]/12">
              <div className="space-y-6">
                {(categoryLabels || project.year || project.client) && (
                  <p className="text-xs sm:text-sm font-light tracking-[0.14em] uppercase text-[#4F4F4F]">
                    {[categoryLabels, project.client, project.year]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}

                <h2 className="text-4xl sm:text-6xl md:text-[64px] font-extralight tracking-[0.02em] text-[#121212] leading-[1.06] text-balance max-w-4xl">
                  {project.title}
                </h2>

                {(project.subtitle || project.description || project.brief || project.services.length > 0) && (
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

                    {project.services.length > 0 && (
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
              </div>
            </div>

            {/* Project layout blocks or gallery fallback */}
            {project.layout && project.layout.length > 0 ? (
              <ProjectLayoutRenderer
                blocks={project.layout}
                variant="emergence"
                onOpenImage={openLightboxByUrl}
              />
            ) : (
              <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 py-12 sm:py-16 space-y-10">
                {project.coverImageUrl && (
                  <div className="bg-[#F4F4F4] p-3 sm:p-5">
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
                          variant="emergence"
                          videoInteractive
                          onExpand={() => openLightboxByUrl(project.coverImageUrl!)}
                        />
                      );
                    })()}
                  </div>
                )}

                {project.media && project.media.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {project.media.map((ref) => (
                      <div key={ref.id} className="bg-[#F4F4F4] p-3">
                        <EditorialImage
                          src={ref.originalUrl}
                          alt={ref.alt || project.title}
                          mimeType={ref.mimeType}
                          driveFileId={ref.driveFileId}
                          preferredWidth={960}
                          variant="emergence"
                          videoInteractive
                          onExpand={() => openLightboxByUrl(ref.originalUrl)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Next / Previous monograph navigation */}
            {projects.length > 1 && (
              <nav
                aria-label="Project navigation"
                className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 py-14 border-t border-[#121212]/12 grid grid-cols-1 sm:grid-cols-2 gap-8"
              >
                {prevProject && (
                  <button
                    type="button"
                    onClick={() => onSelectProject(prevProject)}
                    className="group flex flex-col items-start gap-1.5 text-left cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#6E6E6E]">
                      <ArrowLeft className="w-3.5 h-3.5 stroke-[1.35]" />
                      <span>Previous</span>
                    </span>
                    <span className="text-2xl sm:text-3xl font-light text-[#121212] group-hover:opacity-55 transition-opacity">
                      {prevProject.title}
                    </span>
                  </button>
                )}

                {nextProject && (
                  <button
                    type="button"
                    onClick={() => onSelectProject(nextProject)}
                    className="group flex flex-col items-start sm:items-end sm:text-right gap-1.5 cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.2em] uppercase text-[#6E6E6E]">
                      <span>Next</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[1.35]" />
                    </span>
                    <span className="text-2xl sm:text-3xl font-light text-[#121212] group-hover:opacity-55 transition-opacity">
                      {nextProject.title}
                    </span>
                  </button>
                )}
              </nav>
            )}
          </div>

          <EmergenceLightbox
            slides={lightboxSlides}
            activeIndex={lightboxIndex}
            onClose={() => setLightboxIndex(null)}
            onChangeIndex={setLightboxIndex}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
