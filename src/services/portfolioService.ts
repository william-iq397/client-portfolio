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
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_CATEGORIES,
  DEFAULT_HOMEPAGE_CONTENT,
  DEFAULT_MEDIA_ASSETS,
  DEFAULT_PROJECTS,
  DEFAULT_SITE_SETTINGS,
} from '../data/defaultPortfolioData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  AboutContent,
  Category,
  HomepageContent,
  MediaAsset,
  Project,
  SiteSettings,
} from '../types/portfolio';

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

  const hasProjectsInDb = projectsSnap && !projectsSnap.empty;
  const hasCategoriesInDb = categoriesSnap && !categoriesSnap.empty;

  const projects = hasProjectsInDb
    ? projectsSnap.docs
        .map((d) => d.data() as Project)
        .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    : DEFAULT_PROJECTS;

  const categories = hasCategoriesInDb
    ? categoriesSnap.docs.map((d) => d.data() as Category)
    : DEFAULT_CATEGORIES;

  const media =
    mediaSnap && !mediaSnap.empty
      ? mediaSnap.docs
          .map((d) => d.data() as MediaAsset)
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      : DEFAULT_MEDIA_ASSETS;

  return {
    siteSettings:
      settingsSnap && settingsSnap.exists()
        ? { ...DEFAULT_SITE_SETTINGS, ...(settingsSnap.data() as SiteSettings) }
        : DEFAULT_SITE_SETTINGS,
    homepageContent:
      homepageSnap && homepageSnap.exists()
        ? { ...DEFAULT_HOMEPAGE_CONTENT, ...(homepageSnap.data() as HomepageContent) }
        : DEFAULT_HOMEPAGE_CONTENT,
    aboutContent:
      aboutSnap && aboutSnap.exists()
        ? { ...DEFAULT_ABOUT_CONTENT, ...(aboutSnap.data() as AboutContent) }
        : DEFAULT_ABOUT_CONTENT,
    categories,
    projects,
    media,
    isFromFirestore: Boolean(
      hasProjectsInDb ||
        (settingsSnap && settingsSnap.exists()) ||
        (homepageSnap && homepageSnap.exists())
    ),
  };
}

export async function fetchAdminPortfolioBundle(): Promise<{
  siteSettings: SiteSettings;
  homepageContent: HomepageContent;
  aboutContent: AboutContent;
  categories: Category[];
  projects: Project[];
  media: MediaAsset[];
  hasFirestoreSeed: boolean;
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

  const hasFirestoreSeed = !projectsSnap.empty || settingsSnap.exists();

  return {
    siteSettings: settingsSnap.exists()
      ? { ...DEFAULT_SITE_SETTINGS, ...(settingsSnap.data() as SiteSettings) }
      : DEFAULT_SITE_SETTINGS,
    homepageContent: homepageSnap.exists()
      ? { ...DEFAULT_HOMEPAGE_CONTENT, ...(homepageSnap.data() as HomepageContent) }
      : DEFAULT_HOMEPAGE_CONTENT,
    aboutContent: aboutSnap.exists()
      ? { ...DEFAULT_ABOUT_CONTENT, ...(aboutSnap.data() as AboutContent) }
      : DEFAULT_ABOUT_CONTENT,
    categories: categoriesSnap.empty
      ? DEFAULT_CATEGORIES
      : categoriesSnap.docs.map((d) => d.data() as Category),
    projects: projectsSnap.docs
      .map((d) => d.data() as Project)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    media: mediaSnap.docs
      .map((d) => d.data() as MediaAsset)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)),
    hasFirestoreSeed,
  };
}

export async function seedDatabaseFromDefaults(ownerId: string): Promise<void> {
  const batch = writeBatch(db);

  batch.set(doc(db, 'siteSettings', 'main'), {
    ...DEFAULT_SITE_SETTINGS,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'homepageContent', 'main'), {
    ...DEFAULT_HOMEPAGE_CONTENT,
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'aboutContent', 'main'), {
    ...DEFAULT_ABOUT_CONTENT,
    updatedAt: serverTimestamp(),
  });

  for (const cat of DEFAULT_CATEGORIES) {
    batch.set(doc(db, 'categories', cat.id), {
      ...cat,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const asset of DEFAULT_MEDIA_ASSETS) {
    batch.set(doc(db, 'media', asset.id), {
      ...asset,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  for (const proj of DEFAULT_PROJECTS) {
    batch.set(doc(db, 'projects', proj.id), {
      ...proj,
      ownerId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seedDatabase');
  }
}

export async function saveProject(
  project: Project,
  ownerId: string,
  isNew: boolean
): Promise<void> {
  const path = `projects/${project.id}`;
  const payload: Record<string, unknown> = {
    id: project.id,
    title: clampString(project.title, 160) || 'Untitled Project',
    slug: slugify(project.slug || project.title),
    subtitle: clampString(project.subtitle, 240),
    description: clampString(project.description, 5000) || 'Project description',
    brief: clampString(project.brief, 5000),
    categoryIds: project.categoryIds.slice(0, 12),
    client: clampString(project.client, 140) || 'Independent',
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
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'projects', projectId));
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
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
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
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteMediaAsset(mediaId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'media', mediaId));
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
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'homepageContent/main');
  }
}

export async function saveAboutContent(content: AboutContent): Promise<void> {
  try {
    await setDoc(doc(db, 'aboutContent', 'main'), {
      sectionKicker: clampString(content.sectionKicker, 120),
      portraitUrl: clampString(content.portraitUrl, 1200),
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
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'aboutContent/main');
  }
}
