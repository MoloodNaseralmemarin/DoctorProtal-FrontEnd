import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';

import { environment } from '../../../environments/environment';

export interface SeoPage {
  /** Page title without the brand suffix. Omit to keep the current title. */
  title?: string | null;
  /** Meta description; HTML tags are stripped and long text is truncated. */
  description?: string | null;
  /** Public path used for the canonical URL, e.g. `/blog/12`. */
  path?: string | null;
  /** Defaults to `index, follow`. Admin and login pages pass `noindex, nofollow`. */
  robots?: string | null;
  type?: 'website' | 'article';
}

const BRAND_NAME = 'دکتر رکسانا حق پرست';
const DEFAULT_DESCRIPTION =
  'وب سایت رسمی دکتر رکسانا حق پرست، جراح و متخصص چشم و فوق تخصص بیماری‌های شبکیه، معرفی خدمات، مقالات آموزشی و اطلاعات تماس.';
const MAX_DESCRIPTION_LENGTH = 160;

/** Appends the doctor's name once so shared pages keep a consistent title. */
export function buildDocumentTitle(title: string | null | undefined): string | null {
  const value = (title ?? '').replace(/\s+/g, ' ').trim();

  if (!value) {
    return null;
  }

  return value.includes(BRAND_NAME) ? value : `${value} | ${BRAND_NAME}`;
}

/** Flattens rich text/HTML into a clean description suitable for meta tags. */
export function buildMetaDescription(value: string | null | undefined): string {
  const text = (value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!text) {
    return DEFAULT_DESCRIPTION;
  }

  return text.length > MAX_DESCRIPTION_LENGTH
    ? `${text.slice(0, MAX_DESCRIPTION_LENGTH - 1).trimEnd()}…`
    : text;
}

function normalizePath(path: string | null | undefined): string {
  const raw = (path ?? '/').split(/[?#]/)[0].trim();

  if (!raw || raw === '/') {
    return '/';
  }

  const withLeadingSlash = raw.startsWith('/') ? raw : `/${raw}`;
  return withLeadingSlash.replace(/\/{2,}/g, '/');
}

/**
 * Keeps per-route SEO tags in sync for the client-rendered SPA: title, meta
 * description/robots, Open Graph/Twitter tags and the canonical link. Works
 * against the injected document, so it is safe under SSR builds and tests.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly document = inject(DOCUMENT);

  setPage(page: SeoPage): void {
    const fullTitle = buildDocumentTitle(page.title);
    const description = buildMetaDescription(page.description);
    const path = normalizePath(page.path);
    const url = `${environment.siteUrl.replace(/\/+$/, '')}${path}`;
    const type = page.type ?? 'website';
    const robots = page.robots ?? 'index, follow';

    if (fullTitle) {
      this.document.title = fullTitle;
    }

    this.setMeta('name', 'description', description);
    this.setMeta('name', 'robots', robots);
    this.setMeta('property', 'og:title', fullTitle ?? this.document.title);
    this.setMeta('property', 'og:description', description);
    this.setMeta('property', 'og:url', url);
    this.setMeta('property', 'og:type', type);
    this.setMeta('name', 'twitter:card', 'summary_large_image');
    this.setMeta('name', 'twitter:title', fullTitle ?? this.document.title);
    this.setMeta('name', 'twitter:description', description);
    this.setCanonical(url);
  }

  private setMeta(attribute: 'name' | 'property', key: string, content: string): void {
    const head = this.document.head;

    if (!head) {
      return;
    }

    let tag = head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);

    if (!tag) {
      tag = this.document.createElement('meta');
      tag.setAttribute(attribute, key);
      head.appendChild(tag);
    }

    tag.setAttribute('content', content);
  }

  private setCanonical(url: string): void {
    const head = this.document.head;

    if (!head) {
      return;
    }

    let link = head.querySelector<HTMLLinkElement>('link[rel="canonical"]');

    if (!link) {
      link = this.document.createElement('link');
      link.setAttribute('rel', 'canonical');
      head.appendChild(link);
    }

    link.setAttribute('href', url);
  }
}
