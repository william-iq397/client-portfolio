import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  Copy,
  Database,
  FileText,
  FolderOpen,
  GripVertical,
  Home,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Plus,
  Settings,
  Star,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  checkIsAdminUser,
  connectGoogleDrive,
  emailPasswordSignIn,
  initAuth,
  logout,
} from '../lib/firebase';
import {
  deleteProject,
  fetchAdminPortfolioBundle,
  reorderProjects,
  safeId,
  saveProject,
  seedDatabaseFromDefaults,
} from '../services/portfolioService';
import { applyNoIndexSeo } from '../lib/seo';
import type {
  AboutContent,
  Category,
  HomepageContent,
  MediaAsset,
  Project,
  SiteSettings,
} from '../types/portfolio';
import { MediaDriveManager } from '../components/cms/MediaDriveManager';
import { ProjectEditorPanel } from '../components/cms/ProjectEditorPanel';
import {
  AboutEditor,
  CategoryManager,
  HomepageEditor,
  SiteSettingsEditor,
} from '../components/cms/ContentEditors';
import { ConfirmDialog } from '../components/ConfirmDialog';

type CmsTab =
  | 'overview'
  | 'projects'
  | 'media'
  | 'homepage'
  | 'about'
  | 'categories'
  | 'settings';

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not yet enabled in Firebase Authentication. Enable the Email/Password provider in Firebase Console and create your admin user first.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password'
  ) {
    return 'Invalid email or password, or the admin account has not been created in Firebase Authentication yet.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many failed attempts. Please wait a moment and try again.';
  }
  return err instanceof Error ? err.message : 'Unable to sign in. Please check your credentials.';
}

