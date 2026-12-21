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

import { UserDto, UserRole } from '../../../core/models/user.model';
import { UserAdminService } from '../../../core/services/user-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { apiErrorMessage } from '../../../core/http/api-error';

interface UserFormModel {
  fullName: string;
  userName: string;
  password: string;
  role: UserRole;
  isActive: boolean;
}

const EMPTY_MODEL: UserFormModel = {
  fullName: '',
  userName: '',
  password: '',
  role: 'Admin',
  isActive: true,
};

const PAGE_SIZE = 8;
const USERNAME_PATTERN = /^[A-Za-z0-9._-]+$/;

/**
 * Admin user management backed by `/api/UserAdmin`.
 * Listing, search and trash view are server-paged. Creating a user requires
 * a username and password (minimum 8 characters); editing can optionally
 * reset the password in the same submission. Passwords are never read back.
 */
@Component({
  selector: 'app-admin-users',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './user-admin.html',
  styleUrl: './user-admin.css',
})
export class AdminUserComponent implements OnInit {
  private readonly userService = inject(UserAdminService);
  private readonly toast = inject(ToastService);

  protected readonly items = signal<readonly UserDto[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly currentPage = signal(1);
  protected readonly isLoading = signal(true);
  protected readonly isSubmitting = signal(false);
  protected readonly busyAction = signal<string | null>(null);
  protected readonly showDeleted = signal(false);
  protected readonly searchTerm = signal('');
  protected readonly showForm = signal(false);
  protected readonly editingId = signal<number | null>(null);

  protected readonly roles: readonly { value: UserRole; label: string }[] = [
    { value: 'Admin', label: 'مدیر کامل' },
    { value: 'Viewer', label: 'فقط مشاهده' },
  ];

  protected model: UserFormModel = { ...EMPTY_MODEL };

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / PAGE_SIZE)),
  );

  protected readonly rangeStart = computed(() =>
    this.totalCount() === 0 ? 0 : (this.currentPage() - 1) * PAGE_SIZE + 1,
  );

  protected readonly rangeEnd = computed(() =>
    Math.min(this.currentPage() * PAGE_SIZE, this.totalCount()),
  );

  ngOnInit(): void {
    this.load();
  }

  protected load(page = this.currentPage()): void {
    this.isLoading.set(true);
    this.currentPage.set(page);

    this.userService.getPaged(page, PAGE_SIZE, this.showDeleted(), this.searchTerm()).subscribe({
      next: (result) => {
        this.items.set(result.items);
        this.totalCount.set(result.totalCount);
        this.isLoading.set(false);

        // After deleting the last row of a page the server answers with an
        // empty page; fall back to the new last page instead of showing empty.
        const lastPage = Math.max(1, Math.ceil(result.totalCount / PAGE_SIZE));
        if (result.items.length === 0 && page > lastPage) {
          this.load(lastPage);
        }
      },
      error: (error: unknown) => {
        this.items.set([]);
        this.totalCount.set(0);
        this.isLoading.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected applySearch(): void {
    this.load(1);
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.load(1);
  }

  protected toggleDeleted(): void {
    this.showDeleted.update((value) => !value);
    this.reset();
    this.load(1);
  }

  protected startCreate(): void {
    this.editingId.set(null);
    this.model = { ...EMPTY_MODEL };
    this.showForm.set(true);
  }

  protected startEdit(user: UserDto): void {
    this.editingId.set(user.id);
    this.model = {
      fullName: user.fullName,
      userName: user.userName,
      password: '',
      role: user.role === 'Viewer' ? 'Viewer' : 'Admin',
      isActive: user.isActive,
    };
    this.showForm.set(true);
  }

  protected reset(): void {
    this.editingId.set(null);
    this.showForm.set(false);
    this.model = { ...EMPTY_MODEL };
  }

  protected save(): void {
    if (this.isSubmitting()) {
      return;
    }

    const fullName = this.model.fullName.trim();
    const userName = this.model.userName.trim();
    const password = this.model.password;
    const role: UserRole = this.model.role === 'Viewer' ? 'Viewer' : 'Admin';
    const id = this.editingId();

    if (!fullName) {
      this.toast.error('نام و نام خانوادگی را وارد کنید');
      return;
    }

    if (!id) {
      if (userName.length < 3 || !USERNAME_PATTERN.test(userName)) {
        this.toast.error('نام کاربری باید حداقل ۳ کاراکتر و شامل حروف انگلیسی، عدد، نقطه، خط تیره یا زیرخط باشد');
        return;
      }

      if (password.length < 8) {
        this.toast.error('رمز عبور باید حداقل ۸ کاراکتر باشد');
        return;
      }
    } else if (password && password.length < 8) {
      this.toast.error('رمز عبور جدید باید حداقل ۸ کاراکتر باشد');
      return;
    }

    this.isSubmitting.set(true);

    const request$: Observable<unknown> = id
      ? this.userService
          .update(id, { fullName, role, isActive: this.model.isActive })
          .pipe(switchMap((updated) => (password ? this.userService.changePassword(id, password) : of(updated))))
      : this.userService.create({
          fullName,
          userName,
          password,
          role,
          isActive: this.model.isActive,
        });

    request$.subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.toast.success(id ? 'کاربر با موفقیت ویرایش شد' : 'کاربر جدید با موفقیت ایجاد شد');
        this.reset();
        this.load(id ? this.currentPage() : 1);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected remove(user: UserDto): void {
    if (this.busyAction() !== null) {
      return;
    }

    if (!confirm(`آیا از حذف کاربر «${user.fullName}» (${user.userName}) اطمینان دارید؟`)) {
      return;
    }

    this.busyAction.set(`del-${user.id}`);

    this.userService.delete(user.id).subscribe({
      next: () => {
        this.busyAction.set(null);
        this.toast.success('کاربر به سطل بازیافت منتقل شد');
        this.load();
      },
      error: (error: unknown) => {
        this.busyAction.set(null);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected restore(user: UserDto): void {
    if (this.busyAction() !== null) {
      return;
    }

    this.busyAction.set(`restore-${user.id}`);

    this.userService.restore(user.id).subscribe({
      next: () => {
        this.busyAction.set(null);
        this.toast.success('کاربر با موفقیت بازیابی شد');
        this.load();
      },
      error: (error: unknown) => {
        this.busyAction.set(null);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected prevPage(): void {
    if (this.currentPage() > 1 && !this.isLoading()) {
      this.load(this.currentPage() - 1);
    }
  }

  protected nextPage(): void {
    if (this.currentPage() < this.totalPages() && !this.isLoading()) {
      this.load(this.currentPage() + 1);
    }
  }

  protected roleLabel(role: string): string {
    return this.roles.find((item) => item.value === role)?.label ?? role;
  }
}
