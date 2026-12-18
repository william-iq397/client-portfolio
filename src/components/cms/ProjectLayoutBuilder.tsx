import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  GripVertical,
  LayoutGrid,
  Plus,
  Trash2,
} from 'lucide-react';
import type {
  AspectRatioPreset,
  LayoutBlock,
  LayoutBlockType,
  LayoutImageItem,
  MediaAsset,
  SpacingScale,
} from '../../types/portfolio';
import { safeId } from '../../services/portfolioService';
import { isVideoMedia } from '../../services/driveService';
import { ProjectLayoutRenderer } from '../ProjectLayoutRenderer';

interface ProjectLayoutBuilderProps {
  blocks: LayoutBlock[];
  mediaLibrary: MediaAsset[];
  onChange: (nextBlocks: LayoutBlock[]) => void;
}

const LAYOUT_TEMPLATES: {
  type: LayoutBlockType;
  label: string;
  slotCount: number;
}[] = [
  { type: 'full-width', label: 'Full-Width Plate', slotCount: 1 },
  { type: 'two-up', label: 'Two Side-by-Side', slotCount: 2 },
  { type: 'three-column', label: 'Three Columns', slotCount: 3 },
  { type: 'asymmetric-grid', label: 'Asymmetric Split', slotCount: 2 },
  { type: 'text-alongside', label: 'Text + Image', slotCount: 1 },
  { type: 'hero-plus-supporting', label: 'Hero + Supporting', slotCount: 3 },
];

const BG_SWATCHES = ['#F5F3EE', '#ECE8DF', '#FFFFFF', '#171717', '#6B272B'];

function buildDefaultImageItem(asset?: MediaAsset): LayoutImageItem {
  return {
    imageId: asset?.id || safeId('img'),
    driveFileId: asset?.driveFileId,
    mimeType: asset?.mimeType,
    url: asset?.originalUrl || '',
    alt: asset?.alt || 'Project media',
    caption: '',
    widthMode: 'contained',
    customWidth: '100%',
    customHeight: '',
    aspectRatio: asset?.cropSettings?.aspectRatio || '3:2',
    alignment: 'center',
    objectFit: asset?.cropSettings?.objectFit || 'cover',
    objectPosition: asset?.focalPoint ? `${asset.focalPoint.x}% ${asset.focalPoint.y}%` : '50% 50%',
    focalPoint: asset?.focalPoint || { x: 50, y: 50 },
    cropSettings: asset?.cropSettings,
  };
}

