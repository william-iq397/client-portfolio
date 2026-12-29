import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Copy,
  Download,
  Menu,
  X,
} from 'lucide-react';
import {
  EMPTY_ABOUT_CONTENT,
  EMPTY_HOMEPAGE_CONTENT,
  EMPTY_SITE_SETTINGS,
  fetchPublicPortfolio,
  getCachedPublicPortfolio,
  type PublicPortfolioBundle,
} from '../services/portfolioService';
import { applyProjectSeo, applySectionSeo, applySiteSeo } from '../lib/seo';
import { EditorialImage, optimizeMediaUrl } from '../components/EditorialImage';
import { isVideoMedia } from '../services/driveService';
import { EmergenceIntroCurtain } from '../components/emergence/EmergenceIntroCurtain';
import { SlitScanCurtainHero } from '../components/emergence/SlitScanCurtainHero';
import { StoryMarginStrips } from '../components/emergence/StoryMarginStrips';
import { EmergenceSlideshowCard } from '../components/emergence/EmergenceSlideshowCard';
import { EmergenceProjectModal } from '../components/emergence/EmergenceProjectModal';
import type { Project } from '../types/portfolio';

const EMPTY_BUNDLE: PublicPortfolioBundle = {
  siteSettings: EMPTY_SITE_SETTINGS,
  homepageContent: EMPTY_HOMEPAGE_CONTENT,
  aboutContent: EMPTY_ABOUT_CONTENT,
  categories: [],
  projects: [],
  media: [],
  isFromFirestore: false,
};

const NAV_ITEMS = [
  { id: 'story', label: 'Story' },
  { id: 'projects', label: 'Projects' },
  { id: 'capabilities', label: 'Clients' },
  { id: 'about', label: 'About' },
];

function sanitizeWhatsAppNumber(raw?: string): string {
  return (raw || '').replace(/[^\d]/g, '');
}

