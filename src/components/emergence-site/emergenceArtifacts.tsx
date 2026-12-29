import React from 'react';
import { motion } from 'framer-motion';

/**
 * Exact 3-beat Readymag dot -> rotating crescent arc -> dot loader
 * seen at 0:04-0:08, 0:36-0:38, 0:50-0:52, and 1:19-1:21 in the reference video.
 */
export const CrescentLoader: React.FC<{ label?: string; showLabel?: boolean }> = ({
  label = 'Play is what turns everyday life into a fairy tale',
  showLabel = false,
}) => (
  <div className="fixed inset-0 z-[115] bg-[#E4E4E4] flex flex-col items-center justify-center pointer-events-none select-none">
    {showLabel && (
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.35, 0.65, 0.85] }}
        transition={{ duration: 0.9, ease: 'easeInOut' }}
        className="mb-10 font-emergence text-[15px] sm:text-lg font-light tracking-[0.03em] text-[#121212] text-center px-6"
      >
        {label}
      </motion.p>
    )}
    <motion.svg
      viewBox="0 0 36 36"
      className="w-6 h-6 text-[#121212]"
      animate={{ rotate: [0, 270, 540] }}
      transition={{ duration: 1.05, repeat: Infinity, ease: 'linear' }}
      aria-label="Loading"
    >
      <motion.circle
        cx="18"
        cy="18"
        r="11"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        initial={{ strokeDasharray: '1 70', opacity: 1 }}
        animate={{
          strokeDasharray: ['1 70', '28 48', '1 70'],
        }}
        transition={{
          duration: 0.85,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
    </motion.svg>
  </div>
);

/**
 * 1. Spiky starburst / crystal artifact -> `story`
 */
export const SpikyStarArtifact: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="emSpikeGrad" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#5E5E5E" />
        <stop offset="45%" stopColor="#1B1B1B" />
        <stop offset="100%" stopColor="#050505" />
      </radialGradient>
    </defs>
    <g fill="url(#emSpikeGrad)" stroke="#080808" strokeWidth="0.6">
      <polygon points="40,4 46,28 74,20 52,38 72,58 46,48 42,76 34,49 8,62 28,40 10,18 34,29" />
      <polygon points="40,14 45,32 62,36 47,44 52,64 38,48 22,56 30,40 24,24 36,33" fill="#2A2A2A" opacity="0.65" />
    </g>
    <circle cx="34" cy="31" r="2.2" fill="#E4E4E4" opacity="0.55" />
  </svg>
);

/**
 * 2. Sleek vertical obsidian lens / slit seed -> `projects`
 */
export const ObsidianLensArtifact: React.FC<{ className?: string }> = ({ className = 'w-9 h-12' }) => (
  <svg viewBox="0 0 56 88" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="emLensGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#0A0A0A" />
        <stop offset="32%" stopColor="#4A4A4A" />
        <stop offset="50%" stopColor="#101010" />
        <stop offset="72%" stopColor="#3B3B3B" />
        <stop offset="100%" stopColor="#050505" />
      </linearGradient>
    </defs>
    <ellipse cx="28" cy="44" rx="11" ry="38" fill="url(#emLensGrad)" />
    <ellipse cx="28" cy="44" rx="2.6" ry="30" fill="#050505" />
    <path d="M23 18 C20 34, 20 54, 23 70" stroke="#E4E4E4" strokeWidth="1" opacity="0.38" fill="none" />
  </svg>
);

/**
 * 3. Faceted star-polyhedron -> `shop`
 */
export const FacetedStarArtifact: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <polygon points="40,6 54,20 72,22 66,40 72,58 54,60 40,74 26,60 8,58 14,40 8,22 26,20" fill="#141414" />
    <polygon points="40,6 54,20 40,40" fill="#464646" />
    <polygon points="54,20 72,22 66,40 40,40" fill="#2A2A2A" />
    <polygon points="66,40 72,58 54,60 40,40" fill="#121212" />
    <polygon points="40,40 54,60 40,74" fill="#080808" />
    <polygon points="40,40 40,74 26,60" fill="#242424" />
    <polygon points="40,40 26,60 8,58 14,40" fill="#161616" />
    <polygon points="40,40 14,40 8,22 26,20" fill="#3C3C3C" />
    <polygon points="40,40 26,20 40,6" fill="#5A5A5A" />
    <polygon points="40,6 40,40 54,20" fill="none" stroke="#E4E4E4" strokeOpacity="0.22" strokeWidth="0.6" />
  </svg>
);

/**
 * 4. Stippled dark glossy orb -> `about`
 */
