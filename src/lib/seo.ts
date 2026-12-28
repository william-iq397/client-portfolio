import type { AboutContent, HomepageContent, Project, SiteSettings } from '../types/portfolio';

const JSON_LD_SCRIPT_ID = 'dynamic-seo-jsonld';

function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/')) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function resolveAbsoluteUrl(url?: string, baseOrigin?: string): string {
  if (!url || !isSafeUrl(url)) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.startsWith('/')) {
    const origin = baseOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return origin ? `${origin.replace(/\/+$/, '')}${trimmed}` : trimmed;
  }
  return trimmed;
}

export function resolveSiteOrigin(settings?: SiteSettings): string {
  const rawCanonical = (settings?.canonicalUrl || '').trim().replace(/\/+$/, '');
  if (rawCanonical && isSafeUrl(rawCanonical) && !rawCanonical.startsWith('/') && !rawCanonical.startsWith('data:')) {
    return rawCanonical;
  }
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  return '';
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  if (el.getAttribute('content') !== content) {
    el.setAttribute('content', content);
  }
}

function setLinkTag(rel: string, href: string, type?: string): void {
  if (typeof document === 'undefined') return;
  const selector = `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  if (type) {
    if (el.getAttribute('type') !== type) el.setAttribute('type', type);
  } else if (el.hasAttribute('type')) {
    el.removeAttribute('type');
  }
  if (el.getAttribute('href') !== href) {
    el.setAttribute('href', href);
  }
}

function setJsonLd(schema: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
  if (!schema) {
    if (script) script.remove();
    return;
  }
  const serialized = JSON.stringify(schema);
  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    script.textContent = serialized;
    document.head.appendChild(script);
    return;
  }
  if (script.textContent !== serialized) {
    script.textContent = serialized;
  }
}

function normalizeTwitterHandle(handle?: string): string {
  const trimmed = (handle || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

function escapeXmlChars(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildMonogramFaviconDataUrl(settings?: SiteSettings, accentHex = '#F5B041'): string {
  const source = (
    settings?.logoText ||
    settings?.studioName ||
    settings?.designerName ||
    ''
  ).trim();
  if (!source) return '/favicon.svg';
  const words = source.split(/\s+/).filter(Boolean);
  const initials = (
    words.length >= 2 ? `${words[0][0] || ''}${words[1][0] || ''}` : source.slice(0, 2)
  ).toUpperCase();
  const safeInitials = escapeXmlChars(initials || 'P');
  const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accentHex) ? accentHex : '#F5B041';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#090a0f"/><rect x="2" y="2" width="60" height="60" rx="12" fill="none" stroke="${safeAccent}" stroke-opacity="0.45" stroke-width="1.5"/><text x="32" y="40" text-anchor="middle" font-family="Georgia,serif" font-size="26" font-weight="600" letter-spacing="-0.5" fill="#F2F0EB">${safeInitials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function clampDescription(raw: string): string {
  const clean = raw.replace(/\s+/g, ' ').trim();
  return clean.length > 160 ? `${clean.slice(0, 157).trimEnd()}...` : clean;
}

export function applyFavicon(
  faviconUrl?: string,
  origin?: string,
  settings?: SiteSettings,
  accentHex?: string
): void {
  if (typeof document === 'undefined') return;
  const customTarget =
    faviconUrl && isSafeUrl(faviconUrl) ? resolveAbsoluteUrl(faviconUrl, origin) : '';
  const target = customTarget || buildMonogramFaviconDataUrl(settings, accentHex);
  if (!target) return;
  const lower = target.toLowerCase();
  const mimeType =
    lower.startsWith('data:image/svg+xml') || lower.endsWith('.svg')
      ? 'image/svg+xml'
      : lower.endsWith('.png')
      ? 'image/png'
      : lower.endsWith('.ico')
      ? 'image/x-icon'
      : undefined;

  setLinkTag('icon', target, mimeType);
  setLinkTag('shortcut icon', target, mimeType);
  setLinkTag('apple-touch-icon', target);
}

export function applySiteSeo(
  settings: SiteSettings,
  homepageContent?: HomepageContent,
  aboutContent?: AboutContent
): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonicalUrl = origin ? `${origin}${path === '/' ? '/' : path}` : '';
  const brand = (settings.studioName || settings.designerName || '').trim();
  const title = (settings.seoTitle || brand || 'Portfolio').trim();
  const description = clampDescription(
    settings.seoDescription ||
      homepageContent?.heroSubtitle ||
      aboutContent?.headline ||
      settings.footerNote ||
      ''
  );
  const imageUrl = resolveAbsoluteUrl(settings.ogImageUrl, origin);
  const twitterHandle = normalizeTwitterHandle(settings.twitterHandle);
  const robots = settings.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';

  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', (settings.seoKeywords || '').trim());
  setMetaTag('name', 'author', settings.designerName || settings.studioName || '');
  setMetaTag('name', 'robots', robots);
  setMetaTag('name', 'theme-color', '#090a0f');

  setLinkTag('canonical', canonicalUrl);
  applyFavicon(settings.faviconUrl, origin, settings, '#F5B041');

  // OpenGraph
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', brand);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', imageUrl);
  setMetaTag('property', 'og:locale', (settings.seoLocale || 'en_US').trim());

  // Twitter / X Cards
  setMetaTag('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', imageUrl);
  setMetaTag('name', 'twitter:site', twitterHandle);

  const sameAs = [settings.instagramUrl, settings.behanceUrl, settings.linkedinUrl].filter((u) =>
    isSafeUrl(u)
  ) as string[];

  setJsonLd({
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
        name: settings.designerName || settings.studioName,
        url: origin || undefined,
        image: imageUrl || undefined,
        email: settings.email ? `mailto:${settings.email}` : undefined,
        telephone: settings.phone || undefined,
        sameAs: sameAs.length > 0 ? sameAs : undefined,
        jobTitle: settings.footerNote || undefined,
      },
    ],
  });
}

export function applySectionSeo(
  sectionLabel: string,
  sectionDescription: string,
  accentHex: string,
  settings: SiteSettings
): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  const brand = (settings.studioName || settings.designerName || settings.seoTitle || '').trim();
  const title = brand ? `${sectionLabel}, ${brand}` : sectionLabel;
  const description = clampDescription(sectionDescription || settings.seoDescription || '');

  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'theme-color', '#090a0f');
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  applyFavicon(settings.faviconUrl, origin, settings, accentHex);
}

export function applyProjectSeo(
  project: Project,
  settings: SiteSettings,
  categoryNames: string[] = []
): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  const canonicalUrl = origin ? `${origin}/work/${encodeURIComponent(project.slug)}` : '';
  const brand = (settings.studioName || settings.designerName || '').trim();
  const title = brand ? `${project.title}, ${brand}` : project.title;
  const description = clampDescription(
    project.subtitle || project.description || settings.seoDescription || ''
  );
  const imageUrl = resolveAbsoluteUrl(
    project.coverImageUrl || project.media?.[0]?.originalUrl || settings.ogImageUrl,
    origin
  );
  const twitterHandle = normalizeTwitterHandle(settings.twitterHandle);
  const robots =
    settings.allowIndexing === false || !project.published ? 'noindex, nofollow' : 'index, follow';

  const keywords = [...categoryNames, ...(project.services || [])]
    .map((k) => k.trim())
    .filter(Boolean)
    .join(', ');

  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', keywords || (settings.seoKeywords || '').trim());
  setMetaTag('name', 'author', settings.designerName || brand);
  setMetaTag('name', 'robots', robots);
  setMetaTag('name', 'theme-color', '#090a0f');

  setLinkTag('canonical', canonicalUrl);
  applyFavicon(settings.faviconUrl, origin, settings, '#F5B041');

  setMetaTag('property', 'og:type', 'article');
  setMetaTag('property', 'og:site_name', brand);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', description);
  setMetaTag('property', 'og:url', canonicalUrl);
  setMetaTag('property', 'og:image', imageUrl);
  setMetaTag('property', 'og:locale', (settings.seoLocale || 'en_US').trim());

  setMetaTag('name', 'twitter:card', imageUrl ? 'summary_large_image' : 'summary');
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', description);
  setMetaTag('name', 'twitter:image', imageUrl);
  setMetaTag('name', 'twitter:site', twitterHandle);

  setJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CreativeWork',
        name: project.title,
        headline: project.subtitle || project.title,
        description: project.description,
        url: canonicalUrl || undefined,
        image: imageUrl || undefined,
        dateCreated: project.year || undefined,
        keywords: keywords || undefined,
        creator: {
          '@type': 'Person',
          name: settings.designerName || brand,
        },
        sourceOrganization: project.client
          ? { '@type': 'Organization', name: project.client }
          : undefined,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: brand || 'Portfolio',
            item: origin ? `${origin}/` : undefined,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: project.title,
            item: canonicalUrl || undefined,
          },
        ],
      },
    ],
  });
}

export function applyNoIndexSeo(pageTitle: string, settings?: SiteSettings): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  document.title = pageTitle;
  setMetaTag('name', 'robots', 'noindex, nofollow');
  setMetaTag('name', 'description', '');
  setMetaTag('name', 'keywords', '');
  setMetaTag('property', 'og:title', pageTitle);
  setMetaTag('property', 'og:description', '');
  setMetaTag('property', 'og:url', '');
  setJsonLd(null);
  applyFavicon(settings?.faviconUrl, origin, settings, '#F5B041');
}
