/**
 * Resolves a media value returned by the API into an `<img src>`.
 *
 * The API may return:
 *  - an absolute URL (uploads resolved by `MediaUrlResolver`, legacy rows),
 *  - a root-relative path such as `/images/galleryImages/01.jpg`,
 *  - a bare file name from older data (for example `01.jpg`, `888888.jpg`).
 *
 * Absolute and root-relative values are used as-is. Bare file names are
 * resolved against the legacy frontend assets folder. Legacy rows whose image
 * was stored as an absolute URL pointing at the site root with a single path
 * segment (old gallery rows such as `https://www.dr-haghparast.ir/01.jpg`,
 * while the files live under `/assets/images/galleryImages/`) are mapped to
 * that same folder so those images keep rendering.
 *
 * The mapping is deterministic (no `window` access) so SSR and browser
 * renders produce the same `src` and hydration stays clean.
 */
const LEGACY_ROOT_HOSTS = ['dr-haghparast.ir', 'www.dr-haghparast.ir'];

export function resolveMediaUrl(value: string | null | undefined, legacyFolder = ''): string {
  const url = (value ?? '').trim();
  if (!url) {
    return '';
  }

  if (url.startsWith('/')) {
    return url;
  }

  if (/^(?:data|blob):/i.test(url)) {
    return url;
  }

  if (/^https?:\/\//i.test(url)) {
    if (legacyFolder) {
      try {
        const parsed = new URL(url);
        const isLegacyHost = LEGACY_ROOT_HOSTS.includes(parsed.hostname.toLowerCase());
        if (isLegacyHost && /^\/[^/]+$/.test(parsed.pathname)) {
          return `${legacyFolder}${parsed.pathname.slice(1)}`;
        }
      } catch {
        // Not a parseable URL: fall through and use the value as-is.
      }
    }

    return url;
  }

  // Any other scheme (javascript:, data-less script URLs, ...) never belongs in src.
  if (/^[a-z][a-z0-9+.-]*:/i.test(url)) {
    return '';
  }

  return legacyFolder ? `${legacyFolder}${url.replace(/^\.?\//, '')}` : url;
}