export const DarkOrbArtifact: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => (
  <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="emOrbGrad" cx="34%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#6D6D6D" />
        <stop offset="28%" stopColor="#1E1E1E" />
        <stop offset="76%" stopColor="#090909" />
        <stop offset="100%" stopColor="#020202" />
      </radialGradient>
    </defs>
    <circle cx="40" cy="40" r="32" fill="url(#emOrbGrad)" />
    <circle cx="29" cy="27" r="6" fill="#E4E4E4" opacity="0.28" />
    <circle cx="26" cy="25" r="2.2" fill="#FFFFFF" opacity="0.65" />
    <path d="M52 54 A22 22 0 0 1 28 58" stroke="#E4E4E4" strokeWidth="1" opacity="0.18" fill="none" />
  </svg>
);

/**
 * Giant dark stippled corner watcher orb peering down on Page 1 (0:00 in video).
 */
export const CornerWatcherOrb: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 140 140" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="emEyeOuter" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#050505" />
        <stop offset="52%" stopColor="#262626" />
        <stop offset="84%" stopColor="#0D0D0D" />
        <stop offset="100%" stopColor="#484848" />
      </radialGradient>
    </defs>
    <circle cx="70" cy="70" r="64" fill="url(#emEyeOuter)" />
    <circle cx="70" cy="70" r="52" fill="none" stroke="#E4E4E4" strokeWidth="0.9" strokeOpacity="0.25" strokeDasharray="3 5" />
    <circle cx="70" cy="70" r="34" fill="#0B0B0B" />
    <circle cx="58" cy="54" r="10" fill="#E4E4E4" opacity="0.2" />
    <circle cx="70" cy="70" r="18" fill="#1C1C1C" stroke="#E4E4E4" strokeOpacity="0.2" strokeWidth="0.7" />
    <circle cx="70" cy="70" r="8" fill="#000000" />
    <circle cx="65" cy="64" r="2.8" fill="#FFFFFF" opacity="0.6" />
  </svg>
);

/**
 * `NOMEN device` sculptural studded sphere with slowly orbiting crosshair reticles (0:39).
 */
export const NomenDeviceArtifact: React.FC<{ className?: string }> = ({ className = 'w-28 h-28' }) => (
  <svg viewBox="0 0 140 140" className={className} aria-hidden="true">
    <g
      stroke="#3A3A3A"
      strokeWidth="0.8"
      fill="none"
      opacity="0.75"
      className="emergence-spin-slow"
      style={{ transformOrigin: '70px 70px' }}
    >
      {[
        [24, 24],
        [116, 24],
        [24, 116],
        [116, 116],
        [70, 12],
        [70, 128],
        [12, 70],
        [128, 70],
      ].map(([cx, cy], idx) => (
        <g key={idx}>
          <circle cx={cx} cy={cy} r="5" />
          <line x1={cx - 8} y1={cy} x2={cx + 8} y2={cy} />
          <line x1={cx} y1={cy - 8} x2={cx} y2={cy + 8} />
        </g>
      ))}
    </g>
    <defs>
      <radialGradient id="nomenSphere" cx="38%" cy="32%" r="65%">
        <stop offset="0%" stopColor="#F5F3EE" />
        <stop offset="68%" stopColor="#D7D4CE" />
        <stop offset="100%" stopColor="#9A968E" />
      </radialGradient>
    </defs>
    <circle cx="70" cy="70" r="34" fill="url(#nomenSphere)" stroke="#2B2B2B" strokeWidth="0.6" />
    {[
      [56, 52], [70, 46], [84, 54],
      [48, 68], [62, 66], [78, 66], [92, 68],
      [54, 82], [69, 80], [84, 84],
      [70, 94],
    ].map(([cx, cy], i) => (
      <g key={i}>
        <circle cx={cx} cy={cy} r="3.4" fill="#9E5640" />
        <circle cx={cx - 1} cy={cy - 1} r="1.1" fill="#E8CFC4" opacity="0.65" />
      </g>
    ))}
  </svg>
);

/**
 * Circular ring of minimalist surrealist monochrome faces for `emergence rug` (0:40).
 */
export const FacesRingArtifact: React.FC<{ className?: string }> = ({ className = 'w-24 h-24' }) => {
  const faces = 8;
  return (
    <svg
      viewBox="0 0 120 120"
      className={`${className} emergence-spin-slow`}
      style={{ animationDuration: '62s' }}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="24" fill="#E4E4E4" stroke="#121212" strokeWidth="0.8" />
      {Array.from({ length: faces }).map((_, i) => {
        const angle = (i / faces) * Math.PI * 2;
        const x = 60 + Math.cos(angle) * 34;
        const y = 60 + Math.sin(angle) * 34;
        const isDark = i % 2 === 0;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}>
            <circle r="13" fill={isDark ? '#121212' : '#F4F4F4'} stroke="#121212" strokeWidth="1" />
            <circle cx="-4" cy="-2.5" r="1.5" fill={isDark ? '#F4F4F4' : '#121212'} />
            <circle cx="4" cy="-2.5" r="1.5" fill={isDark ? '#F4F4F4' : '#121212'} />
            <path
              d="M-3.5 4.5 Q0 2.5 3.5 4.5"
              stroke={isDark ? '#F4F4F4' : '#121212'}
              strokeWidth="1.1"
              fill="none"
            />
          </g>
        );
      })}
      <circle cx="60" cy="60" r="8" fill="#121212" />
      <circle cx="58" cy="58" r="2" fill="#E4E4E4" />
    </svg>
  );
};