export const ProjectLayoutBuilder: React.FC<ProjectLayoutBuilderProps> = ({
  blocks,
  mediaLibrary,
  onChange,
}) => {
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const addBlock = (type: LayoutBlockType) => {
    const tpl = LAYOUT_TEMPLATES.find((t) => t.type === type)!;
    const images: LayoutImageItem[] = Array.from({ length: tpl.slotCount }).map((_, idx) => {
      const fallbackAsset = mediaLibrary[idx % Math.max(mediaLibrary.length, 1)];
      const item = buildDefaultImageItem(fallbackAsset);
      if (type === 'full-width') item.widthMode = 'full';
      return item;
    });

    const newBlock: LayoutBlock = {
      id: safeId('blk'),
      layoutType: type,
      images,
      textHeading: type === 'text-alongside' ? 'Typographic & Material Notes' : undefined,
      textBody:
        type === 'text-alongside'
          ? 'Describe the grid geometry, print finishes, or creative direction accompanying this plate.'
          : undefined,
      textPosition: type === 'text-alongside' ? 'left' : undefined,
      spacingTop: 'standard',
      spacingBottom: 'standard',
      background: '#F5F3EE',
    };

    onChange([...blocks, newBlock]);
  };

  const moveBlock = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(next);
  };

  const updateBlock = (idx: number, patch: Partial<LayoutBlock>) => {
    const next = blocks.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    onChange(next);
  };

  const updateImageInBlock = (
    blockIdx: number,
    imgIdx: number,
    patch: Partial<LayoutImageItem>
  ) => {
    const block = blocks[blockIdx];
    const nextImages = block.images.map((img, i) => (i === imgIdx ? { ...img, ...patch } : img));
    updateBlock(blockIdx, { images: nextImages });
  };

  const assignMediaAsset = (blockIdx: number, imgIdx: number, mediaId: string) => {
    const asset = mediaLibrary.find((m) => m.id === mediaId);
    if (!asset) return;
    updateImageInBlock(blockIdx, imgIdx, {
      imageId: asset.id,
      driveFileId: asset.driveFileId,
      mimeType: asset.mimeType,
      url: asset.originalUrl,
      alt: asset.alt,
      focalPoint: asset.focalPoint || { x: 50, y: 50 },
      cropSettings: asset.cropSettings,
      aspectRatio: asset.cropSettings?.aspectRatio || 'original',
      objectFit: asset.cropSettings?.objectFit || 'cover',
    });
  };

  const removeBlock = (idx: number) => {
    onChange(blocks.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#171717]/12 pb-4">
        <div>
          <h4 className="font-serif-editorial text-2xl font-medium text-[#171717]">
            Project Image Layout Builder
          </h4>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            Construct editorial compositions by adding, configuring, and reordering layout blocks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#171717]/20 bg-[#F5F3EE] hover:bg-[#ECE8DF] transition-colors cursor-pointer self-start"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{showPreview ? 'Back to Builder' : 'Preview Composition'}</span>
        </button>
      </div>

      {/* Add Block Bar */}
      <div className="bg-[#ECE8DF]/50 border border-[#171717]/12 p-4">
        <p className="text-[11px] font-medium uppercase tracking-wider text-[#6E6C66] mb-3 flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>Add Composition Block</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {LAYOUT_TEMPLATES.map((tpl) => (
            <button
              key={tpl.type}
              type="button"
              onClick={() => addBlock(tpl.type)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#F5F3EE] border border-[#171717]/20 hover:border-[#6B272B] hover:text-[#6B272B] transition-colors cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>{tpl.label}</span>
            </button>
          ))}
        </div>
      </div>

      {showPreview ? (
        <div className="border border-[#171717]/20 bg-[#F5F3EE]">
          <div className="px-4 py-2.5 border-b border-[#171717]/10 text-[11px] font-mono-tabular text-[#6E6C66] bg-[#ECE8DF]/50">
            LIVE COMPOSITION RENDERER
          </div>
          {blocks.length === 0 ? (
            <p className="p-12 text-center text-sm text-[#6E6C66]">
              Add a layout block above to preview the project composition.
            </p>
          ) : (
            <ProjectLayoutRenderer blocks={blocks} />
          )}
        </div>
      ) : blocks.length === 0 ? (
        <div className="border border-dashed border-[#171717]/20 p-10 text-center bg-[#F5F3EE]">
          <p className="font-serif-editorial text-xl text-[#171717] mb-1">
            No composition blocks yet
          </p>
          <p className="text-xs text-[#6E6C66]">
            Choose a layout template above to assemble your project story.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {blocks.map((block, bIdx) => (
            <div
              key={block.id}
              draggable
              onDragStart={() => setDragIdx(bIdx)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null) moveBlock(dragIdx, bIdx);
                setDragIdx(null);
              }}
              className="border border-[#171717]/18 bg-[#F5F3EE]"
            >
              {/* Block Header */}
              <div className="px-4 py-3 border-b border-[#171717]/10 bg-[#ECE8DF]/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <GripVertical className="w-4 h-4 text-[#92908A] cursor-grab" />
                  <span className="font-mono-tabular text-[11px] text-[#6B272B]">
                    0{bIdx + 1}
                  </span>
                  <span className="text-xs font-semibold text-[#171717]">
                    {LAYOUT_TEMPLATES.find((t) => t.type === block.layoutType)?.label ||
                      block.layoutType}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={bIdx === 0}
                    onClick={() => moveBlock(bIdx, bIdx - 1)}
                    className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                    aria-label="Move block up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={bIdx === blocks.length - 1}
                    onClick={() => moveBlock(bIdx, bIdx + 1)}
                    className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                    aria-label="Move block down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeBlock(bIdx)}
                    className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:text-[#6B272B] cursor-pointer"
                    aria-label="Remove block"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Block Style Controls */}
              <div className="p-4 border-b border-[#171717]/10 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F5F3EE]">
                <div>
                  <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                    Spacing Above
                  </label>
                  <select
                    value={block.spacingTop}
                    onChange={(e) =>
                      updateBlock(bIdx, { spacingTop: e.target.value as SpacingScale })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                  >
                    <option value="none">None</option>
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="generous">Generous</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                    Spacing Below
                  </label>
                  <select
                    value={block.spacingBottom}
                    onChange={(e) =>
                      updateBlock(bIdx, { spacingBottom: e.target.value as SpacingScale })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                  >
                    <option value="none">None</option>
                    <option value="compact">Compact</option>
                    <option value="standard">Standard</option>
                    <option value="generous">Generous</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                    Section Background
                  </label>
                  <div className="flex items-center gap-1.5">
                    {BG_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateBlock(bIdx, { background: hex })}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 border cursor-pointer ${
                          block.background === hex
                            ? 'ring-2 ring-[#6B272B] ring-offset-1 border-[#171717]'
                            : 'border-[#171717]/25'
                        }`}
                        aria-label={`Background ${hex}`}
                      />
                    ))}
                    <input
                      type="text"
                      value={block.background}
                      onChange={(e) => updateBlock(bIdx, { background: e.target.value })}
                      className="w-20 px-2 py-1 text-[11px] font-mono-tabular bg-white border border-[#171717]/20"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Text-Alongside Fields */}
              {block.layoutType === 'text-alongside' && (
                <div className="p-4 border-b border-[#171717]/10 grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#ECE8DF]/25">
                  <div className="md:col-span-4">
                    <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                      Editorial Heading
                    </label>
                    <input
                      type="text"
                      value={block.textHeading || ''}
                      onChange={(e) => updateBlock(bIdx, { textHeading: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20 mb-2"
                    />
                    <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                      Text Placement
                    </label>
                    <select
                      value={block.textPosition || 'left'}
                      onChange={(e) =>
                        updateBlock(bIdx, {
                          textPosition: e.target.value as 'left' | 'right',
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                    >
                      <option value="left">Text Left · Image Right</option>
                      <option value="right">Image Left · Text Right</option>
                    </select>
                  </div>
                  <div className="md:col-span-8">
                    <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                      Editorial Commentary
                    </label>
                    <textarea
                      rows={3}
                      value={block.textBody || ''}
                      onChange={(e) => updateBlock(bIdx, { textBody: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                    />
                  </div>
                </div>
              )}

              {/* Image Slots inside Block */}
              <div className="p-4 space-y-4">
                {block.images.map((img, imgIdx) => (
                  <div
                    key={`${block.id}-slot-${imgIdx}`}
                    className="border border-[#171717]/12 p-4 bg-[#ECE8DF]/20 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
                  >
                    <div className="lg:col-span-3">
                      <div className="aspect-[4/3] bg-[#ECE8DF] overflow-hidden border border-[#171717]/10 mb-2">
                        {img.url ? (
                          isVideoMedia(img.mimeType, img.url) ? (
                            <video
                              src={img.url}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-full h-full object-cover bg-[#171717]"
                            />
                          ) : (
                            <img
                              src={img.url}
                              alt={img.alt}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          )
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[11px] text-[#92908A]">
                            No media
                          </div>
                        )}
                      </div>
                      <select
                        value={img.imageId}
                        onChange={(e) => assignMediaAsset(bIdx, imgIdx, e.target.value)}
                        className="w-full px-2 py-1.5 text-[11px] bg-white border border-[#171717]/20"
                      >
                        <option value="">Select Image or Video...</option>
                        {mediaLibrary.map((m) => (
                          <option key={m.id} value={m.id}>
                            {isVideoMedia(m.mimeType, m.originalUrl) ? '[Video] ' : ''}
                            {m.fileName}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="lg:col-span-9 grid grid-cols-2 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Layout Width
                        </label>
                        <select
                          value={img.widthMode}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, {
                              widthMode: e.target.value as 'full' | 'contained' | 'custom',
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#171717]/20"
                        >
                          <option value="full">Full-Width</option>
                          <option value="contained">Contained</option>
                          <option value="custom">Custom Width</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Aspect Ratio
                        </label>
                        <select
                          value={img.aspectRatio}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, {
                              aspectRatio: e.target.value as AspectRatioPreset,
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#171717]/20"
                        >
                          <option value="original">Original</option>
                          <option value="1:1">1:1 Square</option>
                          <option value="4:5">4:5 Portrait</option>
                          <option value="3:2">3:2 Landscape</option>
                          <option value="16:9">16:9 Widescreen</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Alignment
                        </label>
                        <select
                          value={img.alignment}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, {
                              alignment: e.target.value as 'left' | 'center' | 'right',
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#171717]/20"
                        >
                          <option value="left">Left</option>
                          <option value="center">Center</option>
                          <option value="right">Right</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Fit Mode
                        </label>
                        <select
                          value={img.objectFit}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, {
                              objectFit: e.target.value as 'cover' | 'contain',
                            })
                          }
                          className="w-full px-2 py-1.5 text-xs bg-white border border-[#171717]/20"
                        >
                          <option value="cover">Cover</option>
                          <option value="contain">Contain</option>
                        </select>
                      </div>

                      {img.widthMode === 'custom' && (
                        <div>
                          <label className="block text-[11px] text-[#6E6C66] mb-1">
                            Custom Width (e.g. 75%)
                          </label>
                          <input
                            type="text"
                            value={img.customWidth || ''}
                            onChange={(e) =>
                              updateImageInBlock(bIdx, imgIdx, { customWidth: e.target.value })
                            }
                            placeholder="75%"
                            className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-white border border-[#171717]/20"
                          />
                        </div>
                      )}

                      <div>
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Custom Height (optional)
                        </label>
                        <input
                          type="text"
                          value={img.customHeight || ''}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, { customHeight: e.target.value })
                          }
                          placeholder="e.g. 540px"
                          className="w-full px-2 py-1.5 text-xs font-mono-tabular bg-white border border-[#171717]/20"
                        />
                      </div>

                      <div className="col-span-2 sm:col-span-3">
                        <label className="block text-[11px] text-[#6E6C66] mb-1">
                          Optional Caption
                        </label>
                        <input
                          type="text"
                          maxLength={240}
                          value={img.caption || ''}
                          onChange={(e) =>
                            updateImageInBlock(bIdx, imgIdx, { caption: e.target.value })
                          }
                          placeholder="Plate 01 — Details about stock, finish, or framing"
                          className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
