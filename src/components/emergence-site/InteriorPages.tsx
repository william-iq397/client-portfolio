import { usePortfolio, projectCover, ProjectCover } from './PortfolioContext';
import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'framer-motion';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import {
  BloomingLotusPetalSet, CheckerStamp, DarkOrbArtifact, HollowSquareStamp,
  NomenDeviceArtifact, PixelCrossStamp, RisingLotusSeed, StoryCheckeredStage,
} from './emergenceArtifacts';

/* =====================================================================
   PAGE 2: /story — Exact recreation of video 0:18 -> 0:33
   Left-aligned editorial prose, spiky creature top-right, descending dark orb,
   and sticky bottom checkered floor with gliding stag silhouettes.
   ===================================================================== */
export const StoryPage: React.FC = () => {
  const { homepageContent: home, aboutContent: about, siteSettings: settings } = usePortfolio();
  const paragraphs = [home.philosophyStatement, home.aboutPreviewBody, about.philosophy].filter((text): text is string => Boolean(text)).flatMap(text => text.split(/\n+/).filter(Boolean));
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
            {settings.studioName || settings.designerName || "Story"}
          </h1>
          <p className="text-sm sm:text-base font-light tracking-[0.04em] text-[#222222]">
            {home.philosophyLabel || home.aboutPreviewHeading || "Story"}
          </p>
        </div>

        <div className="space-y-5">
          {paragraphs.map((para, idx) => (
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
              {idx === Math.floor(paragraphs.length / 2) && (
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
  const data = usePortfolio();
  const items = data.projects.map(p => {
    const url = projectCover(p, data);
    return {
      id: p.id, label: p.title, path: '/work/' + encodeURIComponent(p.slug),
      visual: url ? <ProjectCover project={p} data={data} className="w-24 h-24 sm:w-28 sm:h-28 object-cover" /> :
        <NomenDeviceArtifact className="w-24 h-24 sm:w-28 sm:h-28" />
    };
  });

  return (
    <section className="min-h-screen bg-[#E4E4E4] pt-24 sm:pt-28 pb-28 sm:pb-36 px-6 flex flex-col items-center">
      {data.homepageContent.workTitle && <h1 className="mb-12 text-2xl font-light">{data.homepageContent.workTitle}</h1>}
      <div className="flex flex-col items-center gap-14 sm:gap-16">
        {!items.length && <p>No published projects yet.</p>}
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
export const ShopPage: React.FC<{ onStepPage: (path: string) => void }> = ({ onStepPage }) => {
  const data = usePortfolio();
  const shopIds = data.categories.filter(c => /shop|store/i.test(c.slug + ' ' + c.name)).map(c => c.id);
  const shopProjects = data.projects.filter(p => p.categoryIds?.some(id => shopIds.includes(id)));
  const shopImages = shopProjects.map(p => ({ id: p.id, src: projectCover(p, data), alt: p.title })).filter(p => p.src);
  const gapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: gapProgress } = useScroll({
    target: gapRef,
    offset: ['start end', 'end start'],
  });
  const gapCrossY = useTransform(gapProgress, [0, 1], [36, -54]);
  const gapCrossRotate = useTransform(gapProgress, [0, 1], [0, 90]);

  const posterSlides = shopImages;
  const [posterIdx, setPosterIdx] = useState(0);
  const currentPoster = posterSlides[posterIdx % Math.max(1, posterSlides.length)];

  return (
    <div className="bg-[#E4E4E4] text-[#121212]">
      {/* Opening collaboration statement (0:53 in video) */}
      <section className="max-w-lg mx-auto px-6 pt-28 sm:pt-32 pb-16">
        <p className="font-emergence text-sm sm:text-[15px] font-light leading-[1.78] text-[#1F1F1F]">
          {data.categories.filter(c => shopIds.includes(c.id)).map(c => c.description).filter(Boolean).join(' ' ) || 'Shop'}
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
      {shopImages[0] && <ParallaxShopBand
        src={shopImages[0].src}
        alt={shopImages[0].alt}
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
      </ParallaxShopBand>}

      {/* Band 2: Full-bleed rug woven detail + scroll-parallax hollow square & cross (1:09–1:12) */}
      {shopImages[1] && <ParallaxShopBand
        src={shopImages[1].src}
        alt={shopImages[1].alt}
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
      </ParallaxShopBand>}

      {/* Band 3: Exhibition Collection Poster Slideshow flowing straight into #000000 footer (1:13 -> 1:14) */}
      {currentPoster && <section className="relative w-full h-[80vh] sm:h-[90vh] overflow-hidden bg-[#181818]">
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
                <button type="button" className="pointer-events-auto cursor-pointer" onClick={() => {
                  const project = shopProjects.find(p => p.id === currentPoster.id);
                  if (project) onStepPage('/work/' + encodeURIComponent(project.slug));
                }}>{currentPoster.alt}</button>
              </h2>
            </div>
            <p className="text-[10px] sm:text-xs font-light tracking-[0.22em] uppercase opacity-90 whitespace-nowrap pt-1">
              {data.siteSettings.studioName}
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
            {data.siteSettings.email && <a
              href={'mailto:' + data.siteSettings.email}
              className="hidden sm:inline-block absolute right-0 text-[11px] font-light tracking-[0.22em] uppercase text-white/85 hover:text-white underline underline-offset-4 transition-colors"
            >
              Inquire
            </a>}
          </div>
          <div className="sm:hidden mt-3 text-center">
            {data.siteSettings.email && <a
              href={'mailto:' + data.siteSettings.email}
              className="text-[11px] font-light tracking-[0.22em] uppercase text-white/85 hover:text-white underline underline-offset-4"
            >
              Inquire
            </a>}
          </div>
        </div>
      </section>}
      {!currentPoster && <p className="px-6 pb-16 text-center">No shop projects have been published yet.</p>}
      {!currentPoster && shopProjects.map(p => <button key={p.id} type="button" onClick={() => onStepPage('/work/' + encodeURIComponent(p.slug))} className="underline cursor-pointer">{p.title}</button>)}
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
  const { aboutContent: about, siteSettings: settings, media } = usePortfolio();
  const portrait = about.portraitUrl || media.find(m => m.id === about.portraitMediaId)?.originalUrl;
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
          {about.sectionKicker || 'About'}
        </h1>
        {about.headline && <h2 className="text-2xl font-light">{about.headline}</h2>}
        {portrait && <img src={portrait} alt={settings.designerName || 'Portrait'} className="w-full max-h-80 object-cover" />}
        {[about.biography, about.philosophy].filter(Boolean).map((text, i) =>
          <p key={i} className="font-emergence text-[13px] sm:text-[15px] font-light leading-[1.78]">{text}</p>)}
        {Boolean(about.experience?.length) && <div><h3>Experience</h3>{about.experience.map(e =>
          <p key={e.id}>{[e.period, e.role, e.studio, e.location].filter(Boolean).join(' · ')}</p>)}</div>}
        {([['Skills', about.skills], ['Tools', about.tools], ['Clients', about.clients]] as const).map(([label, values]) =>
          Boolean(values?.length) && <div key={label}><h3>{label}</h3><p>{values.join(' · ')}</p></div>)}
        <div className="pt-2 space-y-1 text-[13px] sm:text-sm font-light">
          {settings.instagramUrl && <p><a href={settings.instagramUrl} className="emergence-link">Instagram</a></p>}
          {settings.email && <p><a href={'mailto:' + settings.email} className="emergence-link">{settings.email}</a></p>}
          {settings.behanceUrl && <p><a href={settings.behanceUrl} className="emergence-link">Behance</a></p>}
          {settings.linkedinUrl && <p><a href={settings.linkedinUrl} className="emergence-link">LinkedIn</a></p>}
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