/**
 * White-bordered square stippled stamp badge used in the pure black #000000 footer (0:43, 1:14).
 */
export const EmStampBadge: React.FC<{ variant?: 'bowl' | 'berq'; className?: string }> = ({
  variant = 'bowl',
  className = 'w-16 h-16',
}) => {
  if (variant === 'berq') {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
        <circle cx="40" cy="40" r="34" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="3 2" />
        <circle cx="40" cy="40" r="25" fill="none" stroke="#FFFFFF" strokeWidth="0.9" />
        <path d="M22 40 Q40 16 58 40 Q40 64 22 40 Z" fill="none" stroke="#FFFFFF" strokeWidth="1" />
        <polygon points="40,18 43,36 62,40 43,44 40,62 37,44 18,40 37,36" fill="#FFFFFF" opacity="0.88" />
        <circle cx="40" cy="40" r="4" fill="#000000" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <rect x="6" y="6" width="68" height="68" fill="none" stroke="#FFFFFF" strokeWidth="1.5" />
      <rect x="11" y="11" width="58" height="58" fill="none" stroke="#FFFFFF" strokeWidth="0.6" opacity="0.65" />
      <path d="M20 40 H60 C58 54 22 54 20 40 Z" fill="#FFFFFF" />
      <ellipse cx="40" cy="54" rx="10" ry="2.2" fill="#FFFFFF" />
      <circle cx="30" cy="28" r="2.2" fill="#FFFFFF" />
      <circle cx="40" cy="24" r="3" fill="#FFFFFF" />
      <circle cx="51" cy="29" r="2" fill="#FFFFFF" />
      <line x1="20" y1="62" x2="60" y2="62" stroke="#FFFFFF" strokeWidth="1" opacity="0.7" />
    </svg>
  );
};

/**
 * Floating bold white geometric stamps on `/shop` (1:05–1:12).
 */
export const PixelCrossStamp: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="#FFFFFF" aria-hidden="true">
    <rect x="12" y="2" width="12" height="32" />
    <rect x="2" y="12" width="32" height="12" />
  </svg>
);

export const CheckerStamp: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="#FFFFFF" aria-hidden="true">
    <rect x="0" y="0" width="12" height="12" />
    <rect x="24" y="0" width="12" height="12" />
    <rect x="12" y="12" width="12" height="12" />
    <rect x="0" y="24" width="12" height="12" />
    <rect x="24" y="24" width="12" height="12" />
  </svg>
);

export const HollowSquareStamp: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 36 36" className={className} fill="none" stroke="#FFFFFF" strokeWidth="8" aria-hidden="true">
    <rect x="4" y="4" width="28" height="28" />
  </svg>
);

/**
 * Animated blooming stippled lotus pod for Page 5 (`/about`, video 1:21–1:30).
 */
export const BloomingLotusPetalSet: React.FC<{ opened: boolean }> = ({ opened }) => (
  <div className="relative flex flex-col items-center pointer-events-none select-none" aria-hidden="true">
    <svg viewBox="0 0 260 150" className="w-60 sm:w-72 h-36 overflow-visible">
      <defs>
        <linearGradient id="emPetalDark" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#646464" />
          <stop offset="55%" stopColor="#141414" />
          <stop offset="100%" stopColor="#050505" />
        </linearGradient>
      </defs>
      <line x1="130" y1="108" x2="130" y2="260" stroke="#121212" strokeWidth="1.4" />
      <circle cx="130" cy="108" r="4" fill="#121212" />

      <motion.path
        d="M130 108 C104 82, 92 42, 114 8 C126 36, 128 74, 130 108 Z"
        fill="url(#emPetalDark)"
        style={{ transformOrigin: '130px 108px' }}
        animate={{ rotate: opened ? -62 : -5 }}
        transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      />
      <motion.path
        d="M130 108 C110 80, 106 40, 124 12 C132 42, 130 78, 130 108 Z"
        fill="#222222"
        style={{ transformOrigin: '130px 108px' }}
        animate={{ rotate: opened ? -36 : -2 }}
        transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
      />
      <motion.path
        d="M130 108 C156 82, 168 42, 146 8 C134 36, 132 74, 130 108 Z"
        fill="url(#emPetalDark)"
        style={{ transformOrigin: '130px 108px' }}
        animate={{ rotate: opened ? 62 : 5 }}
        transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
      />
      <motion.path
        d="M130 108 C150 80, 154 40, 136 12 C128 42, 130 78, 130 108 Z"
        fill="#222222"
        style={{ transformOrigin: '130px 108px' }}
        animate={{ rotate: opened ? 36 : 2 }}
        transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
      />
      <motion.circle
        cx="130"
        cy="92"
        r="14"
        fill="#0A0A0A"
        animate={{ opacity: opened ? 1 : 0.45, scale: opened ? 1 : 0.72 }}
        transition={{ duration: 0.9, delay: 0.18 }}
      />
    </svg>
  </div>
);

