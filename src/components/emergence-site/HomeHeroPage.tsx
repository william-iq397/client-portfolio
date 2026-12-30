import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring, useTransform, type MotionValue } from 'framer-motion';
import { usePortfolio } from './PortfolioContext';
import { CrescentLoader } from './emergenceArtifacts';
import './hero-scene.css';

const art = (id: number) => '/emergence-hero/' + id + '.webp';
const links = [
  { label: 'about', path: '/about', art: 25, scene: 3 },
  { label: 'projects', path: '/projects', art: 23, scene: 1 },
  { label: 'films', path: '/films', art: 27, scene: 2 },
];
const hangers = [
  [0, 1, 63], [1, 3, 68], [2, 5, 45], [4, 7, 34], [6, 10, 26],
  [13, 13, 39], [5, 16, 29], [18, 11, 43], [3, 20, 42],
  [7, 74, 24], [14, 79, 40], [15, 85, 34], [1, 89, 66],
  [17, 93, 48], [0, 97, 69], [4, 99, 38],
] as const;

function Hangers() {
  return <div className="reference-hangers" aria-hidden="true">
    {hangers.map(([id, x, h], i) => <img key={i} src={art(id)} alt="" style={{ left: x + '%', height: h + 'dvh' }} />)}
  </div>;
}

function HoverScene({ active }: { active: number | null }) {
  return <div className="reference-hover" aria-hidden="true">
    <AnimatePresence>
      {active !== null && <motion.div key={active} className="reference-hover-layer"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        transition={{ duration: .35 }}>
        {active < 2 ? (active === 0
          ? [[19, 35, 56], [6, 44, 31], [7, 59, 26], [16, 65, 41]]
          : [[0, 34, 67], [2, 39, 45], [1, 45, 71], [19, 56, 63], [5, 66, 35]]
        ).map(([id, x, h], i) => <motion.img key={i} className="hover-hanger" src={art(id)} alt=""
          style={{ left: x + '%', height: h + 'dvh' }}
          initial={{ y: '-105%' }} animate={{ y: 0 }} exit={{ y: '-105%' }}
          transition={{ duration: .85, delay: i * .055, ease: [.22, 1, .36, 1] }} />)
        : active === 2 ? [[8, 17, 25, 5], [9, 23, 60, 8], [10, 10, 74, 5], [32, 75, 70, 13], [33, 86, 37, 6], [34, 68, 17, 5]]
          .map(([id, x, y, w], i) => <motion.img key={i} className="hover-orb" src={art(id)} alt=""
            style={{ left: x + '%', top: y + '%', width: w + 'vmin' }}
            initial={{ opacity: 0, scale: .3, y: 35 }} animate={{ opacity: 1, scale: 1, y: [0, -12, 0] }}
            exit={{ opacity: 0, scale: .3 }} transition={{ duration: .8, delay: i * .04 }} />)
          : [[35, 13, 64], [36, 25, 72], [38, 35, 53], [39, 72, 59], [37, 83, 78]]
          .map(([id, x, h], i) => <motion.img key={i} className="hover-bloom" src={art(id)} alt=""
            style={{ left: x + '%', height: h + 'dvh' }}
            initial={{ y: '105%' }} animate={{ y: 0 }} exit={{ y: '105%' }}
            transition={{ duration: 1, delay: i * .06, ease: [.22, 1, .36, 1] }} />)}
      </motion.div>}
    </AnimatePresence>
  </div>;
}

