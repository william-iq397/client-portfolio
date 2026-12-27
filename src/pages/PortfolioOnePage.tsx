import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, LayoutGrid, List, Minus, Plus } from 'lucide-react';
import { PublicNavbar } from '../components/PublicNavbar';
import { PublicFooter } from '../components/PublicFooter';
import { EditorialImage } from '../components/EditorialImage';
import {
  AtelierFloatingControls,
  FountainPenScrollRail,
  INK_EASE,
  InkCursorAtmosphere,
  InkFilterDefs,
  InkReveal,
  InkSectionDivider,
  InkUnderlineFlourish,
} from '../components/atelier/AtelierPrimitives';
import { AtelierHero, HeroMediaItem } from '../components/atelier/AtelierHero';
import { PolaroidCard } from '../components/atelier/PolaroidCard';
import { RubberStampWall } from '../components/atelier/RubberStampWall';
import { PostcardContact } from '../components/atelier/PostcardContact';
import { LedgerWorkIndex } from '../components/atelier/LedgerWorkIndex';
import {
  fetchPublicPortfolio,
  getCachedPublicPortfolio,
} from '../services/portfolioService';
import type { PublicPortfolioBundle } from '../services/portfolioService';
import { applySiteSeo } from '../lib/seo';
import { playNibScratch, playPinTick } from '../lib/atelierAudio';
import type { MediaAsset, Project } from '../types/portfolio';

