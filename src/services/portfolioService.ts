import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AboutContent,
  Category,
  HomepageContent,
  MediaAsset,
  Project,
  SiteSettings,
} from '../types/portfolio';

export const EMPTY_SITE_SETTINGS: SiteSettings = {
  designerName: '',
  studioName: '',
  logoText: '',
  logoImageUrl: '',
  email: '',
  phone: '',
  whatsapp: '',
  instagramUrl: '',
  behanceUrl: '',
  linkedinUrl: '',
  location: '',
  footerNote: '',
  seoTitle: '',
  seoDescription: '',
  ogImageUrl: '',
  seoKeywords: '',
  canonicalUrl: '',
  faviconUrl: '',
  twitterHandle: '',
  seoLocale: 'en_US',
  allowIndexing: true,
  driveFolderId: '',
  driveFolderName: '',
};

export const EMPTY_HOMEPAGE_CONTENT: HomepageContent = {
  heroKicker: '',
  heroHeading: '',
  heroSubtitle: '',
  heroPrimaryCtaLabel: '',
  heroSecondaryCtaLabel: '',
  philosophyLabel: '',
  philosophyStatement: '',
  featuredKicker: '',
  featuredSectionTitle: '',
  featuredProjectIds: [],
  workKicker: '',
  workTitle: '',
  aboutPreviewHeading: '',
  aboutPreviewBody: '',
  servicesKicker: '',
  servicesHeading: '',
  services: [],
  contactKicker: '',
  contactHeading: '',
  contactSubcopy: '',
  contactAvailability: '',
};

export const EMPTY_ABOUT_CONTENT: AboutContent = {
  sectionKicker: '',
  portraitUrl: '',
  portraitMediaId: '',
  headline: '',
  biography: '',
  philosophy: '',
  experience: [],
  skills: [],
  tools: [],
  clients: [],
};

export interface PublicPortfolioBundle {
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  categories: Category[];
  projects: Project[];
  media: MediaAsset[];
  isFromFirestore: boolean;
}

function clampString(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export function slugify(input: string): string {
  const s = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return s || `item-${Date.now()}`;
}

export function safeId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

const PUBLIC_CACHE_KEY = 'portfolio_public_bundle_v1';
const PUBLIC_CACHE_TTL_MS = 5 * 60 * 1000;
let memoryBundle: PublicPortfolioBundle | null = null;
let memoryCachedAt = 0;

export function getCachedPublicPortfolio(): PublicPortfolioBundle | null {
  if (memoryBundle && Date.now() - memoryCachedAt < PUBLIC_CACHE_TTL_MS) {
    return memoryBundle;
  }
  if (typeof window !== 'undefined') {
    try {
      const raw = window.sessionStorage.getItem(PUBLIC_CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { at: number; data: PublicPortfolioBundle };
        if (parsed?.data && Date.now() - parsed.at < PUBLIC_CACHE_TTL_MS) {
          memoryBundle = parsed.data;
          memoryCachedAt = parsed.at;
          return parsed.data;
        }
      }
    } catch {
      // Ignore storage failures
    }
  }
  return memoryBundle;
}

export function invalidatePortfolioCache(): void {
  memoryBundle = null;
  memoryCachedAt = 0;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(PUBLIC_CACHE_KEY);
    } catch {
      // Ignore storage failures
    }
  }
}

