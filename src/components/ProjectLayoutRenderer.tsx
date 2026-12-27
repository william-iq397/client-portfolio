import React from 'react';
import type { LayoutBlock, LayoutImageItem, SpacingScale } from '../types/portfolio';
import { EditorialImage } from './EditorialImage';
import { InkReveal } from './atelier/AtelierPrimitives';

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

function renderImageItem(
  item: LayoutImageItem,
  idx: number,
  preferredWidth: number,
  forceFull = false,
  onOpenImage?: (url: string) => void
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
    <InkReveal
      key={`${item.imageId}-${idx}`}
      delay={Math.min(idx * 0.06, 0.2)}
      className={`${widthClass} ${alignClass}`}
    >
      <div className="atelier-polaroid p-2.5 md:p-3.5">
        <EditorialImage
          src={item.url}
          alt={item.alt}
          mimeType={item.mimeType}
          driveFileId={item.driveFileId}
          aspectRatio={item.aspectRatio}
          customWidth={item.widthMode === 'custom' ? item.customWidth : undefined}
          customHeight={item.customHeight || undefined}
          objectFit={item.objectFit}
          focalPoint={item.focalPoint}
          cropSettings={item.cropSettings}
          caption={item.caption}
          preferredWidth={preferredWidth}
          variant="atelier"
          videoInteractive
          onExpand={onOpenImage ? () => onOpenImage(item.url) : undefined}
        />
      </div>
    </InkReveal>
  );
}

interface ProjectLayoutRendererProps {
  blocks: LayoutBlock[];
  onOpenImage?: (url: string) => void;
}

export const ProjectLayoutRenderer: React.FC<ProjectLayoutRendererProps> = ({
  blocks,
  onOpenImage,
}) => {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="space-y-0">
      {blocks.map((block) => {
        const pt = SPACING_TOP_MAP[block.spacingTop || 'standard'];
        const pb = SPACING_BOTTOM_MAP[block.spacingBottom || 'standard'];
        const rawBg = (block.background || '').trim();
        const lower = rawBg.toLowerCase();
        const bg =
          !rawBg || lower === '#f5f3ee' || lower === '#ece8df' || lower === '#ffffff'
            ? '#F3EBDD'
            : rawBg;
        const isDarkBg =
          lower === '#171717' ||
          lower === '#6b272b' ||
          lower === '#000000' ||
          lower === '#162336';

        return (
          <section
            key={block.id}
            style={{ backgroundColor: bg }}
            className={`${pt} ${pb} transition-colors`}
          >
            <div className="max-w-[1380px] mx-auto px-6 md:px-12">
              {block.layoutType === 'full-width' && block.images[0] && (
                <div className={block.images[0].widthMode === 'full' ? '-mx-2 md:-mx-6' : ''}>
                  {renderImageItem(block.images[0], 0, 1400, false, onOpenImage)}
                </div>
              )}

              {block.layoutType === 'two-up' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-start">
                  {block.images.slice(0, 2).map((img, i) =>
                    renderImageItem(img, i, 960, true, onOpenImage)
                  )}
                </div>
              )}

              {block.layoutType === 'three-column' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 items-start">
                  {block.images.slice(0, 3).map((img, i) =>
                    renderImageItem(img, i, 640, true, onOpenImage)
                  )}
                </div>
              )}

              {block.layoutType === 'asymmetric-grid' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-end">
                  {block.images[0] && (
                    <div className="lg:col-span-7">
                      {renderImageItem(block.images[0], 0, 1200, true, onOpenImage)}
                    </div>
                  )}
                  {block.images[1] && (
                    <div className="lg:col-span-5">
                      {renderImageItem(block.images[1], 1, 800, true, onOpenImage)}
                    </div>
                  )}
                </div>
              )}

              {block.layoutType === 'text-alongside' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                  <InkReveal
                    className={`lg:col-span-5 ${
                      block.textPosition === 'right' ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    {block.textHeading && (
                      <h3
                        className={`font-serif-editorial text-2xl md:text-3xl font-medium tracking-tight mb-4 text-balance ${
                          isDarkBg ? 'text-[#FBF6EC]' : 'text-[#162336]'
                        }`}
                      >
                        {block.textHeading}
                      </h3>
                    )}
                    {block.textBody && (
                      <p
                        className={`text-sm md:text-base leading-relaxed max-w-prose ${
                          isDarkBg ? 'text-[#FBF6EC]/80' : 'text-[#4B5360]'
                        }`}
                      >
                        {block.textBody}
                      </p>
                    )}
                  </InkReveal>
                  <div
                    className={`lg:col-span-7 ${
                      block.textPosition === 'right' ? 'lg:order-1' : 'lg:order-2'
                    }`}
                  >
                    {block.images[0] &&
                      renderImageItem(block.images[0], 0, 1200, true, onOpenImage)}
                  </div>
                </div>
              )}

              {block.layoutType === 'hero-plus-supporting' && (
                <div className="space-y-8 md:space-y-12">
                  {block.images[0] && (
                    <div>{renderImageItem(block.images[0], 0, 1200, true, onOpenImage)}</div>
                  )}
                  {block.images.length > 1 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
                      {block.images.slice(1).map((img, i) =>
                        renderImageItem(img, i + 1, 960, true, onOpenImage)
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