export const AdminDashboardPage: React.FC = () => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);

  // Email & Password login form state (credentials never hardcoded)
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [copiedUid, setCopiedUid] = useState(false);

  const [activeTab, setActiveTab] = useState<CmsTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [hasFirestoreSeed, setHasFirestoreSeed] = useState(true);

  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [media, setMedia] = useState<MediaAsset[]>([]);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [homepageContent, setHomepageContent] = useState<HomepageContent | null>(null);
  const [aboutContent, setAboutContent] = useState<AboutContent | null>(null);

  const [editingProject, setEditingProject] = useState<{
    project: Project;
    isNew: boolean;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Project | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const verifyAdminRole = useCallback(async (u: User | null) => {
    if (!u) {
      setIsAuthorizedAdmin(false);
      setCheckingAdmin(false);
      return;
    }
    setCheckingAdmin(true);
    try {
      const ok = await checkIsAdminUser(u);
      setIsAuthorizedAdmin(ok);
    } finally {
      setCheckingAdmin(false);
    }
  }, []);

  useEffect(() => {
    applyNoIndexSeo('Studio CMS — Portfolio Management');
    const unsubscribe = initAuth((u, tok) => {
      setUser(u);
      setAccessToken(tok);
      setAuthReady(true);
      void verifyAdminRole(u);
    });
    return unsubscribe;
  }, [verifyAdminRole]);

  useEffect(() => {
    if (siteSettings) {
      const brand = siteSettings.studioName || siteSettings.designerName;
      applyNoIndexSeo(brand ? `Studio CMS — ${brand}` : 'Studio CMS', siteSettings);
    }
  }, [siteSettings]);

  const loadData = useCallback(async () => {
    if (!user || !isAuthorizedAdmin) return;
    setLoadingData(true);
    try {
      const bundle = await fetchAdminPortfolioBundle();
      setProjects(bundle.projects);
      setCategories(bundle.categories);
      setMedia(bundle.media);
      setSiteSettings(bundle.siteSettings);
      setHomepageContent(bundle.homepageContent);
      setAboutContent(bundle.aboutContent);
      setHasFirestoreSeed(bundle.hasFirestoreSeed);
    } finally {
      setLoadingData(false);
    }
  }, [user, isAuthorizedAdmin]);

  useEffect(() => {
    if (authReady && !checkingAdmin && isAuthorizedAdmin) {
      void loadData();
    }
  }, [authReady, checkingAdmin, isAuthorizedAdmin, loadData]);

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setAuthNotice('Enter both your studio admin email and password.');
      return;
    }
    setSigningIn(true);
    setAuthNotice(null);
    try {
      const signedInUser = await emailPasswordSignIn(loginEmail, loginPassword);
      setUser(signedInUser);
      setLoginPassword('');
      await verifyAdminRole(signedInUser);
    } catch (err) {
      setAuthNotice(formatAuthError(err));
    } finally {
      setSigningIn(false);
    }
  };

  const handleConnectDrive = async () => {
    try {
      const tok = await connectGoogleDrive();
      if (tok) setAccessToken(tok);
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Google Drive authorization was cancelled or blocked.'
      );
    }
  };

  const handleSeedDatabase = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedDatabaseFromDefaults(user.uid);
      await loadData();
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateProject = () => {
    if (!user) return;
    const blank: Project = {
      id: safeId('proj'),
      title: '',
      slug: '',
      subtitle: '',
      description: '',
      brief: '',
      categoryIds: categories[0] ? [categories[0].id] : [],
      client: '',
      year: String(new Date().getFullYear()),
      services: [],
      coverImageUrl: media[0]?.originalUrl || '',
      coverMediaId: media[0]?.id || '',
      coverAspectRatio: '4:3',
      gridSpan: 'standard',
      featured: false,
      published: false,
      sortOrder: projects.length + 1,
      media: [],
      layout: [],
      ownerId: user.uid,
    };
    setActiveTab('projects');
    setEditingProject({ project: blank, isNew: true });
  };

  const moveProjectOrder = async (from: number, to: number) => {
    if (to < 0 || to >= projects.length || from === to) return;
    const next = [...projects];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setProjects(next);
    await reorderProjects(next);
    await loadData();
  };

  if (!authReady || checkingAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] flex items-center justify-center">
        <p className="font-mono-tabular text-xs text-[#6E6C66]">
          VERIFYING STUDIO SESSION...
        </p>
      </div>
    );
  }

  // Signed-out Gate: Email & Password Login
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full border border-[#171717]/15 bg-[#ECE8DF]/40 p-8 md:p-10 space-y-6">
          <div>
            <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[#6B272B] mb-2">
              Protected Studio CMS
            </p>
            <h1 className="font-serif-editorial text-4xl font-medium tracking-tight mb-3">
              Atelier Administration
            </h1>
            <p className="text-sm text-[#6E6C66] leading-relaxed">
              Sign in with your studio administrator email and password to manage portfolio commissions, editorial copy, contact details, and media layouts.
            </p>
          </div>

          <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-[#171717] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="info@admin.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#171717] mb-1.5"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-xs font-medium tracking-wide bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{signingIn ? 'Signing in...' : 'Sign In to Studio CMS'}</span>
            </button>
          </form>

          {authNotice && (
            <div className="border border-[#6B272B]/30 bg-[#F5F3EE] p-3.5 text-xs text-[#6B272B] leading-relaxed">
              {authNotice}
            </div>
          )}

          <div className="pt-4 border-t border-[#171717]/10 flex items-center justify-between">
            <Link
              to="/"
              className="text-xs text-[#6E6C66] hover:text-[#171717] underline underline-offset-4"
            >
              Return to Public Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated but not yet authorized in /admins/{uid}
  if (!isAuthorizedAdmin) {
    return (
      <div className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6 py-16">
        <div className="max-w-lg w-full border border-[#171717]/15 bg-[#ECE8DF]/40 p-8 space-y-5">
          <p className="font-mono-tabular text-[11px] uppercase tracking-widest text-[#6B272B]">
            Admin Authorization Required
          </p>
          <h1 className="font-serif-editorial text-3xl font-medium">
            Authorize This Account in Firestore
          </h1>
          <p className="text-sm text-[#6E6C66] leading-relaxed">
            Signed in as <strong className="text-[#171717]">{user.email}</strong>. To grant CMS write access, add an admin document in Cloud Firestore at{' '}
            <code className="font-mono-tabular text-xs bg-white px-1.5 py-0.5 border border-[#171717]/15">
              admins/{user.uid}
            </code>{' '}
            with <code className="font-mono-tabular text-xs">role: "admin"</code>.
          </p>

          <div className="bg-white border border-[#171717]/15 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-mono-tabular uppercase text-[#6E6C66]">
                Your Firebase UID
              </span>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(user.uid);
                    setCopiedUid(true);
                    setTimeout(() => setCopiedUid(false), 2000);
                  } catch {
                    // ignore
                  }
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 border border-[#171717]/15 hover:bg-[#ECE8DF] cursor-pointer"
              >
                {copiedUid ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedUid ? 'Copied UID' : 'Copy UID'}</span>
              </button>
            </div>
            <p className="font-mono-tabular text-xs text-[#171717] break-all select-all">
              {user.uid}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void verifyAdminRole(user)}
              className="px-4 py-2 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] cursor-pointer"
            >
              Re-check Admin Access
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] cursor-pointer"
            >
              Sign Out
            </button>
            <Link to="/" className="text-xs underline text-[#6E6C66]">
              View Public Portfolio
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = projects.filter((p) => p.published).length;
  const draftCount = projects.filter((p) => !p.published).length;

  const NAV_LINKS: { id: CmsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'projects', label: 'Projects', icon: <FolderOpen className="w-4 h-4" /> },
    { id: 'media', label: 'Media & Drive', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'homepage', label: 'Homepage', icon: <Home className="w-4 h-4" /> },
    { id: 'about', label: 'About', icon: <UserIcon className="w-4 h-4" /> },
    { id: 'categories', label: 'Categories', icon: <FileText className="w-4 h-4" /> },
    { id: 'settings', label: 'Contact & Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#ECE8DF]/40 text-[#171717] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-[#171717]/12 bg-[#F5F3EE]">
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#171717]/10">
          <span className="font-serif-editorial text-xl font-medium">Studio CMS</span>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setEditingProject(null);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-[#F5F3EE]'
                    : 'text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#171717]/10 space-y-3">
          <Link
            to="/"
            className="flex items-center justify-between px-3 py-2 text-xs font-medium border border-[#171717]/15 hover:bg-[#ECE8DF] transition-colors"
          >
            <span>View Public Site</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <div className="flex items-center justify-between text-[11px] text-[#6E6C66] px-1">
            <span className="truncate max-w-[150px]">{user.email}</span>
            <button
              type="button"
              onClick={logout}
              className="hover:text-[#6B272B] cursor-pointer"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-6 md:px-10 bg-[#F5F3EE] border-b border-[#171717]/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-1.5 border border-[#171717]/15 cursor-pointer"
              aria-label="Toggle CMS Menu"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <p className="text-xs font-mono-tabular text-[#6E6C66] uppercase tracking-wider">
              CMS / {activeTab}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {!accessToken && (
              <button
                type="button"
                onClick={handleConnectDrive}
                className="px-3 py-1.5 text-xs font-medium border border-[#6B272B] text-[#6B272B] hover:bg-[#6B272B] hover:text-[#F5F3EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                Connect Drive
              </button>
            )}
            <button
              type="button"
              onClick={handleCreateProject}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Project</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#F5F3EE] border-b border-[#171717]/12 px-6 py-4 grid grid-cols-2 gap-2">
            {NAV_LINKS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setEditingProject(null);
                  setMobileNavOpen(false);
                }}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#171717] text-[#F5F3EE]'
                    : 'border border-[#171717]/12 text-[#171717]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        )}

        <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto space-y-8">
          {/* Prompt to seed Firestore if empty */}
          {!hasFirestoreSeed && !loadingData && (
            <div className="border border-[#6B272B]/35 bg-[#F5F3EE] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-[#6B272B] mb-1">
                  Initialize Cloud Firestore Workspace
                </p>
                <p className="text-xs text-[#6E6C66] max-w-xl">
                  Your Firestore database is ready. Populate it with the 5 sample editorial commissions, 8 categories, and studio copy so you can edit or customize them immediately.
                </p>
              </div>
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDatabase}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] transition-colors cursor-pointer shrink-0"
              >
                <Database className="w-3.5 h-3.5" />
                <span>{seeding ? 'Initializing...' : 'Initialize Studio Data'}</span>
              </button>
            </div>
          )}

          {loadingData ? (
            <div className="py-16 text-center font-mono-tabular text-xs text-[#6E6C66]">
              LOADING FIRESTORE STUDIO DATA...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="border-b border-[#171717]/12 pb-4">
                    <h1 className="font-serif-editorial text-3xl md:text-4xl font-medium">
                      Studio Overview
                    </h1>
                    <p className="text-xs text-[#6E6C66] mt-1">
                      Live summary across published commissions, drafts, media assets, and site sections.
                    </p>
                  </div>

                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Projects', value: projects.length },
                      { label: 'Published', value: publishedCount },
                      { label: 'Drafts', value: draftCount },
                      { label: 'Categories', value: categories.length },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="border border-[#171717]/15 bg-[#F5F3EE] p-5"
                      >
                        <p className="text-xs text-[#6E6C66] mb-2">{stat.label}</p>
                        <p className="font-mono-tabular text-3xl font-medium text-[#171717]">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Actions */}
                  <div className="border border-[#171717]/15 bg-[#F5F3EE] p-6">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#6E6C66] mb-4">
                      Quick Actions
                    </h2>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={handleCreateProject}
                        className="px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] cursor-pointer"
                      >
                        Create Commission
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Upload Artwork to Drive
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('homepage')}
                        className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Edit Homepage Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('about')}
                        className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Edit About &amp; Bio
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="px-4 py-2 text-xs font-medium border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                      >
                        Edit Contact &amp; Social Links
                      </button>
                    </div>
                  </div>

                  {/* Recently Edited Projects */}
                  <div className="border border-[#171717]/15 bg-[#F5F3EE]">
                    <div className="px-6 py-4 border-b border-[#171717]/10 flex items-center justify-between">
                      <h2 className="font-serif-editorial text-xl font-medium">
                        Portfolio Projects
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('projects')}
                        className="text-xs underline text-[#6E6C66] hover:text-[#171717] cursor-pointer"
                      >
                        Manage All
                      </button>
                    </div>
                    {projects.length === 0 ? (
                      <p className="p-8 text-xs text-[#6E6C66]">
                        No projects in Firestore yet. Click &quot;Initialize Studio Data&quot; above or create a new project.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#171717]/10">
                        {projects.slice(0, 6).map((proj) => (
                          <div
                            key={proj.id}
                            className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#ECE8DF]/35"
                          >
                            <div>
                              <p className="text-sm font-medium text-[#171717]">{proj.title}</p>
                              <p className="text-xs text-[#6E6C66]">
                                {proj.client} · {proj.year} ·{' '}
                                {proj.published ? 'Published' : 'Draft'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('projects');
                                setEditingProject({ project: proj, isNew: false });
                              }}
                              className="px-3 py-1.5 text-xs border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PROJECTS TAB */}
              {activeTab === 'projects' &&
                (editingProject ? (
                  <ProjectEditorPanel
                    project={editingProject.project}
                    isNew={editingProject.isNew}
                    categories={categories}
                    mediaLibrary={media}
                    userId={user.uid}
                    onSaved={async () => {
                      setEditingProject(null);
                      await loadData();
                    }}
                    onCancel={() => setEditingProject(null)}
                  />
                ) : (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-[#171717]/12 pb-4">
                      <div>
                        <h2 className="font-serif-editorial text-3xl font-medium">
                          Projects &amp; Ordering ({projects.length})
                        </h2>
                        <p className="text-xs text-[#6E6C66] mt-0.5">
                          Drag rows or use arrows to set manual portfolio display order.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCreateProject}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>New Project</span>
                      </button>
                    </div>

                    <div className="border border-[#171717]/15 bg-[#F5F3EE] divide-y divide-[#171717]/10">
                      {projects.length === 0 ? (
                        <p className="p-10 text-center text-xs text-[#6E6C66]">
                          No projects created yet.
                        </p>
                      ) : (
                        projects.map((proj, idx) => (
                          <div
                            key={proj.id}
                            draggable
                            onDragStart={() => setDragIndex(idx)}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={() => {
                              if (dragIndex !== null) void moveProjectOrder(dragIndex, idx);
                              setDragIndex(null);
                            }}
                            className="px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#ECE8DF]/35"
                          >
                            <div className="flex items-center gap-4 min-w-0">
                              <GripVertical className="w-4 h-4 text-[#92908A] shrink-0 cursor-grab" />
                              <div className="w-16 h-12 bg-[#ECE8DF] overflow-hidden shrink-0 border border-[#171717]/10">
                                {proj.coverImageUrl && (
                                  <img
                                    src={proj.coverImageUrl}
                                    alt={proj.title}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-[#171717] truncate">
                                  {proj.title}
                                </p>
                                <p className="text-xs text-[#6E6C66] truncate">
                                  {proj.client} · {proj.year} ·{' '}
                                  <span
                                    className={
                                      proj.published ? 'text-[#171717] font-medium' : 'text-[#6B272B]'
                                    }
                                  >
                                    {proj.published ? 'Published' : 'Draft'}
                                  </span>
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  await saveProject(
                                    { ...proj, featured: !proj.featured },
                                    user.uid,
                                    false
                                  );
                                  await loadData();
                                }}
                                className={`p-1.5 border border-[#171717]/15 cursor-pointer ${
                                  proj.featured
                                    ? 'bg-[#6B272B] text-[#F5F3EE] border-[#6B272B]'
                                    : 'text-[#6E6C66] hover:text-[#171717]'
                                }`}
                                title="Toggle Featured"
                              >
                                <Star className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await saveProject(
                                    { ...proj, published: !proj.published },
                                    user.uid,
                                    false
                                  );
                                  await loadData();
                                }}
                                className="px-2.5 py-1 text-xs border border-[#171717]/15 hover:bg-[#ECE8DF] cursor-pointer"
                              >
                                {proj.published ? 'Unpublish' : 'Publish'}
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveProjectOrder(idx, idx - 1)}
                                className="p-1.5 border border-[#171717]/15 disabled:opacity-30 cursor-pointer"
                                aria-label="Move project up"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === projects.length - 1}
                                onClick={() => moveProjectOrder(idx, idx + 1)}
                                className="p-1.5 border border-[#171717]/15 disabled:opacity-30 cursor-pointer"
                                aria-label="Move project down"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProject({ project: proj, isNew: false })}
                                className="px-3 py-1 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] cursor-pointer"
                              >
                                Edit &amp; Layout
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(proj)}
                                className="p-1.5 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                                aria-label={`Delete ${proj.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}

              {/* MEDIA & GOOGLE DRIVE TAB */}
              {activeTab === 'media' && siteSettings && (
                <MediaDriveManager
                  accessToken={accessToken}
                  userId={user.uid}
                  media={media}
                  settings={siteSettings}
                  onRefreshToken={handleConnectDrive}
                  onReload={loadData}
                  onSettingsUpdated={(next) => setSiteSettings(next)}
                />
              )}

              {/* HOMEPAGE EDITOR TAB */}
              {activeTab === 'homepage' && homepageContent && (
                <HomepageEditor
                  content={homepageContent}
                  projects={projects}
                  onSaved={loadData}
                />
              )}

              {/* ABOUT EDITOR TAB */}
              {activeTab === 'about' && aboutContent && (
                <AboutEditor
                  content={aboutContent}
                  mediaLibrary={media}
                  onSaved={loadData}
                />
              )}

              {/* CATEGORIES TAB */}
              {activeTab === 'categories' && (
                <CategoryManager categories={categories} onReload={loadData} />
              )}

              {/* SETTINGS TAB */}
              {activeTab === 'settings' && siteSettings && (
                <SiteSettingsEditor
                  settings={siteSettings}
                  mediaLibrary={media}
                  onSaved={loadData}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        description={`Permanently delete "${deleteTarget?.title}" from Cloud Firestore?`}
        confirmLabel="Delete Project"
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteProject(deleteTarget.id);
          setDeleteTarget(null);
          await loadData();
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
