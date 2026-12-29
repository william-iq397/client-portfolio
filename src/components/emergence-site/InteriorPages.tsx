import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  ARMY_BOOKS_ESSAY,
  ARMY_BOOKS_SLIDES,
  DIGITAL_ART_SERIES,
  EMERGENCE_MEDIA,
  ILLUSTRATED_STORIES,
  STORY_PARAGRAPHS,
  TAPESTRY_COLLECTION,
  type SlideFrame,
} from './emergenceData';
import {
  BloomingLotusPetalSet,
  CheckerStamp,
  DarkOrbArtifact,
  FacesRingArtifact,
  HollowSquareStamp,
  NomenDeviceArtifact,
  PixelCrossStamp,
  RisingLotusSeed,
  StoryCheckeredStage,
} from './emergenceArtifacts';
import { FramedSlideshow } from './FramedSlideshow';
import {
  EmergenceLightbox,
  type EmergenceLightboxSlide,
} from '../emergence/EmergenceLightbox';

/* =====================================================================
   PAGE 2: /story — Exact recreation of video 0:18 -> 0:33
   Left-aligned editorial prose, spiky creature top-right, descending dark orb,
   and sticky bottom checkered floor with gliding stag silhouettes.
   ===================================================================== */
export const StoryPage: React.FC = () => {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const [deerOffset, setDeerOffset] = useState(0);
  const starburstRotate = useTransform(scrollYProgress, [0, 1], [0, 95]);
  const starburstY = useTransform(scrollYProgress, [0, 1], [0, 64]);
  const inlineOrbY = useTransform(scrollYProgress, [0.18, 0.72], [-14, 24]);

  useEffect(() => {
    const unsub = scrollYProgress.on('change', (v) => {
      setDeerOffset(Math.round((v - 0.12) * 195));
    });
    return unsub;
  }, [scrollYProgress]);

  return (
    <section
      ref={containerRef}
      className="relative min-h-[168vh] bg-[#E4E4E4] pt-20 sm:pt-24 pb-72 sm:pb-80 overflow-x-clip"
    >
      {/* Top-right spiky geometric hand-star accent rotating slowly on scroll (0:19 in video) */}
      <motion.div
        style={{ rotate: starburstRotate, y: starburstY }}
        className="pointer-events-none hidden sm:block absolute top-14 right-[8%] md:right-[14%] opacity-90 will-change-transform"
        aria-hidden="true"
      >
        <svg viewBox="0 0 120 110" className="w-28 h-24 md:w-36 md:h-28 text-[#121212]" fill="none" stroke="currentColor" strokeWidth="1.2">
          <polygon points="60,8 70,38 106,24 80,52 108,82 70,68 58,104 48,68 12,80 38,52 16,24 50,38" fill="#FFFFFF" />
          <circle cx="58" cy="54" r="10" fill="#121212" />
          <circle cx="55" cy="51" r="2.8" fill="#FFFFFF" />
        </svg>
      </motion.div>

      <div className="relative z-10 max-w-2xl mx-auto px-6 sm:px-10 space-y-6">
        <div className="space-y-4 pb-6">
          <h1 className="text-2xl sm:text-3xl font-light tracking-[0.22em] uppercase text-[#121212]">
            EMERGENCE
          </h1>
          <p className="text-sm sm:text-base font-light tracking-[0.04em] text-[#222222]">
            The Story of Entering the World of Emergence
          </p>
        </div>

        <div className="space-y-5">
          {STORY_PARAGRAPHS.map((para, idx) => (
            <React.Fragment key={idx}>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45 }}
                className="font-emergence text-[13px] sm:text-[15px] font-light leading-[1.82] text-[#222222]"
              >
                {para}
              </motion.p>
              {idx === 7 && (
                <motion.div
                  style={{ y: inlineOrbY }}
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, amount: 0.35 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="py-10 sm:py-14 flex items-center justify-center"
                  aria-hidden="true"
                >
                  <DarkOrbArtifact className="w-16 h-16 sm:w-20 sm:h-20 opacity-95" />
                </motion.div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Sticky bottom checkered floor + stag silhouettes (0:21 -> 0:32) */}
      <StoryCheckeredStage offsetX={deerOffset} />
    </section>
  );
};

/* =====================================================================
   PAGE 6: /projects — Exact recreation of video 0:38 -> 0:45
   Centered vertical stack of 5 sculptural art icons with lowercase labels.
   ===================================================================== */
export const ProjectsIndexPage: React.FC<{ onStepPage?: (path: string) => void }> = ({
  onStepPage,
}) => {
  const items = [
    {
      id: 'nomen',
      label: 'NOMEN device',
      path: '/digital-art',
      visual: <NomenDeviceArtifact className="w-28 h-28 sm:w-32 sm:h-32" />,
    },
    {
      id: 'rug',
      label: 'emergence rug',
      path: '/rug',
      visual: <FacesRingArtifact className="w-24 h-24 sm:w-28 sm:h-28" />,
    },
    {
      id: 'army-books',
      label: 'army books',
      path: '/army-books',
      visual: (
        <div className="w-24 h-24 sm:w-28 sm:h-28 overflow-hidden bg-[#1A1A1A]">
          <img
            src={EMERGENCE_MEDIA.armySketchbook}
            alt="Army books"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover grayscale contrast-[1.22] brightness-[0.82]"
          />
        </div>
      ),
    },
    {
      id: 'digital-art',
      label: 'digital art',
      path: '/digital-art',
      visual: (
        <div className="w-24 h-24 sm:w-28 sm:h-28 overflow-hidden bg-[#2A2A2A]">
          <img
            src={EMERGENCE_MEDIA.digitalPlate}
            alt="Digital art"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center scale-[1.55] grayscale contrast-[1.15]"
          />
        </div>
      ),
    },
    {
      id: 'stories',
      label: 'stories',
      path: '/stories',
      visual: (
        <div className="w-24 h-24 sm:w-28 sm:h-28 overflow-hidden bg-[#E9E7DF]">
          <img
            src={EMERGENCE_MEDIA.heroScene}
            alt="Stories"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[18%_52%] scale-[1.6] grayscale contrast-[1.1]"
          />
        </div>
      ),
    },
  ];

  return (
    <section className="min-h-screen bg-[#E4E4E4] pt-24 sm:pt-28 pb-28 sm:pb-36 px-6 flex flex-col items-center">
      <div className="flex flex-col items-center gap-14 sm:gap-16">
        {items.map((item, idx) => (
          <motion.button
            key={item.id}
            type="button"
            onClick={() => onStepPage?.(item.path)}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: Math.min(idx * 0.05, 0.2) }}
            whileHover={{ scale: 1.05 }}
            className="group flex flex-col items-center gap-3 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212] p-2"
          >
            <div className="transition-transform duration-300 group-hover:-translate-y-1">
              {item.visual}
            </div>
            <span className="font-emergence text-xs sm:text-sm font-light tracking-[0.08em] text-[#222222] group-hover:opacity-60 transition-opacity">
              {item.label}
            </span>
          </motion.button>
        ))}
      </div>
    </section>
  );
};

