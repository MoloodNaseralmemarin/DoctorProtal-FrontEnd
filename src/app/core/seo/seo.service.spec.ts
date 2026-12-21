import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';

import {
  SeoService,
  buildDocumentTitle,
  buildMetaDescription,
} from './seo.service';

interface FakeElement {
  attrs: Record<string, string>;
  setAttribute(name: string, value: string): void;
  getAttribute(name: string): string | null;
}

function createFakeDocument() {
  const metas = new Map<string, FakeElement>();
  const links = new Map<string, FakeElement>();

  const createElement = (_tag: string): FakeElement => {
    const attrs: Record<string, string> = {};
    return {
      attrs,
      setAttribute(name, value) {
        attrs[name] = String(value);
      },
      getAttribute(name) {
        return attrs[name] ?? null;
      },
    };
  };

  const head = {
    querySelector(selector: string): FakeElement | null {
      const metaMatch = /^meta\[(name|property)="([^"]+)"\]$/.exec(selector);
      if (metaMatch) {
        return metas.get(`${metaMatch[1]}=${metaMatch[2]}`) ?? null;
      }
      if (selector === 'link[rel="canonical"]') {
        return links.get('canonical') ?? null;
      }
      return null;
    },
    appendChild(element: FakeElement): FakeElement {
      if (element.attrs['rel'] === 'canonical') {
        links.set('canonical', element);
      } else if (element.attrs['name']) {
        metas.set(`name=${element.attrs['name']}`, element);
      } else if (element.attrs['property']) {
        metas.set(`property=${element.attrs['property']}`, element);
      }
      return element;
    },
  };

  const doc = {
    title: '',
    head,
    createElement,
  };

  return { doc: doc as unknown as Document, metas, links };
}

describe('SEO helpers', () => {
  it('appends the doctor brand to titles only once', () => {
    expect(buildDocumentTitle('مدیریت وبلاگ')).toBe('مدیریت وبلاگ | دکتر رکسانا حق پرست');
    expect(buildDocumentTitle('دکتر رکسانا حق پرست | جراح چشم')).toBe(
      'دکتر رکسانا حق پرست | جراح چشم',
    );
    expect(buildDocumentTitle('   ')).toBeNull();
  });

  it('cleans, truncates and falls back for meta descriptions', () => {
    expect(buildMetaDescription('<p>سلام&nbsp;دنیا</p>')).toBe('سلام&nbsp;دنیا');
    expect(buildMetaDescription('')).toContain('دکتر رکسانا حق پرست');
    expect(buildMetaDescription('a'.repeat(300)).length).toBe(160);
  });
});

describe('SeoService', () => {
  let seo: SeoService;
  let fake: ReturnType<typeof createFakeDocument>;

  beforeEach(() => {
    fake = createFakeDocument();
    TestBed.configureTestingModule({
      providers: [
        SeoService,
        { provide: DOCUMENT, useValue: fake.doc },
      ],
    });
    seo = TestBed.inject(SeoService);
  });

  it('sets the document title, description, Open Graph tags and canonical URL', () => {
    seo.setPage({
      title: 'تماس با ما',
      description: 'راه‌های ارتباط با مطب',
      path: '/contact?ref=home#top',
    });

    expect(fake.doc.title).toBe('تماس با ما | دکتر رکسانا حق پرست');
    expect(fake.metas.get('name=description')?.attrs['content']).toBe('راه‌های ارتباط با مطب');
    expect(fake.metas.get('name=robots')?.attrs['content']).toBe('index, follow');
    expect(fake.metas.get('property=og:title')?.attrs['content']).toBe(
      'تماس با ما | دکتر رکسانا حق پرست',
    );
    expect(fake.metas.get('property=og:url')?.attrs['content']).toBe(
      'http://localhost:4200/contact',
    );
    expect(fake.metas.get('property=og:type')?.attrs['content']).toBe('website');
    expect(fake.links.get('canonical')?.attrs['href']).toBe('http://localhost:4200/contact');
  });

  it('marks article pages as articles and can noindex admin pages', () => {
    seo.setPage({ title: 'مقاله', path: '/blog/5', type: 'article' });
    expect(fake.doc.title).toBe('مقاله | دکتر رکسانا حق پرست');
    expect(fake.metas.get('property=og:type')?.attrs['content']).toBe('article');

    seo.setPage({
      title: 'ورود به پنل مدیریت',
      path: '/login',
      robots: 'noindex, nofollow',
    });
    expect(fake.metas.get('name=robots')?.attrs['content']).toBe('noindex, nofollow');
    expect(fake.links.get('canonical')?.attrs['href']).toBe('http://localhost:4200/login');
  });

  it('updates existing tags instead of duplicating them on later navigations', () => {
    seo.setPage({ title: 'اول', path: '/one' });
    const metaCount = fake.metas.size;

    seo.setPage({ title: 'دوم', path: '/two' });

    expect(fake.metas.size).toBe(metaCount);
    expect(fake.links.size).toBe(1);
    expect(fake.links.get('canonical')?.attrs['href']).toBe('http://localhost:4200/two');
  });
});
