import { ChangeDetectionStrategy, Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { Blog } from '../../../core/models/blog.model';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { BlogService } from '../../../core/services/blog.service';
import { CommonModule } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RichTextPipe } from '../../../shared/pipes/rich-text.pipe';
import { SeoService } from '../../../core/seo/seo.service';
import {
  estimateReadingTimeMinutes,
  formatPersianDate,
} from '../../../core/utils/content-display';

type ArticleState = 'loading' | 'ready' | 'error' | 'notfound';

@Component({
  selector: 'app-blog-detail-component',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule, RichTextPipe],
  templateUrl: './blog-detail.html',
  styleUrl: './blog-detail.css',
})
export class BlogDetailComponent implements OnInit {

  readonly blog = signal<Blog | null>(null);
  readonly status = signal<ArticleState>('loading');

  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(BlogService);
  private readonly seo = inject(SeoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly formatDate = formatPersianDate;
  protected readonly readingTime = estimateReadingTimeMinutes;

  ngOnInit() {
    this.load();
  }

  load(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!Number.isFinite(id) || id <= 0) {
      this.status.set('notfound');
      return;
    }

    this.status.set('loading');

    this.service
      .getPublicById(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (blog) => {
          if (!blog) {
            this.status.set('notfound');
            return;
          }

          this.blog.set(blog);
          this.status.set('ready');
          this.seo.setPage({
            title: blog.title,
            description: blog.description || 'مقاله آموزشی چشم‌پزشکی از دکتر رکسانا حق پرست.',
            path: `/blog/${blog.id}`,
            type: 'article',
          });
        },
        error: () => {
          this.blog.set(null);
          this.status.set('error');
        },
      });
  }
}