/* =====================================================================
   Helper: Scroll-linked parallax full-bleed grayscale photography band
   for `/shop` (video 1:05 -> 1:12).
   ===================================================================== */
interface ParallaxShopBandProps {
  src: string;
  alt: string;
  bgClass: string;
  contrastClass: string;
  children: (progress: ReturnType<typeof useScroll>['scrollYProgress']) => React.ReactNode;
}

const ParallaxShopBand: React.FC<ParallaxShopBandProps> = ({
  src,
  alt,
  bgClass,
  contrastClass,
  children,
}) => {
  const bandRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: bandRef,
    offset: ['start end', 'end start'],
  });
  const photoY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);

  return (
    <section
      ref={bandRef}
      className={`relative w-full h-[68vh] sm:h-[84vh] overflow-hidden ${bgClass}`}
    >
      <motion.img
        src={src}
        alt={alt}
        style={{ y: photoY }}
        referrerPolicy="no-referrer"
        className={`w-full h-[118%] -top-[9%] relative object-cover grayscale ${contrastClass} will-change-transform`}
      />
      {children(scrollYProgress)}
    </section>
  );
};

const ShopStampParallax: React.FC<{
  progress: ReturnType<typeof useScroll>['scrollYProgress'];
  range: [number, number];
  className: string;
  children: React.ReactNode;
}> = ({ progress, range, className, children }) => {
  const y = useTransform(progress, [0, 1], range);
  return (
    <motion.div
      style={{ y }}
      aria-hidden="true"
      className={`pointer-events-none absolute will-change-transform ${className}`}
    >
      {children}
    </motion.div>
  );
};

