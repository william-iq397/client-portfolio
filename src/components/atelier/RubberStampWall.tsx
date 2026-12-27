import React, { useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { playStampThud } from '../../lib/atelierAudio';
import { INK_EASE } from './AtelierPrimitives';

interface RubberStampWallProps {
  items: string[];
  heading?: string;
}

const STAMP_COLORS = ['#1E324B', '#3C546E', '#5C4A3A', '#263B59', '#4A5B6E'];
const STAMP_TILTS = [-4.5, 3.2, -2.1, 4.8, -3.4, 2.4, -1.6, 3.9];

const StampBadge: React.FC<{ label: string; index: number }> = ({ label, index }) => {
  const prefersReducedMotion = useReducedMotion();
  const [pulseCount, setPulseCount] = useState(0);
  const color = STAMP_COLORS[index % STAMP_COLORS.length];
  const tilt = STAMP_TILTS[index % STAMP_TILTS.length];
  const shape = index % 4; // 0: circular seal, 1: rectangular notary, 2: oval postmark, 3: double notched

  const handleRestamp = () => {
    playStampThud();
    setPulseCount((c) => c + 1);
  };

  return (
    <motion.button
      type="button"
      onClick={handleRestamp}
      initial={prefersReducedMotion ? false : { opacity: 0, scale: 1.38, rotate: tilt - 6 }}
      whileInView={{ opacity: 0.9, scale: 1, rotate: tilt }}
      viewport={{ once: true, amount: 0.25 }}
      whileTap={prefersReducedMotion ? undefined : { scale: 0.92 }}
      transition={{ duration: 0.42, delay: Math.min(index * 0.06, 0.35), ease: INK_EASE }}
      title={`Restamp ${label}`}
      className="group relative flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#162336] p-2"
    >
      {/* Subtle ink puff on click re-stamp */}
      {pulseCount > 0 && (
        <span
          key={pulseCount}
          aria-hidden="true"
          className="absolute inset-0 rounded-full atelier-ink-ripple pointer-events-none"
          style={{ backgroundColor: `${color}22` }}
        />
      )}

      {shape === 0 && (
        <div
          className="atelier-stamp w-[132px] h-[132px] rounded-full flex flex-col items-center justify-center p-4 text-center transition-transform duration-200 group-hover:scale-105"
          style={{
            border: `2px solid ${color}`,
            boxShadow: `inset 0 0 0 4px transparent, inset 0 0 0 5.5px ${color}`,
            color,
          }}
        >
          <span className="font-mono-tabular text-[9px] tracking-[0.22em] uppercase opacity-75 mb-1">
            ✦ Partner ✦
          </span>
          <span className="font-serif-editorial text-sm leading-tight font-semibold line-clamp-2">
            {label}
          </span>
          <span className="mt-1.5 w-8 h-[1px] opacity-60" style={{ backgroundColor: color }} />
        </div>
      )}

      {shape === 1 && (
        <div
          className="atelier-stamp min-w-[138px] max-w-[168px] px-4 py-3 text-center transition-transform duration-200 group-hover:scale-105"
          style={{
            border: `2.5px solid ${color}`,
            outline: `1px solid ${color}`,
            outlineOffset: '3px',
            color,
          }}
        >
          <span className="block font-serif-editorial text-[15px] font-semibold leading-tight tracking-wide uppercase line-clamp-2">
            {label}
          </span>
          <span className="block mt-1 font-mono-tabular text-[9px] tracking-[0.2em] uppercase opacity-70">
            Approved
          </span>
        </div>
      )}

      {shape === 2 && (
        <div
          className="atelier-stamp min-w-[144px] max-w-[172px] h-[86px] rounded-[999px] flex flex-col items-center justify-center px-5 text-center transition-transform duration-200 group-hover:scale-105"
          style={{
            border: `2px dashed ${color}`,
            boxShadow: `inset 0 0 0 4px transparent, inset 0 0 0 5px ${color}`,
            color,
          }}
        >
          <span className="font-serif-editorial text-[15px] italic font-semibold leading-tight line-clamp-2">
            {label}
          </span>
        </div>
      )}

      {shape === 3 && (
        <div
          className="atelier-stamp w-[124px] h-[124px] rounded-full flex flex-col items-center justify-center p-3 text-center transition-transform duration-200 group-hover:scale-105"
          style={{
            border: `1.5px solid ${color}`,
            outline: `2.5px dotted ${color}`,
            outlineOffset: '3px',
            color,
          }}
        >
          <span className="font-mono-tabular text-[8px] tracking-[0.24em] uppercase opacity-70 mb-1">
            Crafted
          </span>
          <span className="font-serif-editorial text-sm font-semibold leading-tight line-clamp-2">
            {label}
          </span>
        </div>
      )}
    </motion.button>
  );
};

export const RubberStampWall: React.FC<RubberStampWallProps> = ({
  items,
  heading = 'Clients',
}) => {
  const prefersReducedMotion = useReducedMotion();
  if (!items || items.length === 0) return null;

  // Ensure each half of the marquee is generously populated even with 1–4 clients
  const cleanItems = items.filter(Boolean);
  if (cleanItems.length === 0) return null;

  const repeatCount = cleanItems.length < 4 ? Math.ceil(6 / cleanItems.length) : 1;
  const trackItems: string[] = [];
  for (let i = 0; i < repeatCount; i++) {
    trackItems.push(...cleanItems);
  }

  return (
    <div className="relative py-10 md:py-14">
      <div className="text-center mb-10 md:mb-12">
        <h3 className="font-serif-editorial italic text-3xl md:text-4xl font-medium text-[#162336]">
          {heading}
        </h3>
      </div>

      {prefersReducedMotion ? (
        <div className="flex flex-wrap items-center justify-center gap-6 md:gap-10 max-w-4xl mx-auto">
          {cleanItems.map((item, idx) => (
            <StampBadge key={`${item}-${idx}`} label={item} index={idx} />
          ))}
        </div>
      ) : (
        <div
          className="atelier-marquee-viewport relative overflow-hidden py-4"
          style={{
            WebkitMaskImage:
              'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
            maskImage:
              'linear-gradient(to right, transparent 0%, black 10%, black 90%, transparent 100%)',
          }}
        >
          <div className="atelier-marquee-track items-center">
            <div className="flex items-center gap-8 md:gap-12 pr-8 md:pr-12 shrink-0">
              {trackItems.map((item, idx) => (
                <StampBadge key={`a-${item}-${idx}`} label={item} index={idx} />
              ))}
            </div>
            <div
              className="flex items-center gap-8 md:gap-12 pr-8 md:pr-12 shrink-0"
              aria-hidden="true"
            >
              {trackItems.map((item, idx) => (
                <StampBadge key={`b-${item}-${idx}`} label={item} index={idx} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