export async function fetchPublicPortfolio(): Promise<PublicPortfolioBundle> {
  const [
    settingsSnap,
    homepageSnap,
    aboutSnap,
    categoriesSnap,
    projectsSnap,
    mediaSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'siteSettings', 'main')).catch((err) => {
      handleFirestoreError(err, OperationType.GET, 'siteSettings/main');
    }),
    getDoc(doc(db, 'homepageContent', 'main')).catch((err) => {
      handleFirestoreError(err, OperationType.GET, 'homepageContent/main');
    }),
    getDoc(doc(db, 'aboutContent', 'main')).catch((err) => {
      handleFirestoreError(err, OperationType.GET, 'aboutContent/main');
    }),
    getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'categories');
    }),
    getDocs(
      query(
        collection(db, 'projects'),
        where('published', '==', true),
        limit(50)
      )
    ).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'projects');
    }),
    getDocs(
      query(
        collection(db, 'media'),
        where('isPublic', '==', true),
        limit(100)
      )
    ).catch((err) => {
      handleFirestoreError(err, OperationType.LIST, 'media');
    }),
  ]);

  const projects =
    projectsSnap && !projectsSnap.empty
      ? projectsSnap.docs
          .map((d) => d.data() as Project)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : [];

  const categories =
    categoriesSnap && !categoriesSnap.empty
      ? categoriesSnap.docs.map((d) => d.data() as Category)
      : [];

  const media =
    mediaSnap && !mediaSnap.empty
      ? mediaSnap.docs
          .map((d) => d.data() as MediaAsset)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : [];

  const hasSettings = Boolean(settingsSnap && settingsSnap.exists());
  const hasHomepage = Boolean(homepageSnap && homepageSnap.exists());
  const hasAbout = Boolean(aboutSnap && aboutSnap.exists());

  const bundle: PublicPortfolioBundle = {
    siteSettings: hasSettings
      ? { ...EMPTY_SITE_SETTINGS, ...(settingsSnap!.data() as Partial<SiteSettings>) }
      : EMPTY_SITE_SETTINGS,
    homepageContent: hasHomepage
      ? { ...EMPTY_HOMEPAGE_CONTENT, ...(homepageSnap!.data() as Partial<HomepageContent>) }
      : EMPTY_HOMEPAGE_CONTENT,
    aboutContent: hasAbout
      ? { ...EMPTY_ABOUT_CONTENT, ...(aboutSnap!.data() as Partial<AboutContent>) }
      : EMPTY_ABOUT_CONTENT,
    categories,
    projects,
    media,
    isFromFirestore: Boolean(hasSettings || hasHomepage || hasAbout || projects.length > 0),
  };

  memoryBundle = bundle;
  memoryCachedAt = Date.now();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(
        PUBLIC_CACHE_KEY,
        JSON.stringify({ at: memoryCachedAt, data: bundle })
      );
    } catch {
      // Ignore quota exceeded
    }
  }

  return bundle;
}

export async function fetchAdminPortfolioBundle(): Promise<{
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  categories: Category[];
  projects: Project[];
  media: MediaAsset[];
}> {
  const [
    settingsSnap,
    homepageSnap,
    aboutSnap,
    categoriesSnap,
    projectsSnap,
    mediaSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'siteSettings', 'main')).catch((err) =>
      handleFirestoreError(err, OperationType.GET, 'siteSettings/main')
    ),
    getDoc(doc(db, 'homepageContent', 'main')).catch((err) =>
      handleFirestoreError(err, OperationType.GET, 'homepageContent/main')
    ),
    getDoc(doc(db, 'aboutContent', 'main')).catch((err) =>
      handleFirestoreError(err, OperationType.GET, 'aboutContent/main')
    ),
    getDocs(query(collection(db, 'categories'), orderBy('sortOrder', 'asc'), limit(50))).catch(
      (err) => handleFirestoreError(err, OperationType.LIST, 'categories')
    ),
    getDocs(query(collection(db, 'projects'), limit(100))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'projects')
    ),
    getDocs(query(collection(db, 'media'), limit(150))).catch((err) =>
      handleFirestoreError(err, OperationType.LIST, 'media')
    ),
  ]);

  return {
    siteSettings: settingsSnap.exists()
      ? { ...EMPTY_SITE_SETTINGS, ...(settingsSnap.data() as Partial<SiteSettings>) }
      : EMPTY_SITE_SETTINGS,
    homepageContent: homepageSnap.exists()
      ? { ...EMPTY_HOMEPAGE_CONTENT, ...(homepageSnap.data() as Partial<HomepageContent>) }
      : EMPTY_HOMEPAGE_CONTENT,
    aboutContent: aboutSnap.exists()
      ? { ...EMPTY_ABOUT_CONTENT, ...(aboutSnap.data() as Partial<AboutContent>) }
      : EMPTY_ABOUT_CONTENT,
    categories: categoriesSnap.docs.map((d) => d.data() as Category),
    projects: projectsSnap.docs
      .map((d) => d.data() as Project)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    media: mediaSnap.docs
      .map((d) => d.data() as MediaAsset)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
  };
}