/* =====================================================================
   PAGE 4: /shop — Exact recreation of video 0:46 -> 1:15
   Collaboration prose -> Airy #E4E4E4 gap with drifting white pixel cross
   -> Full-bleed grayscale photography bands with scroll-linked stamp
   parallax -> Exhibition slideshow poster directly into #000000 footer.
   ===================================================================== */
export const ShopPage: React.FC = () => {
  const gapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: gapProgress } = useScroll({
    target: gapRef,
    offset: ['start end', 'end start'],
  });
  const gapCrossY = useTransform(gapProgress, [0, 1], [36, -54]);
  const gapCrossRotate = useTransform(gapProgress, [0, 1], [0, 90]);

  const posterSlides = useMemo<SlideFrame[]>(
    () => [
      {
        id: 'ep-1',
        src: EMERGENCE_MEDIA.shopScarf,
        alt: 'Exhibition Collection Emergence scarf',
        objectPosition: '50% 50%',
      },
      {
        id: 'ep-2',
        src: EMERGENCE_MEDIA.rugCollector,
        alt: 'Portrait of the Collector tapestry',
        objectPosition: '50% 45%',
      },
      {
        id: 'ep-3',
        src: EMERGENCE_MEDIA.rugArchitect,
        alt: 'The Old Architect tapestry',
        objectPosition: '50% 45%',
      },
      {
        id: 'ep-4',
        src: EMERGENCE_MEDIA.heroScene,
        alt: 'Sanctuary arch engraving',
        objectPosition: '50% 50%',
      },
    ],
    []
  );

  const [posterIdx, setPosterIdx] = useState(0);
  const currentPoster = posterSlides[posterIdx];

  return (
    <div className="bg-[#E4E4E4] text-[#121212]">
      {/* Opening collaboration statement (0:53 in video) */}
      <section className="max-w-lg mx-auto px-6 pt-28 sm:pt-32 pb-16">
        <p className="font-emergence text-sm sm:text-[15px] font-light leading-[1.78] text-[#1F1F1F]">
          We are excited to present our collaboration with{' '}
          <a
            href="https://www.instagram.com/berq_studio/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:opacity-60 transition-opacity"
          >
            @berq_studio
          </a>{' '}
          — a collection inspired by cosmic adventures and the endless pursuit of the unknown.
          Emergence tells the story of brave explorers traveling to mysterious planets, uncovering
          rare artifacts, and creating legends of new worlds. This collection feels like a living
          fantasy, capturing the essence of being a hero in a cosmic saga.
        </p>
      </section>

      {/* Airy #E4E4E4 scroll reveal gap with drifting white pixel cross (0:56–1:04) */}
      <div
        ref={gapRef}
        aria-hidden="true"
        className="relative w-full h-[30vh] sm:h-[38vh] flex items-center justify-center overflow-hidden bg-[#E4E4E4]"
      >
        <motion.div
          style={{ y: gapCrossY, rotate: gapCrossRotate }}
          className="opacity-95 will-change-transform"
        >
          <PixelCrossStamp className="w-10 h-10 sm:w-14 sm:h-14 drop-shadow-[0_1px_1px_rgba(0,0,0,0.06)]" />
        </motion.div>
      </div>

      {/* Band 1: Full-bleed grayscale photography + scroll-parallax pixel cross & checker (1:05–1:08) */}
      <ParallaxShopBand
        src={EMERGENCE_MEDIA.shopScarf}
        alt="Monochrome jacquard knit scarf collaboration"
        bgClass="bg-[#262626]"
        contrastClass="contrast-[1.08]"
      >
        {(progress) => (
          <>
            <ShopStampParallax
              progress={progress}
              range={[78, -96]}
              className="top-[24%] left-[12%] sm:left-[22%]"
            >
              <PixelCrossStamp className="w-9 h-9 sm:w-12 sm:h-12 opacity-95" />
            </ShopStampParallax>
            <ShopStampParallax
              progress={progress}
              range={[-58, 92]}
              className="bottom-[22%] right-[14%] sm:right-[24%]"
            >
              <CheckerStamp className="w-9 h-9 sm:w-12 sm:h-12 opacity-95" />
            </ShopStampParallax>
          </>
        )}
      </ParallaxShopBand>

      {/* Band 2: Full-bleed rug woven detail + scroll-parallax hollow square & cross (1:09–1:12) */}
      <ParallaxShopBand
        src={EMERGENCE_MEDIA.rugCollector}
        alt="Woven tapestry exhibition detail"
        bgClass="bg-[#1F1F1F]"
        contrastClass="contrast-[1.12]"
      >
        {(progress) => (
          <>
            <ShopStampParallax
              progress={progress}
              range={[84, -84]}
              className="top-[24%] right-[12%] sm:right-[20%]"
            >
              <HollowSquareStamp className="w-8 h-8 sm:w-11 sm:h-11 opacity-95" />
            </ShopStampParallax>
            <ShopStampParallax
              progress={progress}
              range={[-64, 96]}
              className="bottom-[26%] left-[14%] sm:left-[22%]"
            >
              <PixelCrossStamp className="w-8 h-8 sm:w-11 sm:h-11 opacity-95" />
            </ShopStampParallax>
          </>
        )}
      </ParallaxShopBand>

      {/* Band 3: Exhibition Collection Poster Slideshow flowing straight into #000000 footer (1:13 -> 1:14) */}
      <section className="relative w-full h-[80vh] sm:h-[90vh] overflow-hidden bg-[#181818]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.img
            key={currentPoster.id}
            src={currentPoster.src}
            alt={currentPoster.alt}
            initial={{ opacity: 0.25, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0.25 }}
            transition={{ duration: 0.45 }}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover grayscale contrast-[1.08]"
          />
        </AnimatePresence>

        {/* Top poster typography overlay mirroring 1:13 */}
        <div className="pointer-events-none absolute inset-x-0 top-0 p-6 sm:p-10 bg-gradient-to-b from-black/60 via-black/25 to-transparent text-white">
          <div className="flex items-start justify-between gap-4 max-w-[1260px] mx-auto">
            <div>
              <p className="text-[10px] sm:text-xs font-light tracking-[0.22em] uppercase opacity-90">
                Exhibition Collection
              </p>
              <h2 className="text-2xl sm:text-4xl font-semibold tracking-[0.06em] uppercase mt-1">
                &ldquo;EMERGENCE&rdquo;
              </h2>
            </div>
            <p className="text-[10px] sm:text-xs font-light tracking-[0.22em] uppercase opacity-90 whitespace-nowrap pt-1">
              XOROMAT + BERQ
            </p>
          </div>
        </div>

        {/* Bottom centered crisp ← → arrows + quiet Inquire link over dark scrim */}
        <div className="absolute inset-x-0 bottom-0 pt-14 pb-8 px-6 sm:px-10 bg-gradient-to-t from-black/65 via-black/20 to-transparent text-white">
          <div className="max-w-[1260px] mx-auto relative flex items-center justify-center gap-8">
            <button
              type="button"
              onClick={() =>
                setPosterIdx((prev) => (prev - 1 + posterSlides.length) % posterSlides.length)
              }
              aria-label="Previous look"
              className="w-10 h-10 flex items-center justify-center hover:opacity-65 transition-opacity cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5 stroke-[1.5]" />
            </button>
            <span className="text-xs tracking-[0.18em] tabular-nums opacity-85">
              {posterIdx + 1} / {posterSlides.length}
            </span>
            <button
              type="button"
              onClick={() => setPosterIdx((prev) => (prev + 1) % posterSlides.length)}
              aria-label="Next look"
              className="w-10 h-10 flex items-center justify-center hover:opacity-65 transition-opacity cursor-pointer"
            >
              <ArrowRight className="w-5 h-5 stroke-[1.5]" />
            </button>
            <a
              href="mailto:emergenceeproject@gmail.com?subject=Exhibition%20Collection%20Inquiry"
              className="hidden sm:inline-block absolute right-0 text-[11px] font-light tracking-[0.22em] uppercase text-white/85 hover:text-white underline underline-offset-4 transition-colors"
            >
              Inquire
            </a>
          </div>
          <div className="sm:hidden mt-3 text-center">
            <a
              href="mailto:emergenceeproject@gmail.com?subject=Exhibition%20Collection%20Inquiry"
              className="text-[11px] font-light tracking-[0.22em] uppercase text-white/85 hover:text-white underline underline-offset-4"
            >
              Inquire
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};

