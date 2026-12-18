import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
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
  { type: 'full-width', label: 'صورة بعرض كامل', slotCount: 1 },
  { type: 'two-up', label: 'صورتان متجاورتان', slotCount: 2 },
  { type: 'three-column', label: 'ثلاث صور', slotCount: 3 },
  { type: 'asymmetric-grid', label: 'تقسيم غير متماثل', slotCount: 2 },
  { type: 'text-alongside', label: 'نص مع صورة', slotCount: 1 },
  { type: 'hero-plus-supporting', label: 'صورة رئيسية + داعمة', slotCount: 3 },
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
  const [expandedStyleBlocks, setExpandedStyleBlocks] = useState<Record<string, boolean>>({});
  const [expandedSlots, setExpandedSlots] = useState<Record<string, boolean>>({});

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
      textHeading: type === 'text-alongside' ? 'عنوان جانبي' : undefined,
      textBody:
        type === 'text-alongside'
          ? 'اكتب وصفاً مختصراً يشرح تفاصيل التصميم أو الخامات المصاحبة لهذه الصورة.'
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
          <h4 className="text-xl font-semibold text-[#171717]">
            منشئ تخطيط صور المشروع
          </h4>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            أضف قوالب العرض بالترتيب الذي تريده، ثم اختر الصور من المكتبة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((p) => !p)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#171717]/20 bg-[#F5F3EE] hover:bg-[#ECE8DF] transition-colors cursor-pointer self-start"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>{showPreview ? 'العودة إلى المحرر' : 'معاينة التخطيط'}</span>
        </button>
      </div>

      {/* Add Block Bar */}
      <div className="bg-[#ECE8DF]/50 border border-[#171717]/12 p-4">
        <p className="text-[11px] font-semibold text-[#6E6C66] mb-3 flex items-center gap-1.5">
          <LayoutGrid className="w-3.5 h-3.5" />
          <span>أضف قالباً جديداً</span>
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
          <div className="px-4 py-2.5 border-b border-[#171717]/10 text-[11px] font-medium text-[#6E6C66] bg-[#ECE8DF]/50">
            معاينة مباشرة لصفحة المشروع
          </div>
          {blocks.length === 0 ? (
            <p className="p-12 text-center text-sm text-[#6E6C66]">
              أضف قالباً من الأعلى لعرض المعاينة.
            </p>
          ) : (
            <div dir="ltr" className="text-left">
              <ProjectLayoutRenderer blocks={blocks} />
            </div>
          )}
        </div>
      ) : blocks.length === 0 ? (
        <div className="border border-dashed border-[#171717]/20 p-10 text-center bg-[#F5F3EE]">
          <p className="text-base font-semibold text-[#171717] mb-1">
            لا توجد أقسام صور بعد
          </p>
          <p className="text-xs text-[#6E6C66]">
            اختر أحد القوالب بالأعلى لتبدأ بتصميم عرض مشروعك.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {blocks.map((block, bIdx) => {
            const styleOpen = Boolean(expandedStyleBlocks[block.id]);
            return (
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
                      {String(bIdx + 1).padStart(2, '0')}
                    </span>
                    <span className="text-xs font-semibold text-[#171717]">
                      {LAYOUT_TEMPLATES.find((t) => t.type === block.layoutType)?.label ||
                        block.layoutType}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedStyleBlocks((prev) => ({
                          ...prev,
                          [block.id]: !prev[block.id],
                        }))
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#171717]/15 bg-[#F5F3EE] hover:bg-[#ECE8DF] cursor-pointer"
                    >
                      <span>المسافات والخلفية</span>
                      {styleOpen ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === 0}
                      onClick={() => moveBlock(bIdx, bIdx - 1)}
                      className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                      aria-label="تحريك لأعلى"
                      title="تحريك لأعلى"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={bIdx === blocks.length - 1}
                      onClick={() => moveBlock(bIdx, bIdx + 1)}
                      className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                      aria-label="تحريك لأسفل"
                      title="تحريك لأسفل"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeBlock(bIdx)}
                      className="p-1.5 border border-[#171717]/15 bg-[#F5F3EE] hover:text-[#6B272B] cursor-pointer"
                      aria-label="حذف القسم"
                      title="حذف القسم"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Collapsible Block Style Controls */}
                {styleOpen && (
                  <div className="p-4 border-b border-[#171717]/10 grid grid-cols-1 sm:grid-cols-3 gap-4 bg-[#F5F3EE]">
                    <div>
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        المسافة فوق القسم
                      </label>
                      <select
                        value={block.spacingTop}
                        onChange={(e) =>
                          updateBlock(bIdx, { spacingTop: e.target.value as SpacingScale })
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                      >
                        <option value="none">بدون</option>
                        <option value="compact">صغيرة</option>
                        <option value="standard">عادية</option>
                        <option value="generous">واسعة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        المسافة أسفل القسم
                      </label>
                      <select
                        value={block.spacingBottom}
                        onChange={(e) =>
                          updateBlock(bIdx, { spacingBottom: e.target.value as SpacingScale })
                        }
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                      >
                        <option value="none">بدون</option>
                        <option value="compact">صغيرة</option>
                        <option value="standard">عادية</option>
                        <option value="generous">واسعة</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        لون الخلفية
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
                            aria-label={`لون خلفية ${hex}`}
                          />
                        ))}
                        <input
                          type="text"
                          dir="ltr"
                          value={block.background}
                          onChange={(e) => updateBlock(bIdx, { background: e.target.value })}
                          className="w-20 px-2 py-1 text-[11px] text-left font-mono-tabular bg-white border border-[#171717]/20"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Optional Text-Alongside Fields */}
                {block.layoutType === 'text-alongside' && (
                  <div className="p-4 border-b border-[#171717]/10 grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#ECE8DF]/25">
                    <div className="md:col-span-4">
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        العنوان الجانبي
                      </label>
                      <input
                        type="text"
                        value={block.textHeading || ''}
                        onChange={(e) => updateBlock(bIdx, { textHeading: e.target.value })}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20 mb-2"
                      />
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        موضع النص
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
                        <option value="left">النص يسار · الصورة يمين</option>
                        <option value="right">الصورة يسار · النص يمين</option>
                      </select>
                    </div>
                    <div className="md:col-span-8">
                      <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                        النص التوضيحي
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
                  {block.images.map((img, imgIdx) => {
                    const slotKey = `${block.id}-slot-${imgIdx}`;
                    const advOpen = Boolean(expandedSlots[slotKey]);
                    return (
                      <div
                        key={slotKey}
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
                                لا توجد وسائط
                              </div>
                            )}
                          </div>
                          <select
                            value={img.imageId}
                            onChange={(e) => assignMediaAsset(bIdx, imgIdx, e.target.value)}
                            className="w-full px-2 py-1.5 text-[11px] bg-white border border-[#171717]/20"
                          >
                            <option value="">اختر صورة أو فيديو...</option>
                            {mediaLibrary.map((m) => (
                              <option key={m.id} value={m.id}>
                                {isVideoMedia(m.mimeType, m.originalUrl) ? '[فيديو] ' : ''}
                                {m.fileName}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lg:col-span-9 space-y-3">
                          {/* Primary simplified controls */}
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                            <div>
                              <label className="block text-[11px] text-[#6E6C66] mb-1">
                                عرض الصورة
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
                                <option value="full">عرض كامل</option>
                                <option value="contained">داخل الإطار</option>
                                <option value="custom">عرض مخصص</option>
                              </select>
                            </div>

                            <div>
                              <label className="block text-[11px] text-[#6E6C66] mb-1">
                                نسبة الأبعاد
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
                                <option value="original">الأصلي</option>
                                <option value="1:1">1:1 مربع</option>
                                <option value="4:5">4:5 عمودي</option>
                                <option value="3:2">3:2 أفقي</option>
                                <option value="16:9">16:9 عريض</option>
                              </select>
                            </div>

                            <div className="col-span-2 sm:col-span-1 flex items-end">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedSlots((prev) => ({
                                    ...prev,
                                    [slotKey]: !prev[slotKey],
                                  }))
                                }
                                className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium border border-[#171717]/20 bg-white hover:bg-[#ECE8DF] cursor-pointer"
                              >
                                <span>خيارات متقدمة</span>
                                {advOpen ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] text-[#6E6C66] mb-1">
                              تعليق اختياري أسفل الصورة
                            </label>
                            <input
                              type="text"
                              maxLength={240}
                              value={img.caption || ''}
                              onChange={(e) =>
                                updateImageInBlock(bIdx, imgIdx, { caption: e.target.value })
                              }
                              placeholder="تفاصيل مختصرة عن اللوحة أو التصميم"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                            />
                          </div>

                          {/* Collapsible advanced slot options */}
                          {advOpen && (
                            <div className="pt-3 border-t border-[#171717]/10 grid grid-cols-2 sm:grid-cols-3 gap-3">
                              <div>
                                <label className="block text-[11px] text-[#6E6C66] mb-1">
                                  المحاذاة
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
                                  <option value="left">يسار</option>
                                  <option value="center">منتصف</option>
                                  <option value="right">يمين</option>
                                </select>
                              </div>

                              <div>
                                <label className="block text-[11px] text-[#6E6C66] mb-1">
                                  طريقة الاحتواء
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
                                  <option value="cover">ملء الإطار</option>
                                  <option value="contain">إظهار كامل</option>
                                </select>
                              </div>

                              {img.widthMode === 'custom' && (
                                <div>
                                  <label className="block text-[11px] text-[#6E6C66] mb-1">
                                    العرض المخصص
                                  </label>
                                  <input
                                    type="text"
                                    dir="ltr"
                                    value={img.customWidth || ''}
                                    onChange={(e) =>
                                      updateImageInBlock(bIdx, imgIdx, {
                                        customWidth: e.target.value,
                                      })
                                    }
                                    placeholder="75%"
                                    className="w-full px-2 py-1.5 text-xs text-left font-mono-tabular bg-white border border-[#171717]/20"
                                  />
                                </div>
                              )}

                              <div>
                                <label className="block text-[11px] text-[#6E6C66] mb-1">
                                  ارتفاع مخصص (اختياري)
                                </label>
                                <input
                                  type="text"
                                  dir="ltr"
                                  value={img.customHeight || ''}
                                  onChange={(e) =>
                                    updateImageInBlock(bIdx, imgIdx, {
                                      customHeight: e.target.value,
                                    })
                                  }
                                  placeholder="540px"
                                  className="w-full px-2 py-1.5 text-xs text-left font-mono-tabular bg-white border border-[#171717]/20"
                                />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