export async function saveProject(
  project: Project,
  ownerId: string,
  isNew: boolean
): Promise<void> {
  const path = `projects/${project.id}`;
  const payload: Record<string, unknown> = {
    id: project.id,
    title: clampString(project.title, 160),
    slug: slugify(project.slug || project.title),
    subtitle: clampString(project.subtitle, 240),
    description: clampString(project.description, 5000),
    brief: clampString(project.brief, 5000),
    categoryIds: project.categoryIds.slice(0, 12),
    client: clampString(project.client, 140),
    year: clampString(project.year, 20) || String(new Date().getFullYear()),
    services: project.services.slice(0, 16),
    coverImageUrl: clampString(project.coverImageUrl, 1200),
    coverMediaId: clampString(project.coverMediaId, 128),
    coverAspectRatio: clampString(project.coverAspectRatio || '4/3', 20),
    gridSpan: project.gridSpan || 'standard',
    featured: Boolean(project.featured),
    published: Boolean(project.published),
    sortOrder: Number(project.sortOrder) || 0,
    media: (project.media || []).slice(0, 40),
    layout: (project.layout || []).slice(0, 40),
    ownerId,
    updatedAt: serverTimestamp(),
  };

  if (isNew) {
    payload.createdAt = serverTimestamp();
  }

  try {
    if (isNew) {
      await setDoc(doc(db, 'projects', project.id), payload);
    } else {
      await setDoc(
        doc(db, 'projects', project.id),
        {
          ...payload,
          createdAt: project.createdAt || serverTimestamp(),
        },
        { merge: true }
      );
    }
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', projectId));
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `projects/${projectId}`);
  }
}