/* =====================================================================
   PAGE 5: /about — Exact recreation of video 1:17 -> 1:30
   Closed lotus bud opens wide and drops so dark petal tips peek at the
   bottom edge while the vertical seed capsule launches straight up to
   top center, unveiling ABOUT biography cleanly between them.
   Click the seed or petals to replay the bloom.
   ===================================================================== */
export const AboutPage: React.FC = () => {
  const [opened, setOpened] = useState(false);
  const replayTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setOpened(true), 460);
    return () => {
      window.clearTimeout(timer);
      if (replayTimerRef.current !== null) {
        window.clearTimeout(replayTimerRef.current);
      }
    };
  }, []);

  const handleReplay = () => {
    if (replayTimerRef.current !== null) {
      window.clearTimeout(replayTimerRef.current);
    }
    setOpened(false);
    replayTimerRef.current = window.setTimeout(() => {
      setOpened(true);
    }, 320);
  };

  return (
    <section className="relative min-h-[100dvh] w-full bg-[#E4E4E4] text-[#121212] flex flex-col items-center justify-center px-6 py-16 overflow-hidden">
      {/* Rising stippled seed capsule launched to top center (1:23 -> 1:28) */}
      <motion.button
        type="button"
        onClick={handleReplay}
        aria-label="Replay bloom animation"
        animate={{ y: opened ? -54 : 142, opacity: opened ? 1 : 0.92 }}
        transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1], delay: 0.24 }}
        className="relative z-10 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212] will-change-transform"
      >
        <RisingLotusSeed className="w-12 h-20 sm:w-14 sm:h-24" />
      </motion.button>

      {/* Biography fading into the open middle space (1:27 -> 1:30) */}
      <motion.div
        animate={{ opacity: opened ? 1 : 0, y: opened ? 0 : 14 }}
        transition={{ duration: 0.92, delay: 0.86, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 max-w-md text-left space-y-5 px-2 -mt-2 sm:-mt-4"
      >
        <h1 className="text-sm sm:text-base font-light tracking-[0.26em] uppercase text-[#4F4F4F]">
          ABOUT
        </h1>
        <p className="font-emergence text-[13px] sm:text-[15px] font-light leading-[1.78] text-[#222222]">
          Khoren Matevosyan is a visual artist and art director, born in 1995 in Yerevan, Armenia.
          He works across sculpture, digital media, illustration, and interactive art.
        </p>
        <p className="font-emergence text-[13px] sm:text-[15px] font-light leading-[1.78] text-[#222222]">
          His practice explores human perception, the individual’s relationship with society, and
          the limits of understanding. Through diagrams, symbols, fictional systems, and
          transcendental imagery, he attempts to examine and visually organize experiences that are
          difficult to explain through language.
        </p>
        <div className="pt-2 space-y-1 text-[13px] sm:text-sm font-light text-[#2B2B2B]">
          <p>
            Instagram ·{' '}
            <a
              href="https://www.instagram.com/xoromat/"
              target="_blank"
              rel="noopener noreferrer"
              className="emergence-link"
            >
              @xoromat
            </a>
          </p>
          <p>
            Email ·{' '}
            <a href="mailto:xoromlidaf@gmail.com" className="emergence-link">
              xoromlidaf@gmail.com
            </a>
          </p>
        </div>
      </motion.div>

      {/* Parted dark stippled lotus petals sinking so only dark tips peek at the bottom edge (1:22 -> 1:30) */}
      <motion.button
        type="button"
        onClick={handleReplay}
        aria-label="Replay bloom animation"
        animate={{ y: opened ? 142 : -140 }}
        transition={{ duration: 1.35, ease: [0.22, 1, 0.36, 1], delay: 0.18 }}
        className="relative z-10 cursor-pointer focus-visible:outline focus-visible:outline-1 focus-visible:outline-[#121212] will-change-transform"
      >
        <BloomingLotusPetalSet opened={opened} />
      </motion.button>
    </section>
  );
};