function ScrollDecor({ progress }: { progress: MotionValue<number> }) {
  const hangingY = useTransform(progress, [.31, .42, .47, .54], ['-100vh', '0vh', '0vh', '-100vh']);
  const hangingOpacity = useTransform(progress, [.30, .34, .50, .55], [0, 1, 1, 0]);
  const waveY = useTransform(progress, [.48, .57, .64, .72], ['35vh', '0vh', '0vh', '35vh']);
  const waveOpacity = useTransform(progress, [.48, .52, .68, .72], [0, 1, 1, 0]);
  const orbOpacity = useTransform(progress, [.64, .71, .78, .84], [0, 1, 1, 0]);
  const orbScale = useTransform(progress, [.64, .75, .84], [.4, 1, .55]);
  const bloomY = useTransform(progress, [.78, .91, .98, 1], ['100vh', '0vh', '0vh', '15vh']);
  const bloomOpacity = useTransform(progress, [.78, .85, 1], [0, 1, 1]);
  const hanging = [[0, 29, 61], [2, 33, 45], [6, 39, 29], [1, 45, 72], [7, 55, 31], [3, 60, 85], [5, 67, 30]];
  const orbs = [[8, 10, 27, 7], [9, 17, 36, 9], [10, 12, 65, 8], [27, 24, 76, 7],
    [32, 72, 65, 15], [33, 85, 32, 6], [34, 67, 15, 5], [26, 91, 76, 4], [8, 38, 83, 4]];
  const blooms = [[35, 10, 63], [36, 23, 72], [38, 36, 54], [39, 70, 60], [37, 85, 79]];
  return <div className="reference-scroll-decor" aria-hidden="true">
    <motion.div className="reference-decor-layer" style={{ y: hangingY, opacity: hangingOpacity }}>
      {hanging.map(([id, x, h], i) => <img key={i} className="hover-hanger" src={art(id)} alt="" style={{ left: x + '%', height: h + 'dvh' }} />)}
    </motion.div>
    <motion.div className="reference-decor-layer" style={{ y: waveY, opacity: waveOpacity }}>
      <img className="reference-tower" src={art(40)} alt="" />
      <svg className="reference-wave" viewBox="0 0 1200 100" preserveAspectRatio="none">
        <defs><linearGradient id="reference-wave-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#363636" /><stop offset=".45" stopColor="#080808" /><stop offset="1" stopColor="#000" />
        </linearGradient></defs>
        <path d={'M0 24 ' + Array.from({ length: 20 }, (_, i) => 'Q' + (i * 60 + 30) + ' 72 ' + ((i + 1) * 60) + ' 24').join(' ') + ' L1200 100 L0 100 Z'} fill="url(#reference-wave-shade)" />
      </svg>
    </motion.div>
    <motion.div className="reference-decor-layer" style={{ opacity: orbOpacity, scale: orbScale }}>
      {orbs.map(([id, x, y, w], i) => <img key={i} className="hover-orb" src={art(id)} alt="" style={{ left: x + '%', top: y + '%', width: w + 'vmin' }} />)}
    </motion.div>
    <motion.div className="reference-decor-layer" style={{ y: bloomY, opacity: bloomOpacity }}>
      {blooms.map(([id, x, h], i) => <img key={i} className="hover-bloom" src={art(id)} alt="" style={{ left: x + '%', height: h + 'dvh' }} />)}
    </motion.div>
  </div>;
}

