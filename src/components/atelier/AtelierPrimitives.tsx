import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { ArrowUp, Volume2, VolumeX } from 'lucide-react';
import {
  isAtelierSoundEnabled,
  playNibScratch,
  setAtelierSoundEnabled,
} from '../../lib/atelierAudio';
import { useNetworkQuality } from '../../hooks/useNetworkQuality';

export const INK_EASE = [0.22, 1, 0.36, 1] as const;

/** Kept as lightweight no-op so GPU compositing stays fast without CPU turbulence rasterization */
export const InkFilterDefs: React.FC = () => null;

/** Subtle canvas-based watercolor ink trail & click ink splash droplets */
export const InkCursorAtmosphere: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const { constrained, canHover } = useNetworkQuality();
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number; size: number }[]>([]);

  useEffect(() => {
    if (prefersReducedMotion || constrained || !canHover) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      canvas.style.width = `${window.innerWidth}px`;
      canvas.style.height = `${window.innerHeight}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    interface Droplet {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
      decay: number;
      color: string;
    }

    const droplets: Droplet[] = [];
    let lastX = -100;
    let lastY = -100;
    let rafId = 0;
    let running = false;

    const colors = [
      'rgba(22, 35, 54, ',
      'rgba(36, 56, 84, ',
      'rgba(85, 107, 132, ',
    ];

    const tick = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        d.x += d.vx;
        d.y += d.vy;
        d.r += 0.04;
        d.alpha -= d.decay;
        if (d.alpha <= 0.005) {
          droplets.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `${d.color}${d.alpha.toFixed(3)})`;
        ctx.fill();
      }
      if (droplets.length > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        running = false;
        rafId = 0;
      }
    };

    const ensureLoop = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      const dist = Math.hypot(dx, dy);
      if (dist < 14) return;
      lastX = e.clientX;
      lastY = e.clientY;

      const count = dist > 48 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        droplets.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.25,
          vy: 0.1 + Math.random() * 0.25,
          r: 1.1 + Math.random() * 2.1,
          alpha: 0.14 + Math.random() * 0.12,
          decay: 0.008 + Math.random() * 0.007,
          color: colors[Math.floor(Math.random() * colors.length)],
        });
      }
      if (droplets.length > 50) droplets.splice(0, droplets.length - 50);
      ensureLoop();
    };

    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('a, button, input, textarea, select')) return;
      const id = Date.now() + Math.random();
      const size = 56 + Math.random() * 34;
      setRipples((prev) => [...prev.slice(-3), { id, x: e.clientX, y: e.clientY, size }]);
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 900);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('click', onClick, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('click', onClick);
    };
  }, [prefersReducedMotion, constrained, canHover]);

  if (prefersReducedMotion || constrained || !canHover) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-30 pointer-events-none"
        aria-hidden="true"
      />
      <div className="fixed inset-0 z-30 pointer-events-none overflow-hidden" aria-hidden="true">
        {ripples.map((r) => (
          <svg
            key={r.id}
            style={{
              left: r.x,
              top: r.y,
              width: r.size,
              height: r.size,
            }}
            viewBox="0 0 100 100"
            className="absolute atelier-ink-ripple"
          >
            <circle
              cx="50"
              cy="50"
              r="34"
              fill="rgba(36, 56, 84, 0.14)"
              stroke="rgba(22, 35, 54, 0.35)"
              strokeWidth="1.2"
            />
            <circle cx="14" cy="36" r="2.2" fill="rgba(22, 35, 54, 0.32)" />
            <circle cx="84" cy="64" r="1.8" fill="rgba(22, 35, 54, 0.28)" />
            <circle cx="62" cy="14" r="1.4" fill="rgba(22, 35, 54, 0.24)" />
          </svg>
        ))}
      </div>
    </>
  );
};

/** Margin scroll rail: a brass fountain pen nib driven purely on the GPU compositor */
export const FountainPenScrollRail: React.FC<{ visibleSections: string[] }> = ({
  visibleSections,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });
  const nibY = useTransform(smoothProgress, [0, 1], [0, 224]);

  if (prefersReducedMotion || visibleSections.length === 0) return null;

  return (
    <div
      className="hidden xl:flex fixed right-5 top-1/2 -translate-y-1/2 z-30 flex-col items-center pointer-events-none select-none"
      aria-hidden="true"
    >
      <div className="relative w-6 h-56 flex justify-center">
        {/* Faint drafting guideline */}
        <div className="w-[1px] h-full bg-[#162336]/14" />

        {/* Live drawn ink line */}
        <motion.div
          className="absolute top-0 w-[1.8px] bg-gradient-to-b from-[#162336]/30 via-[#243854] to-[#162336] origin-top"
          style={{ height: '100%', scaleY: smoothProgress }}
        />

        {/* Milestone ink droplets along the margin */}
        {visibleSections.map((sec, idx) => {
          const ratio = (idx + 1) / (visibleSections.length + 0.35);
          return (
            <span
              key={sec}
              style={{ top: `${ratio * 100}%` }}
              className="absolute w-1.5 h-1.5 rounded-full -translate-y-1/2 bg-[#162336]/25"
            />
          );
        })}

        {/* Gliding brass fountain pen nib (GPU transform only — zero re-renders) */}
        <motion.div
          className="absolute top-0 left-1/2 will-change-transform"
          style={{
            y: nibY,
            x: '-50%',
            translateY: '-88%',
            rotate: 180,
          }}
        >
          <svg width="16" height="22" viewBox="0 0 24 32" fill="none">
            <path
              d="M12 1L20 18L16 30H8L4 18L12 1Z"
              fill="url(#brassNibGrad)"
              stroke="#4D3714"
              strokeWidth="1"
            />
            <line x1="12" y1="1" x2="12" y2="17" stroke="#162336" strokeWidth="1.2" />
            <circle cx="12" cy="18" r="2.2" fill="#162336" />
            <defs>
              <linearGradient id="brassNibGrad" x1="4" y1="2" x2="20" y2="28" gradientUnits="userSpaceOnUse">
                <stop stopColor="#E6C981" />
                <stop offset="0.55" stopColor="#B89044" />
                <stop offset="1" stopColor="#7C5A21" />
              </linearGradient>
            </defs>
          </svg>
        </motion.div>
      </div>
    </div>
  );
};

/** Organic section transition: watercolor brush wash ribbon + animated pen-drawn line */
export const InkSectionDivider: React.FC<{
  variant?: 'wash' | 'arc' | 'double';
  flip?: boolean;
  className?: string;
}> = ({ variant = 'wash', flip = false, className = '' }) => {
  const prefersReducedMotion = useReducedMotion();

  if (variant === 'arc') {
    return (
      <div className={`relative w-full py-2 md:py-4 overflow-hidden select-none ${className}`} aria-hidden="true">
        <svg viewBox="0 0 1200 68" className="w-full h-10 md:h-14" preserveAspectRatio="none">
          <motion.path
            d={
              flip
                ? 'M0,48 C220,12 420,58 640,30 C840,6 1020,44 1200,20'
                : 'M0,22 C210,56 430,8 650,36 C860,62 1030,18 1200,44'
            }
            fill="none"
            stroke="#243854"
            strokeOpacity="0.32"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.15, ease: INK_EASE }}
          />
          <motion.path
            d={
              flip
                ? 'M40,54 C280,22 480,62 710,36 C910,14 1070,46 1180,28'
                : 'M20,30 C240,62 460,16 690,42 C890,64 1060,24 1185,48'
            }
            fill="none"
            stroke="#A98340"
            strokeOpacity="0.35"
            strokeWidth="0.9"
            strokeDasharray="6 8"
            initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
            whileInView={{ pathLength: 1, opacity: 1 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 1.35, delay: 0.15, ease: INK_EASE }}
          />
          {/* Small calligraphic ink droplets */}
          <motion.circle
            cx={flip ? '280' : '320'}
            cy={flip ? '20' : '50'}
            r="2.4"
            fill="#162336"
            fillOpacity="0.38"
            initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.5 }}
          />
          <motion.circle
            cx={flip ? '910' : '860'}
            cy={flip ? '44' : '18'}
            r="3"
            fill="#243854"
            fillOpacity="0.28"
            initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.7 }}
          />
        </svg>
      </div>
    );
  }

  return (
    <div className={`relative w-full py-2 md:py-4 overflow-hidden select-none ${className}`} aria-hidden="true">
      <div className="max-w-[1380px] mx-auto px-6 md:px-12 flex items-center gap-4">
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.95, ease: INK_EASE }}
          className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#162336]/22 to-[#162336]/18 origin-left"
        />
        <motion.span
          initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 0.6 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.4, delay: 0.35 }}
          className="w-1.5 h-1.5 rounded-full bg-[#A98340] shrink-0"
        />
        <motion.div
          initial={prefersReducedMotion ? false : { scaleX: 0, opacity: 0 }}
          whileInView={{ scaleX: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.95, delay: 0.1, ease: INK_EASE }}
          className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#162336]/22 to-[#162336]/18 origin-right"
        />
      </div>
    </div>
  );
};

/** Animated hand-drawn fountain pen underline flourish beneath titles */
export const InkUnderlineFlourish: React.FC<{ className?: string; delay?: number }> = ({
  className = '',
  delay = 0.25,
}) => {
  const prefersReducedMotion = useReducedMotion();
  return (
    <svg
      viewBox="0 0 280 18"
      fill="none"
      className={`w-36 md:w-48 h-4 overflow-visible pointer-events-none ${className}`}
      aria-hidden="true"
    >
      <motion.path
        d="M2 11C58 4 148 3 276 9"
        stroke="#243854"
        strokeWidth="2.1"
        strokeLinecap="round"
        initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 0.85 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.85, delay, ease: INK_EASE }}
      />
      <motion.path
        d="M24 15C88 11 164 10 242 13"
        stroke="#A98340"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeOpacity="0.65"
        initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.7, delay: delay + 0.2, ease: INK_EASE }}
      />
      <motion.circle
        cx="279"
        cy="12"
        r="2"
        fill="#162336"
        initial={prefersReducedMotion ? false : { scale: 0, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 0.7 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: 0.3, delay: delay + 0.7 }}
      />
    </svg>
  );
};

/** Gentle wet-ink settling entrance animation for blocks and cards */
export const InkReveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}> = ({ children, delay = 0, className = '', y = 20 }) => {
  const prefersReducedMotion = useReducedMotion();
  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, delay, ease: INK_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/** Quiet floating atelier wax-seal scroll-to-top + pen/stamp sound toggle */
export const AtelierFloatingControls: React.FC = () => {
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 160, damping: 28 });
  const [showTop, setShowTop] = useState(false);
  const [soundOn, setSoundOn] = useState<boolean>(isAtelierSoundEnabled);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 420);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setAtelierSoundEnabled(next);
  };

  const scrollTop = () => {
    playNibScratch();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5">
      <button
        type="button"
        onClick={toggleSound}
        aria-label={soundOn ? 'Mute ink and stamp sounds' : 'Enable ink and stamp sounds'}
        title={soundOn ? 'Sound on (pen & stamp)' : 'Enable pen & stamp sound'}
        className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer backdrop-blur-sm ${
          soundOn
            ? 'bg-[#162336] text-[#F3EBDD] border-[#162336] shadow-md'
            : 'bg-[#FAF6EE]/90 text-[#5C4E3E] border-[#162336]/20 hover:border-[#162336]/50 hover:text-[#162336]'
        }`}
      >
        {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
      </button>

      {showTop && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          onClick={scrollTop}
          aria-label="Back to top"
          className="relative w-10 h-10 rounded-full bg-[#FAF6EE]/95 text-[#162336] border border-[#162336]/20 shadow-md flex items-center justify-center hover:bg-[#162336] hover:text-[#F3EBDD] transition-colors cursor-pointer"
        >
          <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 40 40">
            <motion.circle
              cx="20"
              cy="20"
              r="18"
              fill="none"
              stroke="#A98340"
              strokeWidth="1.6"
              style={{ pathLength: smooth }}
            />
          </svg>
          <ArrowUp className="w-4 h-4 relative z-10" />
        </motion.button>
      )}
    </div>
  );
};
