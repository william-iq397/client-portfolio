import fs from 'fs';
import path from 'path';
import type { Request } from 'express';

interface PublicSeoSettings {
  designerName: string;
  studioName: string;
  logoText: string;
  seoTitle: string;
  seoDescription: string;
  ogImageUrl: string;
  seoKeywords: string;
  canonicalUrl: string;
  faviconUrl: string;
  twitterHandle: string;
  seoLocale: string;
  allowIndexing: boolean;
  email: string;
  phone: string;
  footerNote: string;
  instagramUrl: string;
  behanceUrl: string;
  linkedinUrl: string;
}

interface PublicProjectSummary {
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverImageUrl: string;
  year: string;
  client: string;
  services: string[];
  published: boolean;
  updatedAt: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const CACHE_TTL_MS = 60 * 1000;
let settingsCache: CacheEntry<PublicSeoSettings | null> | null = null;
let projectsCache: CacheEntry<PublicProjectSummary[]> | null = null;
let settingsInflight: Promise<PublicSeoSettings | null> | null = null;
let projectsInflight: Promise<PublicProjectSummary[]> | null = null;

function readAppletConfig(): { projectId: string; firestoreDatabaseId: string } {
  let projectId = process.env.VITE_FIREBASE_PROJECT_ID || '';
  let firestoreDatabaseId = process.env.VITE_FIREBASE_DATABASE_ID || '';

  if (!projectId || !firestoreDatabaseId) {
    try {
      const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
      if (fs.existsSync(cfgPath)) {
        const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as {
          projectId?: string;
          firestoreDatabaseId?: string;
        };
        if (!projectId && parsed.projectId) projectId = parsed.projectId;
        if (!firestoreDatabaseId && parsed.firestoreDatabaseId) {
          firestoreDatabaseId = parsed.firestoreDatabaseId;
        }
      }
    } catch {
      // Ignore config read errors; SEO falls back to empty metadata
    }
  }

  return {
    projectId: projectId.trim(),
    firestoreDatabaseId: (firestoreDatabaseId || '(default)').trim(),
  };
}

function getStringField(fields: Record<string, Record<string, unknown>>, key: string): string {
  const val = fields[key]?.stringValue;
  return typeof val === 'string' ? val.trim() : '';
}

function getBoolField(
  fields: Record<string, Record<string, unknown>>,
  key: string,
  fallback: boolean
): boolean {
  const val = fields[key]?.booleanValue;
  return typeof val === 'boolean' ? val : fallback;
}

function getStringArrayField(
  fields: Record<string, Record<string, unknown>>,
  key: string
): string[] {
  const arr = (fields[key]?.arrayValue as { values?: Record<string, unknown>[] } | undefined)
    ?.values;
  if (!Array.isArray(arr)) return [];
  return arr
    .map((item) => (typeof item.stringValue === 'string' ? item.stringValue.trim() : ''))
    .filter(Boolean);
}

export function isSafeHttpOrRelativeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function serializeJsonLd(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function normalizeTwitterHandle(handle: string): string {
  const trimmed = handle.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function resolveRequestOrigin(req: Request, settings: PublicSeoSettings | null): string {
  const configured = (settings?.canonicalUrl || '').replace(/[\r\n]/g, '').replace(/\/+$/, '');
  if (configured && isSafeHttpOrRelativeUrl(configured) && !configured.startsWith('/')) {
    return configured;
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' ? protoHeader.split(',')[0].trim() : req.protocol || 'https';
  const safeProto = proto === 'http' || proto === 'https' ? proto : 'https';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = typeof hostHeader === 'string' ? hostHeader.split(',')[0].trim() : '';
  if (!host || /[\r\n\s/\\]/.test(host)) return '';
  return `${safeProto}://${host}`;
}

function toAbsoluteUrl(rawUrl: string, origin: string): string {
  if (!rawUrl || !isSafeHttpOrRelativeUrl(rawUrl)) return '';
  if (rawUrl.startsWith('/')) {
    return origin ? `${origin}${rawUrl}` : rawUrl;
  }
  return rawUrl;
}

export async function fetchPublicSeoSettings(): Promise<PublicSeoSettings | null> {
  if (settingsCache && settingsCache.expiresAt > Date.now()) {
    return settingsCache.value;
  }
  if (settingsInflight) {
    return settingsInflight;
  }

  const { projectId, firestoreDatabaseId } = readAppletConfig();
  if (!projectId) return null;

  settingsInflight = (async () => {
    try {
      const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/siteSettings/main`;

      const res = await fetch(endpoint, { signal: AbortSignal.timeout(4000) });
      if (!res.ok) {
        settingsCache = { value: null, expiresAt: Date.now() + 30 * 1000 };
        return null;
      }

      const doc = (await res.json()) as { fields?: Record<string, Record<string, unknown>> };
      const fields = doc.fields || {};
      const parsed: PublicSeoSettings = {
        designerName: getStringField(fields, 'designerName'),
        studioName: getStringField(fields, 'studioName'),
        logoText: getStringField(fields, 'logoText'),
        seoTitle: getStringField(fields, 'seoTitle'),
        seoDescription: getStringField(fields, 'seoDescription'),
        ogImageUrl: getStringField(fields, 'ogImageUrl'),
        seoKeywords: getStringField(fields, 'seoKeywords'),
        canonicalUrl: getStringField(fields, 'canonicalUrl'),
        faviconUrl: getStringField(fields, 'faviconUrl'),
        twitterHandle: getStringField(fields, 'twitterHandle'),
        seoLocale: getStringField(fields, 'seoLocale') || 'en_US',
        allowIndexing: getBoolField(fields, 'allowIndexing', true),
        email: getStringField(fields, 'email'),
        phone: getStringField(fields, 'phone'),
        footerNote: getStringField(fields, 'footerNote'),
        instagramUrl: getStringField(fields, 'instagramUrl'),
        behanceUrl: getStringField(fields, 'behanceUrl'),
        linkedinUrl: getStringField(fields, 'linkedinUrl'),
      };
      settingsCache = { value: parsed, expiresAt: Date.now() + CACHE_TTL_MS };
      return parsed;
    } catch {
      return settingsCache?.value || null;
    } finally {
      settingsInflight = null;
    }
  })();

  return settingsInflight;
}

export async function fetchPublishedProjectsForSeo(): Promise<PublicProjectSummary[]> {
  if (projectsCache && projectsCache.expiresAt > Date.now()) {
    return projectsCache.value;
  }
  if (projectsInflight) {
    return projectsInflight;
  }

  const { projectId, firestoreDatabaseId } = readAppletConfig();
  if (!projectId) return [];

  projectsInflight = (async () => {
    try {
      const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents:runQuery`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'projects' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'published' },
                op: 'EQUAL',
                value: { booleanValue: true },
              },
            },
            limit: 100,
          },
        }),
        signal: AbortSignal.timeout(4000),
      });

      if (!res.ok) {
        projectsCache = { value: [], expiresAt: Date.now() + 30 * 1000 };
        return [];
      }

      const rows = (await res.json()) as {
        document?: { fields?: Record<string, Record<string, unknown>>; updateTime?: string };
      }[];

      const items: PublicProjectSummary[] = [];
      for (const row of rows) {
        const doc = row.document;
        if (!doc?.fields) continue;
        const slug = getStringField(doc.fields, 'slug');
        if (!slug) continue;
        items.push({
          slug,
          title: getStringField(doc.fields, 'title'),
          subtitle: getStringField(doc.fields, 'subtitle'),
          description: getStringField(doc.fields, 'description'),
          coverImageUrl: getStringField(doc.fields, 'coverImageUrl'),
          year: getStringField(doc.fields, 'year'),
          client: getStringField(doc.fields, 'client'),
          services: getStringArrayField(doc.fields, 'services'),
          published: getBoolField(doc.fields, 'published', true),
          updatedAt: typeof doc.updateTime === 'string' ? doc.updateTime : '',
        });
      }

      projectsCache = { value: items, expiresAt: Date.now() + CACHE_TTL_MS };
      return items;
    } catch {
      return projectsCache?.value || [];
    } finally {
      projectsInflight = null;
    }
  })();

  return projectsInflight;
}