export function HomeHeroPage({ onStepPage }: { onStepPage: (path: string) => void }) {
  const { homepageContent, siteSettings } = usePortfolio();
  const stage = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(() => window.innerHeight);
  const [introDone, setIntroDone] = useState(false);
  const [hover, setHover] = useState<number | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => setIntroDone(true), 1050);
    const resize = () => setHeight(window.innerHeight);
    window.addEventListener('resize', resize);
    return () => { window.clearTimeout(t); window.removeEventListener('resize', resize); };
  }, []);
  const { scrollYProgress } = useScroll({ target: stage, offset: ['start start', 'end end'] });
  const introProgress = useTransform(scrollYProgress, [0, .32], [0, 1]);
  const progress = useSpring(introProgress, { stiffness: 110, damping: 27, mass: .35 });
  const left = useTransform(progress, [0, .08, .43], ['0vw', '0vw', '-60vw']);
  const right = useTransform(progress, [0, .08, .43], ['0vw', '0vw', '60vw']);
  const sceneOpacity = useTransform(progress, [0, .31, .59], [1, 1, 0]);
  const sceneScale = useTransform(progress, [0, .08, .6], [1, 1, 2.1]);
  const ornamentY = useTransform(progress, [0, .4], ['0vh', '-80vh']);
  const ornamentOpacity = useTransform(progress, [0, .12, .36], [1, 1, 0]);
  const quoteOpacity = useTransform(progress, [0, .2, .43], [1, 1, 0]);
  const vesselY = useTransform(progress, [0, .08, .56], ['0vh', '0vh', '100vh']);
  const vesselScale = useTransform(progress, [0, .08, .56], [1, 1, 2]);
  const vesselOpacity = useTransform(progress, [0, .4, .58], [1, 1, 0]);
  const labelOpacity = useTransform(progress, [.65, .86], [0, 1]);
  const navEvents = useTransform(progress, v => v > .62 ? 'auto' : 'none');
  const hintOpacity = useTransform(progress, [0, .08], [1, 0]);
  const xs = [[36, -155, -180, 0], [-22, -195, -210, -Math.min(180, window.innerWidth * .26)], [62, 175, 200, Math.min(180, window.innerWidth * .26)], [-58, 160, 185, 0]];
  const ys = [[39, -55, -110, -.26 * height], [38, -28, -32, .08 * height], [64, 40, 118, .08 * height], [57, -20, 32, .22 * height]];
  const x0 = useTransform(progress, [.08, .38, .66, .88], xs[0]);
  const x1 = useTransform(progress, [.08, .38, .66, .88], xs[1]);
  const x2 = useTransform(progress, [.08, .38, .66, .88], xs[2]);
  const x3 = useTransform(progress, [.08, .38, .66, .88], xs[3]);
  const y0 = useTransform(progress, [.08, .38, .66, .88], ys[0]);
  const y1 = useTransform(progress, [.08, .38, .66, .88], ys[1]);
  const y2 = useTransform(progress, [.08, .38, .66, .88], ys[2]);
  const y3 = useTransform(progress, [.08, .38, .66, .88], ys[3]);
  const positions = [{x:x0,y:y0},{x:x1,y:y1},{x:x2,y:y2},{x:x3,y:y3}];
  const scrollToMenu = () => {
    if (stage.current) window.scrollTo({ top: stage.current.getBoundingClientRect().top + window.scrollY + (stage.current.offsetHeight - window.innerHeight) * .31, behavior: 'smooth' });
  };
  return <div ref={stage} className="reference-hero">
    <AnimatePresence>{!introDone && <motion.div key="intro" exit={{ opacity: 0 }} transition={{ duration: .6 }}>
      <CrescentLoader showLabel label={homepageContent.heroHeading || siteSettings.studioName || siteSettings.designerName || 'Welcome'} />
    </motion.div>}</AnimatePresence>
    <div className="reference-stage">
      <motion.div className="reference-backdrop" style={{ scale: sceneScale, opacity: sceneOpacity }} aria-hidden="true">
        <img src={art(21)} alt="" fetchPriority="high" />
      </motion.div>
      <motion.div style={{ y: ornamentY, opacity: ornamentOpacity }}><Hangers /></motion.div>
      <motion.div className="reference-figure reference-figure-left" style={{ x: left, opacity: sceneOpacity }} aria-hidden="true">
        <img src={art(30)} alt="" />
      </motion.div>
      <motion.div className="reference-figure reference-figure-right" style={{ x: right, opacity: sceneOpacity }} aria-hidden="true">
        <img src={art(29)} alt="" />
      </motion.div>
      <motion.div className="reference-quote" style={{ opacity: quoteOpacity }}>
        {homepageContent.heroKicker && <p className="reference-quote-kicker">{homepageContent.heroKicker}</p>}
        <h1>{homepageContent.heroHeading || siteSettings.studioName || siteSettings.designerName || 'Welcome'}</h1>
        {homepageContent.heroSubtitle && <p>{homepageContent.heroSubtitle}</p>}
      </motion.div>
      <motion.div className="reference-vessel" style={{ y: vesselY, scale: vesselScale, opacity: vesselOpacity }} aria-hidden="true">
        <img src={art(28)} alt="" />
      </motion.div>
      <ScrollDecor progress={scrollYProgress} />
      <HoverScene active={hover} />
      <motion.nav className="reference-nav" aria-label="Primary pages" style={{ pointerEvents: navEvents }}>
        {links.map((link, i) => <motion.button key={link.path} type="button" className="reference-nav-item"
          style={positions[i]} onPointerEnter={() => setHover(link.scene)} onPointerLeave={() => setHover(null)}
          onFocus={() => setHover(link.scene)} onBlur={() => setHover(null)}
          onClick={() => { if (progress.get() < .62) scrollToMenu(); else { setHover(null); onStepPage(link.path); } }}
          whileTap={{ scale: .95 }}>
          <img src={art(link.art)} alt="" />
          <motion.span style={{ opacity: labelOpacity }}>{link.label}</motion.span>
        </motion.button>)}
      </motion.nav>
      <motion.button className="reference-scroll" style={{ opacity: hintOpacity }} onClick={scrollToMenu}>scroll</motion.button>
    </div>
  </div>;
}
