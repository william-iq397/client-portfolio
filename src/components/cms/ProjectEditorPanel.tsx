import React, { useState } from 'react';
import { ArrowLeft, Eye, Save, X } from 'lucide-react';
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
      setErrorMsg('Project title is required.');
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
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#171717]/12 pb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="p-2 border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
            aria-label="Back to projects"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <p className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#6B272B]">
              {isNew ? 'New Commission' : 'Editing Commission'}
            </p>
            <h2 className="font-serif-editorial text-2xl md:text-3xl font-medium">
              {form.title || 'Untitled Project'}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(false)}
            className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer disabled:opacity-50"
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => handleSave(true)}
            className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Publish Project'}</span>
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
                Project Title *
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
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                URL Slug
              </label>
              <input
                type="text"
                maxLength={160}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: slugify(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] mb-1.5">
              Editorial Subtitle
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
                Client *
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
                Year *
              </label>
              <input
                type="text"
                maxLength={20}
                value={form.year}
                onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))}
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#171717] mb-1.5">
                Services (comma separated)
              </label>
              <input
                type="text"
                value={servicesInput}
                onChange={(e) => setServicesInput(e.target.value)}
                placeholder="Identity, Monograph, Print"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] mb-1.5">
              Project Narrative *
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
              Creative Brief &amp; Approach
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

        {/* Right Sidebar Metadata */}
        <div className="lg:col-span-4 space-y-6">
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6C66]">
              Visibility &amp; Grid Placement
            </h3>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#171717]">Published on Portfolio</span>
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))}
                className="accent-[#6B272B] w-4 h-4"
              />
            </label>

            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="font-medium text-[#171717]">Featured Commission</span>
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm((f) => ({ ...f, featured: e.target.checked }))}
                className="accent-[#6B272B] w-4 h-4"
              />
            </label>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                Editorial Grid Span
              </label>
              <select
                value={form.gridSpan || 'standard'}
                onChange={(e) =>
                  setForm((f) => ({ ...f, gridSpan: e.target.value as GridSpanVariant }))
                }
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              >
                <option value="wide">Wide (7 cols)</option>
                <option value="tall">Tall Asymmetric (5 cols)</option>
                <option value="editorial">Offset Editorial (6 cols)</option>
                <option value="standard">Balanced (6 cols)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#6E6C66] mb-1">
                Cover Aspect Ratio
              </label>
              <select
                value={form.coverAspectRatio || '4:3'}
                onChange={(e) => setForm((f) => ({ ...f, coverAspectRatio: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
              >
                <option value="original">Original</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:5">4:5 Portrait</option>
                <option value="3:2">3:2 Landscape</option>
                <option value="16:9">16:9 Widescreen</option>
              </select>
            </div>
          </div>

          {/* Cover Artwork Picker */}
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6C66]">
              Cover Media
            </h3>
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
              <option value="">Choose from Media Library...</option>
              {mediaLibrary.map((m) => (
                <option key={m.id} value={m.id}>
                  {isVideoMedia(m.mimeType, m.originalUrl) ? '[Video] ' : ''}
                  {m.fileName}
                </option>
              ))}
            </select>
          </div>

          {/* Categories */}
          <div className="border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6C66]">
              Disciplines / Categories
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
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
              })}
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
          className="fixed inset-0 z-50 bg-[#171717]/75 overflow-y-auto p-4 md:p-8"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-6xl mx-auto bg-[#F5F3EE] border border-[#171717]/20">
            <div className="px-6 py-4 border-b border-[#171717]/12 flex items-center justify-between bg-[#ECE8DF]">
              <span className="text-xs font-mono-tabular uppercase tracking-wider text-[#6B272B]">
                Draft Preview · {form.published ? 'Published' : 'Unpublished Draft'}
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] hover:text-[#6B272B] cursor-pointer"
              >
                <X className="w-4 h-4" />
                <span>Close Preview</span>
              </button>
            </div>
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
      )}
    </div>
  );
};
