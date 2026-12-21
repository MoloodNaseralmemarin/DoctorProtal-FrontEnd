import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

import { SeoService } from './seo.service';

/** Applies the route title and its `data` SEO fields after every navigation. */
@Injectable({ providedIn: 'root' })
export class SeoTitleStrategy extends TitleStrategy {
  private readonly seo = inject(SeoService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const data = collectRouteData(snapshot.root);
    const title = this.buildTitle(snapshot);
    const description = typeof data['description'] === 'string' ? data['description'] : null;
    const robots = typeof data['robots'] === 'string' ? data['robots'] : null;

    this.seo.setPage({
      title,
      description,
      robots,
      path: snapshot.url,
      type: data['type'] === 'article' ? 'article' : 'website',
    });
  }
}

function collectRouteData(root: ActivatedRouteSnapshot): Record<string, unknown> {
  const merged: Record<string, unknown> = {};
  let route: ActivatedRouteSnapshot | null = root;

  while (route) {
    Object.assign(merged, route.data);
    route = route.firstChild ?? route.children[0] ?? null;
  }

  return merged;
}
