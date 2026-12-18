import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, Upload } from 'lucide-react';
import type {
  AboutContent,
  Category,
  HomepageContent,
  MediaAsset,
  Project,
  SiteSettings,
} from '../../types/portfolio';
import {
  deleteCategory,
  reorderCategories,
  safeId,
  saveAboutContent,
  saveCategory,
  saveHomepageContent,
  saveMediaAsset,
  saveSiteSettings,
  slugify,
} from '../../services/portfolioService';
import { isVideoMedia, uploadDriveMedia } from '../../services/driveService';
import { ConfirmDialog } from '../ConfirmDialog';

type HomepageSectionTab = 'hero' | 'work' | 'services' | 'contact';
type SettingsSectionTab = 'identity' | 'contact' | 'seo';

/* -------------------- HOMEPAGE EDITOR -------------------- */
export const HomepageEditor: React.FC<{
  content: HomepageContent;
  projects: Project[];
  onSaved: () => Promise<void>;
}> = ({ content, projects, onSaved }) => {
  const [form, setForm] = useState<HomepageContent>(content);
  const [sectionTab, setSectionTab] = useState<HomepageSectionTab>('hero');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(content);
  }, [content]);

  const toggleFeaturedId = (id: string) => {
    const current = form.featuredProjectIds || [];
    const next = current.includes(id)
      ? current.filter((x) => x !== id)
      : [...current, id];
    setForm((f) => ({ ...f, featuredProjectIds: next }));
  };

  const addService = () => {
    const nextNum = String((form.services?.length || 0) + 1).padStart(2, '0');
    setForm((f) => ({
      ...f,
      services: [
        ...(f.services || []),
        {
          id: safeId('srv'),
          number: nextNum,
          title: 'خدمة جديدة',
          description: 'وصف مختصر لهذه الخدمة الإبداعية.',
          deliverables: ['مخرج 1', 'مخرج 2'],
        },
      ],
    }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveHomepageContent(form);
      await onSaved();
      setNotice('تم حفظ جميع نصوص وأقسام الصفحة الرئيسية بنجاح.');
    } finally {
      setSaving(false);
    }
  };

  const HOMEPAGE_TABS: { id: HomepageSectionTab; label: string }[] = [
    { id: 'hero', label: 'الواجهة والفلسفة' },
    { id: 'work', label: 'الأعمال والعناوين' },
    { id: 'services', label: 'الخدمات' },
    { id: 'contact', label: 'قسم التواصل' },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-semibold">الصفحة الرئيسية والأقسام</h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            اختر القسم من التبويبات أدناه لتعديل العناوين والنصوص والخدمات بسهولة.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الرئيسية'}</span>
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#171717]/10 pb-3">
        {HOMEPAGE_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSectionTab(t.id)}
            className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              sectionTab === t.id
                ? 'bg-[#171717] text-[#F5F3EE] border-[#171717]'
                : 'bg-[#F5F3EE] border-[#171717]/15 text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      {/* Hero & Philosophy */}
      {sectionTab === 'hero' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <h3 className="text-lg font-semibold">الواجهة الرئيسية والفلسفة</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium mb-1.5">نص تعريفي علوي صغير</label>
              <input
                type="text"
                maxLength={120}
                value={form.heroKicker || ''}
                onChange={(e) => setForm((f) => ({ ...f, heroKicker: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان قسم الفلسفة</label>
              <input
                type="text"
                maxLength={80}
                value={form.philosophyLabel || ''}
                onChange={(e) => setForm((f) => ({ ...f, philosophyLabel: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">العنوان الرئيسي *</label>
            <input
              type="text"
              required
              maxLength={240}
              value={form.heroHeading}
              onChange={(e) => setForm((f) => ({ ...f, heroHeading: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">الوصف الفرعي *</label>
            <textarea
              rows={2}
              required
              maxLength={600}
              value={form.heroSubtitle}
              onChange={(e) => setForm((f) => ({ ...f, heroSubtitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium mb-1.5">نص الزر الأساسي</label>
              <input
                type="text"
                maxLength={80}
                value={form.heroPrimaryCtaLabel || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, heroPrimaryCtaLabel: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">نص الرابط الثانوي</label>
              <input
                type="text"
                maxLength={80}
                value={form.heroSecondaryCtaLabel || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, heroSecondaryCtaLabel: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">
              بيان الفلسفة الإبداعية *
            </label>
            <textarea
              rows={3}
              required
              maxLength={1200}
              value={form.philosophyStatement}
              onChange={(e) => setForm((f) => ({ ...f, philosophyStatement: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
        </div>
      )}

      {/* Featured & Portfolio Section Headings */}
      {sectionTab === 'work' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <h3 className="text-lg font-semibold">عناوين قسم الأعمال والمشاريع المميزة</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان علوي (المميزة)</label>
              <input
                type="text"
                maxLength={120}
                value={form.featuredKicker || ''}
                onChange={(e) => setForm((f) => ({ ...f, featuredKicker: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان قسم المميزة</label>
              <input
                type="text"
                maxLength={120}
                value={form.featuredSectionTitle || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, featuredSectionTitle: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان علوي (الأرشيف)</label>
              <input
                type="text"
                maxLength={120}
                value={form.workKicker || ''}
                onChange={(e) => setForm((f) => ({ ...f, workKicker: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان قسم الأرشيف</label>
              <input
                type="text"
                maxLength={120}
                value={form.workTitle || ''}
                onChange={(e) => setForm((f) => ({ ...f, workTitle: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-2">
              المشاريع المميزة في الصفحة الرئيسية (اضغط للاختيار أو الإلغاء)
            </label>
            <div className="flex flex-wrap gap-2">
              {projects.map((p) => {
                const selected = (form.featuredProjectIds || []).includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleFeaturedId(p.id)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      selected
                        ? 'bg-[#171717] text-[#F5F3EE] border-[#171717]'
                        : 'bg-white border-[#171717]/20 text-[#171717]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Services Section & Capabilities */}
      {sectionTab === 'services' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold">الخدمات والتخصصات</h3>
            <button
              type="button"
              onClick={addService}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 bg-white hover:bg-[#ECE8DF] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة خدمة</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان علوي (الخدمات)</label>
              <input
                type="text"
                maxLength={120}
                value={form.servicesKicker || ''}
                onChange={(e) => setForm((f) => ({ ...f, servicesKicker: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان قسم الخدمات</label>
              <input
                type="text"
                maxLength={160}
                value={form.servicesHeading || ''}
                onChange={(e) => setForm((f) => ({ ...f, servicesHeading: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5">
                عنوان تعريفي مختصر قبل الخدمات
              </label>
              <input
                type="text"
                maxLength={200}
                value={form.aboutPreviewHeading || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, aboutPreviewHeading: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1.5">
                فقرة تعريفية عن الخدمات وأسلوب العمل
              </label>
              <textarea
                rows={2}
                maxLength={1200}
                value={form.aboutPreviewBody || ''}
                onChange={(e) => setForm((f) => ({ ...f, aboutPreviewBody: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>

          <div className="space-y-4">
            {form.services.map((srv, idx) => (
              <div
                key={srv.id}
                className="border border-[#171717]/12 p-4 bg-[#ECE8DF]/25 grid grid-cols-1 md:grid-cols-12 gap-4"
              >
                <div className="md:col-span-2">
                  <label className="block text-[11px] text-[#6E6C66] mb-1">الرقم</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={srv.number}
                    onChange={(e) => {
                      const next = [...form.services];
                      next[idx] = { ...srv, number: e.target.value };
                      setForm((f) => ({ ...f, services: next }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs text-left font-mono-tabular bg-white border border-[#171717]/20"
                  />
                </div>
                <div className="md:col-span-4">
                  <label className="block text-[11px] text-[#6E6C66] mb-1">اسم الخدمة</label>
                  <input
                    type="text"
                    value={srv.title}
                    onChange={(e) => {
                      const next = [...form.services];
                      next[idx] = { ...srv, title: e.target.value };
                      setForm((f) => ({ ...f, services: next }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                  />
                </div>
                <div className="md:col-span-5">
                  <label className="block text-[11px] text-[#6E6C66] mb-1">
                    المخرجات (مفصولة بفاصلة)
                  </label>
                  <input
                    type="text"
                    value={srv.deliverables.join(', ')}
                    onChange={(e) => {
                      const next = [...form.services];
                      next[idx] = {
                        ...srv,
                        deliverables: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      setForm((f) => ({ ...f, services: next }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                  />
                </div>
                <div className="md:col-span-1 flex items-end justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      setForm((f) => ({
                        ...f,
                        services: f.services.filter((_, i) => i !== idx),
                      }))
                    }
                    className="p-2 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                    aria-label="حذف الخدمة"
                    title="حذف الخدمة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="md:col-span-12">
                  <label className="block text-[11px] text-[#6E6C66] mb-1">الوصف</label>
                  <textarea
                    rows={2}
                    value={srv.description}
                    onChange={(e) => {
                      const next = [...form.services];
                      next[idx] = { ...srv, description: e.target.value };
                      setForm((f) => ({ ...f, services: next }));
                    }}
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contact Section Copy */}
      {sectionTab === 'contact' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-4">
          <div>
            <h3 className="text-lg font-semibold">نصوص قسم التواصل</h3>
            <p className="text-xs text-[#6E6C66] mt-0.5">
              لتعديل البريد الإلكتروني، رقم الهاتف، واتساب وروابط الشبكات الاجتماعية انتقل إلى قسم «الإعدادات والسيو».
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">عنوان علوي (التواصل)</label>
              <input
                type="text"
                maxLength={120}
                value={form.contactKicker || ''}
                onChange={(e) => setForm((f) => ({ ...f, contactKicker: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">ملاحظة التفرغ / الاستقبال</label>
              <input
                type="text"
                maxLength={200}
                value={form.contactAvailability || ''}
                onChange={(e) =>
                  setForm((f) => ({ ...f, contactAvailability: e.target.value }))
                }
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">عنوان قسم التواصل</label>
            <input
              type="text"
              maxLength={200}
              value={form.contactHeading || ''}
              onChange={(e) => setForm((f) => ({ ...f, contactHeading: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">النص التعريفي للتواصل</label>
            <textarea
              rows={2}
              maxLength={600}
              value={form.contactSubcopy || ''}
              onChange={(e) => setForm((f) => ({ ...f, contactSubcopy: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
        </div>
      )}
    </form>
  );
};

/* -------------------- ABOUT EDITOR -------------------- */
export const AboutEditor: React.FC<{
  content: AboutContent;
  mediaLibrary: MediaAsset[];
  accessToken?: string | null;
  userId?: string;
  driveFolderId?: string;
  onConnectDrive?: () => Promise<void>;
  onMediaAdded?: (asset: MediaAsset) => void;
  onSaved: () => Promise<void>;
}> = ({
  content,
  mediaLibrary,
  accessToken = null,
  userId = '',
  driveFolderId,
  onConnectDrive,
  onMediaAdded,
  onSaved,
}) => {
  const [form, setForm] = useState<AboutContent>(content);
  const [saving, setSaving] = useState(false);
  const [uploadingPortrait, setUploadingPortrait] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(content);
  }, [content]);

  const imageLibrary = mediaLibrary.filter(
    (m) => !isVideoMedia(m.mimeType, m.originalUrl)
  );

  const readImageDimensions = (file: File): Promise<{ width: number; height: number }> =>
    new Promise((resolve) => {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth || 1200, height: img.naturalHeight || 1500 });
        URL.revokeObjectURL(objUrl);
      };
      img.onerror = () => {
        resolve({ width: 1200, height: 1500 });
        URL.revokeObjectURL(objUrl);
      };
      img.src = objUrl;
    });

  const handleUploadPortrait = async (file: File | undefined) => {
    if (!file) return;
    if (!accessToken) {
      setUploadError('يرجى ربط حساب Google Drive أولاً لرفع الصورة.');
      return;
    }
    if (!file.type.startsWith('image/')) {
      setUploadError('يرجى اختيار ملف صورة صالح (JPEG أو PNG أو WebP أو AVIF).');
      return;
    }
    setUploadingPortrait(true);
    setUploadProgress('جارٍ الرفع... 0%');
    setUploadError(null);
    setNotice(null);
    try {
      const dims = await readImageDimensions(file);
      const uploaded = await uploadDriveMedia(
        accessToken,
        file,
        driveFolderId || undefined,
        (pct) => setUploadProgress(`جارٍ الرفع... ${pct}%`)
      );
      const asset: MediaAsset = {
        id: safeId('media'),
        source: 'drive',
        driveFileId: uploaded.file.id,
        driveFolderId: driveFolderId || '',
        originalUrl: uploaded.publicUrl,
        fileName: uploaded.file.name,
        mimeType: uploaded.file.mimeType || file.type || 'image/jpeg',
        alt: uploaded.file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '),
        width: uploaded.file.imageMediaMetadata?.width || dims.width,
        height: uploaded.file.imageMediaMetadata?.height || dims.height,
        focalPoint: { x: 50, y: 38 },
        cropSettings: {
          aspectRatio: 'original',
          zoom: 1,
          crop: { x: 0, y: 0 },
          objectFit: 'cover',
        },
        sortOrder: mediaLibrary.length + 1,
        isPublic: true,
        ownerId: userId,
      };
      await saveMediaAsset(asset, userId, true);
      onMediaAdded?.(asset);
      setForm((f) => ({
        ...f,
        portraitMediaId: asset.id,
        portraitUrl: asset.originalUrl,
      }));
      setNotice('تم رفع الصورة الشخصية وإضافتها للمكتبة. اضغط «حفظ التغييرات» لاعتمادها.');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'فشل رفع الصورة.');
    } finally {
      setUploadingPortrait(false);
      setUploadProgress(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveAboutContent(form);
      await onSaved();
      setNotice('تم تحديث صفحة «نبذة عني» بنجاح.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-semibold">نبذة عني والسيرة الذاتية</h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            حدّث الصورة الشخصية، النبذة، المهارات، الأدوات، العملاء، وسجل الخبرات.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'جارٍ الحفظ...' : 'حفظ التغييرات'}</span>
        </button>
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#6E6C66]">الصورة الشخصية</h3>
            {form.portraitUrl && (
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({ ...f, portraitUrl: '', portraitMediaId: '' }))
                }
                className="text-[11px] text-[#6B272B] hover:underline cursor-pointer"
              >
                إزالة الصورة
              </button>
            )}
          </div>
          {form.portraitUrl ? (
            <div className="aspect-[3/4] bg-[#ECE8DF] overflow-hidden border border-[#171717]/10">
              <img
                src={form.portraitUrl}
                alt="الصورة الشخصية"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <div className="aspect-[3/4] bg-[#ECE8DF]/45 border border-dashed border-[#171717]/20 flex flex-col items-center justify-center p-4 text-center text-xs text-[#6E6C66] gap-2">
              <Upload className="w-5 h-5 text-[#92908A]" />
              <span>لا توجد صورة شخصية بعد</span>
            </div>
          )}

          {/* Direct Portrait Upload Button */}
          <div className="space-y-2">
            {accessToken ? (
              <label className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  disabled={uploadingPortrait}
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadPortrait(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadingPortrait
                    ? uploadProgress || 'جارٍ رفع الصورة...'
                    : 'رفع صورة شخصية جديدة'}
                </span>
              </label>
            ) : (
              <button
                type="button"
                onClick={() => void onConnectDrive?.()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>اربط Google Drive لرفع الصورة</span>
              </button>
            )}
            {uploadError && (
              <p className="text-[11px] text-[#6B272B] font-medium">{uploadError}</p>
            )}
          </div>

          <div>
            <label className="block text-[11px] text-[#6E6C66] mb-1">
              أو اختر من مكتبة الوسائط
            </label>
            <select
              value={form.portraitMediaId || ''}
              onChange={(e) => {
                const asset = imageLibrary.find((m) => m.id === e.target.value);
                if (asset) {
                  setForm((f) => ({
                    ...f,
                    portraitMediaId: asset.id,
                    portraitUrl: asset.originalUrl,
                  }));
                }
              }}
              className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
            >
              <option value="">اختر صورة من المكتبة...</option>
              {imageLibrary.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fileName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#6E6C66] mb-1">
              أو أدخل رابط الصورة مباشرة
            </label>
            <input
              type="text"
              dir="ltr"
              maxLength={1200}
              value={form.portraitUrl || ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  portraitUrl: e.target.value,
                  portraitMediaId: '',
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs text-left bg-white border border-[#171717]/20"
            />
          </div>
        </div>

        <div className="lg:col-span-8 border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">عنوان علوي للقسم</label>
            <input
              type="text"
              maxLength={120}
              value={form.sectionKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, sectionKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">العنوان الرئيسي *</label>
            <input
              type="text"
              required
              maxLength={240}
              value={form.headline}
              onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">السيرة الذاتية *</label>
            <textarea
              rows={5}
              required
              maxLength={4000}
              value={form.biography}
              onChange={(e) => setForm((f) => ({ ...f, biography: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">اقتباس أو رؤية إبداعية *</label>
            <textarea
              rows={2}
              required
              maxLength={2000}
              value={form.philosophy}
              onChange={(e) => setForm((f) => ({ ...f, philosophy: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1.5">
                المهارات (عنصر في كل سطر)
              </label>
              <textarea
                rows={5}
                value={form.skills.join('\n')}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    skills: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                البرامج والأدوات (عنصر في كل سطر)
              </label>
              <textarea
                rows={5}
                value={form.tools.join('\n')}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    tools: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                أبرز العملاء (عميل في كل سطر)
              </label>
              <textarea
                rows={5}
                value={form.clients.join('\n')}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    clients: e.target.value
                      .split('\n')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  }))
                }
                className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Experience Timeline */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">سجل الخبرات المهنية</h3>
          <button
            type="button"
            onClick={() =>
              setForm((f) => ({
                ...f,
                experience: [
                  ...f.experience,
                  {
                    id: safeId('exp'),
                    period: '2025 — الحالي',
                    role: 'مدير تصميم',
                    studio: 'الاستوديو',
                    location: 'المدينة',
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 bg-white hover:bg-[#ECE8DF] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة خبرة</span>
          </button>
        </div>

        <div className="space-y-3">
          {form.experience.map((exp, idx) => (
            <div key={exp.id} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
              <input
                type="text"
                value={exp.period}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...exp, period: e.target.value };
                  setForm((f) => ({ ...f, experience: next }));
                }}
                placeholder="2020 — الحالي"
                className="sm:col-span-3 px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              />
              <input
                type="text"
                value={exp.role}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...exp, role: e.target.value };
                  setForm((f) => ({ ...f, experience: next }));
                }}
                placeholder="المسمى الوظيفي"
                className="sm:col-span-4 px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              />
              <input
                type="text"
                value={exp.studio}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...exp, studio: e.target.value };
                  setForm((f) => ({ ...f, experience: next }));
                }}
                placeholder="الجهة / الاستوديو"
                className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              />
              <input
                type="text"
                value={exp.location}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...exp, location: e.target.value };
                  setForm((f) => ({ ...f, experience: next }));
                }}
                placeholder="المدينة"
                className="sm:col-span-2 px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              />
              <button
                type="button"
                onClick={() =>
                  setForm((f) => ({
                    ...f,
                    experience: f.experience.filter((_, i) => i !== idx),
                  }))
                }
                className="sm:col-span-1 p-1.5 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                aria-label="حذف الخبرة"
                title="حذف الخبرة"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
};

/* -------------------- CATEGORY MANAGER -------------------- */
export const CategoryManager: React.FC<{
  categories: Category[];
  onReload: () => Promise<void>;
}> = ({ categories, onReload }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const existing = editingId ? categories.find((c) => c.id === editingId) : undefined;
      const cat: Category = {
        id: existing ? existing.id : safeId('cat'),
        name: name.trim(),
        slug: slugify(name),
        description: description.trim(),
        sortOrder: existing ? existing.sortOrder : categories.length + 1,
        createdAt: existing?.createdAt,
      };
      await saveCategory(cat, !existing);
      setName('');
      setDescription('');
      setEditingId(null);
      await onReload();
    } finally {
      setBusy(false);
    }
  };

  const moveCategory = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    const next = [...categories];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    await reorderCategories(next);
    await onReload();
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-[#171717]/12 pb-4">
        <h2 className="text-2xl md:text-3xl font-semibold">التصنيفات والتخصصات</h2>
        <p className="text-xs text-[#6E6C66] mt-0.5">
          أضف ورتّب التصنيفات التي تظهر كأزرار تصفية للأعمال في الموقع العام.
        </p>
      </div>

      <form
        onSubmit={handleSaveCategory}
        className="border border-[#171717]/15 bg-[#F5F3EE] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-4">
          <label className="block text-xs font-medium mb-1.5">اسم التصنيف *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثال: تصميم الهوية"
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
        <div className="md:col-span-6">
          <label className="block text-xs font-medium mb-1.5">وصف مختصر (اختياري)</label>
          <input
            type="text"
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="ملاحظة قصيرة عن هذا التخصص"
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
        <div className="md:col-span-2 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="w-full px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
          >
            {editingId ? 'تحديث' : 'إضافة'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setName('');
                setDescription('');
              }}
              className="px-3 py-2 text-xs border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
            >
              إلغاء
            </button>
          )}
        </div>
      </form>

      <div className="border border-[#171717]/15 bg-[#F5F3EE] divide-y divide-[#171717]/10">
        {categories.length === 0 ? (
          <p className="p-10 text-center text-xs text-[#6E6C66]">
            لا توجد تصنيفات مضافة بعد.
          </p>
        ) : (
          categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 hover:bg-[#ECE8DF]/40"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tabular text-xs text-[#92908A]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-sm font-medium text-[#171717]">{cat.name}</span>
                  <span dir="ltr" className="font-mono-tabular text-[11px] text-[#6E6C66]">
                    /{cat.slug}
                  </span>
                </div>
                {cat.description && (
                  <p className="text-xs text-[#6E6C66] mt-0.5 pr-7">{cat.description}</p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveCategory(idx, -1)}
                  className="p-1.5 border border-[#171717]/15 hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                  aria-label="تحريك لأعلى"
                  title="تحريك لأعلى"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === categories.length - 1}
                  onClick={() => moveCategory(idx, 1)}
                  className="p-1.5 border border-[#171717]/15 hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                  aria-label="تحريك لأسفل"
                  title="تحريك لأسفل"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(cat.id);
                    setName(cat.name);
                    setDescription(cat.description || '');
                  }}
                  className="px-2.5 py-1 text-xs border border-[#171717]/15 hover:bg-[#ECE8DF] cursor-pointer"
                >
                  تعديل
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(cat)}
                  className="p-1.5 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                  aria-label={`حذف ${cat.name}`}
                  title="حذف التصنيف"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف التصنيف؟"
        description={`هل تريد حذف تصنيف «${deleteTarget?.name}»؟ ستبقى جميع المشاريع محفوظة دون حذف.`}
        confirmLabel="حذف"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteCategory(deleteTarget.id);
          setDeleteTarget(null);
          await onReload();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

/* -------------------- SITE SETTINGS EDITOR -------------------- */
export const SiteSettingsEditor: React.FC<{
  settings: SiteSettings;
  mediaLibrary?: MediaAsset[];
  onSaved: () => Promise<void>;
}> = ({ settings, mediaLibrary = [], onSaved }) => {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [sectionTab, setSectionTab] = useState<SettingsSectionTab>('identity');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveSiteSettings(form);
      await onSaved();
      setNotice('تم حفظ إعدادات الموقع، بيانات التواصل، وبيانات السيو بنجاح.');
    } finally {
      setSaving(false);
    }
  };

  const SETTINGS_TABS: { id: SettingsSectionTab; label: string }[] = [
    { id: 'identity', label: 'الهوية والتذييل' },
    { id: 'contact', label: 'التواصل والروابط' },
    { id: 'seo', label: 'محركات البحث (SEO)' },
  ];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-semibold">الإعدادات، التواصل والسيو</h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            نظّم هوية الموقع، معلومات التواصل، وظهورك في محركات البحث من مكان واحد.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'جارٍ الحفظ...' : 'حفظ الإعدادات'}</span>
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#171717]/10 pb-3">
        {SETTINGS_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSectionTab(t.id)}
            className={`px-4 py-2 text-xs font-medium border transition-colors cursor-pointer ${
              sectionTab === t.id
                ? 'bg-[#171717] text-[#F5F3EE] border-[#171717]'
                : 'bg-[#F5F3EE] border-[#171717]/15 text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      {/* Studio Identity */}
      {sectionTab === 'identity' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <h3 className="text-lg font-semibold">هوية الاستوديو والتذييل</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium mb-1.5">اسم المصمم *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.designerName}
                onChange={(e) => setForm((f) => ({ ...f, designerName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">اسم الاستوديو *</label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.studioName}
                onChange={(e) => setForm((f) => ({ ...f, studioName: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">اسم الشعار في القائمة *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.logoText}
                onChange={(e) => setForm((f) => ({ ...f, logoText: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">الموقع الجغرافي</label>
              <input
                type="text"
                maxLength={140}
                value={form.location || ''}
                onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1.5">ملاحظة التذييل (Footer)</label>
              <input
                type="text"
                maxLength={200}
                value={form.footerNote || ''}
                onChange={(e) => setForm((f) => ({ ...f, footerNote: e.target.value }))}
                placeholder="مثال: استوديو مستقل للتصميم الجرافيكي والإخراج الفني"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
          </div>
        </div>
      )}

      {/* Contact & Social Channels */}
      {sectionTab === 'contact' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <h3 className="text-lg font-semibold">التواصل المباشر وروابط الشبكات الاجتماعية</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-medium mb-1.5">البريد الإلكتروني المباشر *</label>
              <input
                type="email"
                dir="ltr"
                required
                maxLength={254}
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="w-full px-3 py-2 text-sm text-left bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">رقم الهاتف</label>
              <input
                type="tel"
                dir="ltr"
                maxLength={60}
                value={form.phone || ''}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="+964 ..."
                className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">
                رقم واتساب (اختياري)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={60}
                value={form.whatsapp || ''}
                onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
                placeholder="+964 ..."
                className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">رابط إنستغرام (Instagram)</label>
              <input
                type="url"
                dir="ltr"
                maxLength={500}
                value={form.instagramUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))}
                placeholder="https://instagram.com/..."
                className="w-full px-3 py-2 text-sm text-left bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">رابط بيهانس (Behance)</label>
              <input
                type="url"
                dir="ltr"
                maxLength={500}
                value={form.behanceUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, behanceUrl: e.target.value }))}
                placeholder="https://behance.net/..."
                className="w-full px-3 py-2 text-sm text-left bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">رابط لينكدإن (LinkedIn)</label>
              <input
                type="url"
                dir="ltr"
                maxLength={500}
                value={form.linkedinUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
                placeholder="https://linkedin.com/in/..."
                className="w-full px-3 py-2 text-sm text-left bg-white border border-[#171717]/20"
              />
            </div>
          </div>
        </div>
      )}

      {/* SEO & Open Graph */}
      {sectionTab === 'seo' && (
        <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h3 className="text-lg font-semibold">تحسين محركات البحث (SEO) والمشاركة</h3>
              <p className="text-xs text-[#6E6C66] mt-0.5">
                جميع عناوين الصفحات، الوصف، الأيقونة (Favicon)، خريطة الموقع وملف robots يتم توليدها تلقائياً من هذه الحقول.
              </p>
            </div>
            <div dir="ltr" className="flex items-center gap-3 text-xs">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 border border-[#171717]/20 bg-white hover:bg-[#ECE8DF] font-mono-tabular text-[11px]"
              >
                /sitemap.xml
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noreferrer"
                className="px-2.5 py-1 border border-[#171717]/20 bg-white hover:bg-[#ECE8DF] font-mono-tabular text-[11px]"
              >
                /robots.txt
              </a>
            </div>
          </div>

          {/* Live Search & Social Previews */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[#171717]/12 p-4 space-y-1.5">
              <p className="text-[10px] font-semibold text-[#6E6C66]">
                معاينة نتيجة البحث في جوجل
              </p>
              <p dir="ltr" className="text-xs text-[#202124] truncate text-left">
                {(form.canonicalUrl || 'https://your-domain.com').replace(/\/+$/, '')}
              </p>
              <p className="text-base text-[#1a0dab] leading-snug line-clamp-1">
                {form.seoTitle || form.studioName || form.designerName}
              </p>
              <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
                {form.seoDescription || 'أضف وصفاً واضحاً للموقع بين 120 و160 حرفاً.'}
              </p>
            </div>

            <div className="bg-white border border-[#171717]/12 overflow-hidden flex flex-col">
              <div className="h-24 bg-[#ECE8DF] overflow-hidden border-b border-[#171717]/10">
                {form.ogImageUrl ? (
                  <img
                    src={form.ogImageUrl}
                    alt="معاينة بطاقة المشاركة"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[11px] text-[#92908A]">
                    لم يتم اختيار صورة مشاركة بعد
                  </div>
                )}
              </div>
              <div className="p-3 space-y-0.5">
                <p dir="ltr" className="font-mono-tabular text-[10px] text-[#6E6C66] truncate text-left">
                  {(form.canonicalUrl || 'your-domain.com')
                    .replace(/^https?:\/\//, '')
                    .replace(/\/+$/, '')}
                </p>
                <p className="text-xs font-semibold text-[#171717] truncate">
                  {form.seoTitle || form.studioName}
                </p>
                <p className="text-[11px] text-[#6E6C66] line-clamp-1">
                  {form.seoDescription}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium">عنوان الموقع في البحث *</label>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    form.seoTitle.length >= 30 && form.seoTitle.length <= 60
                      ? 'text-[#3D5239]'
                      : 'text-[#6E6C66]'
                  }`}
                >
                  {form.seoTitle.length} / 60 المثالي
                </span>
              </div>
              <input
                type="text"
                required
                maxLength={160}
                value={form.seoTitle}
                onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
                placeholder="اسم الاستوديو — تصميم جرافيكي وإخراج فني"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>

            <div className="md:col-span-2">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium">الوصف التعريفي (Meta Description) *</label>
                <span
                  className={`font-mono-tabular text-[11px] ${
                    form.seoDescription.length >= 120 && form.seoDescription.length <= 160
                      ? 'text-[#3D5239]'
                      : 'text-[#6E6C66]'
                  }`}
                >
                  {form.seoDescription.length} / 160 المثالي
                </span>
              </div>
              <textarea
                rows={2}
                required
                maxLength={400}
                value={form.seoDescription}
                onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
                placeholder="لخّص خدماتك وهويتك الإبداعية في جملة أو جملتين."
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1.5">
                الكلمات المفتاحية (مفصولة بفاصلة)
              </label>
              <input
                type="text"
                maxLength={400}
                value={form.seoKeywords || ''}
                onChange={(e) => setForm((f) => ({ ...f, seoKeywords: e.target.value }))}
                placeholder="تصميم جرافيكي, هوية بصرية, إخراج فني, تغليف"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1.5">
                رابط الموقع الأساسي (Canonical / Sitemap)
              </label>
              <input
                type="url"
                dir="ltr"
                maxLength={300}
                value={form.canonicalUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, canonicalUrl: e.target.value }))}
                placeholder="https://your-domain.com"
                className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5">حساب X / Twitter</label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={80}
                  value={form.twitterHandle || ''}
                  onChange={(e) => setForm((f) => ({ ...f, twitterHandle: e.target.value }))}
                  placeholder="@yourstudio"
                  className="w-full px-3 py-2 text-sm text-left bg-white border border-[#171717]/20"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5">لغة المحتوى (og:locale)</label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={20}
                  value={form.seoLocale || 'en_US'}
                  onChange={(e) => setForm((f) => ({ ...f, seoLocale: e.target.value }))}
                  placeholder="en_US"
                  className="w-full px-3 py-2 text-sm text-left font-mono-tabular bg-white border border-[#171717]/20"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium">صورة المشاركة الاجتماعية (OG Image)</label>
              {mediaLibrary.length > 0 && (
                <select
                  value={
                    mediaLibrary.some((m) => m.originalUrl === form.ogImageUrl)
                      ? form.ogImageUrl || ''
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setForm((f) => ({ ...f, ogImageUrl: e.target.value }));
                    }
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
                >
                  <option value="">اختر من مكتبة الوسائط...</option>
                  {mediaLibrary.map((m) => (
                    <option key={m.id} value={m.originalUrl}>
                      {m.fileName}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                dir="ltr"
                maxLength={1200}
                value={form.ogImageUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, ogImageUrl: e.target.value }))}
                placeholder="https://... أو /api/drive/public/..."
                className="w-full px-3 py-2 text-xs text-left bg-white border border-[#171717]/20"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium">أيقونة المتصفح (Favicon)</label>
              {mediaLibrary.length > 0 && (
                <select
                  value={
                    mediaLibrary.some((m) => m.originalUrl === form.faviconUrl)
                      ? form.faviconUrl || ''
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setForm((f) => ({ ...f, faviconUrl: e.target.value }));
                    }
                  }}
                  className="w-full px-2.5 py-2 text-xs bg-white border border-[#171717]/20"
                >
                  <option value="">اختر من مكتبة الوسائط...</option>
                  {mediaLibrary.map((m) => (
                    <option key={m.id} value={m.originalUrl}>
                      {m.fileName}
                    </option>
                  ))}
                </select>
              )}
              <input
                type="text"
                dir="ltr"
                maxLength={1200}
                value={form.faviconUrl || ''}
                onChange={(e) => setForm((f) => ({ ...f, faviconUrl: e.target.value }))}
                placeholder="رابط أيقونة مربعة PNG / SVG / ICO"
                className="w-full px-3 py-2 text-xs text-left bg-white border border-[#171717]/20"
              />
            </div>

            <div className="md:col-span-2 pt-2 border-t border-[#171717]/10">
              <label className="inline-flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.allowIndexing !== false}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, allowIndexing: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#6B272B] mt-0.5"
                />
                <span>
                  <span className="block text-xs font-medium text-[#171717]">
                    السماح لمحركات البحث بفهرسة الموقع
                  </span>
                  <span className="block text-[11px] text-[#6E6C66]">
                    أوقف هذا الخيار أثناء تجهيز الموقع لمنع ظهوره مؤقتاً في جوجل ({' '}
                    <code dir="ltr" className="font-mono-tabular">
                      noindex, nofollow
                    </code>{' '}
                    و{' '}
                    <code dir="ltr" className="font-mono-tabular">
                      /robots.txt
                    </code>{' '}
                    ).
                  </span>
                </span>
              </label>
            </div>
          </div>
        </div>
      )}
    </form>
  );
};
