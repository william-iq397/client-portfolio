import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Play,
} from 'lucide-react';
import { PIECE_BY_SECTION, type ChessSectionId } from './chessTypes';
import { EditorialImage, optimizeMediaUrl } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import type { PublicPortfolioBundle } from '../../services/portfolioService';
import type { MediaAsset, Project } from '../../types/portfolio';
import { applyProjectSeo, applySectionSeo } from '../../lib/seo';

interface SectionPageProps {
  section: ChessSectionId | null;
  bundle: PublicPortfolioBundle;
  onClose: () => void;
  onNavigateSection: (section: ChessSectionId) => void;
}

interface ClientRowItem {
  key: string;
  name: string;
  detail: string;
  meta: string;
  previewUrl?: string;
  previewMime?: string;
  previewDriveId?: string;
  linkedProject?: Project;
  styleVariant: 'sans' | 'serif' | 'italic';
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
  const contactLine = [
    siteSettings.email,
    siteSettings.phone,
    siteSettings.whatsapp ? `WhatsApp: ${siteSettings.whatsapp}` : '',
  ]
    .filter(Boolean)
    .join(', ');

  const lines: string[] = [
    name,
    siteSettings.studioName && siteSettings.designerName ? siteSettings.studioName : '',
    siteSettings.location || '',
    contactLine,
    '',
    aboutContent.headline || homepageContent.heroHeading || '',
    '',
    aboutContent.biography ? `About\n${aboutContent.biography}\n` : '',
    aboutContent.philosophy ? `Philosophy\n"${aboutContent.philosophy}"\n` : '',
    aboutContent.experience?.length
      ? `Experience\n${aboutContent.experience
          .map((e) => `${e.period}, ${e.role} at ${e.studio}${e.location ? ` (${e.location})` : ''}`)
          .join('\n')}\n`
      : '',
    homepageContent.services?.length
      ? `Capabilities\n${homepageContent.services
          .map((s) => `${s.title}: ${s.description}`.trim())
          .join('\n')}\n`
      : '',
    aboutContent.skills?.length ? `Skills\n${aboutContent.skills.join(', ')}\n` : '',
    aboutContent.tools?.length ? `Tools\n${aboutContent.tools.join(', ')}\n` : '',
    aboutContent.clients?.length ? `Clients\n${aboutContent.clients.join(', ')}\n` : '',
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
 * Full-screen responsive obsidian section pages modeled directly on the five
 * curated visual references while keeping 100% live Firestore data, direct contact
 * details without a form, clean human typography, and zero scroll heaviness.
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
  const pendingProjectRef = useRef<Project | null>(null);

  const mediaMap = useMemo(() => new Map(media.map((m) => [m.id, m])), [media]);
  const categoryMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  useEffect(() => {
    setSelectedCategory('all');
    if (section === 'projects' && pendingProjectRef.current) {
      setSelectedProject(pendingProjectRef.current);
      pendingProjectRef.current = null;
    } else {
      setSelectedProject(null);
    }
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [section]);

  useEffect(() => {
    if (selectedProject) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      const catNames = selectedProject.categoryIds
        .map((id) => categoryMap.get(id))
        .filter((n): n is string => Boolean(n));
      applyProjectSeo(selectedProject, siteSettings, catNames);
    } else if (section === 'projects') {
      const piece = PIECE_BY_SECTION.projects;
      applySectionSeo(
        piece.label,
        homepageContent.workTitle || siteSettings.seoDescription,
        piece.accent,
        siteSettings
      );
    }
  }, [selectedProject, section, siteSettings, homepageContent.workTitle, categoryMap]);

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

  // Merge live experience rows, clients list, and project clients into one rich table
  const clientRows: ClientRowItem[] = useMemo(() => {
    const seen = new Set<string>();
    const rows: ClientRowItem[] = [];
    const variants: Array<'sans' | 'serif' | 'italic'> = ['sans', 'sans', 'sans', 'italic', 'serif', 'sans'];

    const findMatchingProject = (name: string) =>
      orderedProjects.find((p) => p.client.trim().toLowerCase() === name.trim().toLowerCase());

    for (const exp of aboutContent.experience || []) {
      const cleanName = (exp.studio || '').trim();
      if (!cleanName) continue;
      const key = cleanName.toLowerCase();
      seen.add(key);
      const matched = findMatchingProject(cleanName);
      const cover = matched ? resolveCover(matched, mediaMap) : undefined;
      rows.push({
        key: `exp-${exp.id}`,
        name: cleanName,
        detail: exp.role || '',
        meta: [exp.location, exp.period].filter(Boolean).join(', '),
        previewUrl: cover?.url,
        previewMime: cover?.mimeType,
        previewDriveId: cover?.driveFileId,
        linkedProject: matched,
        styleVariant: variants[rows.length % variants.length],
      });
    }

    for (const client of aboutContent.clients || []) {
      const clean = client.trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      const matched = findMatchingProject(clean);
      const cover = matched ? resolveCover(matched, mediaMap) : undefined;
      const cats = matched
        ? matched.categoryIds.map((id) => categoryMap.get(id)).filter(Boolean).join(', ')
        : '';
      rows.push({
        key: `cli-${clean}`,
        name: clean,
        detail: cats || matched?.title || '',
        meta: matched?.year || '',
        previewUrl: cover?.url,
        previewMime: cover?.mimeType,
        previewDriveId: cover?.driveFileId,
        linkedProject: matched,
        styleVariant: variants[rows.length % variants.length],
      });
    }

    for (const proj of orderedProjects) {
      const clean = (proj.client || '').trim();
      if (!clean || seen.has(clean.toLowerCase())) continue;
      seen.add(clean.toLowerCase());
      const cover = resolveCover(proj, mediaMap);
      const cats = proj.categoryIds.map((id) => categoryMap.get(id)).filter(Boolean).join(', ');
      rows.push({
        key: `proj-cli-${proj.id}`,
        name: clean,
        detail: cats || proj.title,
        meta: proj.year || '',
        previewUrl: cover.url,
        previewMime: cover.mimeType,
        previewDriveId: cover.driveFileId,
        linkedProject: proj,
        styleVariant: variants[rows.length % variants.length],
      });
    }

    return rows;
  }, [aboutContent.experience, aboutContent.clients, orderedProjects, mediaMap, categoryMap]);

  const piece = section ? PIECE_BY_SECTION[section] : null;
  const accent = piece?.accent || '#F5B041';

  const displayName = siteSettings.designerName || siteSettings.studioName || '';
  const initials = displayName
    ? displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('')
    : 'P';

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

  const summaryStats = [
    projects.length > 0 ? `${projects.length} published projects` : '',
    clientRows.length > 0 ? `${clientRows.length} clients and partners` : '',
    aboutContent.experience?.length > 0 ? `${aboutContent.experience.length} collaborations` : '',
  ].filter(Boolean);

  return (
    <AnimatePresence>
      {section && piece && (
        <motion.div
          key={`page-${section}`}
          ref={scrollContainerRef}
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="fixed inset-0 z-40 w-screen h-[100dvh] overflow-y-auto overscroll-contain chess-scroll bg-[#08090d] text-[#F2F0EB] font-sans-swiss"
          style={{
            scrollBehavior: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
          role="dialog"
          aria-modal="true"
          aria-label={piece.label}
        >
          {/* Static ambient radial wash matching the active piece accent */}
          <div
            className="pointer-events-none fixed inset-0 -z-10"
            style={{
              backgroundImage: `radial-gradient(ellipse 72% 48% at 50% -10%, ${piece.accentSoft.replace('0.28', '0.16').replace('0.26', '0.11')} 0%, rgba(8, 9, 13, 0) 70%), radial-gradient(ellipse 40% 45% at 92% 18%, ${piece.accentSoft.replace('0.28', '0.09').replace('0.26', '0.06')} 0%, rgba(8, 9, 13, 0) 70%)`,
            }}
            aria-hidden="true"
          />

          {/* Top Bar */}
          <header className="w-full max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-5 sm:pt-7 pb-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={selectedProject ? () => setSelectedProject(null) : onClose}
              className="inline-flex items-center gap-2 text-[13px] font-medium text-white/80 hover:text-white bg-[#101218] border border-white/12 hover:border-white/25 rounded-lg px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>{selectedProject ? 'All projects' : 'Back to board'}</span>
            </button>

            {/* Right zone: category filters when on Selected Work gallery, or quiet section label */}
            {section === 'projects' && !selectedProject && categories.length > 0 ? (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full py-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1.5 rounded-lg text-[12px] sm:text-[13px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedCategory === 'all'
                      ? 'bg-[#151821] text-white border-[#F5B041]/55'
                      : 'bg-[#101218] text-white/55 border-white/10 hover:text-white/90 hover:border-white/20'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-lg text-[12px] sm:text-[13px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedCategory === cat.id
                        ? 'bg-[#151821] text-white border-[#F5B041]/55'
                        : 'bg-[#101218] text-white/55 border-white/10 hover:text-white/90 hover:border-white/20'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            ) : (
              <span
                className="text-[13px] font-medium whitespace-nowrap shrink-0 opacity-85"
                style={{ color: accent }}
              >
                {piece.label}
              </span>
            )}
          </header>

          {/* 1. SELECTED WORKS (Queen, Gold) */}
          {section === 'projects' && (
            <AnimatePresence mode="wait">
              {selectedProject ? (
                <motion.article
                  key={`case-${selectedProject.id}`}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-6 pb-24 space-y-12"
                >
                  <div className="space-y-4 max-w-4xl">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/55">
                      {selectedProject.client && <span>{selectedProject.client}</span>}
                      {selectedProject.year && (
                        <span className="tabular-nums" style={{ color: accent }}>
                          {selectedProject.year}
                        </span>
                      )}
                    </div>
                    <h1 className="text-4xl sm:text-6xl lg:text-7xl font-semibold tracking-tight text-white leading-[1.03] text-balance">
                      {selectedProject.title}
                    </h1>
                    {selectedProject.subtitle && (
                      <p className="font-serif-editorial text-2xl sm:text-3xl text-white/82 leading-snug text-balance">
                        {selectedProject.subtitle}
                      </p>
                    )}
                  </div>

                  {(() => {
                    const cover = resolveCover(selectedProject, mediaMap);
                    return (
                      <div className="bg-[#101218] border border-white/[0.08] rounded-2xl p-2 sm:p-3 overflow-hidden">
                        <div className="rounded-xl overflow-hidden bg-[#08090d]">
                          <EditorialImage
                            src={cover.url}
                            alt={selectedProject.title}
                            mimeType={cover.mimeType}
                            driveFileId={cover.driveFileId}
                            aspectRatio="16:9"
                            preferredWidth={1600}
                            variant="chess"
                            videoInteractive
                            containerClassName="w-full"
                            className="w-full h-full object-cover"
                          />
                        </div>
                      </div>
                    );
                  })()}

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pb-12 border-b border-white/10">
                    <div className="lg:col-span-7 space-y-4">
                      {selectedProject.brief && (
                        <p className="text-base text-white/75 leading-[1.8] max-w-2xl">
                          {selectedProject.brief}
                        </p>
                      )}
                      {selectedProject.description &&
                        selectedProject.description !== selectedProject.brief && (
                          <p className="text-base text-white/58 leading-[1.8] max-w-2xl">
                            {selectedProject.description}
                          </p>
                        )}
                    </div>
                    <div className="lg:col-span-5 grid grid-cols-2 gap-6 lg:pl-8 lg:border-l lg:border-white/10 content-start">
                      {selectedProject.client && (
                        <div>
                          <span className="block text-xs text-white/45 mb-1">Client</span>
                          <span className="text-sm sm:text-base text-white/92">
                            {selectedProject.client}
                          </span>
                        </div>
                      )}
                      {selectedProject.year && (
                        <div>
                          <span className="block text-xs text-white/45 mb-1">Year</span>
                          <span className="text-sm sm:text-base tabular-nums text-white/92">
                            {selectedProject.year}
                          </span>
                        </div>
                      )}
                      {selectedProject.services?.length > 0 && (
                        <div className="col-span-2">
                          <span className="block text-xs text-white/45 mb-1">
                            Role and deliverables
                          </span>
                          <span className="text-sm sm:text-base text-white/85 leading-relaxed">
                            {selectedProject.services.join(', ')}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {selectedProject.layout && selectedProject.layout.length > 0 && (
                    <div className="space-y-12">
                      {selectedProject.layout.map((block) => (
                        <div key={block.id} className="space-y-6">
                          {(block.textHeading || block.textBody) && (
                            <div className="max-w-2xl space-y-2.5">
                              {block.textHeading && (
                                <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                                  {block.textHeading}
                                </h3>
                              )}
                              {block.textBody && (
                                <p className="text-base text-white/65 leading-[1.8]">
                                  {block.textBody}
                                </p>
                              )}
                            </div>
                          )}
                          <div
                            className={`grid gap-5 ${
                              block.layoutType === 'two-up' || block.layoutType === 'asymmetric-grid'
                                ? 'grid-cols-1 md:grid-cols-2'
                                : block.layoutType === 'three-column'
                                ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                                : 'grid-cols-1'
                            }`}
                          >
                            {(block.images || []).map((img, i) => (
                              <div
                                key={`${block.id}-${i}`}
                                className="bg-[#101218] border border-white/[0.08] rounded-2xl p-2 sm:p-2.5 overflow-hidden"
                              >
                                <div className="rounded-xl overflow-hidden bg-[#08090d]">
                                  <EditorialImage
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
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {(prevProj || nextProj) && (
                    <nav className="pt-10 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-6">
                      {prevProj && (
                        <button
                          type="button"
                          onClick={() => setSelectedProject(prevProj)}
                          className="group text-left bg-[#101218] border border-white/[0.08] hover:border-[#F5B041]/40 rounded-xl p-5 transition-colors cursor-pointer space-y-1.5"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs text-white/50">
                            <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
                            <span>Previous project</span>
                          </span>
                          <span className="block text-xl sm:text-2xl font-semibold text-white group-hover:text-[#F5B041] transition-colors">
                            {prevProj.title}
                          </span>
                        </button>
                      )}
                      {nextProj && (
                        <button
                          type="button"
                          onClick={() => setSelectedProject(nextProj)}
                          className="group text-left sm:text-right bg-[#101218] border border-white/[0.08] hover:border-[#F5B041]/40 rounded-xl p-5 transition-colors cursor-pointer space-y-1.5"
                        >
                          <span className="inline-flex items-center gap-1.5 text-xs text-white/50 sm:justify-end">
                            <span>Next project</span>
                            <ArrowRight className="w-3.5 h-3.5" style={{ color: accent }} />
                          </span>
                          <span className="block text-xl sm:text-2xl font-semibold text-white group-hover:text-[#F5B041] transition-colors">
                            {nextProj.title}
                          </span>
                        </button>
                      )}
                    </nav>
                  )}
                </motion.article>
              ) : (
                <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-24 space-y-12 sm:space-y-14">
                  <header className="text-center max-w-2xl mx-auto space-y-3">
                    <p className="text-sm text-white/55">
                      {homepageContent.workKicker || homepageContent.featuredKicker || 'Archive and portfolio'}
                    </p>
                    <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white text-balance leading-[1.05]">
                      {homepageContent.workTitle || homepageContent.featuredSectionTitle || 'Selected Works'}
                    </h1>
                    {activeCategoryObj?.description && (
                      <p className="text-sm sm:text-base text-white/58 leading-relaxed pt-1">
                        {activeCategoryObj.description}
                      </p>
                    )}
                  </header>

                  {filteredProjects.length === 0 ? (
                    <div className="py-20 text-center bg-[#101218] border border-white/[0.08] rounded-2xl">
                      <p className="text-base text-white/55">
                        No published projects yet. Add projects in the dashboard to display them here.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-6 sm:gap-7 items-stretch">
                      {filteredProjects.map((project, idx) => {
                        const cover = resolveCover(project, mediaMap);
                        const isVideo = isVideoMedia(cover.mimeType, cover.url);
                        const catNames = project.categoryIds
                          .map((id) => categoryMap.get(id))
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(', ');
                        const subtitleLine = [catNames, project.client].filter(Boolean).join(', ');
                        const isLeadWide = idx === 0;
                        const isLeadTall = idx === 1;
                        const colSpan = isLeadWide
                          ? 'md:col-span-2 lg:col-span-7'
                          : isLeadTall
                          ? 'md:col-span-2 lg:col-span-5'
                          : 'md:col-span-1 lg:col-span-6';

                        return (
                          <button
                            key={project.id}
                            type="button"
                            onClick={() => setSelectedProject(project)}
                            className={`group flex flex-col text-left bg-[#101218] border border-white/[0.08] hover:border-[#F5B041]/40 rounded-2xl p-3 sm:p-4 transition-colors cursor-pointer ${colSpan}`}
                            style={{ contain: 'layout style paint' }}
                          >
                            <div className="relative flex-1 w-full rounded-xl overflow-hidden bg-[#08090d]">
                              <EditorialImage
                                src={cover.url}
                                alt={project.title}
                                mimeType={cover.mimeType}
                                driveFileId={cover.driveFileId}
                                aspectRatio={isLeadTall ? '4:5' : '16:9'}
                                preferredWidth={isLeadWide ? 1160 : 820}
                                variant="chess"
                                videoInteractive={false}
                                containerClassName={isLeadWide || isLeadTall ? 'w-full lg:h-full' : 'w-full'}
                                className="w-full h-full object-cover group-hover:scale-[1.025] transition-transform duration-500"
                              />
                              {isVideo && (
                                <span
                                  className="absolute bottom-3 left-3 w-8 h-8 rounded-full bg-black/70 border border-white/20 flex items-center justify-center text-white"
                                  aria-hidden="true"
                                >
                                  <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                                </span>
                              )}
                            </div>

                            <div className="pt-4 px-1 pb-1 flex items-start justify-between gap-4">
                              <div className="min-w-0 space-y-1">
                                <h2 className="text-lg sm:text-xl font-semibold text-white group-hover:text-[#F5B041] transition-colors truncate">
                                  {project.title}
                                </h2>
                                {subtitleLine && (
                                  <p className="text-xs sm:text-sm text-white/50 truncate">
                                    {subtitleLine}
                                  </p>
                                )}
                              </div>
                              {project.year && (
                                <span className="text-xs sm:text-sm tabular-nums text-white/55 shrink-0 pt-0.5">
                                  {project.year}
                                </span>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </AnimatePresence>
          )}

          {/* 2. CLIENTS & COLLABORATIONS (Knight, Cyan) */}
          {section === 'clients' && (
            <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-14 pb-24 space-y-14 sm:space-y-16">
              <header className="text-center max-w-3xl mx-auto space-y-4">
                <p className="text-sm font-medium" style={{ color: accent }}>
                  Clients and collaborations
                </p>
                <h1 className="text-3xl sm:text-5xl lg:text-6xl font-semibold tracking-tight text-white leading-[1.08] text-balance">
                  Collaborating across brands, studios, and independent stories.
                </h1>
              </header>

              {clientRows.length === 0 ? (
                <div className="py-20 text-center bg-[#101218] border border-white/[0.08] rounded-2xl">
                  <p className="text-base text-white/55">
                    No clients or collaborations added yet. Add them in the dashboard to show them here.
                  </p>
                </div>
              ) : (
                <div className="border-t border-white/10">
                  {clientRows.map((row) => {
                    const rowClass =
                      row.styleVariant === 'italic'
                        ? 'font-serif-editorial italic text-3xl sm:text-4xl lg:text-[42px] font-normal'
                        : row.styleVariant === 'serif'
                        ? 'font-serif-editorial text-3xl sm:text-4xl lg:text-[42px] font-normal'
                        : 'font-sans-swiss text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight';

                    const handleRowClick = () => {
                      if (row.linkedProject) {
                        pendingProjectRef.current = row.linkedProject;
                        onNavigateSection('projects');
                      }
                    };

                    return (
                      <div
                        key={row.key}
                        onClick={row.linkedProject ? handleRowClick : undefined}
                        className={`group relative border-b border-white/10 py-6 sm:py-8 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-6 items-center transition-colors ${
                          row.linkedProject ? 'cursor-pointer' : ''
                        }`}
                      >
                        {/* Subtle preview image reveal on desktop hover */}
                        {row.previewUrl && !isVideoMedia(row.previewMime, row.previewUrl) && (
                          <div className="pointer-events-none hidden lg:block absolute right-0 top-1 bottom-1 w-64 overflow-hidden rounded-lg opacity-0 group-hover:opacity-25 transition-opacity duration-300">
                            <img
                              src={optimizeMediaUrl(row.previewUrl, 640)}
                              alt=""
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-r from-[#08090d] via-[#08090d]/40 to-transparent" />
                          </div>
                        )}

                        <div className="md:col-span-5 min-w-0 relative z-10">
                          <span className={`block text-white/88 group-hover:text-white transition-colors truncate ${rowClass}`}>
                            {row.name}
                          </span>
                        </div>

                        <div className="md:col-span-4 min-w-0 relative z-10">
                          {row.detail && (
                            <span className="text-sm text-white/55 group-hover:text-[#38BDF8] transition-colors">
                              {row.detail}
                            </span>
                          )}
                        </div>

                        <div className="md:col-span-3 md:text-right relative z-10">
                          {row.meta && (
                            <span className="text-sm tabular-nums text-white/45 group-hover:text-white/75 transition-colors">
                              {row.meta}
                            </span>
                          )}
                        </div>

                        {/* Crisp cyan hover hairline */}
                        <span
                          className="pointer-events-none absolute left-0 right-0 bottom-0 h-px scale-x-0 origin-left group-hover:scale-x-100 transition-transform duration-300"
                          style={{ backgroundColor: accent }}
                          aria-hidden="true"
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 text-sm">
                <p className="text-white/45">
                  Partnering with cultural institutions, studios, and independent directors.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateSection('projects')}
                  className="self-start sm:self-auto inline-flex items-center gap-2 font-medium hover:opacity-80 transition-opacity cursor-pointer whitespace-nowrap"
                  style={{ color: accent }}
                >
                  <span>View selected work</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* 3. BIO / ABOUT (Rook, Purple) */}
          {section === 'bio' && (
            <div className="max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-14 pb-24">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
                {/* Left column: portrait, name, location, availability, Download CV */}
                <div className="lg:col-span-5 space-y-6">
                  {resolvedPortraitUrl ? (
                    <div className="overflow-hidden rounded-2xl bg-[#101218] border border-white/[0.08] aspect-[4/5]">
                      <img
                        src={resolvedPortraitUrl}
                        alt={displayName || 'Portrait'}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover grayscale contrast-110"
                      />
                    </div>
                  ) : (
                    <div
                      className="aspect-[4/5] rounded-2xl bg-[#101218] border flex items-center justify-center font-serif-editorial text-6xl text-white/75"
                      style={{ borderColor: piece.accentSoft }}
                    >
                      {initials}
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {displayName && (
                      <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                        {displayName}
                      </h2>
                    )}
                    {siteSettings.studioName &&
                      siteSettings.designerName &&
                      siteSettings.studioName !== siteSettings.designerName && (
                        <p className="text-sm text-white/62">{siteSettings.studioName}</p>
                      )}
                    {(siteSettings.location || homepageContent.contactAvailability) && (
                      <div className="space-y-1 text-sm text-white/55">
                        {siteSettings.location && <p>{siteSettings.location}</p>}
                        {homepageContent.contactAvailability && (
                          <p className="text-white/80">{homepageContent.contactAvailability}</p>
                        )}
                      </div>
                    )}
                    <div className="pt-2">
                      <button
                        type="button"
                        onClick={() => downloadLiveResume(bundle)}
                        className="inline-flex items-center gap-2.5 text-[13px] font-medium text-white/88 hover:text-white bg-[#101218] border border-white/15 hover:border-[#A855F7]/60 rounded-lg px-4 py-2.5 transition-colors cursor-pointer"
                      >
                        <Download className="w-4 h-4" style={{ color: accent }} />
                        <span>Download CV</span>
                        <ArrowRight className="w-3.5 h-3.5 opacity-75" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Right column: serif manifesto headline, biography, italic quote, Skills & Tools */}
                <div className="lg:col-span-7 space-y-8 lg:pt-2">
                  <div className="space-y-4">
                    <p className="text-sm font-medium" style={{ color: accent }}>
                      {aboutContent.sectionKicker || homepageContent.heroKicker || 'Biography'}
                    </p>
                    <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-6xl font-medium text-white leading-[1.06] text-balance">
                      {aboutContent.headline || homepageContent.heroHeading || displayName}
                    </h1>
                  </div>

                  {homepageContent.heroSubtitle && (
                    <p className="text-base sm:text-lg text-white/80 leading-relaxed max-w-2xl">
                      {homepageContent.heroSubtitle}
                    </p>
                  )}

                  {aboutContent.biography && (
                    <p className="text-base text-white/65 leading-[1.82] whitespace-pre-line max-w-2xl">
                      {aboutContent.biography}
                    </p>
                  )}

                  {homepageContent.aboutPreviewHeading &&
                    homepageContent.aboutPreviewHeading !== aboutContent.headline && (
                      <div className="pt-4 border-t border-white/10 space-y-2 max-w-2xl">
                        <h3 className="text-xl font-semibold text-white/94">
                          {homepageContent.aboutPreviewHeading}
                        </h3>
                        {homepageContent.aboutPreviewBody && (
                          <p className="text-sm sm:text-base text-white/60 leading-[1.78]">
                            {homepageContent.aboutPreviewBody}
                          </p>
                        )}
                      </div>
                    )}

                  {aboutContent.philosophy && (
                    <blockquote className="font-serif-editorial italic text-2xl sm:text-3xl text-white/90 leading-snug max-w-xl">
                      “{aboutContent.philosophy}”
                    </blockquote>
                  )}

                  {(skillsList.length > 0 || toolsList.length > 0) && (
                    <div className="pt-8 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-10">
                      {skillsList.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-xs font-medium text-white/50">
                            Skills and disciplines
                          </h3>
                          <ul className="divide-y divide-white/10 border-t border-b border-white/10">
                            {skillsList.map((item) => (
                              <li key={item} className="py-3 text-sm sm:text-[15px] text-white/88">
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {toolsList.length > 0 && (
                        <div className="space-y-4">
                          <h3 className="text-xs font-medium text-white/50">
                            Software and tools
                          </h3>
                          <ul className="divide-y divide-white/10 border-t border-b border-white/10">
                            {toolsList.map((item) => (
                              <li key={item} className="py-3 text-sm sm:text-[15px] text-white/88">
                                {item}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 4. CONTACT & INQUIRIES (King, Emerald) — direct channels only, NO contact form */}
          {section === 'contact' && (
            <div className="max-w-[1320px] mx-auto px-5 sm:px-8 lg:px-12 pt-10 sm:pt-16 pb-16 min-h-[calc(100dvh-88px)] flex flex-col justify-between">
              <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center py-6">
                {/* Left editorial headline & availability */}
                <div className="lg:col-span-6 space-y-6">
                  <p className="text-sm font-medium" style={{ color: accent }}>
                    {homepageContent.contactKicker || 'Contact and inquiries'}
                  </p>
                  <h1 className="text-4xl sm:text-6xl lg:text-[64px] font-semibold tracking-tight text-white leading-[1.02] text-balance">
                    {homepageContent.contactHeading || 'Let’s shape the next story together.'}
                  </h1>
                  {homepageContent.contactSubcopy && (
                    <p className="text-base text-white/62 leading-relaxed max-w-lg">
                      {homepageContent.contactSubcopy}
                    </p>
                  )}
                  {homepageContent.contactAvailability && (
                    <p className="text-sm font-medium pt-1" style={{ color: accent }}>
                      {homepageContent.contactAvailability}
                    </p>
                  )}

                  {socials.length > 0 && (
                    <div className="pt-4 flex flex-wrap items-center gap-6">
                      {socials.map((s) => (
                        <a
                          key={s.label}
                          href={s.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-sm text-white/68 hover:text-[#34D399] transition-colors"
                        >
                          <span>{s.label}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {/* Right single dark card holding direct contact channels only (zero form inputs) */}
                <div className="lg:col-span-6">
                  <div className="bg-[#101218] border border-white/[0.08] rounded-2xl p-6 sm:p-9 space-y-2">
                    <h2 className="text-lg font-semibold text-white pb-4 border-b border-white/10">
                      Direct contact
                    </h2>

                    {hasAnyContact ? (
                      <div className="divide-y divide-white/10">
                        {siteSettings.email && (
                          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <Mail
                                className="w-4 h-4 mt-1 shrink-0"
                                style={{ color: accent }}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <span className="block text-xs text-white/45">Email</span>
                                <a
                                  href={`mailto:${siteSettings.email}`}
                                  className="block text-base sm:text-lg text-white hover:text-[#34D399] transition-colors truncate"
                                >
                                  {siteSettings.email}
                                </a>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy('email', siteSettings.email)}
                              className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer shrink-0 pl-7 sm:pl-0"
                            >
                              {copiedField === 'email' ? (
                                <>
                                  <Check className="w-3.5 h-3.5" style={{ color: accent }} />
                                  <span style={{ color: accent }}>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy email</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}

                        {siteSettings.phone && (
                          <div className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <Phone
                                className="w-4 h-4 mt-1 shrink-0"
                                style={{ color: accent }}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <span className="block text-xs text-white/45">Phone</span>
                                <a
                                  href={phoneHref}
                                  dir="ltr"
                                  className="inline-block text-base sm:text-lg tabular-nums text-white hover:text-[#34D399] transition-colors"
                                >
                                  {siteSettings.phone}
                                </a>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCopy('phone', siteSettings.phone!)}
                              className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-medium text-white/60 hover:text-white transition-colors cursor-pointer shrink-0 pl-7 sm:pl-0"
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
                          <div className="py-5 flex items-center justify-between gap-3">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <MessageCircle
                                className="w-4 h-4 mt-1 shrink-0"
                                style={{ color: accent }}
                              />
                              <div className="min-w-0 space-y-0.5">
                                <span className="block text-xs text-white/45">WhatsApp</span>
                                <a
                                  href={whatsappHref}
                                  target="_blank"
                                  rel="noreferrer"
                                  dir="ltr"
                                  className="inline-flex items-center gap-1.5 text-base sm:text-lg tabular-nums text-white hover:text-[#34D399] transition-colors"
                                >
                                  <span>{siteSettings.whatsapp}</span>
                                  <ArrowUpRight className="w-4 h-4 opacity-70" />
                                </a>
                              </div>
                            </div>
                          </div>
                        )}

                        {siteSettings.location && (
                          <div className="py-5 flex items-start gap-3.5">
                            <MapPin
                              className="w-4 h-4 mt-1 shrink-0"
                              style={{ color: accent }}
                            />
                            <div className="space-y-0.5">
                              <span className="block text-xs text-white/45">Location</span>
                              <p className="text-base sm:text-lg text-white/88">
                                {siteSettings.location}
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="py-6 text-sm text-white/55">
                        Add your email, phone number, WhatsApp, and social links in the dashboard settings.
                      </p>
                    )}

                    {siteSettings.email && (
                      <div className="pt-5">
                        <a
                          href={`mailto:${siteSettings.email}`}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#34D399]/50 bg-[#34D399]/10 hover:bg-[#34D399]/18 py-3.5 px-5 text-sm font-medium text-[#F2F0EB] transition-colors"
                        >
                          <span>Write an email</span>
                          <ArrowRight className="w-4 h-4" style={{ color: accent }} />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {siteSettings.footerNote && (
                <p className="pt-8 text-center sm:text-left text-xs text-white/42">
                  {siteSettings.footerNote}
                </p>
              )}
            </div>
          )}

          {/* 5. CAPABILITIES & DISCIPLINES (Bishop, Platinum) */}
          {section === 'services' && (
            <div className="max-w-[1380px] mx-auto px-5 sm:px-8 lg:px-12 pt-8 sm:pt-12 pb-24 space-y-14 sm:space-y-16">
              <header className="text-center max-w-3xl mx-auto space-y-4">
                <p className="text-sm text-white/55">
                  {homepageContent.servicesKicker || 'Capabilities and disciplines'}
                </p>
                <h1 className="text-4xl sm:text-6xl font-semibold tracking-tight text-white leading-[1.05] text-balance">
                  {homepageContent.servicesHeading || 'Capabilities and Disciplines'}
                </h1>
                {homepageContent.philosophyStatement && (
                  <p className="text-sm sm:text-base text-white/58 leading-relaxed max-w-2xl mx-auto">
                    {homepageContent.philosophyStatement}
                  </p>
                )}
              </header>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                {/* Left column: core disciplines */}
                <div className="lg:col-span-7 space-y-6">
                  <h2 className="text-xs font-medium text-white/55 pb-3 border-b border-white/12">
                    Core disciplines
                  </h2>

                  {homepageContent.services && homepageContent.services.length > 0 ? (
                    <div className="divide-y divide-white/10">
                      {homepageContent.services.map((srv, idx) => (
                        <div key={srv.id || idx} className="py-6 first:pt-2 space-y-2.5">
                          <h3 className="text-xl sm:text-2xl font-semibold text-white">
                            {srv.title}
                          </h3>
                          {srv.description && (
                            <p className="text-sm sm:text-[15px] text-white/62 leading-[1.75] max-w-2xl">
                              {srv.description}
                            </p>
                          )}
                          {srv.deliverables?.length > 0 && (
                            <p className="text-xs sm:text-sm text-white/45 pt-0.5">
                              {srv.deliverables.join(', ')}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-10 text-sm text-white/50">
                      No services configured yet. Add services in the dashboard to show them here.
                    </p>
                  )}
                </div>

                {/* Right column: structured workflow & toolkit panels from live dashboard data */}
                <div className="lg:col-span-5 space-y-6">
                  <h2 className="text-xs font-medium text-white/55 pb-3 border-b border-white/12">
                    Workflow and toolkit
                  </h2>

                  {toolsList.length > 0 && (
                    <div className="bg-[#101218] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-5">
                      <h3 className="text-sm font-semibold text-white">
                        Software and tools
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                        {toolsList.map((tool) => (
                          <div key={tool} className="text-sm text-white/80">
                            {tool}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {skillsList.length > 0 && (
                    <div className="bg-[#101218] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-5">
                      <h3 className="text-sm font-semibold text-white">
                        Craft and focus
                      </h3>
                      <ul className="space-y-2.5">
                        {skillsList.map((skill) => (
                          <li key={skill} className="text-sm text-white/75">
                            {skill}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {aboutContent.philosophy && (
                    <div className="bg-[#101218] border border-white/[0.08] rounded-2xl p-6 sm:p-7 space-y-2.5">
                      {homepageContent.philosophyLabel && (
                        <p className="text-xs text-white/45">
                          {homepageContent.philosophyLabel}
                        </p>
                      )}
                      <blockquote className="font-serif-editorial italic text-xl sm:text-2xl text-white/88 leading-snug">
                        “{aboutContent.philosophy}”
                      </blockquote>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom live summary bar */}
              <div className="bg-[#101218] border border-white/[0.08] rounded-2xl px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <p className="text-sm text-white/60">
                  {summaryStats.length > 0
                    ? summaryStats.join(', ')
                    : 'Ready to explore recent projects and collaborations.'}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateSection('projects')}
                  className="self-start sm:self-auto inline-flex items-center gap-2 text-[13px] font-medium text-white bg-[#171a22] border border-white/15 hover:border-white/35 rounded-lg px-4 py-2.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Explore selected works</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