export const PortfolioOnePage: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const location = useLocation();

  const initialCache = getCachedPublicPortfolio();
  const [bundle, setBundle] = useState<PublicPortfolioBundle | null>(initialCache);
  const [loaded, setLoaded] = useState<boolean>(Boolean(initialCache));
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [workView, setWorkView] = useState<'gallery' | 'ledger'>('gallery');
  const [openServiceId, setOpenServiceId] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<string>('hero');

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

  useEffect(() => {
    if (loaded && location.hash) {
      const targetId = location.hash.replace('#', '');
      setTimeout(() => {
        const el = document.getElementById(targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [loaded, location.hash]);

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

  const heroItems: HeroMediaItem[] = useMemo(() => {
    return featuredProjects.map((project) => {
      const m = getCoverMedia(project);
      return {
        project,
        url: m.url,
        alt: m.alt,
        mimeType: m.mimeType,
        driveFileId: m.driveFileId,
        focalPoint: m.focalPoint,
        cropSettings: m.cropSettings,
      };
    });
  }, [featuredProjects, mediaLookup]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!loaded) {
    return (
      <div className="atelier-root min-h-screen flex items-center justify-center px-6">
        <div className="flex flex-col items-center gap-4">
          <div className="w-7 h-7 border-2 border-[#162336]/20 border-t-[#162336] rounded-full animate-spin" />
          <p className="font-serif-editorial italic text-base text-[#5C4E3E]">
            Preparing ink & parchment…
          </p>
        </div>
      </div>
    );
  }

  if (!bundle) {
    return (
      <div className="atelier-root min-h-screen flex items-center justify-center px-6">
        <div className="text-center max-w-md space-y-4">
          <p className="text-sm text-[#5C4E3E]">Unable to load content from the database.</p>
          <Link
            to="/admin"
            className="inline-flex items-center px-5 py-2.5 text-xs font-medium bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors"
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
    hp.heroKicker || hp.heroHeading || hp.heroSubtitle || hp.philosophyStatement || heroItems.length > 0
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

  const stampItems = about.clients || [];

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
      <div className="atelier-root min-h-screen flex flex-col">
        <PublicNavbar logoText={settings.logoText} visibleSections={[]} />
        <main className="flex-1 flex items-center justify-center px-6 py-24">
          <div className="max-w-md text-center space-y-5 atelier-polaroid p-10">
            <h1 className="font-serif-editorial text-3xl font-medium text-[#162336]">
              {settings.studioName || settings.designerName || 'Studio Ready'}
            </h1>
            <p className="text-sm text-[#5C4E3E] leading-relaxed">
              No content has been published yet. Sign in to the dashboard to add your projects, text, media, and contact details.
            </p>
            <Link
              to="/admin"
              className="inline-flex items-center px-6 py-3 text-xs font-medium bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors"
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
    <div className="atelier-root atelier-desk-frame relative min-h-screen flex flex-col">
      <InkFilterDefs />
      <InkCursorAtmosphere />
      <FountainPenScrollRail visibleSections={visibleSections} />
      <AtelierFloatingControls />

      <div className="relative z-10 flex flex-col flex-1 atelier-paper-border">
        <PublicNavbar
          logoText={settings.logoText}
          activeSection={activeSection}
          visibleSections={visibleSections}
        />

        <main className="flex-1">
          {/* SECTION 1: LIVING INK HERO & SHOWREEL BURST */}
          {hasHero && (
            <AtelierHero
              hp={hp}
              settings={settings}
              heroItems={heroItems}
              hasWork={hasWork}
              hasAbout={hasAbout}
              onScrollTo={scrollToSection}
            />
          )}

          {hasHero && hasFeatured && <InkSectionDivider variant="wash" />}

          {/* SECTION 2: FEATURED — PINNED POLAROID CORKBOARD */}
          {hasFeatured && (
            <section id="featured" className="atelier-cv-section py-16 md:py-24">
              <div className="max-w-[1380px] mx-auto px-6 md:px-12">
                <InkReveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 md:mb-14">
                  <div>
                    {hp.featuredKicker && (
                      <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-2">
                        {hp.featuredKicker}
                      </p>
                    )}
                    {hp.featuredSectionTitle && (
                      <h2 className="font-serif-editorial italic text-4xl md:text-5xl font-medium text-[#162336] text-balance">
                        {hp.featuredSectionTitle}
                      </h2>
                    )}
                    <InkUnderlineFlourish className="mt-2" />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playNibScratch();
                      scrollToSection('work');
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#162336] hover:text-[#7E2A2B] border-b border-[#162336]/35 hover:border-[#7E2A2B] pb-0.5 transition-colors self-start md:self-auto cursor-pointer"
                  >
                    <span>Explore Full Archive ({bundle.projects.length})</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </InkReveal>

                {/* Warm Corkboard Panel Holding Pinned Polaroid Prints */}
                <div className="atelier-corkboard p-6 sm:p-10 md:p-14 rounded-sm relative">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 md:gap-9 lg:gap-10 items-start pt-4">
                    {featuredProjects.map((project, index) => {
                      const media = getCoverMedia(project);
                      const catNames = project.categoryIds
                        .map((cid) => categoryLookup.get(cid))
                        .filter(Boolean)
                        .slice(0, 2)
                        .join(' · ');
                      return (
                        <PolaroidCard
                          key={project.id}
                          project={project}
                          mediaUrl={media.url}
                          mediaAlt={media.alt}
                          mimeType={media.mimeType}
                          driveFileId={media.driveFileId}
                          focalPoint={media.focalPoint}
                          cropSettings={media.cropSettings}
                          categoriesText={catNames}
                          index={index}
                          aspectRatio={project.coverAspectRatio || '4:3'}
                          preferredWidth={640}
                          pinVariant={index === 1 ? 'paperclip' : 'brass'}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          )}

          {hasWork && <InkSectionDivider variant="arc" />}

          {/* SECTION 3: WORK ARCHIVE — POLAROID GALLERY / SKETCHBOOK LEDGER */}
          {hasWork && (
            <section id="work" className="atelier-cv-section py-16 md:py-24">
              <div className="max-w-[1380px] mx-auto px-6 md:px-12">
                <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12 md:mb-16">
                  <div>
                    {hp.workKicker && (
                      <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-2">
                        {hp.workKicker}
                      </p>
                    )}
                    {hp.workTitle && (
                      <h2 className="font-serif-editorial italic text-4xl md:text-5xl font-medium text-[#162336]">
                        {hp.workTitle}
                      </h2>
                    )}
                    <InkUnderlineFlourish className="mt-2" />
                  </div>

                  {/* Interactive Filter Tabs + View Switch */}
                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-5">
                    {bundle.categories.length > 0 && (
                      <div
                        className="flex flex-wrap items-center gap-1"
                        role="tablist"
                        aria-label="Filter projects by category"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={selectedCategoryId === 'all'}
                          onClick={() => {
                            playPinTick();
                            setSelectedCategoryId('all');
                          }}
                          className={`relative px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            selectedCategoryId === 'all'
                              ? 'text-[#162336]'
                              : 'text-[#6C6255] hover:text-[#162336]'
                          }`}
                        >
                          All
                          {selectedCategoryId === 'all' && (
                            <motion.span
                              layoutId="atelier-filter-underline"
                              transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                              className="absolute left-2 right-2 bottom-0 h-[1.5px] bg-[#162336]"
                            />
                          )}
                        </button>
                        {bundle.categories.map((category) => {
                          const active = selectedCategoryId === category.id;
                          return (
                            <button
                              key={category.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => {
                                playPinTick();
                                setSelectedCategoryId(category.id);
                              }}
                              className={`relative px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                active
                                  ? 'text-[#162336]'
                                  : 'text-[#6C6255] hover:text-[#162336]'
                              }`}
                            >
                              {category.name}
                              {active && (
                                <motion.span
                                  layoutId="atelier-filter-underline"
                                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                                  className="absolute left-2 right-2 bottom-0 h-[1.5px] bg-[#162336]"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Gallery vs Ledger View Switch */}
                    <div
                      className="inline-flex items-center gap-1 border border-[#162336]/16 p-0.5 bg-[#FAF6EE]/70"
                      role="group"
                      aria-label="Work layout view"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          playPinTick();
                          setWorkView('gallery');
                        }}
                        aria-label="Polaroid gallery view"
                        className={`p-1.5 transition-colors cursor-pointer ${
                          workView === 'gallery'
                            ? 'bg-[#162336] text-[#FBF6EC]'
                            : 'text-[#6C6255] hover:text-[#162336]'
                        }`}
                      >
                        <LayoutGrid className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playPinTick();
                          setWorkView('ledger');
                        }}
                        aria-label="Sketchbook ledger view"
                        className={`p-1.5 transition-colors cursor-pointer ${
                          workView === 'ledger'
                            ? 'bg-[#162336] text-[#FBF6EC]'
                            : 'text-[#6C6255] hover:text-[#162336]'
                        }`}
                      >
                        <List className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {filteredProjects.length === 0 ? (
                  <div className="py-20 text-center atelier-polaroid p-10 max-w-md mx-auto">
                    <p className="font-serif-editorial italic text-2xl text-[#162336] mb-4">
                      No works in this category yet
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedCategoryId('all')}
                      className="px-5 py-2 text-xs font-medium bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-colors cursor-pointer"
                    >
                      Show All Works
                    </button>
                  </div>
                ) : workView === 'ledger' ? (
                  <LedgerWorkIndex
                    items={filteredProjects.map((project) => {
                      const m = getCoverMedia(project);
                      return {
                        project,
                        mediaUrl: m.url,
                        mimeType: m.mimeType,
                        categoriesText: project.categoryIds
                          .map((id) => categoryLookup.get(id))
                          .filter(Boolean)
                          .slice(0, 2)
                          .join(' · '),
                      };
                    })}
                  />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14 pt-4">
                    {filteredProjects.map((project, idx) => {
                      const media = getCoverMedia(project);
                      const catNames = project.categoryIds
                        .map((id) => categoryLookup.get(id))
                        .filter(Boolean)
                        .slice(0, 2)
                        .join(' · ');
                      return (
                        <PolaroidCard
                          key={project.id}
                          project={project}
                          mediaUrl={media.url}
                          mediaAlt={media.alt}
                          mimeType={media.mimeType}
                          driveFileId={media.driveFileId}
                          focalPoint={media.focalPoint}
                          cropSettings={media.cropSettings}
                          categoriesText={catNames}
                          index={idx}
                          aspectRatio={project.coverAspectRatio || '4:3'}
                          preferredWidth={640}
                          pinVariant={idx % 2 === 0 ? 'brass' : 'paperclip'}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {hasAbout && <InkSectionDivider variant="wash" flip />}

          {/* SECTION 4: ABOUT THE CREATOR & BELOVED PARTNERS RUBBER STAMPS */}
          {hasAbout && (
            <section id="about" className="atelier-cv-section py-16 md:py-24">
              <div className="max-w-[1380px] mx-auto px-6 md:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
                  {(about.sectionKicker || about.portraitUrl) && (
                    <InkReveal className="lg:col-span-5">
                      {about.sectionKicker && (
                        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-5">
                          {about.sectionKicker}
                        </p>
                      )}
                      {about.portraitUrl && (
                        <div className="relative max-w-md mx-auto lg:mx-0">
                          {/* Translucent masking tape corners */}
                          <span
                            aria-hidden="true"
                            className="atelier-tape absolute -top-3.5 left-8 w-20 h-6 -rotate-6 z-20"
                          />
                          <span
                            aria-hidden="true"
                            className="atelier-tape absolute -bottom-3 right-8 w-20 h-6 -rotate-3 z-20"
                          />
                          <div className="atelier-polaroid p-3 pb-5 -rotate-[1deg] hover:rotate-0 transition-transform duration-500">
                            <EditorialImage
                              src={about.portraitUrl}
                              alt={settings.designerName || about.headline}
                              aspectRatio="3:4"
                              focalPoint={portraitAsset?.focalPoint || { x: 50, y: 38 }}
                              cropSettings={portraitAsset?.cropSettings}
                              preferredWidth={800}
                              variant="atelier"
                            />
                            {(settings.designerName || settings.location) && (
                              <p className="mt-3 px-1 font-serif-editorial italic text-base text-[#162336]">
                                {[settings.designerName, settings.location]
                                  .filter(Boolean)
                                  .join(' — ')}
                              </p>
                            )}
                          </div>
                        </div>
                      )}
                    </InkReveal>
                  )}

                  <div
                    className={`${
                      about.sectionKicker || about.portraitUrl ? 'lg:col-span-7' : 'lg:col-span-12'
                    } space-y-11`}
                  >
                    {(about.headline || about.biography) && (
                      <InkReveal>
                        {about.headline && (
                          <>
                            <h2 className="font-serif-editorial text-3xl md:text-5xl font-medium tracking-tight text-[#162336] text-balance">
                              {about.headline}
                            </h2>
                            <InkUnderlineFlourish className="mt-3 mb-6" />
                          </>
                        )}
                        {about.biography && (
                          <div className="space-y-4 text-sm md:text-base text-[#3E4856] leading-[1.78] max-w-2xl whitespace-pre-line">
                            {about.biography}
                          </div>
                        )}
                      </InkReveal>
                    )}

                    {about.philosophy && (
                      <InkReveal className="pt-8 border-t border-[#162336]/14">
                        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#556B84] mb-3">
                          Ethos
                        </p>
                        <p className="font-serif-editorial italic text-2xl md:text-[1.75rem] text-[#162336] leading-relaxed max-w-2xl">
                          “{about.philosophy}”
                        </p>
                      </InkReveal>
                    )}

                    {/* Experience Ledger */}
                    {about.experience.length > 0 && (
                      <InkReveal className="pt-8 border-t border-[#162336]/14">
                        <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#556B84] mb-5">
                          Experience
                        </p>
                        <div className="divide-y divide-[#162336]/12 border-b border-[#162336]/12">
                          {about.experience.map((exp) => (
                            <div
                              key={exp.id}
                              className="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-baseline text-sm"
                            >
                              <span className="sm:col-span-4 font-mono-tabular text-xs text-[#556B84]">
                                {exp.period}
                              </span>
                              <span className="sm:col-span-5 font-medium text-[#162336]">
                                {exp.role}
                              </span>
                              <span className="sm:col-span-3 text-xs text-[#5C4E3E] sm:text-right">
                                {[exp.studio, exp.location].filter(Boolean).join(', ')}
                              </span>
                            </div>
                          ))}
                        </div>
                      </InkReveal>
                    )}

                    {/* Disciplines & Tools */}
                    {(about.skills.length > 0 || about.tools.length > 0) && (
                      <InkReveal className="pt-8 border-t border-[#162336]/14 grid grid-cols-1 sm:grid-cols-2 gap-8">
                        {about.skills.length > 0 && (
                          <div>
                            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#556B84] mb-3">
                              Disciplines
                            </p>
                            <p className="text-xs text-[#162336] leading-relaxed">
                              {about.skills.join(' · ')}
                            </p>
                          </div>
                        )}
                        {about.tools.length > 0 && (
                          <div>
                            <p className="font-mono-tabular text-[11px] uppercase tracking-[0.18em] text-[#556B84] mb-3">
                              Tools
                            </p>
                            <p className="text-xs text-[#162336] leading-relaxed">
                              {about.tools.join(' · ')}
                            </p>
                          </div>
                        )}
                      </InkReveal>
                    )}
                  </div>
                </div>

                {/* Beloved Partners — Rubber Stamp Impression Wall (only when clients exist in dashboard) */}
                {stampItems.length > 0 && (
                  <div className="mt-16 md:mt-24 pt-10 border-t border-[#162336]/14">
                    <RubberStampWall
                      items={stampItems}
                      heading="Clients"
                    />
                  </div>
                )}
              </div>
            </section>
          )}

          {hasServices && <InkSectionDivider variant="arc" flip />}

          {/* SECTION 5: SERVICES — EXPANDABLE DRAFTING LEDGER */}
          {hasServices && (
            <section id="services" className="atelier-cv-section py-16 md:py-24">
              <div className="max-w-[1380px] mx-auto px-6 md:px-12">
                <InkReveal className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-14">
                  <div className="lg:col-span-5">
                    {hp.servicesKicker && (
                      <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-[#556B84] mb-2">
                        {hp.servicesKicker}
                      </p>
                    )}
                    {hp.servicesHeading && (
                      <h2 className="font-serif-editorial italic text-4xl md:text-5xl font-medium text-[#162336] text-balance">
                        {hp.servicesHeading}
                      </h2>
                    )}
                    <InkUnderlineFlourish className="mt-2" />
                  </div>
                  {(hp.aboutPreviewHeading || hp.aboutPreviewBody) && (
                    <div className="lg:col-span-7 flex flex-col justify-end gap-2">
                      {hp.aboutPreviewHeading && (
                        <p className="font-serif-editorial text-xl text-[#162336]">
                          {hp.aboutPreviewHeading}
                        </p>
                      )}
                      {hp.aboutPreviewBody && (
                        <p className="text-sm md:text-base text-[#4B5360] max-w-xl leading-relaxed">
                          {hp.aboutPreviewBody}
                        </p>
                      )}
                    </div>
                  )}
                </InkReveal>

                {hp.services.length > 0 && (
                  <div className="border-y border-[#162336]/18 divide-y divide-[#162336]/14">
                    {hp.services.map((service, idx) => {
                      const isOpen = openServiceId === service.id || (openServiceId === null && idx === 0);
                      return (
                        <div key={service.id} className="py-6 md:py-8">
                          <button
                            type="button"
                            onClick={() => {
                              playNibScratch();
                              setOpenServiceId(isOpen ? '' : service.id);
                            }}
                            aria-expanded={isOpen}
                            className="w-full grid grid-cols-12 gap-4 items-center text-left cursor-pointer group"
                          >
                            <span className="col-span-2 sm:col-span-1 font-mono-tabular text-xs text-[#A98340]">
                              {service.number}.
                            </span>
                            <span className="col-span-8 sm:col-span-9 font-serif-editorial text-2xl md:text-3xl font-medium text-[#162336] group-hover:text-[#243854] transition-colors">
                              {service.title}
                            </span>
                            <span className="col-span-2 flex justify-end text-[#162336]">
                              {isOpen ? (
                                <Minus className="w-4 h-4 text-[#A98340]" />
                              ) : (
                                <Plus className="w-4 h-4 text-[#556B84]" />
                              )}
                            </span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={prefersReducedMotion ? false : { opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.3, ease: INK_EASE }}
                                className="overflow-hidden"
                              >
                                <div className="pt-5 grid grid-cols-1 sm:grid-cols-12 gap-6 items-start">
                                  <div className="hidden sm:block sm:col-span-1" />
                                  <div className="sm:col-span-6">
                                    <p className="text-sm md:text-[15px] text-[#3E4856] leading-relaxed">
                                      {service.description}
                                    </p>
                                  </div>
                                  <div className="sm:col-span-5">
                                    <p className="text-xs text-[#5C4E3E] leading-relaxed">
                                      {service.deliverables.join(' · ')}
                                    </p>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          )}

          {hasContact && <InkSectionDivider variant="wash" />}

          {/* SECTION 6: DROP US A LINE — VINTAGE POSTCARD & TORN SLIP */}
          {hasContact && (
            <PostcardContact
              hp={hp}
              settings={settings}
              socialChannels={socialChannels}
            />
          )}
        </main>

        <PublicFooter settings={settings} />
      </div>
    </div>
  );
};
