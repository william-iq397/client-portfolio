import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Check, Copy, Mail, Phone } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { EditorialImage } from '../components/EditorialImage';
import { fetchPublicPortfolio } from '../services/portfolioService';
import type { PublicPortfolioBundle } from '../services/portfolioService';
import { applySiteSeo } from '../lib/seo';
import type { MediaAsset, Project } from '../types/portfolio';

export const PortfolioOnePage: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();

  const [bundle, setBundle] = useState<PublicPortfolioBundle | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [copiedField, setCopiedField] = useState<'email' | 'phone' | null>(null);

  useEffect(() => {
    let mounted = true;
    fetchPublicPortfolio()
      .then((data) => {
        if (!mounted) return;
        setBundle(data);
        setLoaded(true);
        applySiteSeo(data.siteSettings);
      })
      .catch((err) => {
        console.error('Failed to load portfolio from Firestore:', err);
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Scroll to hash anchor when arriving from /work/:slug
  useEffect(() => {
    if (loaded && location.hash) {
      const targetId = location.hash.replace('#', '');
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [loaded, location.hash]);

  // Active section spy
  useEffect(() => {
    if (!loaded) return;
    const ids = ['hero', 'featured', 'work', 'about', 'services', 'contact'];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [loaded, bundle]);

  const mediaLookup = useMemo(() => {
    const map = new Map<string, MediaAsset>();
    bundle?.media.forEach((m) => map.set(m.id, m));
    return map;
  }, [bundle?.media]);

  const categoryLookup = useMemo(() => {
    const map = new Map<string, string>();
    bundle?.categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [bundle?.categories]);

  const featuredProjects = useMemo(() => {
    if (!bundle) return [];
    const ids = bundle.homepageContent.featuredProjectIds || [];
    const byIds = bundle.projects.filter((p) => ids.includes(p.id));
    if (byIds.length > 0) return byIds.slice(0, 3);
    const flagged = bundle.projects.filter((p) => p.featured);
    return (flagged.length > 0 ? flagged : bundle.projects).slice(0, 3);
  }, [bundle]);

  const heroProject = featuredProjects[0] || bundle?.projects[0];

  const filteredProjects = useMemo(() => {
    if (!bundle) return [];
    if (selectedCategoryId === 'all') return bundle.projects;
    return bundle.projects.filter((p) => p.categoryIds.includes(selectedCategoryId));
  }, [bundle, selectedCategoryId]);

  const getCoverMedia = (proj: Project) => {
    const asset = proj.coverMediaId ? mediaLookup.get(proj.coverMediaId) : undefined;
    return {
      url: proj.coverImageUrl || asset?.originalUrl || proj.media[0]?.originalUrl || '',
      alt: asset?.alt || proj.title,
      mimeType: asset?.mimeType || proj.media[0]?.mimeType,
      driveFileId: asset?.driveFileId || proj.media[0]?.driveFileId,
      cropSettings: asset?.cropSettings,
      focalPoint: asset?.focalPoint,
    };
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const copyContactValue = async (field: 'email' | 'phone', value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 2000);
    } catch {
      // Clipboard blocked in some embedded contexts; direct mailto/tel links remain usable
    }
  };

  if (!loaded) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-[#171717]/20 border-t-[#6B272B] rounded-full animate-spin" />
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6">
        <div className="text-center max-w-md space-y-4">
          <p className="text-sm text-[#6E6C66]">Unable to load content from the database.</p>
          <Link
            to="/admin"
            className="inline-flex items-center px-5 py-2.5 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors"
          >
            Open Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const hp = bundle.homepageContent;
  const settings = bundle.siteSettings;
  const about = bundle.aboutContent;

  const portraitAsset = about.portraitMediaId
    ? mediaLookup.get(about.portraitMediaId)
    : undefined;

  const socialChannels = [
    settings.instagramUrl ? { label: 'Instagram', url: settings.instagramUrl } : null,
    settings.behanceUrl ? { label: 'Behance', url: settings.behanceUrl } : null,
    settings.linkedinUrl ? { label: 'LinkedIn', url: settings.linkedinUrl } : null,
  ].filter(Boolean) as { label: string; url: string }[];

  const hasHero = Boolean(
    hp.heroKicker || hp.heroHeading || hp.heroSubtitle || hp.philosophyStatement || heroProject
  );
  const hasFeatured = featuredProjects.length > 0;
  const hasWork = bundle.projects.length > 0;
  const hasAbout = Boolean(
    about.headline ||
      about.biography ||
      about.portraitUrl ||
      about.philosophy ||
      about.experience.length > 0 ||
      about.skills.length > 0 ||
      about.tools.length > 0 ||
      about.clients.length > 0
  );
  const hasServices = Boolean(
    hp.services.length > 0 || hp.servicesHeading || hp.aboutPreviewHeading || hp.aboutPreviewBody
  );
  const hasContact = Boolean(
    settings.email ||
      settings.phone ||
      settings.whatsapp ||
      socialChannels.length > 0 ||
      hp.contactHeading ||
      hp.contactSubcopy
  );

  const visibleSections = [
    hasFeatured ? 'featured' : null,
    hasWork ? 'work' : null,
    hasAbout ? 'about' : null,
    hasServices ? 'services' : null,
    hasContact ? 'contact' : null,
  ].filter(Boolean) as string[];

  const hasAnyContent =
    hasHero || hasFeatured || hasWork || hasAbout || hasServices || hasContact;

  if (!hasAnyContent) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex flex-col">
        <PublicNavbar logoText={settings.logoText} visibleSections={[]} />
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="max-w-md text-center space-y-5 border border-[#171717]/15 bg-[#ECE8DF]/40 p-10">
            <h1 className="font-serif-editorial text-3xl font-medium">
              {settings.studioName || settings.designerName || 'Website Ready'}
            </h1>
            <p className="text-sm text-[#6E6C66] leading-relaxed">
              No content has been published yet. Sign in to the dashboard to add your projects, text, media, and contact details.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center px-6 py-3 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors"
            >
              Open Dashboard
            </Link>
          </div>
        </main>
        <PublicFooter settings={settings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex flex-col">
      <PublicNavbar
        logoText={settings.logoText}
        activeSection={activeSection}
        visibleSections={visibleSections}
      />

      <main className="flex-1">
        {/* SECTION 1: HERO & CREATIVE PHILOSOPHY */}
        {hasHero && (
          <section id="hero" className="pt-12 md:pt-20 pb-16 md:pb-24">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
                  className={`${
                    heroProject ? 'lg:col-span-7' : 'lg:col-span-10'
                  } flex flex-col justify-between py-2`}
                >
                  <div>
                    {(hp.heroKicker || settings.location) && (
                      <p className="text-xs font-medium text-[#6E6C66] tracking-wide mb-6">
                        {hp.heroKicker || settings.location}
                      </p>
                    )}
                    {hp.heroHeading && (
                      <h1 className="font-serif-editorial text-[clamp(2.6rem,5.2vw,4.9rem)] leading-[1.02] tracking-[-0.02em] font-medium text-[#171717] text-balance mb-8 max-w-3xl">
                        {hp.heroHeading}
                      </h1>
                    )}
                    {hp.heroSubtitle && (
                      <p className="text-base md:text-lg text-[#6E6C66] leading-relaxed max-w-xl mb-10">
                        {hp.heroSubtitle}
                      </p>
                    )}
                  </div>

                  {(hp.heroPrimaryCtaLabel || hp.heroSecondaryCtaLabel) && (
                    <div className="flex flex-wrap items-center gap-6 pt-4">
                      {hp.heroPrimaryCtaLabel && hasWork && (
                        <button
                          type="button"
                          onClick={() => scrollToSection('work')}
                          className="inline-flex items-center gap-2.5 px-6 py-3 text-xs font-medium tracking-wide bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>{hp.heroPrimaryCtaLabel}</span>
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {hp.heroSecondaryCtaLabel && hasAbout && (
                        <button
                          type="button"
                          onClick={() => scrollToSection('about')}
                          className="text-xs font-medium text-[#171717] hover:text-[#6B272B] underline underline-offset-4 decoration-[#171717]/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {hp.heroSecondaryCtaLabel}
                        </button>
                      )}
                    </div>
                  )}
                </motion.div>

                {heroProject && (
                  <motion.div
                    initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                    className="lg:col-span-5 flex flex-col justify-between"
                  >
                    <Link
                      to={`/work/${heroProject.slug}`}
                      className="block group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B272B]"
                    >
                      <div className="overflow-hidden">
                        <EditorialImage
                          src={getCoverMedia(heroProject).url}
                          alt={getCoverMedia(heroProject).alt}
                          mimeType={getCoverMedia(heroProject).mimeType}
                          driveFileId={getCoverMedia(heroProject).driveFileId}
                          aspectRatio="4:5"
                          focalPoint={getCoverMedia(heroProject).focalPoint}
                          cropSettings={getCoverMedia(heroProject).cropSettings}
                          className="group-hover:scale-[1.02]"
                          priority
                          videoInteractive={false}
                        />
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-4 text-xs text-[#6E6C66]">
                        <span className="font-medium text-[#171717] group-hover:text-[#6B272B] transition-colors">
                          {heroProject.title}
                        </span>
                        <span className="font-mono-tabular shrink-0">{heroProject.year}</span>
                      </div>
                    </Link>
                  </motion.div>
                )}
              </div>

              {/* Philosophy Statement Band */}
              {hp.philosophyStatement && (
                <div className="mt-16 md:mt-24 pt-10 md:pt-14 border-t border-[#171717]/12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-4">
                    {hp.philosophyLabel && (
                      <p className="text-xs font-medium text-[#92908A] tracking-wide">
                        {hp.philosophyLabel}
                      </p>
                    )}
                  </div>
                  <div className="lg:col-span-8">
                    <p className="font-serif-editorial text-2xl md:text-3xl leading-[1.35] text-[#171717] text-balance max-w-3xl">
                      {hp.philosophyStatement}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 2: FEATURED COMMISSIONS */}
        {hasFeatured && (
          <section id="featured" className="py-16 md:py-24 border-t border-[#171717]/12 bg-[#ECE8DF]/45">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 md:mb-16">
                <div>
                  {hp.featuredKicker && (
                    <p className="text-xs font-medium text-[#6B272B] tracking-wide mb-2">
                      {hp.featuredKicker}
                    </p>
                  )}
                  {hp.featuredSectionTitle && (
                    <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight text-balance">
                      {hp.featuredSectionTitle}
                    </h2>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => scrollToSection('work')}
                  className="text-xs font-medium text-[#171717] hover:text-[#6B272B] underline underline-offset-4 decoration-[#171717]/30 transition-colors self-start md:self-auto cursor-pointer"
                >
                  View All ({bundle.projects.length})
                </button>
              </div>

              <div className="space-y-16 md:space-y-24">
                {featuredProjects.map((project, index) => {
                  const media = getCoverMedia(project);
                  const isReversed = index % 2 === 1;
                  const catNames = project.categoryIds
                    .map((cid) => categoryLookup.get(cid))
                    .filter(Boolean)
                    .slice(0, 3)
                    .join(' · ');

                  return (
                    <article
                      key={project.id}
                      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
                    >
                      <div
                        className={`lg:col-span-7 ${
                          isReversed ? 'lg:order-2' : 'lg:order-1'
                        }`}
                      >
                        <Link
                          to={`/work/${project.slug}`}
                          className="block group overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B272B]"
                        >
                          <EditorialImage
                            src={media.url}
                            alt={media.alt}
                            mimeType={media.mimeType}
                            driveFileId={media.driveFileId}
                            aspectRatio={project.coverAspectRatio || '3:2'}
                            focalPoint={media.focalPoint}
                            cropSettings={media.cropSettings}
                            className="group-hover:scale-[1.02]"
                            videoInteractive={false}
                          />
                        </Link>
                      </div>

                      <div
                        className={`lg:col-span-5 ${
                          isReversed ? 'lg:order-1' : 'lg:order-2'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs text-[#6E6C66] mb-4">
                          <span className="font-mono-tabular text-[#92908A]">
                            0{index + 1}
                          </span>
                          {catNames && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{catNames}</span>
                            </>
                          )}
                          {project.year && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono-tabular">{project.year}</span>
                            </>
                          )}
                        </div>

                        <Link to={`/work/${project.slug}`} className="group block">
                          <h3 className="font-serif-editorial text-3xl md:text-4xl font-medium tracking-tight text-[#171717] group-hover:text-[#6B272B] transition-colors mb-4 text-balance">
                            {project.title}
                          </h3>
                        </Link>

                        {project.description && (
                          <p className="text-sm md:text-base text-[#6E6C66] leading-relaxed mb-6 max-w-md">
                            {project.description}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-4 border-t border-[#171717]/10 max-w-md">
                          {project.client ? (
                            <span className="text-xs text-[#6E6C66]">
                              Client:{' '}
                              <strong className="font-medium text-[#171717]">
                                {project.client}
                              </strong>
                            </span>
                          ) : (
                            <span />
                          )}
                          <Link
                            to={`/work/${project.slug}`}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#6B272B] transition-colors"
                          >
                            <span>Case Study</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 3: PORTFOLIO / WORK GRID WITH CATEGORY FILTERS */}
        {hasWork && (
          <section id="work" className="py-16 md:py-28 border-t border-[#171717]/12">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 md:mb-16">
                <div>
                  {hp.workKicker && (
                    <p className="text-xs font-medium text-[#6B272B] tracking-wide mb-2">
                      {hp.workKicker}
                    </p>
                  )}
                  {hp.workTitle && (
                    <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight">
                      {hp.workTitle}
                    </h2>
                  )}
                </div>

                {/* Interactive Filter Controls */}
                {bundle.categories.length > 0 && (
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="tablist"
                    aria-label="Filter projects by category"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedCategoryId === 'all'}
                      onClick={() => setSelectedCategoryId('all')}
                      className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        selectedCategoryId === 'all'
                          ? 'bg-[#171717] text-[#F5F3EE]'
                          : 'text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]'
                      }`}
                    >
                      All
                    </button>
                    {bundle.categories.map((category) => {
                      const active = selectedCategoryId === category.id;
                      return (
                        <button
                          key={category.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setSelectedCategoryId(category.id)}
                          className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#171717] text-[#F5F3EE]'
                              : 'text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]'
                          }`}
                        >
                          {category.name}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {filteredProjects.length === 0 ? (
                <div className="py-20 text-center border border-[#171717]/12 bg-[#ECE8DF]/30">
                  <p className="font-serif-editorial text-2xl text-[#171717] mb-4">
                    No works in this category yet
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCategoryId('all')}
                    className="px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
                  >
                    Show All
                  </button>
                </div>
              ) : (
                <motion.div
                  layout={!prefersReducedMotion}
                  className="grid grid-cols-1 md:grid-cols-12 gap-x-8 gap-y-14 items-start"
                >
                  <AnimatePresence mode="popLayout">
                    {filteredProjects.map((project) => {
                      const media = getCoverMedia(project);
                      const spanClass =
                        project.gridSpan === 'wide'
                          ? 'md:col-span-7'
                          : project.gridSpan === 'tall'
                          ? 'md:col-span-5'
                          : project.gridSpan === 'editorial'
                          ? 'md:col-span-6 md:mt-10'
                          : 'md:col-span-6';

                      const metaParts = [
                        project.categoryIds
                          .map((id) => categoryLookup.get(id))
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(' · '),
                        project.client,
                      ].filter(Boolean);

                      return (
                        <motion.article
                          key={project.id}
                          layout={!prefersReducedMotion}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98 }}
                          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                          className={spanClass}
                        >
                          <Link
                            to={`/work/${project.slug}`}
                            className="group block focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B272B]"
                          >
                            <div className="overflow-hidden">
                              <EditorialImage
                                src={media.url}
                                alt={media.alt}
                                mimeType={media.mimeType}
                                driveFileId={media.driveFileId}
                                aspectRatio={project.coverAspectRatio || '4:3'}
                                focalPoint={media.focalPoint}
                                cropSettings={media.cropSettings}
                                className="group-hover:scale-[1.025]"
                                videoInteractive={false}
                              />
                            </div>

                            <div className="mt-4 flex items-start justify-between gap-4">
                              <div>
                                {metaParts.length > 0 && (
                                  <div className="flex items-center gap-2 text-xs text-[#6E6C66] mb-1">
                                    <span>{metaParts.join(' · ')}</span>
                                  </div>
                                )}
                                <h3 className="font-serif-editorial text-2xl font-medium text-[#171717] group-hover:text-[#6B272B] transition-colors">
                                  {project.title}
                                </h3>
                              </div>
                              {project.year && (
                                <span className="font-mono-tabular text-xs text-[#92908A] shrink-0 pt-1">
                                  {project.year}
                                </span>
                              )}
                            </div>
                          </Link>
                        </motion.article>
                      );
                    })}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 4: ABOUT THE DESIGNER */}
        {hasAbout && (
          <section id="about" className="py-16 md:py-28 border-t border-[#171717]/12 bg-[#ECE8DF]/45">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                {(about.sectionKicker || about.portraitUrl) && (
                  <div className="lg:col-span-5">
                    {about.sectionKicker && (
                      <p className="text-xs font-medium text-[#6B272B] tracking-wide mb-4">
                        {about.sectionKicker}
                      </p>
                    )}
                    {about.portraitUrl && (
                      <EditorialImage
                        src={about.portraitUrl}
                        alt={settings.designerName || about.headline}
                        aspectRatio="3:4"
                        focalPoint={portraitAsset?.focalPoint || { x: 50, y: 38 }}
                        cropSettings={portraitAsset?.cropSettings}
                      />
                    )}
                    {(settings.designerName || settings.location) && (
                      <p className="mt-3 text-xs text-[#6E6C66]">
                        {[settings.designerName, settings.location].filter(Boolean).join(' — ')}
                      </p>
                    )}
                  </div>
                )}

                <div
                  className={`${
                    about.sectionKicker || about.portraitUrl ? 'lg:col-span-7' : 'lg:col-span-12'
                  } space-y-12`}
                >
                  {(about.headline || about.biography) && (
                    <div>
                      {about.headline && (
                        <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight text-balance mb-6">
                          {about.headline}
                        </h2>
                      )}
                      {about.biography && (
                        <div className="space-y-4 text-sm md:text-base text-[#6E6C66] leading-relaxed max-w-2xl whitespace-pre-line">
                          {about.biography}
                        </div>
                      )}
                    </div>
                  )}

                  {about.philosophy && (
                    <div className="pt-8 border-t border-[#171717]/12">
                      <p className="text-xs font-medium text-[#92908A] mb-3">Ethos</p>
                      <p className="font-serif-editorial text-xl md:text-2xl text-[#171717] leading-relaxed max-w-2xl">
                        “{about.philosophy}”
                      </p>
                    </div>
                  )}

                  {/* Experience */}
                  {about.experience.length > 0 && (
                    <div className="pt-8 border-t border-[#171717]/12">
                      <p className="text-xs font-medium text-[#92908A] mb-5">Experience</p>
                      <div className="divide-y divide-[#171717]/10">
                        {about.experience.map((exp) => (
                          <div
                            key={exp.id}
                            className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-baseline text-sm"
                          >
                            <span className="sm:col-span-4 font-mono-tabular text-xs text-[#6E6C66]">
                              {exp.period}
                            </span>
                            <span className="sm:col-span-5 font-medium text-[#171717]">
                              {exp.role}
                            </span>
                            <span className="sm:col-span-3 text-xs text-[#6E6C66] sm:text-right">
                              {[exp.studio, exp.location].filter(Boolean).join(', ')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Disciplines, Tools, Selected Clients */}
                  {(about.skills.length > 0 ||
                    about.tools.length > 0 ||
                    about.clients.length > 0) && (
                    <div className="pt-8 border-t border-[#171717]/12 grid grid-cols-1 sm:grid-cols-3 gap-8">
                      {about.skills.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#92908A] mb-3">Disciplines</p>
                          <ul className="space-y-1.5 text-xs text-[#171717]">
                            {about.skills.map((skill) => (
                              <li key={skill}>{skill}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {about.tools.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#92908A] mb-3">Tools</p>
                          <ul className="space-y-1.5 text-xs text-[#171717]">
                            {about.tools.map((tool) => (
                              <li key={tool}>{tool}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {about.clients.length > 0 && (
                        <div>
                          <p className="text-xs font-medium text-[#92908A] mb-3">Clients</p>
                          <ul className="space-y-1.5 text-xs text-[#171717]">
                            {about.clients.map((client) => (
                              <li key={client}>{client}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 5: SERVICES */}
        {hasServices && (
          <section id="services" className="py-16 md:py-28 border-t border-[#171717]/12">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
                <div className="lg:col-span-5">
                  {hp.servicesKicker && (
                    <p className="text-xs font-medium text-[#6B272B] tracking-wide mb-2">
                      {hp.servicesKicker}
                    </p>
                  )}
                  {hp.servicesHeading && (
                    <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight text-balance">
                      {hp.servicesHeading}
                    </h2>
                  )}
                </div>
                {(hp.aboutPreviewHeading || hp.aboutPreviewBody) && (
                  <div className="lg:col-span-7 flex flex-col justify-end gap-2">
                    {hp.aboutPreviewHeading && (
                      <p className="font-serif-editorial text-lg text-[#171717]">
                        {hp.aboutPreviewHeading}
                      </p>
                    )}
                    {hp.aboutPreviewBody && (
                      <p className="text-sm md:text-base text-[#6E6C66] max-w-xl leading-relaxed">
                        {hp.aboutPreviewBody}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {hp.services.length > 0 && (
                <div className="divide-y divide-[#171717]/12 border-y border-[#171717]/12">
                  {hp.services.map((service) => (
                    <div
                      key={service.id}
                      className="py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
                    >
                      <div className="lg:col-span-1">
                        <span className="font-mono-tabular text-xs text-[#6B272B]">
                          {service.number}.
                        </span>
                      </div>
                      <div className="lg:col-span-4">
                        <h3 className="font-serif-editorial text-2xl md:text-3xl font-medium text-[#171717]">
                          {service.title}
                        </h3>
                      </div>
                      <div className="lg:col-span-4">
                        <p className="text-sm text-[#6E6C66] leading-relaxed">
                          {service.description}
                        </p>
                      </div>
                      <div className="lg:col-span-3">
                        <p className="text-xs text-[#171717]/80 leading-relaxed">
                          {service.deliverables.join(' · ')}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {/* SECTION 6: DIRECT CONTACT & SOCIAL CHANNELS */}
        {hasContact && (
          <section id="contact" className="py-16 md:py-28 border-t border-[#171717]/12 bg-[#ECE8DF]/45">
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                <div className="lg:col-span-5 space-y-6">
                  {hp.contactKicker && (
                    <p className="text-xs font-medium text-[#6B272B] tracking-wide">
                      {hp.contactKicker}
                    </p>
                  )}
                  {hp.contactHeading && (
                    <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight text-balance">
                      {hp.contactHeading}
                    </h2>
                  )}
                  {hp.contactSubcopy && (
                    <p className="text-sm md:text-base text-[#6E6C66] leading-relaxed max-w-md">
                      {hp.contactSubcopy}
                    </p>
                  )}
                  {hp.contactAvailability && (
                    <p className="font-mono-tabular text-xs text-[#6E6C66] pt-2">
                      {hp.contactAvailability}
                    </p>
                  )}
                </div>

                <div className="lg:col-span-7 border-t border-[#171717]/15 divide-y divide-[#171717]/15">
                  {/* Direct Email Row */}
                  {settings.email && (
                    <div className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="flex items-center gap-2 text-xs text-[#92908A] mb-2">
                          <Mail className="w-3.5 h-3.5" />
                          <span>Email</span>
                        </span>
                        <a
                          href={`mailto:${settings.email}`}
                          className="font-serif-editorial text-2xl md:text-3xl text-[#171717] hover:text-[#6B272B] transition-colors break-all"
                        >
                          {settings.email}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyContactValue('email', settings.email)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#171717] hover:text-[#F5F3EE] transition-colors self-start sm:self-center shrink-0 cursor-pointer"
                      >
                        {copiedField === 'email' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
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

                  {/* Direct Phone Number Row */}
                  {settings.phone && (
                    <div className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="flex items-center gap-2 text-xs text-[#92908A] mb-2">
                          <Phone className="w-3.5 h-3.5" />
                          <span>Telephone</span>
                        </span>
                        <a
                          href={`tel:${settings.phone.replace(/[^0-9+]/g, '')}`}
                          className="font-serif-editorial text-lg font-mono-tabular text-[#171717] hover:text-[#6B272B] transition-colors"
                        >
                          {settings.phone}
                        </a>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyContactValue('phone', settings.phone || '')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#171717] hover:text-[#F5F3EE] transition-colors self-start sm:self-center shrink-0 cursor-pointer"
                      >
                        {copiedField === 'phone' ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Copied</span>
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

                  {/* WhatsApp Row */}
                  {settings.whatsapp && (
                    <div className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <span className="block text-xs text-[#92908A] mb-2">WhatsApp</span>
                        <a
                          href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono-tabular text-lg text-[#171717] hover:text-[#6B272B] transition-colors"
                        >
                          {settings.whatsapp}
                        </a>
                      </div>
                      <a
                        href={`https://wa.me/${settings.whatsapp.replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#171717] hover:text-[#F5F3EE] transition-colors self-start sm:self-center shrink-0"
                      >
                        <span>Message</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  )}

                  {/* Social Channels Row */}
                  {socialChannels.length > 0 && (
                    <div className="py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <span className="text-xs text-[#92908A]">Social</span>
                      <div className="flex flex-wrap items-center gap-6">
                        {socialChannels.map((ch) => (
                          <a
                            key={ch.label}
                            href={ch.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#171717] hover:text-[#6B272B] transition-colors"
                          >
                            <span>{ch.label}</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <PublicFooter settings={settings} />
    </div>
  );
};
