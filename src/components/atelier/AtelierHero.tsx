import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Play } from 'lucide-react';
import { INK_EASE, InkUnderlineFlourish } from './AtelierPrimitives';
import { EditorialImage } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';
import { playNibScratch, playPinTick } from '../../lib/atelierAudio';
import type { HomepageContent, Project, SiteSettings } from '../../types/portfolio';

export interface HeroMediaItem {
  project: Project;
  url: string;
  alt: string;
  mimeType?: string;
  driveFileId?: string;
  focalPoint?: { x: number; y: number };
  cropSettings?: Project['media'][number]['cropSettings'];
}

interface AtelierHeroProps {
  hp: HomepageContent;
  settings: SiteSettings;
  heroItems: HeroMediaItem[];
  hasWork: boolean;
  hasAbout: boolean;
  onScrollTo: (sectionId: string) => void;
}

const ROMAN = ['I', 'II', 'III'];

export const AtelierHero: React.FC<AtelierHeroProps> = ({
  hp,
  settings,
  heroItems,
  hasWork,
  hasAbout,
  onScrollTo,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { constrained } = useNetworkQuality();
  const [activeIndex, setActiveIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);

  const safeIdx = heroItems.length > 0 ? activeIndex % heroItems.length : 0;
  const current = heroItems[safeIdx];
  const currentIsVideo = current ? isVideoMedia(current.mimeType, current.url) : false;

  useEffect(() => {
    setShowVideo(false);
  }, [safeIdx]);

  // Subtle ambient auto-cycle when there are multiple featured stills (never interrupts active video)
  useEffect(() => {
    if (prefersReducedMotion || heroItems.length <= 1 || showVideo) return;
    const id = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % heroItems.length);
    }, 6500);
    return () => window.clearInterval(id);
  }, [heroItems.length, prefersReducedMotion, showVideo]);

  const handleSelectSlide = (idx: number) => {
    playPinTick();
    setActiveIndex(idx);
  };

  return (
    <section
      id="hero"
      className="relative pt-10 md:pt-16 pb-16 md:pb-24 overflow-hidden atelier-drafting-grid"
    >
      {/* Subtle architectural drafting arcs directly over the parchment */}
      <div
        className="absolute inset-0 pointer-events-none select-none overflow-hidden"
        aria-hidden="true"
      >
        <svg
          className="absolute inset-0 w-full h-full opacity-35"
          viewBox="0 0 1440 760"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <motion.path
            d="M-40,680 Q460,520 740,260 T1480,140"
            stroke="#243854"
            strokeOpacity="0.28"
            strokeWidth="1"
            initial={prefersReducedMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.8, ease: INK_EASE }}
          />
          <motion.circle
            cx="980"
            cy="330"
            r="260"
            stroke="#A98340"
            strokeOpacity="0.22"
            strokeWidth="0.9"
            strokeDasharray="4 7"
            initial={prefersReducedMotion ? false : { pathLength: 0, rotate: -15 }}
            animate={{ pathLength: 1, rotate: 0 }}
            transition={{ duration: 2.1, ease: INK_EASE }}
          />
        </svg>
      </div>

      <div className="relative z-10 max-w-[1380px] mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
          {/* LEFT: Calligraphy Studio Heading & Actions */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.78, ease: INK_EASE }}
            className={`${
              current ? 'lg:col-span-6' : 'lg:col-span-10'
            } flex flex-col justify-center py-2`}
          >
            {(hp.heroKicker || settings.location) && (
              <p className="font-mono-tabular text-[11px] tracking-[0.18em] uppercase text-[#556B84] mb-5">
                {hp.heroKicker || settings.location}
              </p>
            )}

            {hp.heroHeading ? (
              <div className="mb-6">
                <h1 className="font-serif-editorial text-[clamp(2.85rem,5.4vw,5rem)] leading-[1.03] tracking-[-0.02em] font-medium text-[#162336] text-balance">
                  {hp.heroHeading}
                </h1>
                {/* Animated fountain-pen underline flourish */}
                <div className="mt-4 flex items-center gap-3">
                  <InkUnderlineFlourish delay={0.35} />
                  {!prefersReducedMotion && (
                    <motion.svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      initial={{ opacity: 0, x: -16, y: 6 }}
                      animate={{ opacity: [0, 1, 0.85], x: 0, y: 0 }}
                      transition={{ duration: 0.9, delay: 0.55, ease: INK_EASE }}
                      className="text-[#A98340] shrink-0"
                      aria-hidden="true"
                    >
                      <path
                        d="M12 2L19 15L15 22H9L5 15L12 2Z"
                        fill="#C9A45A"
                        fillOpacity="0.35"
                        stroke="#7C5A21"
                        strokeWidth="1.2"
                      />
                      <line x1="12" y1="2" x2="12" y2="14" stroke="#162336" strokeWidth="1.1" />
                      <circle cx="12" cy="14" r="1.4" fill="#162336" />
                    </motion.svg>
                  )}
                </div>
              </div>
            ) : settings.studioName ? (
              <div className="mb-6">
                <h1 className="font-ink-script text-[clamp(3.6rem,7vw,6.2rem)] leading-[0.95] text-[#162336]">
                  {settings.studioName}
                </h1>
                <InkUnderlineFlourish delay={0.35} className="mt-3" />
              </div>
            ) : null}

            {hp.heroSubtitle && (
              <p className="text-base md:text-[17px] text-[#3E4856] leading-[1.7] max-w-xl mb-9">
                {hp.heroSubtitle}
              </p>
            )}

            {(hp.heroPrimaryCtaLabel || hp.heroSecondaryCtaLabel) && (
              <div className="flex flex-wrap items-center gap-6 pt-1">
                {hp.heroPrimaryCtaLabel && hasWork && (
                  <button
                    type="button"
                    onClick={() => {
                      playNibScratch();
                      onScrollTo('work');
                    }}
                    className="group relative inline-flex items-center gap-2.5 px-7 py-3.5 text-xs font-medium tracking-wide bg-[#162336] text-[#FBF6EC] hover:bg-[#243854] transition-all duration-200 cursor-pointer whitespace-nowrap shrink-0 shadow-[0_10px_24px_-12px_rgba(22,35,54,0.55)]"
                  >
                    <span>{hp.heroPrimaryCtaLabel}</span>
                    <ArrowDown className="w-3.5 h-3.5 group-hover:translate-y-0.5 transition-transform" />
                  </button>
                )}

                {hp.heroSecondaryCtaLabel && hasAbout && (
                  <button
                    type="button"
                    onClick={() => {
                      playNibScratch();
                      onScrollTo('about');
                    }}
                    className="group inline-flex items-center gap-2 text-xs font-medium text-[#162336] hover:text-[#243854] pb-1 border-b border-[#162336]/35 hover:border-[#A98340] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{hp.heroSecondaryCtaLabel}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </button>
                )}
              </div>
            )}
          </motion.div>

          {/* RIGHT: Featured Showreel Plate pinned directly on the parchment */}
          {current && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 18, rotate: -1.4 }}
              animate={{ opacity: 1, y: 0, rotate: -0.8 }}
              transition={{ duration: 0.9, delay: 0.15, ease: INK_EASE }}
              className="lg:col-span-6 relative"
            >
              <div className="relative mx-auto w-full max-w-[600px] group">
                {/* Translucent archival masking tape strips */}
                <span
                  aria-hidden="true"
                  className="atelier-tape absolute -top-3.5 left-10 w-24 h-6 -rotate-6 z-20 pointer-events-none"
                />
                <span
                  aria-hidden="true"
                  className="atelier-tape absolute -top-3 right-10 w-20 h-6 rotate-6 z-20 pointer-events-none"
                />

                {/* Archival Polaroid / Showreel Matte Frame */}
                <div className="relative z-10 atelier-polaroid p-3 pb-4 md:p-4 md:pb-5 transition-transform duration-500 ease-out group-hover:rotate-[0.6deg] group-hover:-translate-y-1">
                  <div className="relative aspect-[16/10] bg-[#1C2735] overflow-hidden">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={current.project.id}
                      initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98 }}
                      transition={{ duration: 0.45, ease: INK_EASE }}
                      className="w-full h-full relative"
                    >
                      {currentIsVideo && !constrained && showVideo ? (
                        <video
                          src={current.url}
                          controls
                          autoPlay
                          playsInline
                          className="w-full h-full object-cover bg-[#162336]"
                        />
                      ) : (
                        <Link
                          to={`/work/${current.project.slug}`}
                          onClick={(e) => {
                            if (currentIsVideo && !showVideo) {
                              e.preventDefault();
                              playPinTick();
                              setShowVideo(true);
                            }
                          }}
                          className="block w-full h-full relative"
                        >
                          <EditorialImage
                            src={current.url}
                            alt={current.alt}
                            mimeType={current.mimeType}
                            driveFileId={current.driveFileId}
                            aspectRatio="16:9"
                            customHeight="100%"
                            focalPoint={current.focalPoint}
                            cropSettings={current.cropSettings}
                            preferredWidth={800}
                            variant="atelier"
                            priority
                            videoInteractive={false}
                            containerClassName="w-full h-full"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#162336]/55 via-transparent to-transparent pointer-events-none" />
                          {currentIsVideo && (
                            <span
                              className="absolute inset-0 flex items-center justify-center pointer-events-none"
                              aria-hidden="true"
                            >
                              <span className="w-12 h-12 rounded-full bg-[#FBF6EC]/90 text-[#162336] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                <Play className="w-4 h-4 ml-0.5 fill-current" />
                              </span>
                            </span>
                          )}
                        </Link>
                      )}
                    </motion.div>
                  </AnimatePresence>
                  </div>

                  {/* Caption & slide selector on the Polaroid chin */}
                  <div className="pt-4 px-1 flex items-center justify-between gap-4">
                    <Link
                      to={`/work/${current.project.slug}`}
                      className="inline-flex items-baseline gap-2 text-[#162336] hover:text-[#243854] transition-colors min-w-0"
                    >
                      <span className="font-serif-editorial text-lg md:text-xl font-medium truncate">
                        {current.project.title}
                      </span>
                      {current.project.year && (
                        <span className="font-mono-tabular text-[11px] text-[#5C4E3E] shrink-0">
                          {current.project.year}
                        </span>
                      )}
                    </Link>

                    {heroItems.length > 1 && (
                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        role="tablist"
                        aria-label="Featured preview selector"
                      >
                        {heroItems.map((item, idx) => {
                          const active = idx === safeIdx;
                          return (
                            <button
                              key={item.project.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              onClick={() => handleSelectSlide(idx)}
                              className={`px-2 py-0.5 font-serif-editorial text-xs transition-all cursor-pointer border-b ${
                                active
                                  ? 'text-[#162336] border-[#162336] font-semibold'
                                  : 'text-[#6C6255] border-transparent hover:text-[#162336]'
                              }`}
                            >
                              {ROMAN[idx] || idx + 1}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>

        {/* Philosophy Statement Band */}
        {hp.philosophyStatement && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.8, ease: INK_EASE }}
            className="mt-16 md:mt-24 pt-10 md:pt-14 border-t border-[#162336]/15 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-4">
              {hp.philosophyLabel && (
                <p className="font-mono-tabular text-[11px] uppercase tracking-[0.16em] text-[#556B84]">
                  {hp.philosophyLabel}
                </p>
              )}
            </div>
            <div className="lg:col-span-8">
              <p className="font-serif-editorial italic text-2xl md:text-[2.1rem] leading-[1.35] text-[#162336] text-balance max-w-3xl">
                “{hp.philosophyStatement}”
              </p>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
};