function normalizeExternalUrl(raw?: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Full Emergence Projects visual & kinetic clone powered exclusively by live Firestore data.
 * Admin dashboard (/admin) remains completely untouched on its own light RTL theme.
 */
export const PortfolioOnePage: React.FC = () => {
  const initialCache = useMemo(() => getCachedPublicPortfolio(), []);
  const [bundle, setBundle] = useState<PublicPortfolioBundle>(initialCache || EMPTY_BUNDLE);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [scrolledHeader, setScrolledHeader] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [activeSection, setActiveSection] = useState<string>('top');

  // Projects filtering & Page 6 typographic index hover preview
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [projectView, setProjectView] = useState<'exhibition' | 'index'>('exhibition');
  const [hoveredIndexProject, setHoveredIndexProject] = useState<Project | null>(null);
  const [activeProject, setActiveProject] = useState<Project | null>(null);

  // Copy email feedback
  const [copiedEmail, setCopiedEmail] = useState<boolean>(false);

  const { siteSettings, homepageContent, aboutContent, categories, projects, media } = bundle;

  useEffect(() => {
    const timer = window.setTimeout(() => setShowIntro(false), 1350);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (initialCache) {
      applySiteSeo(
        initialCache.siteSettings,
        initialCache.homepageContent,
        initialCache.aboutContent
      );
    }
    let mounted = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setBundle(data);
        applySiteSeo(data.siteSettings, data.homepageContent, data.aboutContent);
      })
      .catch(() => {
        // Retain cached/empty state gracefully
      });
    return () => {
      mounted = false;
    };
  }, [initialCache]);

  // Track header visibility & active section on scroll
  useEffect(() => {
    const sectionIds = ['top', 'story', 'projects', 'capabilities', 'about', 'contact'];
    const handleScroll = () => {
      const y = window.scrollY;
      setScrolledHeader(y > window.innerHeight * 0.42);

      let current = 'top';
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 0.35) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Keep dynamic SEO title / description synced with open project modal or scrolled section
  useEffect(() => {
    if (activeProject) {
      const catNames = activeProject.categoryIds
        .map((id) => categories.find((c) => c.id === id)?.name)
        .filter((n): n is string => Boolean(n));
      applyProjectSeo(activeProject, siteSettings, catNames);
      return;
    }

    if (activeSection === 'top' || activeSection === 'story') {
      applySiteSeo(siteSettings, homepageContent, aboutContent);
      return;
    }

    const sectionTitleMap: Record<string, { label: string; desc: string }> = {
      projects: {
        label: homepageContent.workTitle || 'Projects',
        desc: homepageContent.workKicker || siteSettings.seoDescription,
      },
      capabilities: {
        label: homepageContent.servicesHeading || 'Capabilities & Clients',
        desc: siteSettings.seoDescription || homepageContent.heroSubtitle,
      },
      about: {
        label: 'About',
        desc: aboutContent.headline || aboutContent.biography,
      },
      contact: {
        label: 'Contact',
        desc: homepageContent.contactSubcopy || homepageContent.contactHeading || '',
      },
    };

    const meta = sectionTitleMap[activeSection];
    if (meta) {
      applySectionSeo(meta.label, meta.desc, '#121212', siteSettings);
    }
  }, [activeProject, activeSection, categories, siteSettings, homepageContent, aboutContent]);

  const navigateTo = useCallback((sectionId: string) => {
    setMobileMenuOpen(false);
    setActiveProject(null);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const categoryMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const usedCategories = useMemo(() => {
    const ids = new Set<string>();
    projects.forEach((p) => p.categoryIds.forEach((cid) => ids.add(cid)));
    return categories.filter((c) => ids.has(c.id));
  }, [categories, projects]);

  const filteredProjects = useMemo(() => {
    if (selectedCategoryId === 'all') return projects;
    return projects.filter((p) => p.categoryIds.includes(selectedCategoryId));
  }, [projects, selectedCategoryId]);

  // Merge unique clients from aboutContent.clients and published projects (clickable when linked to a project)
  const mergedClients = useMemo(() => {
    const map = new Map<string, { name: string; project?: Project }>();
    for (const rawName of aboutContent.clients || []) {
      const name = rawName.trim();
      if (!name) continue;
      map.set(name.toLowerCase(), { name });
    }
    for (const p of projects) {
      const client = (p.client || '').trim();
      if (!client) continue;
      const key = client.toLowerCase();
      const existing = map.get(key);
      if (existing) {
        if (!existing.project) existing.project = p;
      } else {
        map.set(key, { name: client, project: p });
      }
    }
    return Array.from(map.values());
  }, [aboutContent.clients, projects]);

  const handleCopyEmail = async () => {
    if (!siteSettings.email) return;
    try {
      await navigator.clipboard.writeText(siteSettings.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Clipboard API fallback ignored silently
    }
  };

  const handleDownloadCv = () => {
    const lines: string[] = [];
    const name = siteSettings.studioName || siteSettings.designerName || 'Profile';
    lines.push(name);
    if (siteSettings.location) lines.push(siteSettings.location);
    if (siteSettings.email) lines.push(siteSettings.email);
    if (siteSettings.phone) lines.push(siteSettings.phone);
    lines.push('');

    if (aboutContent.headline) {
      lines.push(aboutContent.headline);
      lines.push('');
    }
    if (aboutContent.biography) {
      lines.push(aboutContent.biography);
      lines.push('');
    }
    if (aboutContent.philosophy) {
      lines.push(aboutContent.philosophy);
      lines.push('');
    }
    if (aboutContent.experience?.length) {
      lines.push('EXPERIENCE');
      for (const exp of aboutContent.experience) {
        lines.push(`${exp.period} — ${exp.role}, ${exp.studio} (${exp.location})`);
      }
      lines.push('');
    }
    if (aboutContent.skills?.length) {
      lines.push('CAPABILITIES');
      lines.push(aboutContent.skills.join(', '));
      lines.push('');
    }
    if (aboutContent.tools?.length) {
      lines.push('TOOLS');
      lines.push(aboutContent.tools.join(', '));
      lines.push('');
    }
    if (mergedClients.length) {
      lines.push('CLIENTS');
      lines.push(mergedClients.map((c) => c.name).join(', '));
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'cv'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const brandName = (
    siteSettings.logoText ||
    siteSettings.studioName ||
    siteSettings.designerName ||
    homepageContent.heroHeading ||
    ''
  ).trim();

  const portraitAsset = aboutContent.portraitMediaId
    ? media.find((m) => m.id === aboutContent.portraitMediaId)
    : undefined;

  const waDigits = sanitizeWhatsAppNumber(siteSettings.whatsapp);
  const socialLinks = [
    { label: 'Instagram', url: normalizeExternalUrl(siteSettings.instagramUrl) },
    { label: 'Behance', url: normalizeExternalUrl(siteSettings.behanceUrl) },
    { label: 'LinkedIn', url: normalizeExternalUrl(siteSettings.linkedinUrl) },
  ].filter((s) => Boolean(s.url));

  const storyLead = (
    homepageContent.philosophyStatement ||
    homepageContent.heroSubtitle ||
    homepageContent.aboutPreviewHeading ||
    ''
  ).trim();

  const storyBody = (
    homepageContent.aboutPreviewBody ||
    aboutContent.philosophy ||
    aboutContent.biography ||
    ''
  ).trim();

  const currentYear = new Date().getFullYear();

  return (
    <div className="emergence-root min-h-screen w-full bg-[#E4E4E4] text-[#121212] font-emergence">
      {/* Persistent 3-Zone Minimal Top Navigation (reveals smoothly after hero scroll) */}
      <header
        className={`fixed top-0 inset-x-0 z-40 h-16 px-5 sm:px-10 md:px-14 flex items-center justify-between transition-[background-color,border-color,opacity,transform] duration-300 ${
          scrolledHeader
            ? 'bg-[#E4E4E4]/92 backdrop-blur-sm border-b border-[#121212]/10 opacity-100 translate-y-0'
            : 'bg-transparent border-b border-transparent opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => navigateTo('top')}
          className="text-xs sm:text-sm font-normal tracking-[0.22em] uppercase text-[#121212] whitespace-nowrap cursor-pointer hover:opacity-60 transition-opacity"
        >
          {brandName || 'Studio'}
        </button>

        {/* Zone 2: Quiet Desktop Navigation Links */}
        <nav
          aria-label="Site navigation"
          className="hidden md:flex items-center gap-8 text-[12px] font-light tracking-[0.18em] lowercase text-[#3A3A3A]"
        >
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`emergence-link py-0.5 whitespace-nowrap cursor-pointer transition-colors ${
                activeSection === item.id ? 'text-[#121212] font-normal' : 'hover:text-[#121212]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single Quiet Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigateTo('contact')}
            className="hidden md:inline-flex emergence-link text-[12px] font-normal tracking-[0.18em] lowercase text-[#121212] whitespace-nowrap cursor-pointer hover:opacity-60 transition-opacity"
          >
            contact
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden w-9 h-9 flex items-center justify-center text-[#121212] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 stroke-[1.3]" />
            ) : (
              <Menu className="w-5 h-5 stroke-[1.3]" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile full-screen menu overlay */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            key="emergence-mobile-menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28 }}
            className="fixed inset-0 z-50 bg-[#E4E4E4] text-[#121212] flex flex-col justify-between p-6 sm:p-10 md:hidden"
          >
            <div className="flex items-center justify-between h-12">
              <span className="text-xs tracking-[0.22em] uppercase">{brandName || 'Studio'}</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-9 h-9 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5 stroke-[1.3]" />
              </button>
            </div>

            <nav className="flex flex-col items-start gap-6 my-auto">
              {[...NAV_ITEMS, { id: 'contact', label: 'Contact' }].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className="text-4xl font-extralight tracking-[0.06em] lowercase text-[#121212] hover:opacity-50 transition-opacity cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <div className="border-t border-[#121212]/12 pt-5 text-xs font-light tracking-[0.08em] text-[#4F4F4F] flex flex-col gap-1">
              {siteSettings.email && <a href={`mailto:${siteSettings.email}`}>{siteSettings.email}</a>}
              {siteSettings.location && <span>{siteSettings.location}</span>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main>
        {/* PAGE 1: Kinetic Slit-Scan Vertical Curtain Hero */}
        <SlitScanCurtainHero
          siteSettings={siteSettings}
          homepageContent={homepageContent}
          projects={projects}
          media={media}
          onNavigate={navigateTo}
          onSelectProject={setActiveProject}
        />

        {/* PAGE 2: Centered Narrative Manifesto with Vertical Margin Gliding Strips */}
        <section
          id="story"
          className="relative w-full min-h-[76vh] py-28 sm:py-36 md:py-44 bg-[#E4E4E4] flex items-center justify-center overflow-hidden border-t border-[#121212]/10"
        >
          <StoryMarginStrips projects={projects} media={media} />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-w-2xl mx-auto px-6 sm:px-10 text-center space-y-8"
          >
            <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
              {homepageContent.philosophyLabel || 'Story'}
            </p>

            {storyLead && (
              <h2 className="text-2xl sm:text-4xl md:text-[42px] font-extralight leading-[1.3] tracking-[0.015em] text-[#121212] text-balance">
                {storyLead}
              </h2>
            )}

            {storyBody && (
              <p className="text-sm sm:text-base font-light leading-[1.95] text-[#3A3A3A] max-w-xl mx-auto whitespace-pre-line">
                {storyBody}
              </p>
            )}

            <div className="pt-4">
              <button
                type="button"
                onClick={() => navigateTo('projects')}
                className="emergence-link text-xs font-light tracking-[0.24em] uppercase text-[#121212] cursor-pointer hover:opacity-60 transition-opacity"
              >
                {homepageContent.heroPrimaryCtaLabel || 'Explore Projects'}
              </button>
            </div>
          </motion.div>
        </section>

        {/* PAGES 3, 4, 6, 8, 9: Selected Works — Exhibition Slideshows + Typographic Project Index */}
        <section
          id="projects"
          className="relative w-full py-24 sm:py-32 bg-[#E4E4E4] border-t border-[#121212]/10"
        >
          <div className="max-w-[1320px] mx-auto px-6 sm:px-10 md:px-14">
            {/* Section Header + Category Filter + View Toggle */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[#121212]/12">
              <div className="space-y-3">
                <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
                  {homepageContent.workKicker || 'Selected Works'}
                </p>
                <h2 className="text-3xl sm:text-5xl font-extralight tracking-[0.06em] uppercase text-[#121212]">
                  {homepageContent.workTitle || 'Projects'}
                </h2>
              </div>

              <div className="flex flex-wrap items-center justify-between lg:justify-end gap-x-8 gap-y-4">
                {usedCategories.length > 0 && (
                  <div
                    role="tablist"
                    aria-label="Filter projects by category"
                    className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs tracking-[0.16em] uppercase"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedCategoryId === 'all'}
                      onClick={() => setSelectedCategoryId('all')}
                      className={`pb-1 border-b transition-colors cursor-pointer whitespace-nowrap ${
                        selectedCategoryId === 'all'
                          ? 'border-[#121212] text-[#121212] font-normal'
                          : 'border-transparent text-[#6E6E6E] hover:text-[#121212]'
                      }`}
                    >
                      All ({projects.length})
                    </button>
                    {usedCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        role="tab"
                        aria-selected={selectedCategoryId === cat.id}
                        onClick={() => setSelectedCategoryId(cat.id)}
                        className={`pb-1 border-b transition-colors cursor-pointer whitespace-nowrap ${
                          selectedCategoryId === cat.id
                            ? 'border-[#121212] text-[#121212] font-normal'
                            : 'border-transparent text-[#6E6E6E] hover:text-[#121212]'
                        }`}
                      >
                        {cat.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Exhibition vs Index view toggle */}
                <div className="flex items-center gap-4 text-[11px] tracking-[0.2em] uppercase border-l border-[#121212]/15 pl-6">
                  <button
                    type="button"
                    onClick={() => setProjectView('exhibition')}
                    className={`pb-0.5 border-b cursor-pointer transition-colors ${
                      projectView === 'exhibition'
                        ? 'border-[#121212] text-[#121212]'
                        : 'border-transparent text-[#6E6E6E] hover:text-[#121212]'
                    }`}
                  >
                    Slides
                  </button>
                  <button
                    type="button"
                    onClick={() => setProjectView('index')}
                    className={`pb-0.5 border-b cursor-pointer transition-colors ${
                      projectView === 'index'
                        ? 'border-[#121212] text-[#121212]'
                        : 'border-transparent text-[#6E6E6E] hover:text-[#121212]'
                    }`}
                  >
                    Index
                  </button>
                </div>
              </div>
            </div>

            {filteredProjects.length === 0 ? (
              <div className="py-24 text-center">
                <p className="text-base font-light text-[#4F4F4F]">
                  No published projects in this selection yet.
                </p>
              </div>
            ) : projectView === 'exhibition' ? (
              /* Asymmetric Gallery Slideshow Exhibition Spread (Pages 4, 8, 9) */
              <div className="pt-14 sm:pt-20 space-y-20 sm:space-y-28">
                {filteredProjects.map((project, idx) => {
                  const catNames = project.categoryIds
                    .map((cid) => categoryMap.get(cid))
                    .filter((n): n is string => Boolean(n));

                  // Alternate full/asymmetric gallery rhythm mimicking Emergence Pages 4/8/9
                  const isHeroPlate = idx % 3 === 0;
                  const alignRight = idx % 3 === 2;

                  return (
                    <div
                      key={project.id}
                      className={
                        isHeroPlate
                          ? 'w-full lg:w-[88%]'
                          : alignRight
                          ? 'w-full lg:w-[70%] lg:ml-auto'
                          : 'w-full lg:w-[70%] lg:mr-auto'
                      }
                    >
                      <EmergenceSlideshowCard
                        project={project}
                        media={media}
                        categoryNames={catNames}
                        featured={isHeroPlate}
                        onOpen={setActiveProject}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Typographic Project Index with Quiet Hover Plate Preview (Page 6) */
              <div className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <div className="lg:col-span-7 divide-y divide-[#121212]/12 border-b border-[#121212]/12">
                  {filteredProjects.map((project, idx) => {
                    const catNames = project.categoryIds
                      .map((cid) => categoryMap.get(cid))
                      .filter((n): n is string => Boolean(n))
                      .join(', ');
                    const isActiveHover = hoveredIndexProject?.id === project.id;

                    return (
                      <button
                        key={project.id}
                        type="button"
                        onMouseEnter={() => setHoveredIndexProject(project)}
                        onFocus={() => setHoveredIndexProject(project)}
                        onClick={() => setActiveProject(project)}
                        className="group w-full py-5 sm:py-6 flex items-baseline justify-between gap-4 text-left cursor-pointer"
                      >
                        <div className="flex items-baseline gap-4 min-w-0">
                          <span className="text-[11px] tabular-nums text-[#6E6E6E] w-6 shrink-0">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <span
                            className={`text-xl sm:text-3xl font-light tracking-[0.02em] truncate transition-all duration-300 ${
                              isActiveHover
                                ? 'text-[#121212] translate-x-1.5'
                                : 'text-[#2B2B2B] group-hover:text-[#121212] group-hover:translate-x-1.5'
                            }`}
                          >
                            {project.title}
                          </span>
                        </div>
                        <div className="shrink-0 flex items-baseline gap-4 text-xs font-light tracking-[0.08em] text-[#4F4F4F]">
                          {catNames && <span className="hidden sm:inline">{catNames}</span>}
                          {project.year && <span className="tabular-nums">{project.year}</span>}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop sticky hover preview plate */}
                <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
                  {(() => {
                    const previewProject = hoveredIndexProject || filteredProjects[0];
                    if (!previewProject) return null;
                    const coverAsset = previewProject.coverMediaId
                      ? media.find((m) => m.id === previewProject.coverMediaId)
                      : undefined;
                    const isVid = isVideoMedia(
                      coverAsset?.mimeType,
                      previewProject.coverImageUrl
                    );

                    return (
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setActiveProject(previewProject)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setActiveProject(previewProject);
                          }
                        }}
                        className="bg-[#F4F4F4] p-4 cursor-pointer space-y-3"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden bg-[#DCDCDC]">
                          {previewProject.coverImageUrl && !isVid ? (
                            <AnimatePresence mode="wait">
                              <motion.img
                                key={previewProject.id}
                                src={optimizeMediaUrl(previewProject.coverImageUrl, 900, false)}
                                alt={previewProject.title}
                                initial={{ opacity: 0.25 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0.25 }}
                                transition={{ duration: 0.28 }}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            </AnimatePresence>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[#4F4F4F] text-sm font-light px-6 text-center">
                              {previewProject.title}
                            </div>
                          )}
                        </div>
                        <div className="flex items-center justify-between text-xs font-light tracking-[0.12em] uppercase text-[#4F4F4F]">
                          <span>{previewProject.client || previewProject.title}</span>
                          <span>View monograph</span>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Capabilities, Experience & Clickable Clients Index */}
        {(homepageContent.services.length > 0 ||
          mergedClients.length > 0 ||
          aboutContent.skills.length > 0 ||
          aboutContent.tools.length > 0) && (
          <section
            id="capabilities"
            className="w-full py-24 sm:py-32 bg-[#DCDCDC]/55 border-t border-[#121212]/10"
          >
            <div className="max-w-[1320px] mx-auto px-6 sm:px-10 md:px-14 space-y-24">
              {/* Capabilities / Services */}
              {homepageContent.services.length > 0 && (
                <div>
                  <div className="space-y-3 pb-10 border-b border-[#121212]/12">
                    <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
                      {homepageContent.servicesKicker || 'Disciplines'}
                    </p>
                    <h2 className="text-3xl sm:text-5xl font-extralight tracking-[0.06em] uppercase text-[#121212]">
                      {homepageContent.servicesHeading || 'Capabilities'}
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-12 pt-12">
                    {homepageContent.services.map((service, i) => (
                      <motion.div
                        key={service.id}
                        initial={{ opacity: 0, y: 16 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true, amount: 0.15 }}
                        transition={{ duration: 0.45, delay: Math.min(i * 0.06, 0.2) }}
                        className="space-y-3 border-b border-[#121212]/12 pb-8"
                      >
                        <span className="block text-[11px] tracking-[0.22em] tabular-nums text-[#6E6E6E]">
                          {service.number || String(i + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-xl sm:text-2xl font-light tracking-[0.03em] text-[#121212]">
                          {service.title}
                        </h3>
                        {service.description && (
                          <p className="text-sm font-light leading-[1.8] text-[#3A3A3A]">
                            {service.description}
                          </p>
                        )}
                        {service.deliverables?.length > 0 && (
                          <p className="pt-2 text-xs font-light tracking-[0.06em] text-[#4F4F4F]">
                            {service.deliverables.join(', ')}
                          </p>
                        )}
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}

              {/* Clickable Clients Directory */}
              {mergedClients.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 pt-4">
                  <div className="lg:col-span-4 space-y-3">
                    <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
                      Collaborators
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-extralight tracking-[0.06em] uppercase text-[#121212]">
                      Selected Clients
                    </h2>
                  </div>

                  <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 divide-y divide-[#121212]/12 sm:divide-y-0">
                    {mergedClients.map((entry) =>
                      entry.project ? (
                        <button
                          key={entry.name}
                          type="button"
                          onClick={() => setActiveProject(entry.project!)}
                          className="group py-4 sm:border-b sm:border-[#121212]/12 flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="text-lg sm:text-xl font-light tracking-[0.02em] text-[#121212] group-hover:opacity-55 transition-opacity">
                            {entry.name}
                          </span>
                          <ArrowUpRight className="w-4 h-4 stroke-[1.25] text-[#6E6E6E] group-hover:text-[#121212] transition-colors shrink-0" />
                        </button>
                      ) : (
                        <div
                          key={entry.name}
                          className="py-4 sm:border-b sm:border-[#121212]/12 flex items-center justify-between"
                        >
                          <span className="text-lg sm:text-xl font-light tracking-[0.02em] text-[#3A3A3A]">
                            {entry.name}
                          </span>
                        </div>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Skills & Tools */}
              {(aboutContent.skills.length > 0 || aboutContent.tools.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12 pt-8 border-t border-[#121212]/12">
                  {aboutContent.skills.length > 0 && (
                    <div className="space-y-3">
                      <span className="block text-[11px] tracking-[0.24em] uppercase text-[#6E6E6E]">
                        Practice
                      </span>
                      <p className="text-sm sm:text-base font-light leading-[1.9] text-[#2B2B2B]">
                        {aboutContent.skills.join(' · ')}
                      </p>
                    </div>
                  )}
                  {aboutContent.tools.length > 0 && (
                    <div className="space-y-3">
                      <span className="block text-[11px] tracking-[0.24em] uppercase text-[#6E6E6E]">
                        Instruments
                      </span>
                      <p className="text-sm sm:text-base font-light leading-[1.9] text-[#2B2B2B]">
                        {aboutContent.tools.join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        {/* PAGE 5: Two-Column About Spread */}
        <section
          id="about"
          className="w-full py-24 sm:py-32 bg-[#E4E4E4] border-t border-[#121212]/10"
        >
          <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-16 items-start">
              {/* Portrait Column */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55 }}
                className="md:col-span-5"
              >
                <div className="bg-[#F4F4F4] p-3 sm:p-4">
                  {aboutContent.portraitUrl ? (
                    <EditorialImage
                      src={aboutContent.portraitUrl}
                      alt={siteSettings.designerName || siteSettings.studioName || 'Portrait'}
                      mimeType={portraitAsset?.mimeType}
                      driveFileId={portraitAsset?.driveFileId}
                      aspectRatio="4:5"
                      preferredWidth={880}
                      variant="emergence"
                      className="grayscale contrast-[1.04]"
                    />
                  ) : (
                    <div className="aspect-[4/5] w-full bg-[#D8D8D8] flex flex-col items-center justify-center p-8 text-center">
                      <span className="text-4xl font-extralight tracking-[0.18em] uppercase text-[#4F4F4F]">
                        {(siteSettings.designerName || siteSettings.studioName || 'S')
                          .split(/\s+/)
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join('')}
                      </span>
                    </div>
                  )}
                </div>

                {siteSettings.location && (
                  <p className="mt-4 text-xs font-light tracking-[0.16em] uppercase text-[#4F4F4F]">
                    {siteSettings.location}
                  </p>
                )}
              </motion.div>

              {/* Editorial Biography Column */}
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.55, delay: 0.08 }}
                className="md:col-span-7 space-y-8"
              >
                <div className="space-y-3">
                  <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
                    {aboutContent.sectionKicker || 'About'}
                  </p>
                  <h2 className="text-3xl sm:text-5xl font-extralight tracking-[0.04em] text-[#121212] leading-[1.15] text-balance">
                    {aboutContent.headline || siteSettings.designerName || siteSettings.studioName}
                  </h2>
                </div>

                {aboutContent.biography && (
                  <p className="text-sm sm:text-base font-light leading-[1.9] text-[#2B2B2B] whitespace-pre-line">
                    {aboutContent.biography}
                  </p>
                )}

                {aboutContent.philosophy && aboutContent.philosophy !== aboutContent.biography && (
                  <p className="text-sm sm:text-base font-light italic leading-[1.85] text-[#4F4F4F] border-l border-[#121212]/20 pl-5">
                    {aboutContent.philosophy}
                  </p>
                )}

                {/* Experience Timeline */}
                {aboutContent.experience?.length > 0 && (
                  <div className="pt-4 space-y-4">
                    <span className="block text-[11px] tracking-[0.24em] uppercase text-[#6E6E6E]">
                      Experience
                    </span>
                    <div className="divide-y divide-[#121212]/12 border-y border-[#121212]/12">
                      {aboutContent.experience.map((exp) => (
                        <div
                          key={exp.id}
                          className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm font-light"
                        >
                          <span className="sm:col-span-3 tabular-nums text-[#6E6E6E]">
                            {exp.period}
                          </span>
                          <div className="sm:col-span-6 text-[#121212]">
                            <span>{exp.role}</span>
                            {exp.studio && (
                              <span className="text-[#4F4F4F]">, {exp.studio}</span>
                            )}
                          </div>
                          <span className="sm:col-span-3 sm:text-right text-[#6E6E6E]">
                            {exp.location}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions: Download CV & Contact anchor */}
                <div className="pt-4 flex flex-wrap items-center gap-8">
                  <button
                    type="button"
                    onClick={handleDownloadCv}
                    className="emergence-link inline-flex items-center gap-2 text-xs font-normal tracking-[0.2em] uppercase text-[#121212] cursor-pointer hover:opacity-60 transition-opacity"
                  >
                    <Download className="w-3.5 h-3.5 stroke-[1.35]" />
                    <span>Download CV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="emergence-link text-xs font-light tracking-[0.2em] uppercase text-[#4F4F4F] hover:text-[#121212] cursor-pointer transition-colors"
                  >
                    Get in touch
                  </button>
                </div>
              </motion.div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet 3-Column Emergence Contact Footer (Zero Contact Form — Direct Channels Only) */}
      <footer
        id="contact"
        className="w-full bg-[#E4E4E4] border-t border-[#121212]/14 pt-20 sm:pt-28 pb-12"
      >
        <div className="max-w-[1320px] mx-auto px-6 sm:px-10 md:px-14">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-12 md:gap-8 pb-20 border-b border-[#121212]/12">
            {/* Column 1: Heading & Availability */}
            <div className="md:col-span-5 space-y-4">
              <p className="text-[11px] font-light tracking-[0.28em] uppercase text-[#6E6E6E]">
                {homepageContent.contactKicker || 'Contact'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extralight leading-[1.35] text-[#121212] max-w-sm">
                {homepageContent.contactHeading || 'If you need to contact us, you can write here.'}
              </h2>
              {homepageContent.contactSubcopy && (
                <p className="text-sm font-light leading-[1.8] text-[#4F4F4F] max-w-sm">
                  {homepageContent.contactSubcopy}
                </p>
              )}
              {homepageContent.contactAvailability && (
                <p className="text-xs font-light tracking-[0.12em] uppercase text-[#6E6E6E] pt-1">
                  {homepageContent.contactAvailability}
                </p>
              )}
            </div>

            {/* Column 2: Direct Contact Channels */}
            <div className="md:col-span-4 space-y-4">
              <span className="block text-[11px] tracking-[0.24em] uppercase text-[#6E6E6E]">
                Direct
              </span>
              <div className="space-y-3 text-sm sm:text-base font-light">
                {siteSettings.email && (
                  <div className="flex items-center gap-3">
                    <a
                      href={`mailto:${siteSettings.email}`}
                      className="emergence-link text-[#121212] hover:opacity-65 transition-opacity break-all"
                    >
                      {siteSettings.email}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyEmail}
                      aria-label="Copy email address"
                      className="text-[#6E6E6E] hover:text-[#121212] transition-colors cursor-pointer shrink-0"
                    >
                      {copiedEmail ? (
                        <Check className="w-3.5 h-3.5 stroke-[1.5]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 stroke-[1.35]" />
                      )}
                    </button>
                  </div>
                )}

                {siteSettings.phone && (
                  <div>
                    <a
                      href={`tel:${siteSettings.phone.replace(/\s+/g, '')}`}
                      className="emergence-link text-[#2B2B2B] hover:text-[#121212] transition-colors"
                    >
                      {siteSettings.phone}
                    </a>
                  </div>
                )}

                {waDigits && (
                  <div>
                    <a
                      href={`https://wa.me/${waDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="emergence-link text-[#2B2B2B] hover:text-[#121212] transition-colors"
                    >
                      WhatsApp
                    </a>
                  </div>
                )}

                {siteSettings.location && (
                  <p className="text-[#4F4F4F] pt-1">{siteSettings.location}</p>
                )}
              </div>
            </div>

            {/* Column 3: Social & Sections */}
            <div className="md:col-span-3 space-y-4">
              <span className="block text-[11px] tracking-[0.24em] uppercase text-[#6E6E6E]">
                Elsewhere
              </span>
              <div className="flex flex-col items-start gap-2.5 text-sm font-light">
                {socialLinks.map((social) => (
                  <a
                    key={social.label}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="emergence-link text-[#2B2B2B] hover:text-[#121212] transition-colors"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[1.25]" />
                  </a>
                ))}
                <button
                  type="button"
                  onClick={() => navigateTo('top')}
                  className="pt-4 text-xs tracking-[0.22em] uppercase text-[#6E6E6E] hover:text-[#121212] cursor-pointer transition-colors"
                >
                  Back to top
                </button>
              </div>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs font-light tracking-[0.08em] text-[#6E6E6E]">
            <span>
              {currentYear} {siteSettings.studioName || siteSettings.designerName || ''}
            </span>
            {siteSettings.footerNote && <span>{siteSettings.footerNote}</span>}
          </div>
        </div>
      </footer>

      {/* Full-Screen Emergence Project Monograph Overlay */}
      <EmergenceProjectModal
        project={activeProject}
        projects={projects}
        categories={categories}
        media={media}
        onClose={() => setActiveProject(null)}
        onSelectProject={setActiveProject}
      />

      {/* Opening Vertical-Loom Curtain */}
      <EmergenceIntroCurtain
        visible={showIntro}
        siteSettings={siteSettings}
        homepageContent={homepageContent}
        onDismiss={() => setShowIntro(false)}
      />
    </div>
  );
};