export async function buildRobotsTxt(req: Request): Promise<string> {
  const settings = await fetchPublicSeoSettings();
  const origin = resolveRequestOrigin(req, settings);
  const allowIndexing = settings?.allowIndexing !== false;

  if (!allowIndexing) {
    return ['User-agent: *', 'Disallow: /', ''].join('\n');
  }

  const lines = ['User-agent: *', 'Allow: /', 'Disallow: /admin', 'Disallow: /api/'];
  if (origin) {
    lines.push('', `Sitemap: ${origin}/sitemap.xml`);
  }
  return `${lines.join('\n')}\n`;
}

export async function buildSitemapXml(req: Request): Promise<string> {
  const [settings, projects] = await Promise.all([
    fetchPublicSeoSettings(),
    fetchPublishedProjectsForSeo(),
  ]);
  const origin = resolveRequestOrigin(req, settings);

  const urls: { loc: string; lastmod?: string; changefreq: string; priority: string }[] = [];
  if (origin) {
    urls.push({
      loc: `${origin}/`,
      changefreq: 'weekly',
      priority: '1.0',
    });

    for (const proj of projects) {
      urls.push({
        loc: `${origin}/work/${encodeURIComponent(proj.slug)}`,
        lastmod: proj.updatedAt ? proj.updatedAt.slice(0, 10) : undefined,
        changefreq: 'monthly',
        priority: '0.8',
      });
    }
  }

  const body = urls
    .map((entry) => {
      const parts = [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '',
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ].filter(Boolean);
      return parts.join('\n');
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export async function injectDynamicSeoIntoHtml(baseHtml: string, req: Request): Promise<string> {
  const reqPath = (req.path || '/').split('?')[0];
  const settings = await fetchPublicSeoSettings();
  const origin = resolveRequestOrigin(req, settings);
  const brand = settings?.studioName || settings?.designerName || '';

  let title = settings?.seoTitle || brand || 'Portfolio';
  let description = settings?.seoDescription || '';
  let keywords = settings?.seoKeywords || '';
  let ogType = 'website';
  let imageUrl = toAbsoluteUrl(settings?.ogImageUrl || '', origin);
  let canonicalUrl = origin ? `${origin}${reqPath === '/' ? '/' : reqPath}` : '';
  let robots = settings?.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';
  let jsonLd: Record<string, unknown> | null = null;

  if (reqPath.startsWith('/admin')) {
    title = brand ? `CMS, ${brand}` : 'Studio Dashboard';
    description = '';
    keywords = '';
    robots = 'noindex, nofollow';
    canonicalUrl = '';
  } else if (reqPath.startsWith('/work/')) {
    const slug = decodeURIComponent(reqPath.slice('/work/'.length)).replace(/\/+$/, '');
    const projects = await fetchPublishedProjectsForSeo();
    const project = projects.find((p) => p.slug === slug);
    if (project) {
      title = brand ? `${project.title}, ${brand}` : project.title;
      const rawDesc = (project.subtitle || project.description || description).trim();
      description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trimEnd()}...` : rawDesc;
      keywords = project.services.join(', ') || keywords;
      ogType = 'article';
      imageUrl = toAbsoluteUrl(project.coverImageUrl || settings?.ogImageUrl || '', origin);
      canonicalUrl = origin ? `${origin}/work/${encodeURIComponent(project.slug)}` : '';
      jsonLd = {
        '@context': 'https://schema.org',
        '@type': 'CreativeWork',
        name: project.title,
        headline: project.subtitle || project.title,
        description: project.description,
        url: canonicalUrl || undefined,
        image: imageUrl || undefined,
        dateCreated: project.year || undefined,
        keywords: keywords || undefined,
        creator: settings?.designerName
          ? { '@type': 'Person', name: settings.designerName }
          : undefined,
      };
    }
  } else if (settings) {
    const sameAs = [settings.instagramUrl, settings.behanceUrl, settings.linkedinUrl].filter((u) =>
      isSafeHttpOrRelativeUrl(u)
    );
    jsonLd = {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: brand || title,
          url: origin || undefined,
          description,
        },
        {
          '@type': 'Person',
          name: settings.designerName || brand,
          url: origin || undefined,
          image: imageUrl || undefined,
          email: settings.email ? `mailto:${settings.email}` : undefined,
          telephone: settings.phone || undefined,
          sameAs: sameAs.length > 0 ? sameAs : undefined,
          jobTitle: settings.footerNote || undefined,
        },
      ],
    };
  }

  const customFaviconUrl = toAbsoluteUrl(settings?.faviconUrl || '', origin);
  let fallbackFaviconUrl = '/favicon.svg';
  const monoSource = (settings?.logoText || settings?.studioName || settings?.designerName || '').trim();
  if (!customFaviconUrl && monoSource) {
    const words = monoSource.split(/\s+/).filter(Boolean);
    const initials = (
      words.length >= 2 ? `${words[0][0] || ''}${words[1][0] || ''}` : monoSource.slice(0, 2)
    ).toUpperCase();
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090a0f"/><rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="#F5B041" stroke-opacity="0.45" stroke-width="1.5"/><text x="32" y="40" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="600" letter-spacing="-0.5" fill="#F2F0EB">${escapeHtml(initials || 'P')}</text></svg>`;
    fallbackFaviconUrl = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  }
  const activeFaviconUrl = customFaviconUrl || fallbackFaviconUrl;
  const lowerFavicon = activeFaviconUrl.toLowerCase();
  const faviconTypeAttr =
    lowerFavicon.startsWith('data:image/svg+xml') || lowerFavicon.endsWith('.svg')
      ? ' type="image/svg+xml"'
      : lowerFavicon.endsWith('.png')
      ? ' type="image/png"'
      : lowerFavicon.endsWith('.ico')
      ? ' type="image/x-icon"'
      : '';
  const twitterHandle = normalizeTwitterHandle(settings?.twitterHandle || '');

  const tags: string[] = [
    `<title>${escapeHtml(title)}</title>`,
    description ? `<meta name="description" content="${escapeHtml(description)}" />` : '',
    keywords ? `<meta name="keywords" content="${escapeHtml(keywords)}" />` : '',
    settings?.designerName ? `<meta name="author" content="${escapeHtml(settings.designerName)}" />` : '',
    `<meta name="robots" content="${escapeHtml(robots)}" />`,
    `<meta name="theme-color" content="#090a0f" />`,
    canonicalUrl ? `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />` : '',
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`,
    brand ? `<meta property="og:site_name" content="${escapeHtml(brand)}" />` : '',
    `<meta property="og:title" content="${escapeHtml(title)}" />`,
    description ? `<meta property="og:description" content="${escapeHtml(description)}" />` : '',
    canonicalUrl ? `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />` : '',
    imageUrl ? `<meta property="og:image" content="${escapeHtml(imageUrl)}" />` : '',
    `<meta property="og:locale" content="${escapeHtml(settings?.seoLocale || 'en_US')}" />`,
    `<meta name="twitter:card" content="${imageUrl ? 'summary_large_image' : 'summary'}" />`,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`,
    description ? `<meta name="twitter:description" content="${escapeHtml(description)}" />` : '',
    imageUrl ? `<meta name="twitter:image" content="${escapeHtml(imageUrl)}" />` : '',
    twitterHandle ? `<meta name="twitter:site" content="${escapeHtml(twitterHandle)}" />` : '',
    jsonLd
      ? `<script type="application/ld+json" id="dynamic-seo-jsonld">${serializeJsonLd(jsonLd)}</script>`
      : '',
  ].filter(Boolean);

  let output = baseHtml.replace('<!-- DYNAMIC_SEO_HEAD -->', tags.join('\n    '));
  output = output
    .replace(
      '<link rel="icon" type="image/svg+xml" href="/favicon.svg" />',
      `<link rel="icon"${faviconTypeAttr} href="${escapeHtml(activeFaviconUrl)}" />`
    )
    .replace(
      '<link rel="shortcut icon" href="/favicon.svg" />',
      `<link rel="shortcut icon"${faviconTypeAttr} href="${escapeHtml(activeFaviconUrl)}" />`
    )
    .replace(
      '<link rel="apple-touch-icon" href="/favicon.svg" />',
      `<link rel="apple-touch-icon" href="${escapeHtml(activeFaviconUrl)}" />`
    );
  return output;
}