/* =====================================================================
   PAGE 3: /rug — Emergence Tapestries Exhibition
   ===================================================================== */
export const RugPage: React.FC = () => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const slides: EmergenceLightboxSlide[] = useMemo(
    () =>
      TAPESTRY_COLLECTION.map((t) => ({
        url: t.image,
        alt: t.title,
        caption: `${t.title} — ${t.materials} (${t.dimensions})`,
      })),
    []
  );

  return (
    <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-24 pb-20">
      <div className="space-y-4 pb-12 border-b border-[#121212]/12 max-w-2xl">
        <h1 className="text-3xl sm:text-5xl font-extralight tracking-[0.08em] uppercase text-[#121212]">
          Emergence Rug
        </h1>
        <p className="text-sm sm:text-base font-light leading-[1.85] text-[#3A3A3A]">
          Mechanical-knit monochrome tapestries woven in collaboration with Vajrapar Studio.
        </p>
      </div>

      <div className="pt-14 sm:pt-20 space-y-24 sm:space-y-32">
        {TAPESTRY_COLLECTION.map((item, idx) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.14 }}
            transition={{ duration: 0.55 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center"
          >
            <div className={`lg:col-span-7 ${idx % 2 === 1 ? 'lg:order-2' : 'lg:order-1'}`}>
              <button
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="w-full block bg-[#F4F4F4] p-3 sm:p-5 cursor-zoom-in transition-colors hover:bg-[#FFFFFF]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#DCDCDC]">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    style={{
                      objectPosition: item.objectPosition || '50% 50%',
                      transform:
                        item.scale && item.scale !== 1 ? `scale(${item.scale})` : undefined,
                    }}
                    className="w-full h-full object-cover"
                  />
                </div>
              </button>
            </div>

            <div
              className={`lg:col-span-5 space-y-5 ${
                idx % 2 === 1 ? 'lg:order-1' : 'lg:order-2'
              }`}
            >
              <h2 className="text-2xl sm:text-3xl font-light text-[#121212] leading-[1.25]">
                {item.title}
              </h2>
              <p className="text-sm font-light leading-[1.85] text-[#3A3A3A]">
                {item.description}
              </p>
              <div className="pt-2 space-y-2 text-xs sm:text-sm font-light text-[#2B2B2B]">
                {[
                  ['Date', item.date],
                  ['Materials', item.materials],
                  ['Dimensions', item.dimensions],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline gap-2">
                    <span className="text-[#4F4F4F] shrink-0">{label}</span>
                    <span aria-hidden="true" className="flex-1 border-b border-dotted border-[#121212]/35 mb-1" />
                    <span className="tabular-nums text-[#121212] shrink-0">{value}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.article>
        ))}
      </div>

      <EmergenceLightbox
        slides={slides}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </section>
  );
};