/**
 * Rising stippled seed capsule released from inside the blooming lotus on `/about`.
 */
export const RisingLotusSeed: React.FC<{ className?: string }> = ({ className = 'w-14 h-24' }) => (
  <svg viewBox="0 0 64 104" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="emSeedGrad" cx="38%" cy="32%" r="68%">
        <stop offset="0%" stopColor="#8A8A8A" />
        <stop offset="48%" stopColor="#262626" />
        <stop offset="100%" stopColor="#080808" />
      </radialGradient>
    </defs>
    <path
      d="M32 6 C50 28, 54 68, 32 98 C10 68, 14 28, 32 6 Z"
      fill="url(#emSeedGrad)"
      stroke="#0A0A0A"
      strokeWidth="0.8"
    />
    <path d="M32 14 C36 38, 36 66, 32 90 C28 66, 28 38, 32 14 Z" fill="#060606" opacity="0.85" />
    <line x1="32" y1="12" x2="32" y2="92" stroke="#E4E4E4" strokeWidth="0.9" opacity="0.45" />
  </svg>
);

/**
 * Sticky bottom checkered floor + gliding stag silhouette with soft top fog fade
 * so Story text dissolves smoothly into the horizon (video 0:21–0:32).
 */
export const StoryCheckeredStage: React.FC<{ offsetX: number }> = ({ offsetX }) => (
  <div className="pointer-events-none fixed bottom-0 inset-x-0 z-20 overflow-hidden" aria-hidden="true">
    {/* Soft horizon veil matching #E4E4E4 */}
    <div
      className="h-16 w-full"
      style={{
        background: 'linear-gradient(to bottom, rgba(228,228,228,0) 0%, rgba(228,228,228,0.88) 78%, rgba(228,228,228,1) 100%)',
      }}
    />

    <div className="relative bg-gradient-to-t from-[#E4E4E4] via-[#E4E4E4]/95 to-[#E4E4E4]/0 -mt-12">
      <motion.div
        style={{ x: offsetX }}
        className="relative h-24 sm:h-28 max-w-[1200px] mx-auto px-6 flex items-end"
      >
        <svg viewBox="0 0 220 110" className="w-40 sm:w-52 h-24 sm:h-28 text-[#0A0A0A]" fill="currentColor">
          {/* Small perched chalice table */}
          <path d="M22 46 H50 L44 62 H28 Z" />
          <rect x="34" y="62" width="4" height="32" />
          <ellipse cx="36" cy="94" rx="14" ry="2.6" />
          {/* Standing stag */}
          <path d="M68 62 C68 50, 96 50, 102 60 L108 98 L103 98 L98 70 L84 70 L80 98 L75 98 L78 72 L66 72 L64 98 L59 98 Z" />
          <path d="M94 56 L100 32 L114 28 L118 33 L106 36 L102 58 Z" />
          <path d="M104 30 L96 14 M100 22 L90 19 M108 29 L116 12 M112 20 L122 18" stroke="currentColor" strokeWidth="1.8" fill="none" />
          {/* Resting doe */}
          <ellipse cx="144" cy="88" rx="26" ry="10" />
          <path d="M164 86 L168 68 L178 66 L178 71 L170 73 L169 88 Z" />
          <path d="M169 68 L166 56 M174 68 L177 56" stroke="currentColor" strokeWidth="1.4" fill="none" />
        </svg>
      </motion.div>
    </div>

    {/* Crisp perspective B&W checkered floor */}
    <div
      className="h-11 sm:h-14 w-full border-t border-[#121212]"
      style={{
        backgroundImage: `
          linear-gradient(45deg, #121212 25%, transparent 25%),
          linear-gradient(-45deg, #121212 25%, transparent 25%),
          linear-gradient(45deg, transparent 75%, #121212 75%),
          linear-gradient(-45deg, transparent 75%, #121212 75%)
        `,
        backgroundSize: '28px 28px',
        backgroundPosition: '0 0, 0 14px, 14px -14px, -14px 0px',
        backgroundColor: '#E4E4E4',
      }}
    />
    <div className="h-6 sm:h-7 w-full bg-[#050505]" />
  </div>
);
