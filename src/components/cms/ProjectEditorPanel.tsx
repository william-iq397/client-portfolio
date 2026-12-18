import React, { useState } from 'react';
import { ArrowRight, ChevronDown, ChevronUp, Eye, Save, X } from 'lucide-react';
import type { Category, GridSpanVariant, MediaAsset, Project } from '../../types/portfolio';
import { saveProject, slugify } from '../../services/portfolioService';
import { isVideoMedia } from '../../services/driveService';
import { ProjectLayoutBuilder } from './ProjectLayoutBuilder';
import { ProjectLayoutRenderer } from '../ProjectLayoutRenderer';

interface ProjectEditorPanelProps {
  project: Project;
  isNew: boolean;
  categories: Category[];
  mediaLibrary: MediaAsset[];
  userId: string;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

export const ProjectEditorPanel: React.FC<ProjectEditorPanelProps> = ({
  project,
  isNew,
  categories,
  mediaLibrary,
  userId,
  onSaved,
  onCancel,
}) => {
  const [form, setForm] = useState<Project>(project);
  const [servicesInput, setServicesInput] = useState<string>(
    (project.services || []).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [showAdvancedDisplay, setShowAdvancedDisplay] = useState(false);

  const toggleCategory = (catId: string) => {
    setForm((prev) => {
      const exists = prev.categoryIds.includes(catId);
      return {
        ...prev,
        categoryIds: exists
          ? prev.categoryIds.filter((id) => id !== catId)
          : [...prev.categoryIds, catId],
      };
    });
  };

  const handleSelectCover = (mediaId: string) => {
    const asset = mediaLibrary.find((m) => m.id === mediaId);
    if (!asset) return;
    setForm((prev) => ({
      ...prev,
      coverMediaId: asset.id,
      coverImageUrl: asset.originalUrl,
    }));
  };

  const handleSave = async (publishState?: boolean) => {
    setErrorMsg(null);
    if (!form.title.trim()) {
      setErrorMsg('عنوان المشروع مطلوب.');
      return;
    }
    setSaving(true);
    try {
      const services = servicesInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      const finalProject: Project = {
        ...form,
        slug: slugify(form.slug || form.title),
        services,
        published: typeof publishState === 'boolean' ? publishState : form.published,
      };
      await saveProject(finalProject, userId, isNew);
      await onSaved();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'فشل حفظ المشروع');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#171717]/12 pb-5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer shrink-0"
            aria-label="العودة إلى المشاريع"
            title="العودة إلى المشاريع"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-[#6B272B]">
              {isNew ? 'مشروع جديد' : 'تعديل مشروع'}
            </p>
            <h2 className="text-xl md:text-2xl font-semibold truncate">
              {form.title || 'مشروع بدون عنوان'}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>معاينة</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer disabled:opacity-50"
          >
            حفظ كمسودة
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'جارٍ الحفظ...' : 'نشر المشروع'}</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 border border-[#6B272B]/30 bg-[#6B272B]/10 text-xs text-[#6B272B] font-medium">
          {errorMsg}
        </div>
      )}

      {/* Core Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6 border border-[#171717]/15 bg-[#F5F3EE] p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                عنوان المشروع *
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.title}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    title: e.target.value,
                    slug: isNew ? slugify(e.target.value) : f.slug,
                  }))
                }
                placeholder="مثال: هوية دار نشر"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                رابط الصفحة (Slug)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={160}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                placeholder="project-slug"
                className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] mb-1.5">
              عنوان فرعي مختصر
            </label>
            <input
              type="text"
              maxLength={240}
              value={form.subtitle || ''}
              onChange={(e) => setForm((f) => ({ ...f, subtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                العميل *
              </label>
              <input
                type="text"
                maxLength={140}
                value={form.client}
                onChange={(e) => setForm((f) => ({ ...f, client: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                السنة *
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={20}
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                الخدمات (مفصولة بفاصلة)
              </label>
              <input
                type="text"
                value={servicesInput}
                onChange={(e) => setServicesInput(e.target.value)}
                placeholder="هوية بصرية, طباعة, تغليف"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] mb-1.5">
              وصف المشروع *
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] mb-1.5">
              فكرة العمل والمنهجية (اختياري)
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={form.brief || ''}
              onChange={(e) => setForm((f) => ({ ...f, brief: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
            />
          </div>
        </div>

        {/* Side Metadata */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-4">
            <h3 className="text-xs font-semibold text-[#6E6C66]">حالة الظهور</h3>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#171717]">منشور في الموقع</span>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                className="accent-[#6B272B] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#171717]">مشروع مميز (Featured)</span>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                className="accent-[#6B272B] w-4 h-4"
              />
            </label>

            {/* Collapsible advanced display options */}
            <div className="pt-3 border-t border-[#171717]/10">
              <button
                type="button"
                onClick={() => setShowAdvancedDisplay((v) => !v)}
                className="w-full flex items-center justify-between text-[11px] font-medium text-[#6E6C66] hover:text-[#171717] cursor-pointer"
              >
                <span>إعدادات عرض متقدمة</span>
                {showAdvancedDisplay ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showAdvancedDisplay && (
                <div className="mt-3 space-y-3">
                  <div>
                    <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                      حجم البطاقة في الشبكة
                    </label>
                    <select
                      value={form.gridSpan || 'standard'}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, gridSpan: e.target.value as GridSpanVariant }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                    >
                      <option value="wide">عريض (7 أعمدة)</option>
                      <option value="tall">عمودي غير متماثل (5 أعمدة)</option>
                      <option value="editorial">تحريري متوازن (6 أعمدة)</option>
                      <option value="standard">قياسي (6 أعمدة)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                      نسبة أبعاد صورة الغلاف
                    </label>
                    <select
                      value={form.coverAspectRatio || '4:3'}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, coverAspectRatio: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                    >
                      <option value="original">الأصلي</option>
                      <option value="1:1">1:1 مربع</option>
                      <option value="4:5">4:5 عمودي</option>
                      <option value="3:2">3:2 أفقي</option>
                      <option value="16:9">16:9 عريض</option>
                    </select>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Cover Artwork Picker */}
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-3">
            <h3 className="text-xs font-semibold text-[#6E6C66]">صورة أو فيديو الغلاف</h3>
            {form.coverImageUrl && (
              <div className="aspect-[4/3] bg-[#ECE8DF] overflow-hidden border border-[#171717]/10">
                {isVideoMedia(
                  mediaLibrary.find((m) => m.id === form.coverMediaId)?.mimeType,
                  form.coverImageUrl
                ) ? (
                  <video
                    src={form.coverImageUrl}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover bg-[#171717]"
                  />
                ) : (
                  <img
                    src={form.coverImageUrl}
                    alt={form.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            )}
            <select
              value={form.coverMediaId || ''}
              onChange={(e) => handleSelectCover(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
            >
              <option value="">اختر من مكتبة الوسائط...</option>
              {mediaLibrary.map((m) => (
                <option key={m.id} value={m.id}>
                  {isVideoMedia(m.mimeType, m.originalUrl) ? '[فيديو] ' : ''}
                  {m.fileName}
                </option>
              ))}
            </select>
          </div>

          {/* Categories */}
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-3">
            <h3 className="text-xs font-semibold text-[#6E6C66]">التصنيفات</h3>
            <div className="flex flex-wrap gap-1.5">
              {categories.length === 0 ? (
                <p className="text-xs text-[#6E6C66]">أضف تصنيفات أولاً من تبويب «التصنيفات».</p>
              ) : (
                categories.map((cat) => {
                  const selected = form.categoryIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#171717] text-[#F5F3EE] border-[#171717]'
                          : 'border-[#171717]/20 text-[#171717] hover:bg-[#ECE8DF]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Layout Builder */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6">
        <ProjectLayoutBuilder
          blocks={form.layout || []}
          mediaLibrary={mediaLibrary}
          onChange={(nextBlocks) => setForm((f) => ({ ...f, layout: nextBlocks }))}
        />
      </div>

      {/* Full Project Monograph Preview Modal */}
      {previewOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 bg-[#171717]/75 overflow-y-auto p-4 md:p-8 font-arabic"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-6xl mx-auto bg-[#F5F3EE] border border-[#171717]/20">
            <div className="px-6 py-4 border-b border-[#171717]/12 flex items-center justify-between bg-[#ECE8DF]">
              <span className="text-xs font-semibold text-[#6B272B]">
                معاينة المسودة · {form.published ? 'منشور' : 'مسودة غير منشورة'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#6B272B] cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>إغلاق المعاينة</span>
              </button>
            </div>
            <div dir="ltr" className="text-left">
              <div className="p-8 md:p-12 border-b border-[#171717]/12">
                <p className="text-xs text-[#6E6C66] mb-3">
                  {form.client} · {form.year}
                </p>
                <h1 className="font-serif-editorial text-4xl md:text-5xl font-medium mb-4">
                  {form.title}
                </h1>
                <p className="text-sm md:text-base text-[#6E6C66] max-w-2xl leading-relaxed">
                  {form.description}
                </p>
              </div>
              <ProjectLayoutRenderer blocks={form.layout || []} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