/* =====================================================================
   PAGE 7: /army-books — Seven Army Sketchbooks (2018–2020)
   ===================================================================== */
export const ArmyBooksPage: React.FC = () => {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const lbSlides: EmergenceLightboxSlide[] = useMemo(
    () => ARMY_BOOKS_SLIDES.map((s) => ({ url: s.src, alt: s.alt, caption: s.caption })),
    []
  );

  return (
    <section className="max-w-[1160px] mx-auto px-6 sm:px-10 md:px-14 pt-24 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2 pb-5 border-b border-[#121212]/12">
            <p className="text-[11px] font-light tracking-[0.26em] uppercase text-[#6E6E6E]">
              Seven Army Sketchbooks · 2018–2020
            </p>
            <h1 className="text-3xl sm:text-4xl font-extralight leading-[1.2] text-[#121212]">
              Illustrations from the Fourth Book
            </h1>
          </div>
          <div className="space-y-5 text-sm sm:text-base font-light leading-[1.9] text-[#2B2B2B]">
            {ARMY_BOOKS_ESSAY.map((line, i) => (
              <p key={i}>{line}</p>
            ))}
          </div>
        </div>
        <div className="lg:col-span-7">
          <FramedSlideshow
            slides={ARMY_BOOKS_SLIDES}
            title="Fourth Book"
            onInspect={(_, idx) => setLightboxIdx(idx)}
          />
        </div>
      </div>

      <EmergenceLightbox
        slides={lbSlides}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={setLightboxIdx}
      />
    </section>
  );
};

