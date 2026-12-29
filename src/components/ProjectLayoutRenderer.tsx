import React from 'react';
import { motion } from 'framer-motion';
import type { LayoutBlock, LayoutImageItem, SpacingScale } from '../types/portfolio';
import { EditorialImage } from './EditorialImage';

const SPACING_TOP_MAP: Record<SpacingScale, string> = {
  none: 'pt-0',
  compact: 'pt-6 md:pt-8',
  standard: 'pt-12 md:pt-16',
  generous: 'pt-20 md:pt-28',
};

const SPACING_BOTTOM_MAP: Record<SpacingScale, string> = {
  none: 'pb-0',
  compact: 'pb-6 md:pb-8',
  standard: 'pb-12 md:pb-16',
  generous: 'pb-20 md:pb-28',
};

function parseObjectPosition(position?: string) {
  const match = position?.match(/^([\d.]+)%\s+([\d.]+)%$/);
  return match ? { x: Number(match[1]), y: Number(match[2]) } : undefined;
}

function renderImageItem(
  item: LayoutImageItem,
  idx: number,
  preferredWidth: number,
  forceFull = false,
  onOpenImage?: (url: string) => void,
  variant: 'light' | 'emergence' = 'light'
) {
  const alignClass =
    item.alignment === 'left'
      ? 'mr-auto'
      : item.alignment === 'right'
      ? 'ml-auto'
      : 'mx-auto';

  const widthClass =
    forceFull || item.widthMode === 'full'
      ? 'w-full'
      : item.widthMode === 'custom' && item.customWidth
      ? ''
      : 'w-full max-w-5xl';

  return (
    <motion.div
      key={`${item.imageId}-${idx}`}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.5, delay: Math.min(idx * 0.05, 0.18), ease: [0.22, 1, 0.36, 1] }}
      className={`${widthClass} ${alignClass}`}
    >
      <EditorialImage
        src={item.url}
        alt={item.alt}
        mimeType={item.mimeType}
        driveFileId={item.driveFileId}
        aspectRatio={item.aspectRatio}
        customWidth={item.widthMode === 'custom' ? item.customWidth : undefined}
        customHeight={item.customHeight || undefined}
        objectFit={item.objectFit}
        focalPoint={item.focalPoint || parseObjectPosition(item.objectPosition)}
        cropSettings={item.cropSettings}
        caption={item.caption}
        preferredWidth={preferredWidth}
        variant={variant}
        videoInteractive
        onExpand={onOpenImage ? () => onOpenImage(item.url) : undefined}
      />
    </motion.div>
  );
}

interface ProjectLayoutRendererProps {
  blocks: LayoutBlock[];
  onOpenImage?: (url: string) => void;
  variant?: 'light' | 'emergence';
}

export const ProjectLayoutRenderer: React.FC<ProjectLayoutRendererProps> = ({
  blocks,
  onOpenImage,
  variant = 'light',
}) => {
  if (!blocks || blocks.length === 0) return null;

  const isEmergence = variant === 'emergence';
  const sectionBg = isEmergence ? 'bg-transparent' : 'bg-[#F6F5F2]';
  const headingClass = isEmergence
    ? 'font-emergence text-2xl md:text-3xl font-light tracking-[0.02em] mb-4 text-[#121212] text-balance'
    : 'font-serif-editorial text-2xl md:text-3xl font-light tracking-tight mb-4 text-[#111111] text-balance';
  const bodyClass = isEmergence
    ? 'font-emergence font-light text-sm md:text-base leading-[1.85] text-[#3A3A3A] max-w-prose'
    : 'text-sm md:text-base leading-[1.8] text-[#111111]/68 max-w-prose';

  return (
    <div className="space-y-0">
      {blocks.map((block) => {
        const pt = SPACING_TOP_MAP[block.spacingTop || 'standard'];
        const pb = SPACING_BOTTOM_MAP[block.spacingBottom || 'standard'];

        return (
          <section key={block.id} className={`${pt} ${pb} ${sectionBg}`}
            style={block.background ? { backgroundColor: block.background } : undefined}>
            <div className="max-w-[1220px] mx-auto px-6 sm:px-10 md:px-14">
              {block.layoutType === 'full-width' && block.images[0] && (
                <div>{renderImageItem(block.images[0], 0, 1400, false, onOpenImage, variant)}</div>
              )}

              {block.layoutType === 'two-up' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-start">
                  {block.images.slice(0, 2).map((img, i) =>
                    renderImageItem(img, i, 960, true, onOpenImage, variant)
                  )}
                </div>
              )}

              {block.layoutType === 'three-column' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-start">
                  {block.images.slice(0, 3).map((img, i) =>
                    renderImageItem(img, i, 640, true, onOpenImage, variant)
                  )}
                </div>
              )}

              {block.layoutType === 'asymmetric-grid' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-end">
                  {block.images[0] && (
                    <div className="lg:col-span-7">
                      {renderImageItem(block.images[0], 0, 1200, true, onOpenImage, variant)}
                    </div>
                  )}
                  {block.images[1] && (
                    <div className="lg:col-span-5">
                      {renderImageItem(block.images[1], 1, 800, true, onOpenImage, variant)}
                    </div>
                  )}
                </div>
              )}

              {block.layoutType === 'text-alongside' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45 }}
                    className={`lg:col-span-5 ${
                      block.textPosition === 'right' ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    {block.textHeading && (
                      <h3 className={headingClass}>
                        {block.textHeading}
                      </h3>
                    )}
                    {block.textBody && (
                      <p className={bodyClass}>
                        {block.textBody}
                      </p>
                    )}
                  </motion.div>
                  <div
                    className={`lg:col-span-7 ${
                      block.textPosition === 'right' ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    {block.images[0] &&
                      renderImageItem(block.images[0], 0, 1200, true, onOpenImage, variant)}
                  </div>
                </div>
              )}

              {block.layoutType === 'hero-plus-supporting' && (
                <div className="space-y-8 md:space-y-12">
                  {block.images[0] && (
                    <div>{renderImageItem(block.images[0], 0, 1200, true, onOpenImage, variant)}</div>
                  )}
                  {block.images.length > 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
                      {block.images.slice(1).map((img, i) =>
                        renderImageItem(img, i + 1, 960, true, onOpenImage, variant)
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
};
