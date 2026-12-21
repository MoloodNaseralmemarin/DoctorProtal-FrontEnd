import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, of, switchMap } from 'rxjs';

import { GalleryAdminDto } from '../../../core/models/gallery-admin.model';
import { GalleryAdminService } from '../../../core/services/gallery-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { resolveMediaUrl } from '../../../core/http/media-url';
import { environment } from '../../../../environments/environment';

interface GalleryFormModel {
  title: string;
  isActive: boolean;
}

const EMPTY_MODEL: GalleryFormModel = { title: '', isActive: true };
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const PAGE_SIZE = 6;

/**
 * Create, edit, re-order by recency and soft-delete gallery images shown in
 * the public gallery. Uploads go through multipart endpoints; the list can be
 * switched to the deleted (trash) view where records can be restored.
 */
@Component({
  selector: 'app-admin-gallery',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './gallery-admin.html',
  styleUrl: './gallery-admin.css',
})
export class AdminGalleryComponent implements OnInit {
  private readonly galleryService = inject(GalleryAdminService);
  private readonly toast = inject(ToastService);

  protected readonly items = signal<readonly GalleryAdminDto[]>([]);
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly deletingId = signal<number | null>(null);
  protected readonly restoringId = signal<number | null>(null);
  protected readonly searchTerm = signal('');
  protected readonly showDeleted = signal(false);
  protected readonly currentPage = signal(1);
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly photoPreview = signal<string | null>(null);
  protected readonly existingImageUrl = signal<string | null>(null);

  protected model: GalleryFormModel = { ...EMPTY_MODEL };

  protected readonly filteredItems = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();

    if (!term) {
      return this.items();
    }

    return this.items().filter((item) => (item.title ?? '').toLowerCase().includes(term));
  });

  protected readonly paginatedItems = computed(() => {
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return this.filteredItems().slice(start, start + PAGE_SIZE);
  });

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.filteredItems().length / PAGE_SIZE)),
  );

  protected readonly rangeStart = computed(() =>
    this.filteredItems().length === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1,
  );

  protected readonly rangeEnd = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.filteredItems().length),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);

    this.galleryService.getPaged(1, 100, this.showDeleted()).subscribe({
      next: (result) => {
        this.items.set(result.items);
        this.isLoading.set(false);
        this.currentPage.update((page) =>
          Math.min(Math.max(1, page), Math.max(1, Math.ceil(this.filteredItems().length / PAGE_SIZE))),
        );
      },
      error: (error: unknown) => {
        this.isLoading.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected search(): void {
    this.currentPage.set(1);
  }

  protected toggleDeleted(): void {
    this.showDeleted.update((value) => !value);
    this.currentPage.set(1);
    this.reset();
    this.load();
  }

  protected startCreate(): void {
    this.editingId.set(null);
    this.model = { ...EMPTY_MODEL };
    this.selectedFile.set(null);
    this.photoPreview.set(null);
    this.existingImageUrl.set(null);
    this.showForm.set(true);
  }

  protected edit(item: GalleryAdminDto): void {
    this.editingId.set(item.id);
    this.model = {
      title: item.title,
      isActive: item.isActive ?? true,
    };
    this.selectedFile.set(null);
    this.photoPreview.set(null);
    this.existingImageUrl.set(this.previewUrl(item) || null);
    this.showForm.set(true);
  }

  protected onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      this.toast.error('حجم تصویر نباید بیشتر از ۵ مگابایت باشد');
      input.value = '';
      return;
    }

    this.selectedFile.set(file);

    const reader = new FileReader();
    reader.onload = () =>
      this.photoPreview.set(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  }

  protected clearSelection(input?: HTMLInputElement): void {
    this.selectedFile.set(null);
    this.photoPreview.set(null);

    if (input) {
      input.value = '';
    }
  }

  protected save(): void {
    if (this.isSubmitting()) {
      return;
    }

    const title = this.model.title.trim();

    if (!title) {
      this.toast.error('عنوان تصویر را وارد کنید');
      return;
    }

    const id = this.editingId();

    if (!id && !this.selectedFile()) {
      this.toast.error('لطفاً یک تصویر انتخاب کنید');
      return;
    }

    const existing = id ? this.items().find((item) => item.id === id) : undefined;

    if (id && !existing) {
      this.toast.error('تصویر مورد نظر یافت نشد');
      return;
    }

    this.isSubmitting.set(true);

    const request$: Observable<unknown> = id
      ? this.galleryService
          .update(id, {
            title,
            imageUrl: existing!.imageUrl,
            isActive: this.model.isActive,
          })
          .pipe(
            switchMap((updated) => {
              const file = this.selectedFile();
              return file ? this.galleryService.replaceImage(id, file) : of(updated);
            }),
          )
      : this.galleryService.upload(title, this.model.isActive, this.selectedFile()!);

    request$.subscribe({
      next: () => {
        this.toast.success(id ? 'تصویر با موفقیت ویرایش شد' : 'تصویر جدید به گالری اضافه شد');
        this.reset();
        this.load();
        this.isSubmitting.set(false);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected remove(item: GalleryAdminDto): void {
    if (this.deletingId() !== null) {
      return;
    }

    if (!confirm(`آیا از حذف تصویر «${item.title}» اطمینان دارید؟`)) {
      return;
    }

    this.deletingId.set(item.id);

    this.galleryService.delete(item.id).subscribe({
      next: () => {
        this.deletingId.set(null);
        this.toast.success('تصویر به سطل بازیافت منتقل شد');
        this.load();
      },
      error: (error: unknown) => {
        this.deletingId.set(null);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected restore(item: GalleryAdminDto): void {
    if (this.restoringId() !== null) {
      return;
    }

    this.restoringId.set(item.id);

    this.galleryService.restore(item.id).subscribe({
      next: () => {
        this.restoringId.set(null);
        this.toast.success('تصویر با موفقیت بازیابی شد');
        this.load();
      },
      error: (error: unknown) => {
        this.restoringId.set(null);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected reset(): void {
    this.editingId.set(null);
    this.showForm.set(false);
    this.model = { ...EMPTY_MODEL };
    this.selectedFile.set(null);
    this.photoPreview.set(null);
    this.existingImageUrl.set(null);
  }

  protected prevPage(): void {
    if (this.currentPage() > 1) {
      this.currentPage.update((page) => page - 1);
    }
  }

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages()) {
      this.currentPage.update((page) => page + 1);
    }
  }

  /** Absolute/root-relative gallery URL, with legacy bare names mapped to the assets folder. */
  protected previewUrl(item: GalleryAdminDto): string {
    return resolveMediaUrl(item.fullImageUrl || item.imageUrl, environment.galleryImagePath);
  }
}