/* =====================================================================
   PAGE 8: /stories — Illustrated Story Cycles
   ===================================================================== */
export const StoriesPage: React.FC = () => {
  const [lbSlides, setLbSlides] = useState<EmergenceLightboxSlide[]>([]);
  const [lbIdx, setLbIdx] = useState<number | null>(null);

  const openSlides = (slides: SlideFrame[], start: number) => {
    setLbSlides(slides.map((s) => ({ url: s.src, alt: s.alt, caption: s.caption })));
    setLbIdx(start);
  };

  return (
    <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-24 pb-20">
      <div className="space-y-3 pb-12 border-b border-[#121212]/12">
        <h1 className="text-4xl sm:text-5xl font-extralight tracking-[0.08em] uppercase text-[#121212]">
          Stories
        </h1>
      </div>

      <div className="pt-14 sm:pt-20 space-y-24">
        {ILLUSTRATED_STORIES.map((chapter, idx) => (
          <article
            key={chapter.id}
            className={idx % 2 === 0 ? 'w-full lg:w-[82%]' : 'w-full lg:w-[78%] lg:ml-auto'}
          >
            <div className="space-y-1.5 pb-4">
              <h2 className="text-2xl sm:text-3xl font-light text-[#121212]">{chapter.title}</h2>
              <p className="text-xs sm:text-sm font-light italic text-[#4F4F4F]">
                {chapter.subtitle}
              </p>
            </div>
            <FramedSlideshow
              slides={chapter.slides}
              aspectClass="aspect-[16/10]"
              onInspect={(_, slideIdx) => openSlides(chapter.slides, slideIdx)}
            />
          </article>
        ))}
      </div>

      <EmergenceLightbox
        slides={lbSlides}
        activeIndex={lbIdx}
        onClose={() => setLbIdx(null)}
        onChangeIndex={setLbIdx}
      />
    </section>
  );
};

/* =====================================================================
   PAGE 9: /digital-art — Archival Digital Plates
   ===================================================================== */
export const DigitalArtPage: React.FC = () => {
  const [lbSlides, setLbSlides] = useState<EmergenceLightboxSlide[]>([]);
  const [lbIdx, setLbIdx] = useState<number | null>(null);

  const openSlides = (slides: SlideFrame[], start: number) => {
    setLbSlides(slides.map((s) => ({ url: s.src, alt: s.alt, caption: s.caption })));
    setLbIdx(start);
  };

  return (
    <section className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14 pt-24 pb-20">
      <div className="space-y-3 pb-12 border-b border-[#121212]/12">
        <h1 className="text-4xl sm:text-5xl font-extralight tracking-[0.08em] uppercase text-[#121212]">
          Digital Art
        </h1>
      </div>

      <div className="pt-14 sm:pt-20 space-y-24">
        {DIGITAL_ART_SERIES.map((series, idx) => (
          <article
            key={series.id}
            className={
              idx % 2 === 0 ? 'w-full lg:w-[80%] mx-auto' : 'w-full lg:w-[74%] lg:mr-auto'
            }
          >
            <div className="flex items-baseline justify-between gap-4 pb-4">
              <div>
                <h2 className="text-xl sm:text-3xl font-light text-[#121212]">{series.title}</h2>
                <p className="text-xs font-light text-[#4F4F4F]">{series.medium}</p>
              </div>
              <span className="text-xs tabular-nums text-[#6E6E6E]">{series.year}</span>
            </div>
            <FramedSlideshow
              slides={series.slides}
              onInspect={(_, slideIdx) => openSlides(series.slides, slideIdx)}
            />
          </article>
        ))}
      </div>

      <EmergenceLightbox
        slides={lbSlides}
        activeIndex={lbIdx}
        onClose={() => setLbIdx(null)}
        onChangeIndex={setLbIdx}
      />
    </section>
  );
};
