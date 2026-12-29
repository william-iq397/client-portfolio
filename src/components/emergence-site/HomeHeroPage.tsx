import { usePortfolio } from './PortfolioContext';
import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import { EMERGENCE_MEDIA } from './emergenceData';
import {
  CornerWatcherOrb,
  CrescentLoader,
  DarkOrbArtifact,
  FacetedStarArtifact,
  ObsidianLensArtifact,
  SpikyStarArtifact,
} from './emergenceArtifacts';

interface HomeHeroPageProps {
  onStepPage: (path: string) => void;
}

/**
 * Exact orbital arc keyframes for the 4 artifacts matching video 0:10 -> 0:16:
 * - Start grouped above the bowl
 * - Burst dramatically outward to left/right screen edges as the bowl drops (0:13-0:14)
 * - Sweep smoothly back inward to lock into the centered vertical stack (0:15-0:16)
 */
const NAV_ARTIFACTS = [
  {
    id: 'story',
    label: 'story',
    path: '/story',
    xKeys: [-52, -160, -185, 0],
    yKeys: [-42, -55, -110, -138],
    render: () => <SpikyStarArtifact className="w-11 h-11 sm:w-12 sm:h-12" />,
  },
  {
    id: 'projects',
    label: 'projects',
    path: '/projects',
    xKeys: [-2, -195, -210, 0],
    yKeys: [-18, -28, -32, -46],
    render: () => <ObsidianLensArtifact className="w-9 h-12 sm:w-10 sm:h-13" />,
  },
  {
    id: 'shop',
    label: 'shop',
    path: '/shop',
    xKeys: [46, 175, 200, 0],
    yKeys: [-38, -20, 32, 46],
    render: () => <FacetedStarArtifact className="w-11 h-11 sm:w-12 sm:h-12" />,
  },
  {
    id: 'about',
    label: 'about',
    path: '/about',
    xKeys: [26, 200, 180, 0],
    yKeys: [8, 40, 118, 138],
    render: () => <DarkOrbArtifact className="w-11 h-11 sm:w-12 sm:h-12" />,
  },
];

/**
 * Page 1 (/): Frame-accurate recreation of video 0:00 -> 0:17.
 * Zero ghost duplicate figures: central arch owns inset(0 32%), left figure owns
 * inset(0 68% 0 0), right figure owns inset(0 0 0 68%), and a clean #E4E4E4 inner
 * veil clears behind the rising/sinking bowl.
 */
