import { resolveMediaUrl } from './media-url';

describe('resolveMediaUrl', () => {
  const legacyFolder = '/assets/images/galleryImages/';

  it('returns an empty string for missing values', () => {
    expect(resolveMediaUrl(null, legacyFolder)).toBe('');
    expect(resolveMediaUrl('   ', legacyFolder)).toBe('');
    expect(resolveMediaUrl(undefined)).toBe('');
  });

  it('keeps absolute URLs from the API as-is', () => {
    expect(resolveMediaUrl('https://www.dr-haghparast.ir/images/galleryImages/a.webp', legacyFolder)).toBe(
      'https://www.dr-haghparast.ir/images/galleryImages/a.webp',
    );
    expect(resolveMediaUrl('https://www.dr-haghparast.ir/assets/images/siteBanner/b.png', '/assets/images/sitebanner/')).toBe(
      'https://www.dr-haghparast.ir/assets/images/siteBanner/b.png',
    );
  });

  it('keeps root-relative paths as-is', () => {
    expect(resolveMediaUrl('/images/galleryImages/a.jpg', legacyFolder)).toBe('/images/galleryImages/a.jpg');
    expect(resolveMediaUrl('/assets/images/doctorProfile/888888.jpg', '/assets/images/doctorProfile/')).toBe(
      '/assets/images/doctorProfile/888888.jpg',
    );
  });

  it('prefixes bare legacy file names with the legacy assets folder', () => {
    expect(resolveMediaUrl('01.jpg', legacyFolder)).toBe('/assets/images/galleryImages/01.jpg');
    expect(resolveMediaUrl('888888.jpg', '/assets/images/doctorProfile/')).toBe(
      '/assets/images/doctorProfile/888888.jpg',
    );
  });

  it('maps legacy bare gallery URLs on the site root to the assets folder', () => {
    expect(resolveMediaUrl('https://www.dr-haghparast.ir/01.jpg', legacyFolder)).toBe(
      '/assets/images/galleryImages/01.jpg',
    );
    expect(resolveMediaUrl('http://dr-haghparast.ir/06.jpg', legacyFolder)).toBe(
      '/assets/images/galleryImages/06.jpg',
    );
  });

  it('does not rewrite single-segment URLs on other hosts', () => {
    expect(resolveMediaUrl('https://cdn.example.com/01.jpg', legacyFolder)).toBe('https://cdn.example.com/01.jpg');
  });

  it('allows data/blob previews and rejects script schemes', () => {
    expect(resolveMediaUrl('data:image/png;base64,AAAA', legacyFolder)).toBe('data:image/png;base64,AAAA');
    expect(resolveMediaUrl('blob:https://example.com/1', legacyFolder)).toBe('blob:https://example.com/1');
    expect(resolveMediaUrl('javascript:alert(1)', legacyFolder)).toBe('');
  });
});
