import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpLeft,
  Check,
  Copy,
  FileText,
  FolderOpen,
  GripVertical,
  HelpCircle,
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
import { CmsTutorialOverlay, type TutorialTabId } from '../components/cms/CmsTutorialOverlay';
import { ConfirmDialog } from '../components/ConfirmDialog';

type CmsTab = TutorialTabId;

const TUTORIAL_STORAGE_KEY = 'studio_cms_tutorial_seen_v1';

const TAB_LABELS: Record<CmsTab, string> = {
  overview: 'نظرة عامة',
  projects: 'المشاريع',
  media: 'الوسائط و Drive',
  homepage: 'الصفحة الرئيسية',
  about: 'نبذة عني',
  categories: 'التصنيفات',
  settings: 'الإعدادات والسيو',
};

function formatAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed') {
    return 'تسجيل الدخول بالبريد وكلمة المرور غير مفعّل بعد في Firebase Authentication. فعّل هذا الخيار من لوحة Firebase وأنشئ حساب المدير أولاً.';
  }
  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/user-not-found' ||
    code === 'auth/wrong-password'
  ) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة، أو لم يتم إنشاء الحساب بعد في Firebase.';
  }
  if (code === 'auth/too-many-requests') {
    return 'تم تجاوز عدد المحاولات المسموح بها. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.';
  }
  return err instanceof Error ? err.message : 'تعذّر تسجيل الدخول. تحقق من بياناتك وحاول مجدداً.';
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
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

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
    applyNoIndexSeo('لوحة التحكم — إدارة الموقع');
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
      applyNoIndexSeo(brand ? `لوحة التحكم — ${brand}` : 'لوحة التحكم', siteSettings);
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
    } finally {
      setLoadingData(false);
    }
  }, [user, isAuthorizedAdmin]);

  useEffect(() => {
    if (authReady && !checkingAdmin && isAuthorizedAdmin) {
      void loadData();
    }
  }, [authReady, checkingAdmin, isAuthorizedAdmin, loadData]);

  // Auto-open tutorial once on first dashboard entry
  useEffect(() => {
    if (!authReady || checkingAdmin || !isAuthorizedAdmin || loadingData) return;
    try {
      const seen = window.localStorage.getItem(TUTORIAL_STORAGE_KEY);
      if (!seen) {
        setTutorialOpen(true);
      }
    } catch {
      // ignore storage errors
    }
  }, [authReady, checkingAdmin, isAuthorizedAdmin, loadingData]);

  const closeTutorial = useCallback(() => {
    setTutorialOpen(false);
    try {
      window.localStorage.setItem(TUTORIAL_STORAGE_KEY, '1');
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleTutorialTabChange = useCallback((tab: TutorialTabId) => {
    setActiveTab(tab);
    setEditingProject(null);
  }, []);

  const handleEmailPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.trim() || !loginPassword) {
      setAuthNotice('يرجى إدخال البريد الإلكتروني وكلمة المرور.');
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
          : 'تم إلغاء ربط Google Drive أو حظر النافذة المنبثقة.'
      );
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
      <div
        dir="rtl"
        className="min-h-screen bg-[#F5F3EE] flex items-center justify-center font-arabic"
      >
        <p className="text-sm text-[#6E6C66]">جارٍ التحقق من الجلسة...</p>
      </div>
    );
  }

  // Signed-out Gate: Email & Password Login
  if (!user) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6 py-16 font-arabic"
      >
        <div className="max-w-md w-full border border-[#171717]/15 bg-[#ECE8DF]/40 p-8 md:p-10 space-y-6">
          <div>
            <p className="text-xs font-semibold text-[#6B272B] mb-2">
              لوحة تحكم محمية
            </p>
            <h1 className="text-3xl font-semibold tracking-tight mb-3">
              إدارة الاستوديو والموقع
            </h1>
            <p className="text-sm text-[#6E6C66] leading-relaxed">
              سجّل الدخول باستخدام البريد الإلكتروني وكلمة المرور لإدارة المشاريع، الصور، النصوص، وبيانات التواصل.
            </p>
          </div>

          <form onSubmit={handleEmailPasswordLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-medium text-[#171717] mb-1.5"
              >
                البريد الإلكتروني للمدير
              </label>
              <input
                id="admin-email"
                type="email"
                dir="ltr"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="info@admin.com"
                className="w-full px-3.5 py-2.5 text-sm text-left bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[#171717] mb-1.5"
              >
                كلمة المرور
              </label>
              <input
                id="admin-password"
                type="password"
                dir="ltr"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm text-left bg-white border border-[#171717]/20 focus:border-[#6B272B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={signingIn}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{signingIn ? 'جارٍ تسجيل الدخول...' : 'دخول إلى لوحة التحكم'}</span>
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
              العودة إلى الموقع العام
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated but not yet authorized in /admins/{uid}
  if (!isAuthorizedAdmin) {
    return (
      <div
        dir="rtl"
        className="min-h-screen bg-[#F5F3EE] text-[#171717] flex items-center justify-center px-6 py-16 font-arabic"
      >
        <div className="max-w-lg w-full border border-[#171717]/15 bg-[#ECE8DF]/40 p-8 space-y-5">
          <p className="text-xs font-semibold text-[#6B272B]">
            مطلوب تفعيل صلاحية المدير
          </p>
          <h1 className="text-2xl font-semibold">
            هذا الحساب غير مخوّل لتعديل المحتوى بعد
          </h1>
          <p className="text-sm text-[#6E6C66] leading-relaxed">
            تم تسجيل الدخول بحساب{' '}
            <strong dir="ltr" className="text-[#171717] inline-block">
              {user.email}
            </strong>
            . لمنح صلاحية الإدارة، أضف مستنداً في Firestore بالمسار{' '}
            <code
              dir="ltr"
              className="font-mono-tabular text-xs bg-white px-1.5 py-0.5 border border-[#171717]/15 inline-block"
            >
              admins/{user.uid}
            </code>{' '}
            مع القيمة{' '}
            <code dir="ltr" className="font-mono-tabular text-xs inline-block">
              role: "admin"
            </code>
            .
          </p>

          <div className="bg-white border border-[#171717]/15 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-[#6E6C66]">
                معرّف الحساب (Firebase UID)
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
                <span>{copiedUid ? 'تم النسخ' : 'نسخ المعرّف'}</span>
              </button>
            </div>
            <p
              dir="ltr"
              className="font-mono-tabular text-xs text-left text-[#171717] break-all select-all"
            >
              {user.uid}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void verifyAdminRole(user)}
              className="px-4 py-2 text-xs font-medium bg-[#6B272B] text-[#F5F3EE] hover:bg-[#521D20] cursor-pointer"
            >
              إعادة التحقق من الصلاحية
            </button>
            <button
              type="button"
              onClick={logout}
              className="px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] cursor-pointer"
            >
              تسجيل الخروج
            </button>
            <Link to="/" className="text-xs underline text-[#6E6C66]">
              عرض الموقع العام
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const publishedCount = projects.filter((p) => p.published).length;
  const draftCount = projects.filter((p) => !p.published).length;

  const NAV_LINKS: { id: CmsTab; label: string; icon: React.ReactNode; tour: string }[] = [
    {
      id: 'overview',
      label: 'نظرة عامة',
      icon: <LayoutDashboard className="w-4 h-4" />,
      tour: 'sidebar-overview',
    },
    {
      id: 'projects',
      label: 'المشاريع',
      icon: <FolderOpen className="w-4 h-4" />,
      tour: 'sidebar-projects',
    },
    {
      id: 'media',
      label: 'الوسائط و Drive',
      icon: <ImageIcon className="w-4 h-4" />,
      tour: 'sidebar-media',
    },
    {
      id: 'homepage',
      label: 'الصفحة الرئيسية',
      icon: <Home className="w-4 h-4" />,
      tour: 'sidebar-homepage',
    },
    {
      id: 'about',
      label: 'نبذة عني',
      icon: <UserIcon className="w-4 h-4" />,
      tour: 'sidebar-about',
    },
    {
      id: 'categories',
      label: 'التصنيفات',
      icon: <FileText className="w-4 h-4" />,
      tour: 'sidebar-categories',
    },
    {
      id: 'settings',
      label: 'الإعدادات والسيو',
      icon: <Settings className="w-4 h-4" />,
      tour: 'sidebar-settings',
    },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-[#ECE8DF]/40 text-[#171717] flex font-arabic">
      {/* Desktop Sidebar (right side in RTL) */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-l border-[#171717]/12 bg-[#F5F3EE] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center justify-between border-b border-[#171717]/10 shrink-0">
          <span className="text-lg font-semibold text-[#171717]">لوحة التحكم</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {NAV_LINKS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-tour={item.tour}
                onClick={() => {
                  setActiveTab(item.id);
                  setEditingProject(null);
                }}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#171717] text-[#F5F3EE]'
                    : 'text-[#6E6C66] hover:text-[#171717] hover:bg-[#ECE8DF]/70'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.id === 'projects' && projects.length > 0 && (
                  <span
                    className={`font-mono-tabular text-[11px] px-1.5 py-0.5 ${
                      active ? 'bg-white/15 text-[#F5F3EE]' : 'bg-[#ECE8DF] text-[#6E6C66]'
                    }`}
                  >
                    {projects.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#171717]/10 space-y-3">
          <Link
            to="/"
            data-tour="btn-public-site"
            className="flex items-center justify-between px-3 py-2 text-xs font-medium border border-[#171717]/15 hover:bg-[#ECE8DF] transition-colors"
          >
            <span>معاينة الموقع العام</span>
            <ArrowUpLeft className="w-3.5 h-3.5" />
          </Link>
          <div className="flex items-center justify-between text-[11px] text-[#6E6C66] px-1">
            <span dir="ltr" className="truncate max-w-[150px] text-left">
              {user.email}
            </span>
            <button
              type="button"
              onClick={logout}
              className="hover:text-[#6B272B] cursor-pointer"
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 px-4 sm:px-6 md:px-10 bg-[#F5F3EE] border-b border-[#171717]/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-1.5 border border-[#171717]/15 cursor-pointer shrink-0"
              aria-label="فتح أو إغلاق القائمة"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
            <p className="text-xs sm:text-sm font-medium text-[#6E6C66] truncate">
              لوحة التحكم /{' '}
              <span className="text-[#171717] font-semibold">{TAB_LABELS[activeTab]}</span>
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setTutorialOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#171717]/20 text-[#171717] hover:bg-[#ECE8DF] transition-colors cursor-pointer whitespace-nowrap"
              title="فتح الدليل التفاعلي"
            >
              <HelpCircle className="w-3.5 h-3.5 text-[#6B272B]" />
              <span className="hidden sm:inline">دليل الاستخدام</span>
            </button>
            {!accessToken && (
              <button
                type="button"
                onClick={handleConnectDrive}
                className="hidden md:inline-flex px-3 py-1.5 text-xs font-medium border border-[#6B272B] text-[#6B272B] hover:bg-[#6B272B] hover:text-[#F5F3EE] transition-colors cursor-pointer whitespace-nowrap"
              >
                ربط Google Drive
              </button>
            )}
            <button
              type="button"
              data-tour="btn-new-project"
              onClick={handleCreateProject}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>مشروع جديد</span>
            </button>
          </div>
        </header>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="lg:hidden bg-[#F5F3EE] border-b border-[#171717]/12 px-4 sm:px-6 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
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
            <div className="pt-2 border-t border-[#171717]/10 flex items-center justify-between gap-2 text-xs">
              <Link
                to="/"
                className="inline-flex items-center gap-1 text-[#171717] underline underline-offset-4"
              >
                <span>معاينة الموقع العام</span>
                <ArrowUpLeft className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 text-[#6B272B] cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        )}

        <main className="flex-1 p-5 sm:p-6 md:p-10 max-w-6xl w-full mx-auto space-y-8">
          {loadingData ? (
            <div className="py-16 text-center text-sm text-[#6E6C66]">
              جارٍ تحميل بيانات الموقع...
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-8">
                  <div className="border-b border-[#171717]/12 pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div>
                      <h1 className="text-2xl md:text-3xl font-semibold">نظرة عامة</h1>
                      <p className="text-xs text-[#6E6C66] mt-1">
                        ملخص مباشر للمشاريع المنشورة، المسودات، التصنيفات وأقسام الموقع.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTutorialOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B272B] hover:underline underline-offset-4 cursor-pointer self-start sm:self-auto"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>شاهد شرح لوحة التحكم خطوة بخطوة</span>
                    </button>
                  </div>

                  {/* KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { label: 'إجمالي المشاريع', value: projects.length },
                      { label: 'مشاريع منشورة', value: publishedCount },
                      { label: 'مسودات غير منشورة', value: draftCount },
                      { label: 'التصنيفات', value: categories.length },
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
                    <h2 className="text-xs font-semibold text-[#6E6C66] mb-4">
                      اختصارات سريعة
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      <button
                        type="button"
                        onClick={handleCreateProject}
                        className="text-right p-4 bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] transition-colors cursor-pointer space-y-1"
                      >
                        <p className="text-sm font-medium">+ إضافة مشروع جديد</p>
                        <p className="text-[11px] text-[#F5F3EE]/75">
                          أنشئ عملك التالي وأضف صوره وتفاصيله
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('media')}
                        className="text-right p-4 border border-[#171717]/15 bg-white hover:bg-[#ECE8DF]/60 transition-colors cursor-pointer space-y-1"
                      >
                        <p className="text-sm font-medium text-[#171717]">
                          رفع صور أو فيديو إلى Drive
                        </p>
                        <p className="text-[11px] text-[#6E6C66]">
                          أضف وسائط جديدة لاستخدامها في المشاريع
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('homepage')}
                        className="text-right p-4 border border-[#171717]/15 bg-white hover:bg-[#ECE8DF]/60 transition-colors cursor-pointer space-y-1"
                      >
                        <p className="text-sm font-medium text-[#171717]">
                          تعديل الصفحة الرئيسية
                        </p>
                        <p className="text-[11px] text-[#6E6C66]">
                          غيّر العناوين، الفلسفة، والخدمات
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('about')}
                        className="text-right p-4 border border-[#171717]/15 bg-white hover:bg-[#ECE8DF]/60 transition-colors cursor-pointer space-y-1"
                      >
                        <p className="text-sm font-medium text-[#171717]">
                          تحديث نبذة عني
                        </p>
                        <p className="text-[11px] text-[#6E6C66]">
                          السيرة الذاتية، الصورة، والخبرات
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('settings')}
                        className="text-right p-4 border border-[#171717]/15 bg-white hover:bg-[#ECE8DF]/60 transition-colors cursor-pointer space-y-1"
                      >
                        <p className="text-sm font-medium text-[#171717]">
                          بيانات التواصل والسيو (SEO)
                        </p>
                        <p className="text-[11px] text-[#6E6C66]">
                          البريد، الهاتف، الروابط، وظهور جوجل
                        </p>
                      </button>
                    </div>
                  </div>

                  {/* Recently Edited Projects */}
                  <div className="border border-[#171717]/15 bg-[#F5F3EE]">
                    <div className="px-6 py-4 border-b border-[#171717]/10 flex items-center justify-between">
                      <h2 className="text-lg font-semibold">أحدث المشاريع</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('projects')}
                        className="text-xs underline text-[#6E6C66] hover:text-[#171717] cursor-pointer"
                      >
                        إدارة جميع المشاريع
                      </button>
                    </div>
                    {projects.length === 0 ? (
                      <p className="p-8 text-xs text-[#6E6C66]">
                        لا توجد مشاريع بعد. اضغط «مشروع جديد» بالأعلى لإضافة أول عمل في موقعك.
                      </p>
                    ) : (
                      <div className="divide-y divide-[#171717]/10">
                        {projects.slice(0, 6).map((proj) => (
                          <div
                            key={proj.id}
                            className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#ECE8DF]/35"
                          >
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[#171717] truncate">
                                {proj.title}
                              </p>
                              <p className="text-xs text-[#6E6C66] truncate">
                                {proj.client} · {proj.year} ·{' '}
                                <span
                                  className={
                                    proj.published ? 'text-[#3D5239] font-medium' : 'text-[#6B272B]'
                                  }
                                >
                                  {proj.published ? 'منشور' : 'مسودة'}
                                </span>
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveTab('projects');
                                setEditingProject({ project: proj, isNew: false });
                              }}
                              className="px-3 py-1.5 text-xs border border-[#171717]/20 hover:bg-[#ECE8DF] cursor-pointer shrink-0"
                            >
                              تعديل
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
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#171717]/12 pb-4">
                      <div>
                        <h2 className="text-2xl md:text-3xl font-semibold">
                          المشاريع والترتيب ({projects.length})
                        </h2>
                        <p className="text-xs text-[#6E6C66] mt-0.5">
                          اسحب الصف أو استخدم الأسهم لتحديد ترتيب ظهور الأعمال في الموقع.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCreateProject}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>مشروع جديد</span>
                      </button>
                    </div>

                    <div className="border border-[#171717]/15 bg-[#F5F3EE] divide-y divide-[#171717]/10">
                      {projects.length === 0 ? (
                        <p className="p-10 text-center text-xs text-[#6E6C66]">
                          لم يتم إضافة أي مشروع بعد. اضغط «مشروع جديد» للبدء.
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
                                      proj.published
                                        ? 'text-[#3D5239] font-medium'
                                        : 'text-[#6B272B] font-medium'
                                    }
                                  >
                                    {proj.published ? 'منشور' : 'مسودة'}
                                  </span>
                                  {proj.featured ? ' · مميز' : ''}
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
                                title="تمييز المشروع"
                                aria-label="تمييز المشروع"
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
                                {proj.published ? 'إلغاء النشر' : 'نشر'}
                              </button>
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveProjectOrder(idx, idx - 1)}
                                className="p-1.5 border border-[#171717]/15 disabled:opacity-30 cursor-pointer"
                                aria-label="تحريك لأعلى"
                                title="تحريك لأعلى"
                              >
                                <ArrowUp className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === projects.length - 1}
                                onClick={() => moveProjectOrder(idx, idx + 1)}
                                className="p-1.5 border border-[#171717]/15 disabled:opacity-30 cursor-pointer"
                                aria-label="تحريك لأسفل"
                                title="تحريك لأسفل"
                              >
                                <ArrowDown className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingProject({ project: proj, isNew: false })}
                                className="px-3 py-1 text-xs font-medium bg-[#171717] text-[#F5F3EE] hover:bg-[#6B272B] cursor-pointer"
                              >
                                تعديل وتخطيط
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(proj)}
                                className="p-1.5 text-[#6E6C66] hover:text-[#6B272B] cursor-pointer"
                                aria-label={`حذف ${proj.title}`}
                                title="حذف المشروع"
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
                  accessToken={accessToken}
                  userId={user.uid}
                  driveFolderId={siteSettings?.driveFolderId}
                  onConnectDrive={handleConnectDrive}
                  onMediaAdded={(asset) => setMedia((prev) => [...prev, asset])}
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

      <CmsTutorialOverlay
        open={tutorialOpen}
        onClose={closeTutorial}
        onChangeTab={handleTutorialTabChange}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="حذف المشروع؟"
        description={`هل تريد حذف «${deleteTarget?.title}» نهائياً من قاعدة البيانات؟ لا يمكن التراجع عن هذه الخطوة.`}
        confirmLabel="حذف المشروع"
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
