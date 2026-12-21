import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, TitleStrategy, provideRouter } from '@angular/router';

import { SeoTitleStrategy } from './seo-title.strategy';

@Component({ template: '' })
class DummyPageComponent {}

describe('SeoTitleStrategy', () => {
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: 'blog/:id',
            title: 'مقاله آموزشی',
            data: { description: 'توضیح مقاله آزمایشی', type: 'article' },
            component: DummyPageComponent,
          },
          {
            path: 'admin',
            data: { robots: 'noindex, nofollow' },
            children: [{ path: 'users', title: 'کاربران', component: DummyPageComponent }],
          },
        ]),
        { provide: TitleStrategy, useClass: SeoTitleStrategy },
      ],
    });
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    document.head
      .querySelectorAll(
        'link[rel="canonical"], meta[name="description"], meta[name="robots"], meta[name^="twitter:"], meta[property^="og:"]',
      )
      .forEach((element) => element.remove());
  });

  it('applies the route title and article metadata', async () => {
    await router.navigateByUrl('/blog/5?ref=home');

    expect(document.title).toBe('مقاله آموزشی | دکتر رکسانا حق پرست');
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'توضیح مقاله آزمایشی',
    );
    expect(document.querySelector('meta[property="og:type"]')?.getAttribute('content')).toBe(
      'article',
    );
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'http://localhost:4200/blog/5',
    );
  });

  it('inherits noindex robots data from parent admin routes', async () => {
    await router.navigateByUrl('/admin/users');

    expect(document.title).toBe('کاربران | دکتر رکسانا حق پرست');
    expect(document.querySelector('meta[name="robots"]')?.getAttribute('content')).toBe(
      'noindex, nofollow',
    );
    expect(document.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(
      'http://localhost:4200/admin/users',
    );
  });
});