export async function reorderProjects(projects: Project[]): Promise<void> {
  const batch = writeBatch(db);
  projects.forEach((proj, index) => {
    batch.update(doc(db, 'projects', proj.id), {
      sortOrder: index + 1,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'projects');
  }
}

export async function saveCategory(category: Category, isNew: boolean): Promise<void> {
  const path = `categories/${category.id}`;
  const payload: Record<string, unknown> = {
    id: category.id,
    name: clampString(category.name, 80),
    slug: slugify(category.slug || category.name),
    description: clampString(category.description, 300),
    sortOrder: Number(category.sortOrder) || 0,
    updatedAt: serverTimestamp(),
  };
  if (isNew) {
    payload.createdAt = serverTimestamp();
  } else {
    payload.createdAt = category.createdAt || serverTimestamp();
  }
  try {
    await setDoc(doc(db, 'categories', category.id), payload, { merge: !isNew });
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function reorderCategories(categories: Category[]): Promise<void> {
  const batch = writeBatch(db);
  categories.forEach((cat, index) => {
    batch.update(doc(db, 'categories', cat.id), {
      sortOrder: index + 1,
      updatedAt: serverTimestamp(),
    });
  });
  try {
    await batch.commit();
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'categories');
  }
}

export async function saveMediaAsset(
  asset: MediaAsset,
  ownerId: string,
  isNew: boolean
): Promise<void> {
  const path = `media/${asset.id}`;
  const payload: Record<string, unknown> = {
    id: asset.id,
    source: asset.source,
    driveFileId: clampString(asset.driveFileId, 256),
    driveFolderId: clampString(asset.driveFolderId, 256),
    originalUrl: clampString(asset.originalUrl, 1200),
    fileName: clampString(asset.fileName, 200),
    mimeType: clampString(asset.mimeType || 'image/jpeg', 100),
    alt: clampString(asset.alt, 300),
    width: Math.min(Math.max(Number(asset.width) || 1200, 0), 20000),
    height: Math.min(Math.max(Number(asset.height) || 900, 0), 20000),
    cropSettings: asset.cropSettings || {
      aspectRatio: 'original',
      zoom: 1,
      crop: { x: 0, y: 0 },
      objectFit: 'cover',
    },
    focalPoint: asset.focalPoint || { x: 50, y: 50 },
    sortOrder: Number(asset.sortOrder) || 0,
    isPublic: Boolean(asset.isPublic),
    ownerId,
    updatedAt: serverTimestamp(),
  };

  if (isNew) {
    payload.createdAt = serverTimestamp();
  } else {
    payload.createdAt = asset.createdAt || serverTimestamp();
  }

  try {
    await setDoc(doc(db, 'media', asset.id), payload, { merge: !isNew });
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteMediaAsset(mediaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', mediaId));
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `media/${mediaId}`);
  }
}

export async function saveSiteSettings(settings: SiteSettings): Promise<void> {
  try {
    await setDoc(doc(db, 'siteSettings', 'main'), {
      designerName: clampString(settings.designerName, 120),
      studioName: clampString(settings.studioName, 120),
      logoText: clampString(settings.logoText, 80),
      logoImageUrl: clampString(settings.logoImageUrl, 1200),
      email: clampString(settings.email, 254),
      phone: clampString(settings.phone, 60),
      whatsapp: clampString(settings.whatsapp, 60),
      instagramUrl: clampString(settings.instagramUrl, 500),
      behanceUrl: clampString(settings.behanceUrl, 500),
      linkedinUrl: clampString(settings.linkedinUrl, 500),
      location: clampString(settings.location, 140),
      footerNote: clampString(settings.footerNote, 200),
      seoTitle: clampString(settings.seoTitle, 160),
      seoDescription: clampString(settings.seoDescription, 400),
      ogImageUrl: clampString(settings.ogImageUrl, 1200),
      seoKeywords: clampString(settings.seoKeywords, 400),
      canonicalUrl: clampString(settings.canonicalUrl, 300),
      faviconUrl: clampString(settings.faviconUrl, 1200),
      twitterHandle: clampString(settings.twitterHandle, 80),
      seoLocale: clampString(settings.seoLocale || 'en_US', 20),
      allowIndexing: settings.allowIndexing !== false,
      driveFolderId: clampString(settings.driveFolderId, 256),
      driveFolderName: clampString(settings.driveFolderName, 200),
      updatedAt: serverTimestamp(),
    });
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'siteSettings/main');
  }
}

export async function saveHomepageContent(content: HomepageContent): Promise<void> {
  try {
    await setDoc(doc(db, 'homepageContent', 'main'), {
      heroKicker: clampString(content.heroKicker, 120),
      heroHeading: clampString(content.heroHeading, 240),
      heroSubtitle: clampString(content.heroSubtitle, 600),
      heroPrimaryCtaLabel: clampString(content.heroPrimaryCtaLabel, 80),
      heroSecondaryCtaLabel: clampString(content.heroSecondaryCtaLabel, 80),
      philosophyLabel: clampString(content.philosophyLabel, 80),
      philosophyStatement: clampString(content.philosophyStatement, 1200),
      featuredKicker: clampString(content.featuredKicker, 120),
      featuredSectionTitle: clampString(content.featuredSectionTitle, 120),
      featuredProjectIds: (content.featuredProjectIds || []).slice(0, 12),
      workKicker: clampString(content.workKicker, 120),
      workTitle: clampString(content.workTitle, 120),
      aboutPreviewHeading: clampString(content.aboutPreviewHeading, 200),
      aboutPreviewBody: clampString(content.aboutPreviewBody, 1200),
      servicesKicker: clampString(content.servicesKicker, 120),
      servicesHeading: clampString(content.servicesHeading, 160),
      services: (content.services || []).slice(0, 12),
      contactKicker: clampString(content.contactKicker, 120),
      contactHeading: clampString(content.contactHeading, 200),
      contactSubcopy: clampString(content.contactSubcopy, 600),
      contactAvailability: clampString(content.contactAvailability, 200),
      updatedAt: serverTimestamp(),
    });
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'homepageContent/main');
  }
}

export async function saveAboutContent(content: AboutContent): Promise<void> {
  const portraitUrl = (content.portraitUrl || '').trim();
  if (portraitUrl.length > 500000) {
    throw new Error('حجم الصورة الشخصية كبير جداً. يرجى اختيار صورة أصغر.');
  }
  try {
    await setDoc(doc(db, 'aboutContent', 'main'), {
      sectionKicker: clampString(content.sectionKicker, 120),
      portraitUrl,
      portraitMediaId: clampString(content.portraitMediaId, 128),
      headline: clampString(content.headline, 240),
      biography: clampString(content.biography, 4000),
      philosophy: clampString(content.philosophy, 2000),
      experience: (content.experience || []).slice(0, 20),
      skills: (content.skills || []).slice(0, 30),
      tools: (content.tools || []).slice(0, 30),
      clients: (content.clients || []).slice(0, 40),
      updatedAt: serverTimestamp(),
    });
    invalidatePortfolioCache();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'aboutContent/main');
  }
}