export const HomeHeroPage: React.FC<HomeHeroPageProps> = ({ onStepPage }) => {
  const { homepageContent, siteSettings } = usePortfolio();
  const stageRef = useRef<HTMLDivElement>(null);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setIntroDone(true), 920);
    return () => window.clearTimeout(timer);
  }, []);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 95,
    damping: 28,
    mass: 0.38,
  });

  const rawMouseX = useMotionValue(0);
  const rawMouseY = useMotionValue(0);
  const mx = useSpring(rawMouseX, { stiffness: 55, damping: 20 });
  const my = useSpring(rawMouseY, { stiffness: 55, damping: 20 });
  const parallaxX = useTransform(mx, (v) => v * -8);
  const parallaxY = useTransform(my, (v) => v * -5);

  // Split & zoom choreography (0:09 -> 0:16)
  const leftSplitX = useTransform(smoothProgress, [0.05, 0.44], ['0%', '-48vw']);
  const rightSplitX = useTransform(smoothProgress, [0.05, 0.44], ['0%', '48vw']);
  const figuresOpacity = useTransform(smoothProgress, [0.24, 0.48], [1, 0]);

  const archScale = useTransform(smoothProgress, [0.08, 0.62], [1, 1.95]);
  const archOpacity = useTransform(smoothProgress, [0.3, 0.62], [1, 0]);

  const bowlY = useTransform(smoothProgress, [0.08, 0.64], [0, 520]);
  const bowlScale = useTransform(smoothProgress, [0.08, 0.64], [1, 2.25]);
  const bowlOpacity = useTransform(smoothProgress, [0.42, 0.68], [1, 0]);

  const orbTopY = useTransform(smoothProgress, [0, 0.34], [0, -170]);
  const orbTopOpacity = useTransform(smoothProgress, [0, 0.3], [0.95, 0]);

  const quoteOpacity = useTransform(smoothProgress, [0, 0.3, 0.5], [1, 0.9, 0]);
  const quoteY = useTransform(smoothProgress, [0, 0.5], [0, -56]);

  // Dramatic outward burst -> inward lock-in for the 4 artifacts (0:12 -> 0:16)
  const art0X = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[0].xKeys);
  const art0Y = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[0].yKeys);
  const art1X = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[1].xKeys);
  const art1Y = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[1].yKeys);
  const art2X = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[2].xKeys);
  const art2Y = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[2].yKeys);
  const art3X = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[3].xKeys);
  const art3Y = useTransform(smoothProgress, [0.08, 0.38, 0.66, 0.88], NAV_ARTIFACTS[3].yKeys);
  const artCoords = [
    { x: art0X, y: art0Y },
    { x: art1X, y: art1Y },
    { x: art2X, y: art2Y },
    { x: art3X, y: art3Y },
  ];

  const labelsOpacity = useTransform(smoothProgress, [0.7, 0.92], [0, 1]);
  const navPointerEvents = useTransform(smoothProgress, (v) =>
    v > 0.62 ? 'auto' : 'none'
  );
  const scrollHintOpacity = useTransform(smoothProgress, [0, 0.14], [1, 0]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    rawMouseX.set(((e.clientX - r.left) / r.width - 0.5) * 2);
    rawMouseY.set(((e.clientY - r.top) / r.height - 0.5) * 2);
  };

  return (
    <div
      ref={stageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => {
        rawMouseX.set(0);
        rawMouseY.set(0);
      }}
      className="relative w-full h-[290vh] bg-[#E4E4E4] text-[#121212] font-emergence"
    >
      {/* 3-beat dot -> crescent arc -> dot intro loader (0:04 -> 0:08) */}
      <AnimatePresence>
        {!introDone && (
          <motion.div
            key="hero-intro-loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <CrescentLoader showLabel label={homepageContent.heroHeading || siteSettings.studioName || siteSettings.designerName || "Welcome"} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Sticky full-viewport stage */}
      <div className="sticky top-0 h-[100dvh] w-full overflow-hidden flex items-center justify-center">
        {/* Giant corner watcher orbs peering down at top corners (0:00) */}
        <motion.div
          style={{ y: orbTopY, opacity: orbTopOpacity }}
          aria-hidden="true"
          className="pointer-events-none fixed top-[-44px] sm:top-[-54px] left-[-28px] sm:left-[-10px] z-[8]"
        >
          <CornerWatcherOrb className="w-28 h-28 sm:w-36 sm:h-36" />
        </motion.div>
        <motion.div
          style={{ y: orbTopY, opacity: orbTopOpacity }}
          aria-hidden="true"
          className="pointer-events-none fixed top-[-44px] sm:top-[-54px] right-[-28px] sm:right-[-10px] z-[8]"
        >
          <CornerWatcherOrb className="w-28 h-28 sm:w-36 sm:h-36" />
        </motion.div>

        {/* Center archway ONLY (clipped inset 0 32% so figures never double up behind split layers!) */}
        <motion.div
          style={{
            scale: archScale,
            opacity: archOpacity,
            x: parallaxX,
            y: parallaxY,
            clipPath: 'inset(0 30% 0 30%)',
            willChange: 'transform, opacity',
          }}
          className="absolute inset-0 z-[1] flex items-center justify-center pointer-events-none"
        >
          <img
            src={EMERGENCE_MEDIA.heroScene}
            alt="Monochrome stippled archway sanctuary"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center select-none"
          />
          {/* Clean #E4E4E4 arch interior mask so dynamic bowl & 4 artifacts float cleanly with zero ghosting */}
          <div
            aria-hidden="true"
            className="absolute inset-x-[38%] top-[24%] bottom-[12%] rounded-t-[999px] bg-[#E4E4E4]/95"
          />
        </motion.div>

        {/* Left hooded figure slice parting LEFT on scroll (zero overlap with center arch) */}
        <motion.div
          style={{
            x: leftSplitX,
            opacity: figuresOpacity,
            clipPath: 'inset(0 70% 0 0)',
            willChange: 'transform, opacity',
          }}
          aria-hidden="true"
          className="absolute inset-0 z-[2] pointer-events-none"
        >
          <img
            src={EMERGENCE_MEDIA.heroScene}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center select-none"
          />
        </motion.div>

        {/* Right hooded figure slice parting RIGHT on scroll (zero overlap with center arch) */}
        <motion.div
          style={{
            x: rightSplitX,
            opacity: figuresOpacity,
            clipPath: 'inset(0 0 0 70%)',
            willChange: 'transform, opacity',
          }}
          aria-hidden="true"
          className="absolute inset-0 z-[2] pointer-events-none"
        >
          <img
            src={EMERGENCE_MEDIA.heroScene}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center select-none"
          />
        </motion.div>

        {/* Centered poetic quote inside the arch */}
        <motion.div
          style={{ opacity: quoteOpacity, y: quoteY }}
          className="absolute inset-x-0 top-[30%] sm:top-[32%] z-[5] flex flex-col items-center px-6 text-center pointer-events-none"
        >
          <p className="font-emergence text-[15px] sm:text-lg md:text-xl font-light tracking-[0.03em] text-[#121212]">
            {homepageContent.heroHeading || siteSettings.studioName || siteSettings.designerName || "Welcome"}
          </p>
          {homepageContent.heroSubtitle && <p className="mt-2 text-sm font-emergence">{homepageContent.heroSubtitle}</p>}
        </motion.div>

        {/* Floating stippled bowl base sinking & scaling dramatically down off bottom edge (0:11 -> 0:13) */}
        <motion.div
          style={{ y: bowlY, scale: bowlScale, opacity: bowlOpacity }}
          aria-hidden="true"
          className="pointer-events-none absolute top-[57%] sm:top-[58%] z-[4] flex flex-col items-center"
        >
          <svg viewBox="0 0 220 110" className="w-40 sm:w-56 h-auto text-[#0C0C0C]" fill="currentColor">
            <defs>
              <radialGradient id="emBowlShade" cx="50%" cy="20%" r="75%">
                <stop offset="0%" stopColor="#424242" />
                <stop offset="55%" stopColor="#141414" />
                <stop offset="100%" stopColor="#050505" />
              </radialGradient>
            </defs>
            <path d="M110 4 C104 28, 92 42, 68 46 H152 C128 42, 116 28, 110 4 Z" fill="url(#emBowlShade)" />
            <rect x="22" y="46" width="176" height="5" rx="2.5" fill="#0B0B0B" />
            <path d="M26 51 C32 96, 188 96, 194 51 Z" fill="url(#emBowlShade)" />
            <circle cx="64" cy="90" r="9" fill="#090909" />
            <circle cx="110" cy="95" r="11" fill="#090909" />
            <circle cx="156" cy="90" r="9" fill="#090909" />
          </svg>
        </motion.div>

        {/* 4 ORBITING STIPPLED ARTIFACTS: Burst wide left/right -> sweep back into vertical stack */}
        <motion.nav
          aria-label="Primary pages"
          style={{ pointerEvents: navPointerEvents }}
          className="relative z-10 flex items-center justify-center w-full h-full"
        >
          {NAV_ARTIFACTS.map((item, idx) => (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onStepPage(item.path)}
              style={{
                x: artCoords[idx].x,
                y: artCoords[idx].y,
                position: 'absolute',
                willChange: 'transform',
              }}
              whileHover={{ scale: 1.09 }}
              whileTap={{ scale: 0.96 }}
              className="group flex flex-col items-center gap-2 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212] p-2"
            >
              <span
                className="block transition-transform duration-500 ease-out emergence-levitate"
                style={{ animationDelay: `${idx * 0.55}s` }}
              >
                {item.render()}
              </span>
              <motion.span
                style={{ opacity: labelsOpacity }}
                className="font-emergence text-[13px] sm:text-sm font-light tracking-[0.14em] lowercase text-[#121212] group-hover:opacity-60 transition-opacity whitespace-nowrap"
              >
                {item.label}
              </motion.span>
            </motion.button>
          ))}
        </motion.nav>

        {/* Whisper-quiet initial scroll cue */}
        <motion.button
          type="button"
          style={{ opacity: scrollHintOpacity }}
          onClick={() =>
            window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' })
          }
          className="absolute bottom-5 left-1/2 -translate-x-1/2 z-10 font-emergence text-[11px] font-light tracking-[0.28em] lowercase text-[#121212]/70 bg-[#E4E4E4]/78 px-3 py-1 cursor-pointer hover:text-[#121212] transition-colors"
        >
          scroll
        </motion.button>
      </div>
    </div>
  );
};
