import type { Project, SiteSettings } from '../types/portfolio';

const JSON_LD_SCRIPT_ID = 'dynamic-seo-jsonld';

function isSafeUrl(url?: string): boolean {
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

function resolveAbsoluteUrl(url?: string, baseOrigin?: string): string {
  if (!url || !isSafeUrl(url)) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) {
    const origin = baseOrigin || (typeof window !== 'undefined' ? window.location.origin : '');
    return origin ? `${origin.replace(/\/+$/, '')}${trimmed}` : trimmed;
  }
  return trimmed;
}

export function resolveSiteOrigin(settings?: SiteSettings): string {
  const rawCanonical = (settings?.canonicalUrl || '').trim().replace(/\/+$/, '');
  if (rawCanonical && isSafeUrl(rawCanonical) && !rawCanonical.startsWith('/')) {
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
  el.setAttribute('content', content);
}

function setLinkTag(rel: string, href: string): void {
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
  el.setAttribute('href', href);
}

function setJsonLd(schema: Record<string, unknown> | null): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
  if (!schema) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(schema);
}

function normalizeTwitterHandle(handle?: string): string {
  const trimmed = (handle || '').trim();
  if (!trimmed) return '';
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

export function applyFavicon(faviconUrl?: string, origin?: string): void {
  if (typeof document === 'undefined') return;
  const target =
    faviconUrl && isSafeUrl(faviconUrl)
      ? resolveAbsoluteUrl(faviconUrl, origin)
      : '/favicon.svg';
  if (!target) return;
  const isSvg = target.toLowerCase().endsWith('.svg');
  let iconEl = document.head.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!iconEl) {
    iconEl = document.createElement('link');
    iconEl.setAttribute('rel', 'icon');
    document.head.appendChild(iconEl);
  }
  if (isSvg) {
    iconEl.setAttribute('type', 'image/svg+xml');
  } else {
    iconEl.removeAttribute('type');
  }
  iconEl.setAttribute('href', target);
  setLinkTag('apple-touch-icon', target);
}

export function applySiteSeo(settings: SiteSettings): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  const path = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonicalUrl = origin ? `${origin}${path === '/' ? '/' : path}` : '';
  const title = settings.seoTitle || settings.studioName || settings.designerName;
  const description = settings.seoDescription || '';
  const imageUrl = resolveAbsoluteUrl(settings.ogImageUrl, origin);
  const twitterHandle = normalizeTwitterHandle(settings.twitterHandle);
  const robots = settings.allowIndexing === false ? 'noindex, nofollow' : 'index, follow';

  document.title = title;
  setMetaTag('name', 'description', description);
  setMetaTag('name', 'keywords', (settings.seoKeywords || '').trim());
  setMetaTag('name', 'author', settings.designerName || settings.studioName || '');
  setMetaTag('name', 'robots', robots);
  setMetaTag('name', 'theme-color', '#F5F3EE');

  setLinkTag('canonical', canonicalUrl);
  applyFavicon(settings.faviconUrl, origin);

  // OpenGraph
  setMetaTag('property', 'og:type', 'website');
  setMetaTag('property', 'og:site_name', settings.studioName || settings.designerName || '');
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
        name: settings.studioName || settings.designerName || title,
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
        jobTitle: settings.footerNote || 'Graphic Designer & Art Director',
      },
    ],
  });
}

export function applyProjectSeo(
  project: Project,
  settings: SiteSettings,
  categoryNames: string[] = []
): void {
  if (typeof document === 'undefined') return;
  const origin = resolveSiteOrigin(settings);
  const canonicalUrl = origin ? `${origin}/work/${encodeURIComponent(project.slug)}` : '';
  const brand = settings.studioName || settings.designerName || '';
  const title = brand ? `${project.title} — ${brand}` : project.title;
  const rawDesc = (project.subtitle || project.description || settings.seoDescription || '').trim();
  const description = rawDesc.length > 160 ? `${rawDesc.slice(0, 157).trimEnd()}...` : rawDesc;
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
  setMetaTag('name', 'theme-color', '#F5F3EE');

  setLinkTag('canonical', canonicalUrl);
  applyFavicon(settings.faviconUrl, origin);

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
  if (settings?.faviconUrl) {
    applyFavicon(settings.faviconUrl, origin);
  }
}
