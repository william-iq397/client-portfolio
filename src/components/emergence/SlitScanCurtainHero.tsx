import React, { useMemo, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { optimizeMediaUrl } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import type { HomepageContent, MediaAsset, Project, SiteSettings } from '../../types/portfolio';

interface SlitScanCurtainHeroProps {
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  projects: Project[];
  media: MediaAsset[];
  onNavigate: (sectionId: string) => void;
  onSelectProject: (project: Project) => void;
}

interface StripSpec {
  id: number;
  normalizedSide: number; // -1 (far left) .. 0 (center) .. +1 (far right)
  baseXPercent: number;
  widthPercent: number;
  heightVh: number;
  baseYOffsetVh: number;
  verticalDirection: 1 | -1;
  partDistancePx: number;
  project?: Project;
  imageUrl: string;
  bgPosX: number;
  fallbackTone: string;
  hideOnMobile: boolean;
}

const TOTAL_STRIPS = 30;
const MONO_TONES = [
  '#C9C9C9',
  '#8A8A8A',
  '#B6B6B6',
  '#5A5A5A',
  '#D2D2D2',
  '#707070',
  '#A2A2A2',
  '#454545',
];

interface CurtainStripProps {
  strip: StripSpec;
  scrollProgress: MotionValue<number>;
  mouseX: MotionValue<number>;
  mouseY: MotionValue<number>;
  onHover: (project: Project | null) => void;
  onSelect: (project?: Project) => void;
}

const CurtainStrip: React.FC<CurtainStripProps> = ({
  strip,
  scrollProgress,
  mouseX,
  mouseY,
  onHover,
  onSelect,
}) => {
  const xScroll = useTransform(scrollProgress, [0, 0.85], [0, strip.partDistancePx]);
  const yScroll = useTransform(
    scrollProgress,
    [0, 1],
    [0, strip.verticalDirection * (65 + Math.abs(strip.normalizedSide) * 140)]
  );
  const opacity = useTransform(scrollProgress, [0, 0.72, 1], [0.96, 0.88, 0.25]);
  const scaleY = useTransform(scrollProgress, [0, 0.85], [1, 1.08]);

  const depth = 0.25 + Math.abs(strip.normalizedSide) * 0.75;
  const xPointer = useTransform(mouseX, (v) => v * depth * 16);
  const yPointer = useTransform(mouseY, (v) => v * depth * 10 * strip.verticalDirection);

  const isInteractive = Boolean(strip.project);

  return (
    <motion.div
      style={{
        position: 'absolute',
        left: `${strip.baseXPercent}%`,
        top: '50%',
        width: `${strip.widthPercent}%`,
        height: `${strip.heightVh}vh`,
        marginTop: `-${strip.heightVh / 2}vh`,
        x: xScroll,
        y: yScroll,
        opacity,
        scaleY,
        willChange: 'transform, opacity',
      }}
      className={strip.hideOnMobile ? 'hidden sm:block' : 'block'}
    >
      <motion.button
        type="button"
        onClick={() => onSelect(strip.project)}
        onMouseEnter={() => onHover(strip.project || null)}
        onMouseLeave={() => onHover(null)}
        onFocus={() => onHover(strip.project || null)}
        onBlur={() => onHover(null)}
        tabIndex={isInteractive ? 0 : -1}
        aria-label={strip.project ? `View project: ${strip.project.title}` : undefined}
        style={{
          x: xPointer,
          y: yPointer,
          transform: `translate3d(0, ${strip.baseYOffsetVh}vh, 0)`,
          backgroundColor: strip.fallbackTone,
          ...(strip.imageUrl
            ? {
                backgroundImage: `url("${strip.imageUrl}")`,
                backgroundSize: '420px 100%',
                backgroundPosition: `${strip.bgPosX}% center`,
                backgroundRepeat: 'no-repeat',
              }
            : {}),
        }}
        className={`w-full h-full block border-0 p-0 m-0 transition-[filter,transform] duration-300 ${
          isInteractive
            ? 'cursor-pointer hover:brightness-105 hover:contrast-110 focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212]'
            : 'pointer-events-none'
        }`}
      />
    </motion.div>
  );
};

export const SlitScanCurtainHero: React.FC<SlitScanCurtainHeroProps> = ({
  siteSettings,
  homepageContent,
  projects,
  media,
  onNavigate,
  onSelectProject,
}) => {
  const stageRef = useRef<HTMLElement>(null);
  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end start'],
  });

  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const smoothMouseX = useSpring(rawMouseX, { stiffness: 60, damping: 20, mass: 0.5 });
  const smoothMouseY = useSpring(rawMouseY, { stiffness: 60, damping: 20, mass: 0.5 });

  // Center poetic text gracefully expands and softens out as user scrolls past curtain
  const centerScale = useTransform(scrollYProgress, [0, 0.55], [1, 1.045]);
  const centerOpacity = useTransform(scrollYProgress, [0, 0.65, 0.92], [1, 0.92, 0.08]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.16], [1, 0]);

  const coverPool = useMemo(() => {
    const items: { project: Project; url: string }[] = [];
    for (const p of projects) {
      if (p.coverImageUrl) {
        const asset = p.coverMediaId ? media.find((m) => m.id === p.coverMediaId) : undefined;
        if (!isVideoMedia(asset?.mimeType, p.coverImageUrl)) {
          items.push({ project: p, url: optimizeMediaUrl(p.coverImageUrl, 960, false) });
        }
      }
      if (items.length < 1 && p.media?.length) {
        const firstImg = p.media.find((m) => !isVideoMedia(m.mimeType, m.originalUrl));
        if (firstImg?.originalUrl) {
          items.push({ project: p, url: optimizeMediaUrl(firstImg.originalUrl, 960, false) });
        }
      }
    }
    return items;
  }, [projects, media]);

  const strips = useMemo<StripSpec[]>(() => {
    const half = TOTAL_STRIPS / 2;
    const list: StripSpec[] = [];

    for (let i = 0; i < TOTAL_STRIPS; i++) {
      const isLeft = i < half;
      const sideRank = isLeft ? half - 1 - i : i - half; // 0 nearest center, half-1 outer edge
      const normalized = (i - (TOTAL_STRIPS - 1) / 2) / ((TOTAL_STRIPS - 1) / 2); // -1..1

      // Create Emergence's woven curtain rhythm: slender strips with varied heights flanking a serene center
      const xPosition = isLeft
        ? 1.5 + i * 2.15
        : 66.5 + (i - half) * 2.15;

      const widthPercent =
        sideRank % 5 === 0 ? 1.85 : sideRank % 3 === 0 ? 1.25 : sideRank % 2 === 0 ? 0.9 : 0.72;

      // Deterministic pseudo-random architectural heights
      const seed = (i * 37 + 13) % 100;
      const heightVh = 44 + (seed % 38);
      const baseYOffsetVh = ((seed % 23) - 11) * 0.9;
      const verticalDirection: 1 | -1 = i % 2 === 0 ? -1 : 1;

      const dirSign = isLeft ? -1 : 1;
      const partDistancePx = dirSign * (90 + sideRank * 26);

      const poolEntry =
        coverPool.length > 0 ? coverPool[(i + Math.floor(i / 3)) % coverPool.length] : undefined;

      list.push({
        id: i,
        normalizedSide: normalized,
        baseXPercent: Math.max(0.4, Math.min(98, xPosition)),
        widthPercent,
        heightVh,
        baseYOffsetVh,
        verticalDirection,
        partDistancePx,
        project: poolEntry?.project,
        imageUrl: poolEntry?.url || '',
        bgPosX: 8 + ((i * 29) % 84),
        fallbackTone: MONO_TONES[i % MONO_TONES.length],
        hideOnMobile: i % 2 === 1,
      });
    }

    return list;
  }, [coverPool]);

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    rawMouseX.set(nx);
    rawMouseY.set(ny);
  };

  const handleMouseLeave = () => {
    rawMouseX.set(0);
    rawMouseY.set(0);
    setHoveredProject(null);
  };

  const studioTitle = (
    siteSettings.studioName ||
    homepageContent.heroHeading ||
    siteSettings.designerName ||
    ''
  ).trim();
  const epigraph = (
    homepageContent.philosophyStatement ||
    homepageContent.heroSubtitle ||
    ''
  ).trim();
  const kicker = (homepageContent.heroKicker || siteSettings.location || '').trim();

  return (
    <section
      id="top"
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[135vh] sm:min-h-[160vh] bg-[#E4E4E4]"
      aria-label="Opening exhibition curtain"
    >
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden flex items-center justify-center">
        {/* Subtle vertical architectural guide lines across the #E4E4E4 canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.045]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #121212 1px, transparent 1px)',
            backgroundSize: '12.5% 100%',
          }}
        />

        {/* Signature slit-scan vertical curtain strips */}
        <div className="absolute inset-0 z-0 overflow-hidden">
          {strips.map((strip) => (
            <CurtainStrip
              key={strip.id}
              strip={strip}
              scrollProgress={scrollYProgress}
              mouseX={smoothMouseX}
              mouseY={smoothMouseY}
              onHover={setHoveredProject}
              onSelect={(proj) => {
                if (proj) onSelectProject(proj);
              }}
            />
          ))}
        </div>

        {/* Soft center gallery vignette keeping display typography crystal-legible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(ellipse 46% 58% at 50% 50%, rgba(228,228,228,0.92) 0%, rgba(228,228,228,0.72) 55%, rgba(228,228,228,0) 100%)',
          }}
        />

        {/* Centered poetic epigraph & ultra-minimal navigation */}
        <motion.div
          style={{ scale: centerScale, opacity: centerOpacity }}
          className="relative z-10 max-w-xl px-6 sm:px-10 text-center flex flex-col items-center gap-6"
        >
          {kicker && (
            <p className="font-emergence text-[11px] font-light tracking-[0.28em] uppercase text-[#4F4F4F]">
              {kicker}
            </p>
          )}

          {studioTitle && (
            <h1 className="font-emergence text-4xl sm:text-6xl md:text-[64px] font-extralight tracking-[0.12em] uppercase text-[#121212] leading-[1.08] text-balance">
              {studioTitle}
            </h1>
          )}

          {epigraph && (
            <p className="font-emergence text-base sm:text-xl font-light italic tracking-[0.02em] text-[#2B2B2B] leading-[1.55] max-w-md text-balance">
              {epigraph}
            </p>
          )}

          {/* Minimal lowercase anchor links mirroring Emergence Page 1 */}
          <nav
            aria-label="Primary sections"
            className="pt-2 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[12px] sm:text-[13px] font-light tracking-[0.18em] lowercase text-[#121212]"
          >
            {[
              { id: 'story', label: 'story' },
              { id: 'projects', label: 'projects' },
              { id: 'capabilities', label: 'clients' },
              { id: 'about', label: 'about' },
              { id: 'contact', label: 'contact' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="emergence-link cursor-pointer py-0.5 hover:opacity-65 transition-opacity whitespace-nowrap"
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Subtle dynamic caption when hovering a woven strip */}
          <div className="h-5 flex items-center justify-center">
            {hoveredProject && (
              <motion.p
                key={hoveredProject.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="font-emergence text-[11px] tracking-[0.18em] uppercase text-[#4F4F4F]"
              >
                {hoveredProject.title}
                {hoveredProject.year ? ` · ${hoveredProject.year}` : ''}
              </motion.p>
            )}
          </div>
        </motion.div>

        {/* Quiet scroll cue */}
        <motion.button
          type="button"
          onClick={() => onNavigate('story')}
          style={{ opacity: cueOpacity }}
          aria-label="Scroll to story"
          className="absolute bottom-7 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-2 text-[#4F4F4F] hover:text-[#121212] transition-colors cursor-pointer"
        >
          <span className="font-emergence text-[10px] tracking-[0.26em] uppercase">
            scroll
          </span>
          <ArrowDown className="w-3.5 h-3.5 stroke-[1.3] emergence-float" />
        </motion.button>
      </div>
    </section>
  );
};
