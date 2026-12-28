import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy, Download } from 'lucide-react';
import { PIECE_BY_SECTION, type ChessSectionId } from './chessTypes';
import { EditorialImage } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import type { PublicPortfolioBundle } from '../../services/portfolioService';
import type { MediaAsset, Project } from '../../types/portfolio';

interface SectionPageProps {
  section: ChessSectionId | null;
  bundle: PublicPortfolioBundle;
  onClose: () => void;
  onNavigateSection: (section: ChessSectionId) => void;
}

function resolveCover(project: Project, mediaMap: Map<string, MediaAsset>) {
  const asset = project.coverMediaId ? mediaMap.get(project.coverMediaId) : undefined;
  const fallback = project.media?.[0];
  return {
    url: project.coverImageUrl || fallback?.originalUrl || '',
    mimeType: asset?.mimeType || fallback?.mimeType,
    driveFileId: asset?.driveFileId || fallback?.driveFileId,
  };
}

function downloadLiveResume(bundle: PublicPortfolioBundle) {
  const { siteSettings, aboutContent, homepageContent } = bundle;
  const name = siteSettings.designerName || siteSettings.studioName || 'Portfolio CV';
  const lines: string[] = [
    name.toUpperCase(),
    siteSettings.studioName && siteSettings.designerName ? siteSettings.studioName : '',
    siteSettings.location || '',
    [siteSettings.email, siteSettings.phone, siteSettings.whatsapp ? `WhatsApp: ${siteSettings.whatsapp}` : '']
      .filter(Boolean)
      .join(' · '),
    '',
    aboutContent.headline || homepageContent.heroHeading || '',
    '',
    aboutContent.biography ? `ABOUT\n${aboutContent.biography}\n` : '',
    aboutContent.philosophy ? `PHILOSOPHY\n"${aboutContent.philosophy}"\n` : '',
    aboutContent.experience?.length
      ? `EXPERIENCE\n${aboutContent.experience
          .map((e) => `${e.period} — ${e.role}, ${e.studio}${e.location ? ` (${e.location})` : ''}`)
          .join('\n')}\n`
      : '',
    homepageContent.services?.length
      ? `SERVICES\n${homepageContent.services
          .map((s) => `${s.number || ''} ${s.title}: ${s.description}`.trim())
          .join('\n')}\n`
      : '',
    aboutContent.skills?.length ? `SKILLS\n${aboutContent.skills.join(', ')}\n` : '',
    aboutContent.tools?.length ? `TOOLS\n${aboutContent.tools.join(', ')}\n` : '',
    aboutContent.clients?.length ? `CLIENTS\n${aboutContent.clients.join(', ')}\n` : '',
  ];

  const blob = new Blob([lines.filter((l, i, arr) => l || arr[i - 1]).join('\n')], {
    type: 'text/plain;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-cv.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Full-screen (100vw x min-h-screen) editorial section pages on deep obsidian (#090a0f)
 * with subtle radial ambient lighting matching each piece's glow color.
 * Every public field managed in the dashboard is surfaced here with zero static demo data.
 */
export const SectionPage: React.FC<SectionPageProps> = ({
  section,
  bundle,
  onClose,
  onNavigateSection,
}) => {
  const { siteSettings, homepageContent, aboutContent, categories, projects, media } = bundle;
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  const mediaMap = useMemo(() => new Map(media.map((m) => [m.id, m])), [media]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  useEffect(() => {
    setSelectedCategory('all');
    setSelectedProject(null);
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [section]);

  useEffect(() => {
    if (selectedProject) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [selectedProject]);

  const orderedProjects = useMemo(() => {
    const ids = homepageContent.featuredProjectIds || [];
    if (ids.length > 0) {
      const byId = new Map(projects.map((p) => [p.id, p]));
      const featured = ids.map((id) => byId.get(id)).filter((p): p is Project => Boolean(p));
      const rest = projects.filter((p) => !ids.includes(p.id));
      return [...featured, ...rest];
    }
    return [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [projects, homepageContent.featuredProjectIds]);

  const filteredProjects = useMemo(() => {
    if (selectedCategory === 'all') return orderedProjects;
    return orderedProjects.filter((p) => p.categoryIds.includes(selectedCategory));
  }, [orderedProjects, selectedCategory]);

  const activeCategoryObj = useMemo(
    () =>
      selectedCategory !== 'all'
        ? categories.find((c) => c.id === selectedCategory) || null
        : null,
    [categories, selectedCategory]
  );

  const allClients = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const c of aboutContent.clients || []) {
      const clean = c.trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        list.push(clean);
      }
    }
    for (const p of projects) {
      const clean = (p.client || '').trim();
      if (clean && !seen.has(clean.toLowerCase())) {
        seen.add(clean.toLowerCase());
        list.push(clean);
      }
    }
    return list;
  }, [aboutContent.clients, projects]);

  const piece = section ? PIECE_BY_SECTION[section] : null;
  const accent = piece?.accent || '#F5B041';

  const displayName = siteSettings.designerName || siteSettings.studioName || '';
  const initials = displayName
    ? displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
    : 'NX';

  // Resolve portrait via portraitUrl or portraitMediaId fallback
  const portraitAsset = aboutContent.portraitMediaId
    ? mediaMap.get(aboutContent.portraitMediaId)
    : undefined;
  const resolvedPortraitUrl = aboutContent.portraitUrl || portraitAsset?.originalUrl || '';

  const whatsappDigits = (siteSettings.whatsapp || '').replace(/[^0-9]/g, '');
  const whatsappHref = whatsappDigits ? `https://wa.me/${whatsappDigits}` : '';
  const phoneHref = siteSettings.phone
    ? `tel:${siteSettings.phone.replace(/[^0-9+]/g, '')}`
    : '';

  const socials = [
    { label: 'Instagram', url: siteSettings.instagramUrl },
    { label: 'Behance', url: siteSettings.behanceUrl },
    { label: 'LinkedIn', url: siteSettings.linkedinUrl },
  ].filter((s): s is { label: string; url: string } => Boolean(s.url));

  const skillsList = (aboutContent.skills || []).filter((s) => s.trim().length > 0);
  const toolsList = (aboutContent.tools || []).filter((t) => t.trim().length > 0);

  const handleCopy = (field: 'email' | 'phone', value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const activeProjIdx = selectedProject
    ? orderedProjects.findIndex((p) => p.id === selectedProject.id)
    : -1;
  const prevProj =
    activeProjIdx >= 0 && orderedProjects.length > 1
      ? orderedProjects[(activeProjIdx - 1 + orderedProjects.length) % orderedProjects.length]
      : null;
  const nextProj =
    activeProjIdx >= 0 && orderedProjects.length > 1
      ? orderedProjects[(activeProjIdx + 1) % orderedProjects.length]
      : null;

  const hasAnyContact = Boolean(
    siteSettings.email ||
      siteSettings.phone ||
      whatsappHref ||
      siteSettings.location ||
      socials.length > 0
  );

  return (
    <AnimatePresence>
      {section && piece && (
        <motion.div
          key={`page-${section}`}
          ref={scrollContainerRef}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-40 w-screen min-h-screen overflow-y-auto overscroll-contain chess-scroll bg-[#090a0f] text-[#F1F3F5]"
          style={{
            scrollBehavior: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={`${piece.index} / ${piece.label}`}
        >
          {/* Static ambient radial glow layer decoupled from scrolling to prevent repaints */}
          <div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              backgroundImage: `radial-gradient(ellipse 75% 48% at 50% -6%, ${piece.accentSoft.replace('0.28', '0.15').replace('0.26', '0.11')} 0%, rgba(9, 10, 15, 0) 70%)`,
            }}
            aria-hidden="true"
          />

          {/* Minimal fixed top-left ← BACK TO BOARD (solid fill — avoids per-frame backdrop blur cost) */}
          <button
            type="button"
            onClick={onClose}
            className="fixed top-6 left-6 sm:top-8 sm:left-10 z-50 inline-flex items-center gap-2.5 font-mono-tabular text-[11px] tracking-[0.22em] uppercase text-white/75 hover:text-white transition-colors cursor-pointer bg-[#090a0f]/92 px-3.5 py-2 border border-white/14"
          >
            <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
            <span>Back to Board</span>
          </button>

          {/* ================= 01 / PROJECTS — QUEEN (GOLD #F5B041) ================= */}
          {section === 'projects' && (
            <AnimatePresence mode="wait">
              {selectedProject ? (
                <motion.article
                  key={`case-${selectedProject.id}`}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -14 }}
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="min-h-screen w-full"
                >
                  {/* Full-bleed Hero Visual */}
                  {(() => {
                    const cover = resolveCover(selectedProject, mediaMap);
                    return (
                      <div className="relative w-full h-[58vh] sm:h-[72vh] overflow-hidden bg-[#101218]">
                        <EditorialImage
                          src={cover.url}
                          alt={selectedProject.title}
                          mimeType={cover.mimeType}
                          driveFileId={cover.driveFileId}
                          aspectRatio="16:9"
                          preferredWidth={1600}
                          variant="chess"
                          videoInteractive
                          containerClassName="w-full h-full"
                          className="w-full h-full object-cover"
                        />
                        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#090a0f] via-[#090a0f]/55 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 max-w-[1360px] mx-auto px-6 sm:px-12 pb-10 flex flex-col gap-3">
                          <button
                            type="button"
                            onClick={() => setSelectedProject(null)}
                            className="self-start inline-flex items-center gap-2 font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-white/70 hover:text-white transition-colors cursor-pointer"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
                            <span>All Projects</span>
                          </button>
                          <div className="flex flex-wrap items-baseline justify-between gap-4">
                            <h1 className="font-sans-swiss text-4xl sm:text-6xl font-semibold tracking-tight text-white text-balance">
                              {selectedProject.title}
                            </h1>
                            {selectedProject.year && (
                              <span
                                className="font-mono-tabular text-xs tracking-[0.18em]"
                                style={{ color: accent }}
                              >
                                {selectedProject.year}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Editorial Case Study Body */}
                  <div className="max-w-[1360px] mx-auto px-6 sm:px-12 py-16 space-y-16">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
                      <div className="lg:col-span-7 space-y-5">
                        {selectedProject.subtitle && (
                          <p className="text-xl sm:text-2xl font-light text-white/90 leading-snug text-balance">
                            {selectedProject.subtitle}
                          </p>
                        )}
                        {selectedProject.brief && (
                          <p className="text-sm sm:text-base text-white/70 leading-[1.8] max-w-2xl">
                            {selectedProject.brief}
                          </p>
                        )}
                        {selectedProject.description &&
                          selectedProject.description !== selectedProject.brief && (
                            <p className="text-sm sm:text-base text-white/55 leading-[1.8] max-w-2xl">
                              {selectedProject.description}
                            </p>
                          )}
                      </div>
                      <div className="lg:col-span-5 grid grid-cols-2 gap-6 text-xs lg:pl-10 lg:border-l lg:border-white/10 content-start">
                        {selectedProject.client && (
                          <div>
                            <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1.5">
                              Client
                            </span>
                            <span className="text-white/90 text-sm">{selectedProject.client}</span>
                          </div>
                        )}
                        {selectedProject.year && (
                          <div>
                            <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1.5">
                              Year
                            </span>
                            <span className="font-mono-tabular text-white/90 text-sm">
                              {selectedProject.year}
                            </span>
                          </div>
                        )}
                        {selectedProject.services?.length > 0 && (
                          <div className="col-span-2">
                            <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-white/40 mb-1.5">
                              Role &amp; Deliverables
                            </span>
                            <span className="text-white/85 text-sm leading-relaxed">
                              {selectedProject.services.join(' · ')}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Full-bleed Project Gallery Blocks */}
                    {selectedProject.layout && selectedProject.layout.length > 0 && (
                      <div className="space-y-12">
                        {selectedProject.layout.map((block) => (
                          <div key={block.id} className="space-y-6">
                            {(block.textHeading || block.textBody) && (
                              <div className="max-w-2xl space-y-3">
                                {block.textHeading && (
                                  <h3 className="font-sans-swiss text-2xl font-medium text-white">
                                    {block.textHeading}
                                  </h3>
                                )}
                                {block.textBody && (
                                  <p className="text-sm sm:text-base text-white/65 leading-[1.8]">
                                    {block.textBody}
                                  </p>
                                )}
                              </div>
                            )}
                            <div
                              className={`grid gap-6 ${
                                block.layoutType === 'two-up' || block.layoutType === 'asymmetric-grid'
                                  ? 'grid-cols-1 md:grid-cols-2'
                                  : block.layoutType === 'three-column'
                                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                  : 'grid-cols-1'
                              }`}
                            >
                              {(block.images || []).map((img, i) => (
                                <EditorialImage
                                  key={`${block.id}-${i}`}
                                  src={img.url}
                                  alt={img.alt || selectedProject.title}
                                  mimeType={img.mimeType}
                                  driveFileId={img.driveFileId}
                                  aspectRatio={img.aspectRatio || '16:9'}
                                  caption={img.caption}
                                  preferredWidth={1300}
                                  variant="chess"
                                  videoInteractive
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Prev / Next Case Study Links */}
                    {(prevProj || nextProj) && (
                      <nav className="pt-12 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-8">
                        {prevProj && (
                          <button
                            type="button"
                            onClick={() => setSelectedProject(prevProj)}
                            className="group text-left space-y-1.5 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-white/45">
                              <ArrowLeft className="w-3 h-3" style={{ color: accent }} />
                              <span>Previous</span>
                            </span>
                            <span className="block font-sans-swiss text-2xl sm:text-3xl font-medium text-white group-hover:text-[#F5B041] transition-colors">
                              {prevProj.title}
                            </span>
                          </button>
                        )}
                        {nextProj && (
                          <button
                            type="button"
                            onClick={() => setSelectedProject(nextProj)}
                            className="group text-left sm:text-right sm:justify-self-end space-y-1.5 cursor-pointer"
                          >
                            <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[10px] uppercase tracking-[0.2em] text-white/45">
                              <span>Next</span>
                              <ArrowRight className="w-3 h-3" style={{ color: accent }} />
                            </span>
                            <span className="block font-sans-swiss text-2xl sm:text-3xl font-medium text-white group-hover:text-[#F5B041] transition-colors">
                              {nextProj.title}
                            </span>
                          </button>
                        )}
                      </nav>
                    )}
                  </div>
                </motion.article>
              ) : (
                <div className="max-w-[1400px] mx-auto px-6 sm:px-12 pt-28 sm:pt-36 pb-28 space-y-14">
                  {/* Large Hero Header using dashboard workKicker / workTitle / featuredSectionTitle */}
                  <header className="space-y-6 pb-10 border-b border-white/10">
                    <p
                      className="font-mono-tabular text-[11px] uppercase tracking-[0.26em]"
                      style={{ color: accent }}
                    >
                      {piece.index} / {homepageContent.workKicker || homepageContent.featuredKicker || piece.label}
                    </p>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                      <h1 className="font-sans-swiss text-5xl sm:text-7xl font-semibold tracking-tight text-white text-balance leading-[1.02]">
                        {homepageContent.workTitle || homepageContent.featuredSectionTitle || 'Selected Works'}
                      </h1>
                      {categories.length > 0 && (
                        <div className="flex flex-wrap gap-6">
                          <button
                            type="button"
                            onClick={() => setSelectedCategory('all')}
                            className={`relative font-mono-tabular text-[11px] uppercase tracking-[0.2em] pb-2 transition-colors cursor-pointer whitespace-nowrap ${
                              selectedCategory === 'all'
                                ? 'text-white'
                                : 'text-white/45 hover:text-white/85'
                            }`}
                          >
                            All
                            {selectedCategory === 'all' && (
                              <motion.span
                                layoutId="projects-filter-line"
                                className="absolute left-0 right-0 bottom-0 h-px"
                                style={{ backgroundColor: accent }}
                              />
                            )}
                          </button>
                          {categories.map((cat) => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => setSelectedCategory(cat.id)}
                              className={`relative font-mono-tabular text-[11px] uppercase tracking-[0.2em] pb-2 transition-colors cursor-pointer whitespace-nowrap ${
                                selectedCategory === cat.id
                                  ? 'text-white'
                                  : 'text-white/45 hover:text-white/85'
                              }`}
                            >
                              {cat.name}
                              {selectedCategory === cat.id && (
                                <motion.span
                                  layoutId="projects-filter-line"
                                  className="absolute left-0 right-0 bottom-0 h-px"
                                  style={{ backgroundColor: accent }}
                                />
                              )}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    {activeCategoryObj?.description && (
                      <p className="text-sm text-white/55 max-w-2xl">
                        {activeCategoryObj.description}
                      </p>
                    )}
                  </header>

                  {/* Asymmetrical 2-column magazine grid */}
                  {filteredProjects.length === 0 ? (
                    <p className="py-20 text-sm text-white/45">
                      No published projects yet. Add projects in the dashboard to populate this gallery.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-x-10 gap-y-20">
                      {filteredProjects.map((project, idx) => {
                        const cover = resolveCover(project, mediaMap);
                        const isVideo = isVideoMedia(cover.mimeType, cover.url);
                        const catNames = project.categoryIds
                          .map((id) => categoryMap.get(id))
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(' · ');
                        const isWide = idx % 3 === 0;
                        const colSpan = isWide
                          ? 'md:col-span-7'
                          : idx % 3 === 1
                          ? 'md:col-span-5 md:pt-16'
                          : 'md:col-span-12';

                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className={`group text-left space-y-4 cursor-pointer ${colSpan}`}
                            style={{ contain: 'layout style paint' }}
                          >
                            <div className="overflow-hidden bg-[#12141b]">
                              <EditorialImage
                                src={cover.url}
                                alt={project.title}
                                mimeType={cover.mimeType}
                                driveFileId={cover.driveFileId}
                                aspectRatio={
                                  idx % 3 === 2
                                    ? '16:9'
                                    : isVideo
                                    ? '16:9'
                                    : isWide
                                    ? '3:2'
                                    : '4:5'
                                }
                                preferredWidth={idx % 3 === 2 ? 1280 : 840}
                                variant="chess"
                                videoInteractive={false}
                                className="group-hover:scale-[1.025]"
                              />
                            </div>
                            <div className="flex items-baseline justify-between gap-4">
                              <h2 className="font-sans-swiss text-2xl sm:text-3xl font-medium tracking-tight text-white/95 group-hover:text-[#F5B041] transition-colors">
                                {project.title}
                              </h2>
                              <span
                                className="font-mono-tabular text-xs shrink-0"
                                style={{ color: accent }}
                              >
                                {project.year}
                              </span>
                            </div>
                            {(catNames || project.client) && (
                              <p className="text-xs font-mono-tabular text-white/45 -mt-2">
                                {[catNames, project.client].filter(Boolean).join(' · ')}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          )}

          {/* ================= 02 / CLIENTS — KNIGHT (CYAN #38BDF8) ================= */}
          {section === 'clients' && (
            <div className="max-w-[1320px] mx-auto px-6 sm:px-12 pt-28 sm:pt-36 pb-28 space-y-24">
              <header className="space-y-6 max-w-3xl">
                <p
                  className="font-mono-tabular text-[11px] uppercase tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  {piece.index} / {piece.label}
                </p>
                <h1 className="font-sans-swiss text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight text-white leading-[1.04] text-balance">
                  Selected brands, studios, and founders.
                </h1>
              </header>

              {/* Spacious Monochrome Client Logo Wall */}
              {allClients.length === 0 ? (
                <p className="py-16 text-sm text-white/45 border-t border-white/10">
                  No clients added yet. Add clients in the dashboard to populate this wall.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 border-t border-white/10">
                  {allClients.map((client, i) => (
                    <div
                      key={`${client}-${i}`}
                      className="group relative py-12 px-4 border-b border-white/[0.08] flex flex-col items-center justify-center text-center"
                    >
                      <span className="font-sans-swiss text-xl sm:text-2xl font-medium tracking-tight text-white/55 group-hover:text-white transition-colors duration-300">
                        {client}
                      </span>
                      <span
                        className="pointer-events-none absolute left-0 right-0 bottom-0 h-px scale-x-0 origin-center group-hover:scale-x-100 transition-transform duration-300"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                    </div>
                  ))}
                </div>
              )}

              {/* Editorial Row of Collaborations / Experience */}
              {aboutContent.experience && aboutContent.experience.length > 0 && (
                <section className="space-y-8">
                  <p
                    className="font-mono-tabular text-[11px] uppercase tracking-[0.24em]"
                    style={{ color: accent }}
                  >
                    Collaborations &amp; Tenure
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 border-t border-white/10">
                    {aboutContent.experience.map((item) => (
                      <div
                        key={item.id}
                        className="py-8 border-b border-white/10 space-y-2.5"
                      >
                        <p className="font-serif-editorial text-3xl text-white/95">
                          {item.studio}
                        </p>
                        <p className="text-sm text-white/68">{item.role}</p>
                        <p className="font-mono-tabular text-[11px] text-white/40">
                          {[item.period, item.location].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ================= 03 / BIO — ROOK (PURPLE #A855F7) ================= */}
          {section === 'bio' && (
            <div className="max-w-[1320px] mx-auto px-6 sm:px-12 pt-28 sm:pt-36 pb-28 space-y-24">
              {/* Magazine-Spread 12-Col Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                {/* Left Column: Bold Monochrome Portrait + Studio / Location / Availability */}
                <div className="lg:col-span-5 space-y-6">
                  {resolvedPortraitUrl ? (
                    <div className="overflow-hidden bg-[#12141b] aspect-[4/5]">
                      <img
                        src={resolvedPortraitUrl}
                        alt={displayName || 'Portrait'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover grayscale contrast-110"
                      />
                    </div>
                  ) : (
                    <div
                      className="aspect-[4/5] bg-[#101218] border flex items-center justify-center font-sans-swiss text-6xl font-semibold tracking-wider text-white/75"
                      style={{ borderColor: piece.accentSoft }}
                    >
                      {initials}
                    </div>
                  )}

                  <div className="space-y-2 pt-3 border-t border-white/10 text-xs font-mono-tabular">
                    {siteSettings.designerName && siteSettings.studioName && (
                      <p className="text-white/75">
                        {siteSettings.designerName} · {siteSettings.studioName}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      {siteSettings.location && (
                        <span className="text-white/55">{siteSettings.location}</span>
                      )}
                      {homepageContent.contactAvailability && (
                        <span className="inline-flex items-center gap-2 text-white/88">
                          <span
                            className="w-1.5 h-1.5 rounded-full animate-pulse"
                            style={{ backgroundColor: accent }}
                            aria-hidden="true"
                          />
                          <span>{homepageContent.contactAvailability}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Hero intro / Manifesto / Biography / Philosophy / CV */}
                <div className="lg:col-span-7 space-y-8 lg:pt-4">
                  <p
                    className="font-mono-tabular text-[11px] uppercase tracking-[0.26em]"
                    style={{ color: accent }}
                  >
                    {piece.index} / {aboutContent.sectionKicker || homepageContent.heroKicker || piece.label}
                  </p>
                  <h1 className="font-sans-swiss text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-white leading-[1.08] text-balance">
                    {aboutContent.headline || homepageContent.heroHeading || displayName}
                  </h1>
                  {homepageContent.heroSubtitle && (
                    <p className="text-lg sm:text-xl font-light text-white/80 leading-relaxed max-w-2xl">
                      {homepageContent.heroSubtitle}
                    </p>
                  )}
                  {aboutContent.biography && (
                    <p className="text-base sm:text-lg text-white/68 leading-[1.82] whitespace-pre-line max-w-2xl">
                      {aboutContent.biography}
                    </p>
                  )}
                  {homepageContent.aboutPreviewHeading &&
                    homepageContent.aboutPreviewHeading !== aboutContent.headline && (
                      <div className="pt-4 border-t border-white/10 space-y-2 max-w-2xl">
                        <h2 className="font-sans-swiss text-xl font-medium text-white/92">
                          {homepageContent.aboutPreviewHeading}
                        </h2>
                        {homepageContent.aboutPreviewBody && (
                          <p className="text-sm sm:text-base text-white/62 leading-[1.78]">
                            {homepageContent.aboutPreviewBody}
                          </p>
                        )}
                      </div>
                    )}
                  {aboutContent.philosophy && (
                    <blockquote className="pt-2 font-serif-editorial italic text-2xl sm:text-3xl text-white/88 leading-relaxed max-w-xl">
                      “{aboutContent.philosophy}”
                    </blockquote>
                  )}
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => downloadLiveResume(bundle)}
                      className="group inline-flex items-center gap-2.5 font-mono-tabular text-xs uppercase tracking-[0.22em] text-white/80 hover:text-white border-b border-white/25 hover:border-[#A855F7] pb-2 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" style={{ color: accent }} />
                      <span>Download CV</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Separate Skills & Tools Breakdown matching dashboard fields */}
              {(skillsList.length > 0 || toolsList.length > 0) && (
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-16 border-t border-white/10 pt-14">
                  {skillsList.length > 0 && (
                    <div className="space-y-6">
                      <p
                        className="font-mono-tabular text-[11px] uppercase tracking-[0.24em]"
                        style={{ color: accent }}
                      >
                        Skills &amp; Disciplines
                      </p>
                      <div className="divide-y divide-white/10 border-t border-b border-white/10">
                        {skillsList.map((item, idx) => (
                          <div
                            key={item}
                            className="py-4 flex items-baseline gap-4"
                          >
                            <span
                              className="font-mono-tabular text-[11px]"
                              style={{ color: accent }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-sans-swiss text-lg text-white/88">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {toolsList.length > 0 && (
                    <div className="space-y-6">
                      <p
                        className="font-mono-tabular text-[11px] uppercase tracking-[0.24em]"
                        style={{ color: accent }}
                      >
                        Tools &amp; Software
                      </p>
                      <div className="divide-y divide-white/10 border-t border-b border-white/10">
                        {toolsList.map((item, idx) => (
                          <div
                            key={item}
                            className="py-4 flex items-baseline gap-4"
                          >
                            <span
                              className="font-mono-tabular text-[11px]"
                              style={{ color: accent }}
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span className="font-sans-swiss text-lg text-white/88">{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* ================= 04 / CONTACT — KING (EMERALD #34D399) ================= */}
          {section === 'contact' && (
            <div className="min-h-screen flex flex-col justify-between max-w-[960px] mx-auto px-6 sm:px-12 pt-32 sm:pt-36 pb-16">
              <div className="flex-1 flex flex-col justify-center space-y-16 text-center">
                <div className="space-y-6">
                  <p
                    className="font-mono-tabular text-[11px] uppercase tracking-[0.26em]"
                    style={{ color: accent }}
                  >
                    {piece.index} / {homepageContent.contactKicker || piece.label}
                  </p>
                  <h1 className="font-sans-swiss text-5xl sm:text-7xl md:text-8xl font-semibold tracking-tight text-white leading-[0.98] text-balance">
                    {homepageContent.contactHeading || "Let's make the next move."}
                  </h1>
                  {homepageContent.contactSubcopy && (
                    <p className="text-base sm:text-lg text-white/58 max-w-xl mx-auto leading-relaxed">
                      {homepageContent.contactSubcopy}
                    </p>
                  )}
                  {homepageContent.contactAvailability && (
                    <p className="inline-flex items-center justify-center gap-2 font-mono-tabular text-xs text-white/80 pt-1">
                      <span
                        className="w-1.5 h-1.5 rounded-full animate-pulse"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                      <span>{homepageContent.contactAvailability}</span>
                    </p>
                  )}
                </div>

                {/* Direct Contact Lines Only — Email, Phone, WhatsApp, Location (NO FORM) */}
                {hasAnyContact ? (
                  <div className="space-y-0 border-t border-white/12 max-w-2xl w-full mx-auto text-left">
                    {siteSettings.email && (
                      <div className="py-7 border-b border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Email
                          </span>
                          <a
                            href={`mailto:${siteSettings.email}`}
                            className="block font-sans-swiss text-2xl sm:text-3xl font-medium text-white hover:text-[#34D399] transition-colors truncate"
                          >
                            {siteSettings.email}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy('email', siteSettings.email)}
                          className="self-start sm:self-center inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-white/50 hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                          {copiedField === 'email' ? (
                            <>
                              <Check className="w-3.5 h-3.5" style={{ color: accent }} />
                              <span style={{ color: accent }}>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {siteSettings.phone && (
                      <div className="py-7 border-b border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-white/40">
                            Phone
                          </span>
                          <a
                            href={phoneHref}
                            dir="ltr"
                            className="inline-block font-mono-tabular text-2xl sm:text-3xl text-white hover:text-[#34D399] transition-colors"
                          >
                            {siteSettings.phone}
                          </a>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy('phone', siteSettings.phone!)}
                          className="self-start sm:self-center inline-flex items-center gap-1.5 font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-white/50 hover:text-white transition-colors cursor-pointer shrink-0"
                        >
                          {copiedField === 'phone' ? (
                            <>
                              <Check className="w-3.5 h-3.5" style={{ color: accent }} />
                              <span style={{ color: accent }}>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {whatsappHref && (
                      <div className="py-7 border-b border-white/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-white/40">
                            WhatsApp
                          </span>
                          <a
                            href={whatsappHref}
                            target="_blank"
                            rel="noreferrer"
                            dir="ltr"
                            className="inline-flex items-center gap-2 font-mono-tabular text-xl sm:text-2xl text-white hover:text-[#34D399] transition-colors"
                          >
                            <span>{siteSettings.whatsapp}</span>
                            <ArrowUpRight className="w-4 h-4 opacity-70" style={{ color: accent }} />
                          </a>
                        </div>
                      </div>
                    )}

                    {siteSettings.location && (
                      <div className="py-7 border-b border-white/12 space-y-1">
                        <span className="block font-mono-tabular text-[10px] uppercase tracking-[0.22em] text-white/40">
                          Location
                        </span>
                        <p className="font-sans-swiss text-xl sm:text-2xl text-white/85">
                          {siteSettings.location}
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-white/45">
                    Add your email, phone number, and social links in the dashboard settings.
                  </p>
                )}

                {socials.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-8 pt-2">
                    {socials.map((s) => (
                      <a
                        key={s.label}
                        href={s.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 font-mono-tabular text-xs uppercase tracking-[0.22em] text-white/60 hover:text-[#34D399] transition-colors"
                      >
                        <span>{s.label}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer note from dashboard settings */}
              {siteSettings.footerNote && (
                <p className="pt-16 text-center font-mono-tabular text-[11px] text-white/35">
                  {siteSettings.footerNote}
                </p>
              )}
            </div>
          )}

          {/* ================= 05 / SERVICES — BISHOP (PLATINUM #E2E8F0) ================= */}
          {section === 'services' && (
            <div className="max-w-[1320px] mx-auto px-6 sm:px-12 pt-28 sm:pt-36 pb-28 space-y-20">
              <header className="space-y-6 max-w-3xl">
                <p
                  className="font-mono-tabular text-[11px] uppercase tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  {piece.index} / {homepageContent.servicesKicker || piece.label}
                </p>
                <h1 className="font-sans-swiss text-4xl sm:text-6xl md:text-7xl font-semibold tracking-tight text-white leading-[1.04] text-balance">
                  {homepageContent.servicesHeading || 'Capabilities & Direction'}
                </h1>
              </header>

              {homepageContent.philosophyStatement && (
                <div className="max-w-4xl space-y-4 pb-14 border-b border-white/10">
                  {homepageContent.philosophyLabel && (
                    <p
                      className="font-mono-tabular text-[10px] uppercase tracking-[0.24em]"
                      style={{ color: accent }}
                    >
                      {homepageContent.philosophyLabel}
                    </p>
                  )}
                  <blockquote className="font-serif-editorial italic text-2xl sm:text-4xl text-white/85 leading-snug">
                    “{homepageContent.philosophyStatement}”
                  </blockquote>
                </div>
              )}

              {homepageContent.services && homepageContent.services.length > 0 ? (
                <div className="divide-y divide-white/10 border-t border-b border-white/10">
                  {homepageContent.services.map((srv, idx) => (
                    <div
                      key={srv.id || idx}
                      className="py-10 sm:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-baseline"
                    >
                      <span
                        className="lg:col-span-1 font-mono-tabular text-xs"
                        style={{ color: accent }}
                      >
                        {srv.number || String(idx + 1).padStart(2, '0')}
                      </span>
                      <h2 className="lg:col-span-4 font-sans-swiss text-2xl sm:text-3xl font-medium text-white">
                        {srv.title}
                      </h2>
                      <div className="lg:col-span-7 space-y-4">
                        <p className="text-sm sm:text-base text-white/65 leading-[1.8]">
                          {srv.description}
                        </p>
                        {srv.deliverables?.length > 0 && (
                          <p className="font-mono-tabular text-[11px] uppercase tracking-[0.14em] text-white/45">
                            {srv.deliverables.join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="py-16 text-sm text-white/45 border-t border-white/10">
                  No services configured yet. Add services in the dashboard&apos;s Homepage section to display them here.
                </p>
              )}

              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onNavigateSection('contact')}
                  className="group inline-flex items-center gap-2.5 font-mono-tabular text-xs uppercase tracking-[0.22em] text-white/80 hover:text-white border-b border-white/25 hover:border-[#E2E8F0] pb-2 transition-colors cursor-pointer"
                >
                  <span>{homepageContent.heroPrimaryCtaLabel || 'Start a project'}</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
