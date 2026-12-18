import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react';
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
  saveSiteSettings,
  slugify,
} from '../../services/portfolioService';
import { ConfirmDialog } from '../ConfirmDialog';

/* -------------------- HOMEPAGE EDITOR -------------------- */
export const HomepageEditor: React.FC<{
  content: HomepageContent;
  projects: Project[];
  onSaved: () => Promise<void>;
}> = ({ content, projects, onSaved }) => {
  const [form, setForm] = useState<HomepageContent>(content);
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
          title: 'New Capability',
          description: 'Describe this creative service.',
          deliverables: ['Deliverable 1', 'Deliverable 2'],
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
      setNotice('All homepage copy, sections, and services saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex items-center justify-between border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="font-serif-editorial text-3xl font-medium">Homepage &amp; Sections</h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            Edit every public heading, kicker, button label, philosophy statement, featured commission, service, and contact headline.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Homepage'}</span>
        </button>
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      {/* Hero & Philosophy */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <h3 className="font-serif-editorial text-xl font-medium">Hero &amp; Philosophy</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Hero Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.heroKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, heroKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Philosophy Label</label>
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
          <label className="block text-xs font-medium mb-1.5">Hero Display Heading *</label>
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
          <label className="block text-xs font-medium mb-1.5">Hero Subtitle *</label>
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
            <label className="block text-xs font-medium mb-1.5">Primary Button Label</label>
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
            <label className="block text-xs font-medium mb-1.5">Secondary Link Label</label>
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
            Creative Philosophy Statement *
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

      {/* Featured & Portfolio Section Headings */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <h3 className="font-serif-editorial text-xl font-medium">
          Featured &amp; Portfolio Headings
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Featured Section Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.featuredKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, featuredKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Featured Section Title</label>
            <input
              type="text"
              maxLength={120}
              value={form.featuredSectionTitle || ''}
              onChange={(e) => setForm((f) => ({ ...f, featuredSectionTitle: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Work Archive Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.workKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, workKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Work Archive Heading</label>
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
            Featured Commissions (Shown in Hero &amp; Curated Monograph Band)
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

      {/* Services Section & Capabilities */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-serif-editorial text-xl font-medium">Services &amp; Disciplines</h3>
          <button
            type="button"
            onClick={addService}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Service</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Services Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.servicesKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, servicesKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Services Section Heading</label>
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
              Practice Preview Lead Line
            </label>
            <input
              type="text"
              maxLength={200}
              value={form.aboutPreviewHeading || ''}
              onChange={(e) => setForm((f) => ({ ...f, aboutPreviewHeading: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium mb-1.5">
              Services &amp; Practice Introduction Paragraph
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
                <label className="block text-[11px] text-[#6E6C66] mb-1">Index</label>
                <input
                  type="text"
                  value={srv.number}
                  onChange={(e) => {
                    const next = [...form.services];
                    next[idx] = { ...srv, number: e.target.value };
                    setForm((f) => ({ ...f, services: next }));
                  }}
                  className="w-full px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-[#171717]/20"
                />
              </div>
              <div className="md:col-span-4">
                <label className="block text-[11px] text-[#6E6C66] mb-1">Title</label>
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
                  Deliverables (comma separated)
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
                  aria-label="Remove service"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="md:col-span-12">
                <label className="block text-[11px] text-[#6E6C66] mb-1">Description</label>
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

      {/* Contact Section Copy */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-4">
        <div>
          <h3 className="font-serif-editorial text-xl font-medium">Contact Section Copy</h3>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            Direct email, phone number, WhatsApp, and social links are edited under Website Settings.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1.5">Contact Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.contactKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, contactKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Availability Note</label>
            <input
              type="text"
              maxLength={200}
              value={form.contactAvailability || ''}
              onChange={(e) => setForm((f) => ({ ...f, contactAvailability: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Contact Heading</label>
          <input
            type="text"
            maxLength={200}
            value={form.contactHeading || ''}
            onChange={(e) => setForm((f) => ({ ...f, contactHeading: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5">Contact Lead Copy</label>
          <textarea
            rows={2}
            maxLength={600}
            value={form.contactSubcopy || ''}
            onChange={(e) => setForm((f) => ({ ...f, contactSubcopy: e.target.value }))}
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
      </div>
    </form>
  );
};

/* -------------------- ABOUT EDITOR -------------------- */
export const AboutEditor: React.FC<{
  content: AboutContent;
  mediaLibrary: MediaAsset[];
  onSaved: () => Promise<void>;
}> = ({ content, mediaLibrary, onSaved }) => {
  const [form, setForm] = useState<AboutContent>(content);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setForm(content);
  }, [content]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await saveAboutContent(form);
      await onSaved();
      setNotice('About section updated.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex items-center justify-between border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="font-serif-editorial text-3xl font-medium">About &amp; Biography</h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            Update designer portrait, section label, biography, ethos, experience timeline, tools, and selected clients.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save About'}</span>
        </button>
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-4 border border-[#171717]/15 bg-[#F5F3EE] p-5 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[#6E6C66]">
            Designer Portrait
          </h3>
          {form.portraitUrl && (
            <div className="aspect-[3/4] bg-[#ECE8DF] overflow-hidden border border-[#171717]/10">
              <img
                src={form.portraitUrl}
                alt="Designer portrait"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          <div>
            <label className="block text-[11px] text-[#6E6C66] mb-1">
              Select from Media Library
            </label>
            <select
              value={form.portraitMediaId || ''}
              onChange={(e) => {
                const asset = mediaLibrary.find((m) => m.id === e.target.value);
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
              <option value="">Select Portrait from Media Library...</option>
              {mediaLibrary.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.fileName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#6E6C66] mb-1">
              Or Portrait Image URL
            </label>
            <input
              type="text"
              maxLength={1200}
              value={form.portraitUrl || ''}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  portraitUrl: e.target.value,
                  portraitMediaId: '',
                }))
              }
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-[#171717]/20"
            />
          </div>
        </div>

        <div className="lg:col-span-8 border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium mb-1.5">Section Kicker</label>
            <input
              type="text"
              maxLength={120}
              value={form.sectionKicker || ''}
              onChange={(e) => setForm((f) => ({ ...f, sectionKicker: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Headline *</label>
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
            <label className="block text-xs font-medium mb-1.5">Biography *</label>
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
            <label className="block text-xs font-medium mb-1.5">Creative Ethos Quote *</label>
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
                Skills (one per line)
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
                Software &amp; Tools (one per line)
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
                Selected Clients (one per line)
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
        <div className="flex items-center justify-between">
          <h3 className="font-serif-editorial text-2xl font-medium">Experience Timeline</h3>
          <button
            type="button"
            onClick={() =>
              setForm((f) => ({
                ...f,
                experience: [
                  ...f.experience,
                  {
                    id: safeId('exp'),
                    period: '2025 — Present',
                    role: 'Design Director',
                    studio: 'Studio',
                    location: 'Copenhagen',
                  },
                ],
              }))
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Position</span>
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
                placeholder="2020 — Present"
                className="sm:col-span-3 px-2.5 py-1.5 text-xs font-mono-tabular bg-white border border-[#171717]/20"
              />
              <input
                type="text"
                value={exp.role}
                onChange={(e) => {
                  const next = [...form.experience];
                  next[idx] = { ...exp, role: e.target.value };
                  setForm((f) => ({ ...f, experience: next }));
                }}
                placeholder="Role"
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
                placeholder="Studio"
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
                placeholder="City"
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
                aria-label="Remove position"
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
        <h2 className="font-serif-editorial text-3xl font-medium">Categories &amp; Disciplines</h2>
        <p className="text-xs text-[#6E6C66] mt-0.5">
          Organize and reorder portfolio filter categories displayed on the public archive.
        </p>
      </div>

      <form
        onSubmit={handleSaveCategory}
        className="border border-[#171717]/15 bg-[#F5F3EE] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-end"
      >
        <div className="md:col-span-4">
          <label className="block text-xs font-medium mb-1.5">Category Name *</label>
          <input
            type="text"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Type Design"
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
        <div className="md:col-span-6">
          <label className="block text-xs font-medium mb-1.5">Description</label>
          <input
            type="text"
            maxLength={300}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short discipline note"
            className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
          />
        </div>
        <div className="md:col-span-2 flex gap-2">
          <button
            type="submit"
            disabled={busy}
            className="w-full px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer"
          >
            {editingId ? 'Update' : 'Add'}
          </button>
        </div>
      </form>

      <div className="border border-[#171717]/15 bg-[#F5F3EE] divide-y divide-[#171717]/10">
        {categories.map((cat, idx) => (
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
                <span className="font-mono-tabular text-[11px] text-[#6E6C66]">/{cat.slug}</span>
              </div>
              {cat.description && (
                <p className="text-xs text-[#6E6C66] mt-0.5 pl-7">{cat.description}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveCategory(idx, -1)}
                className="p-1.5 border border-[#171717]/15 hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                aria-label="Move category up"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={idx === categories.length - 1}
                onClick={() => moveCategory(idx, 1)}
                className="p-1.5 border border-[#171717]/15 hover:bg-[#ECE8DF] disabled:opacity-30 cursor-pointer"
                aria-label="Move category down"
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
                Edit
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(cat)}
                className="p-1.5 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                aria-label={`Delete ${cat.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Category?"
        description={`Remove category "${deleteTarget?.name}"? Projects will remain intact.`}
        confirmLabel="Delete"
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
      setNotice('Website settings, contact details, social links, and SEO metadata saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex items-center justify-between border-b border-[#171717]/12 pb-4">
        <div>
          <h2 className="font-serif-editorial text-3xl font-medium">
            Contact, Social Links &amp; Settings
          </h2>
          <p className="text-xs text-[#6E6C66] mt-0.5">
            Configure designer identity, direct email &amp; phone number, social media links, footer note, and SEO metadata.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer shrink-0"
        >
          <Save className="w-3.5 h-3.5" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </div>

      {notice && <p className="text-xs bg-[#ECE8DF] px-4 py-2.5 text-[#171717]">{notice}</p>}

      {/* Studio Identity */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <h3 className="font-serif-editorial text-xl font-medium">Studio Identity &amp; Footer</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium mb-1.5">Designer Name *</label>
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
            <label className="block text-xs font-medium mb-1.5">Studio Name *</label>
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
            <label className="block text-xs font-medium mb-1.5">Navigation Wordmark *</label>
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
            <label className="block text-xs font-medium mb-1.5">Studio Location</label>
            <input
              type="text"
              maxLength={140}
              value={form.location || ''}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1.5">Footer Discipline Note</label>
            <input
              type="text"
              maxLength={200}
              value={form.footerNote || ''}
              onChange={(e) => setForm((f) => ({ ...f, footerNote: e.target.value }))}
              placeholder="e.g. Independent Graphic Design & Art Direction"
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
        </div>
      </div>

      {/* Contact & Social Channels */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-5">
        <h3 className="font-serif-editorial text-xl font-medium">
          Direct Contact &amp; Social Links
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs font-medium mb-1.5">Direct Email *</label>
            <input
              type="email"
              required
              maxLength={254}
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Phone Number</label>
            <input
              type="tel"
              maxLength={60}
              value={form.phone || ''}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              placeholder="+45 31 48 92 10"
              className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">
              WhatsApp Number (optional)
            </label>
            <input
              type="text"
              maxLength={60}
              value={form.whatsapp || ''}
              onChange={(e) => setForm((f) => ({ ...f, whatsapp: e.target.value }))}
              placeholder="+45 31 48 92 10"
              className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Instagram URL</label>
            <input
              type="url"
              maxLength={500}
              value={form.instagramUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, instagramUrl: e.target.value }))}
              placeholder="https://instagram.com/..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">Behance URL</label>
            <input
              type="url"
              maxLength={500}
              value={form.behanceUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, behanceUrl: e.target.value }))}
              placeholder="https://behance.net/..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5">LinkedIn URL</label>
            <input
              type="url"
              maxLength={500}
              value={form.linkedinUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))}
              placeholder="https://linkedin.com/in/..."
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>
        </div>
      </div>

      {/* SEO & Open Graph */}
      <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="font-serif-editorial text-xl font-medium">
              SEO, Social Cards &amp; Search Indexing
            </h3>
            <p className="text-xs text-[#6E6C66] mt-0.5">
              All page titles, meta tags, Open Graph cards, favicon, sitemap, and robots rules are driven dynamically from these fields.
            </p>
          </div>
          <div className="flex items-center gap-3 text-xs">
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
            <p className="font-mono-tabular text-[10px] uppercase tracking-wider text-[#6E6C66]">
              Google Search Preview
            </p>
            <p className="text-xs text-[#202124] truncate">
              {(form.canonicalUrl || 'https://your-domain.com').replace(/\/+$/, '')}
            </p>
            <p className="text-base text-[#1a0dab] leading-snug line-clamp-1">
              {form.seoTitle || form.studioName || form.designerName}
            </p>
            <p className="text-xs text-[#4d5156] leading-relaxed line-clamp-2">
              {form.seoDescription || 'Add a compelling 120–160 character meta description.'}
            </p>
          </div>

          <div className="bg-white border border-[#171717]/12 overflow-hidden flex flex-col">
            <div className="h-24 bg-[#ECE8DF] overflow-hidden border-b border-[#171717]/10">
              {form.ogImageUrl ? (
                <img
                  src={form.ogImageUrl}
                  alt="Social share preview"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[11px] text-[#92908A]">
                  No Open Graph image selected
                </div>
              )}
            </div>
            <div className="p-3 space-y-0.5">
              <p className="font-mono-tabular text-[10px] uppercase text-[#6E6C66] truncate">
                {(form.canonicalUrl || 'your-domain.com').replace(/^https?:\/\//, '').replace(/\/+$/, '')}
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
              <label className="block text-xs font-medium">SEO Page Title *</label>
              <span
                className={`font-mono-tabular text-[11px] ${
                  form.seoTitle.length >= 30 && form.seoTitle.length <= 60
                    ? 'text-[#3D5239]'
                    : 'text-[#6E6C66]'
                }`}
              >
                {form.seoTitle.length} / 60 optimal
              </span>
            </div>
            <input
              type="text"
              required
              maxLength={160}
              value={form.seoTitle}
              onChange={(e) => setForm((f) => ({ ...f, seoTitle: e.target.value }))}
              placeholder="Studio Name — Graphic Design & Art Direction"
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium">SEO Meta Description *</label>
              <span
                className={`font-mono-tabular text-[11px] ${
                  form.seoDescription.length >= 120 && form.seoDescription.length <= 160
                    ? 'text-[#3D5239]'
                    : 'text-[#6E6C66]'
                }`}
              >
                {form.seoDescription.length} / 160 optimal
              </span>
            </div>
            <textarea
              rows={2}
              required
              maxLength={400}
              value={form.seoDescription}
              onChange={(e) => setForm((f) => ({ ...f, seoDescription: e.target.value }))}
              placeholder="Summarize the studio practice and disciplines in 1–2 sentences."
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-medium mb-1.5">
              SEO Keywords (comma-separated)
            </label>
            <input
              type="text"
              maxLength={400}
              value={form.seoKeywords || ''}
              onChange={(e) => setForm((f) => ({ ...f, seoKeywords: e.target.value }))}
              placeholder="graphic design, branding, editorial design, packaging, art direction"
              className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1.5">
              Production Site URL (Canonical / Sitemap)
            </label>
            <input
              type="url"
              maxLength={300}
              value={form.canonicalUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, canonicalUrl: e.target.value }))}
              placeholder="https://your-domain.com"
              className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium mb-1.5">X / Twitter Handle</label>
              <input
                type="text"
                maxLength={80}
                value={form.twitterHandle || ''}
                onChange={(e) => setForm((f) => ({ ...f, twitterHandle: e.target.value }))}
                placeholder="@yourstudio"
                className="w-full px-3 py-2 text-sm bg-white border border-[#171717]/20"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1.5">Locale (og:locale)</label>
              <input
                type="text"
                maxLength={20}
                value={form.seoLocale || 'en_US'}
                onChange={(e) => setForm((f) => ({ ...f, seoLocale: e.target.value }))}
                placeholder="en_US"
                className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-[#171717]/20"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium">Open Graph Share Image</label>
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
                <option value="">Choose from Media Library...</option>
                {mediaLibrary.map((m) => (
                  <option key={m.id} value={m.originalUrl}>
                    {m.fileName}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              maxLength={1200}
              value={form.ogImageUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, ogImageUrl: e.target.value }))}
              placeholder="https://... or /api/drive/public/..."
              className="w-full px-3 py-2 text-xs bg-white border border-[#171717]/20"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium">Browser Favicon URL</label>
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
                <option value="">Choose from Media Library...</option>
                {mediaLibrary.map((m) => (
                  <option key={m.id} value={m.originalUrl}>
                    {m.fileName}
                  </option>
                ))}
              </select>
            )}
            <input
              type="text"
              maxLength={1200}
              value={form.faviconUrl || ''}
              onChange={(e) => setForm((f) => ({ ...f, faviconUrl: e.target.value }))}
              placeholder="Square PNG/SVG/ICO URL"
              className="w-full px-3 py-2 text-xs bg-white border border-[#171717]/20"
            />
          </div>

          <div className="md:col-span-2 pt-2 border-t border-[#171717]/10">
            <label className="inline-flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={form.allowIndexing !== false}
                onChange={(e) =>
                  setForm((f) => ({ ...f, allowIndexing: e.target.checked }))
                }
                className="w-4 h-4 accent-[#6B272B]"
              />
              <span>
                <span className="block text-xs font-medium text-[#171717]">
                  Allow search engines to index this website
                </span>
                <span className="block text-[11px] text-[#6E6C66]">
                  Turn off while drafting to emit <code className="font-mono-tabular">noindex, nofollow</code> and block crawlers in <code className="font-mono-tabular">/robots.txt</code>.
                </span>
              </span>
            </label>
          </div>
        </div>
      </div>
    </form>
  );
};
