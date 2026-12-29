import React, { useMemo, useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { optimizeMediaUrl } from '../EditorialImage';
import { isVideoMedia } from '../../services/driveService';
import type { MediaAsset, Project } from '../../types/portfolio';

interface StoryMarginStripsProps {
  projects: Project[];
  media: MediaAsset[];
}

interface RibbonSpec {
  side: 'left' | 'right';
  imageUrl: string;
  bgPosX: number;
  widthPx: number;
  heightPct: number;
  topPct: number;
  offsetPx: number;
  driftY: number;
}

/**
 * Emergence Page 2 ambient vertical woven strips gliding quietly
 * along the left and right margins of the centered narrative manifesto.
 */
export const StoryMarginStrips: React.FC<StoryMarginStripsProps> = ({ projects, media }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const shiftUp = useTransform(scrollYProgress, [0, 1], [60, -80]);
  const shiftDown = useTransform(scrollYProgress, [0, 1], [-55, 70]);

  const coverPool = useMemo(() => {
    const urls: string[] = [];
    for (const p of projects) {
      if (p.coverImageUrl) {
        const asset = p.coverMediaId ? media.find((m) => m.id === p.coverMediaId) : undefined;
        if (!isVideoMedia(asset?.mimeType, p.coverImageUrl)) {
          urls.push(optimizeMediaUrl(p.coverImageUrl, 900, false));
        }
      }
      if (urls.length >= 6) break;
    }
    return urls;
  }, [projects, media]);

  const ribbons: RibbonSpec[] = useMemo(() => {
    const leftCount = 6;
    const rightCount = 6;
    const specs: RibbonSpec[] = [];

    for (let i = 0; i < leftCount; i++) {
      const url = coverPool.length > 0 ? coverPool[i % coverPool.length] : '';
      specs.push({
        side: 'left',
        imageUrl: url,
        bgPosX: 12 + ((i * 19) % 76),
        widthPx: i % 3 === 0 ? 22 : i % 2 === 0 ? 12 : 8,
        heightPct: 48 + ((i * 13) % 34),
        topPct: 6 + ((i * 11) % 24),
        offsetPx: i * 26,
        driftY: i % 2 === 0 ? 1 : -1,
      });
    }

    for (let i = 0; i < rightCount; i++) {
      const url = coverPool.length > 0 ? coverPool[(i + 2) % coverPool.length] : '';
      specs.push({
        side: 'right',
        imageUrl: url,
        bgPosX: 18 + ((i * 23) % 68),
        widthPx: i % 3 === 1 ? 24 : i % 2 === 0 ? 10 : 14,
        heightPct: 44 + ((i * 17) % 36),
        topPct: 10 + ((i * 9) % 22),
        offsetPx: i * 26,
        driftY: i % 2 === 0 ? -1 : 1,
      });
    }

    return specs;
  }, [coverPool]);

  const tonePalette = ['#B8B8B8', '#8C8C8C', '#C9C9C9', '#5A5A5A', '#A6A6A6', '#767676'];

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none hidden md:block absolute inset-0 overflow-hidden"
    >
      {ribbons.map((r, idx) => {
        const positionStyle: React.CSSProperties = {
          position: 'absolute',
          top: `${r.topPct}%`,
          width: `${r.widthPx}px`,
          height: `${r.heightPct}%`,
          ...(r.side === 'left' ? { left: `${r.offsetPx}px` } : { right: `${r.offsetPx}px` }),
          backgroundColor: tonePalette[idx % tonePalette.length],
          ...(r.imageUrl
            ? {
                backgroundImage: `url("${r.imageUrl}")`,
                backgroundSize: '420px 100%',
                backgroundPosition: `${r.bgPosX}% center`,
                backgroundRepeat: 'no-repeat',
                filter: 'contrast(1.04) saturate(0.88)',
              }
            : {}),
          opacity: r.imageUrl ? 0.85 : 0.45,
          willChange: 'transform',
        };

        return (
          <motion.div
            key={`${r.side}-${idx}`}
            style={{
              ...positionStyle,
              y: r.driftY > 0 ? shiftUp : shiftDown,
            }}
          />
        );
      })}
    </div>
  );
};
