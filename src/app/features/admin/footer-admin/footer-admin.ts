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
import { Observable } from 'rxjs';

import {
  FooterAdminDto,
  FooterLinkItem,
  UpdateFooterDto,
  UpsertFooterLinkDto,
} from '../../../core/models/footer.model';
import { FooterAdminService } from '../../../core/services/footer-admin.service';
import { ToastService } from '../../../core/services/toast.service';
import { apiErrorMessage } from '../../../core/http/api-error';
import { resolveMediaUrl } from '../../../core/http/media-url';

type FooterTab = 'main' | 'address' | 'services' | 'socials' | 'links';

interface TabItem {
  id: FooterTab;
  label: string;
  icon: string;
}

const EMPTY_FOOTER_MODEL: UpdateFooterDto = {
  addressTitle: '',
  landline: '',
  mobile: '',
  copyright: '',
  email: '',
  description: '',
  isPublished: true,
};

const EMPTY_LINK: UpsertFooterLinkDto = {
  title: '',
  url: '',
  group: 1,
  sortOrder: 0,
  isActive: true,
};

export const FOOTER_LINK_GROUPS: readonly { value: number; label: string }[] = [
  { value: 1, label: 'لینک‌های ناوبری' },
  { value: 2, label: 'لینک‌های مفید' },
  { value: 3, label: 'خدمات' },
];

export function footerLinkGroupLabel(group: number): string {
  return FOOTER_LINK_GROUPS.find((item) => item.value === group)?.label ?? 'لینک‌های ناوبری';
}

/**
 * Admin editor for the single footer aggregate (`/api/FooterAdmin`).
 * Main fields and the logo live in the first tab; address lines, service
 * titles, social links and URL links each have their own tab with add/edit,
 * soft delete and restore. Child endpoints return the refreshed footer, so
 * every mutation updates the signal from that single response.
 */
@Component({
  selector: 'app-admin-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './footer-admin.html',
  styleUrl: './footer-admin.css',
})
export class AdminFooterComponent implements OnInit {
  private readonly footerService = inject(FooterAdminService);
  private readonly toast = inject(ToastService);

  protected readonly footer = signal<FooterAdminDto | null>(null);
  protected readonly isLoading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly isSaving = signal(false);
  protected readonly isUploadingLogo = signal(false);
  protected readonly busyKey = signal<string | null>(null);
  protected readonly activeTab = signal<FooterTab>('main');
  protected readonly selectedLogoName = signal<string | null>(null);
  protected readonly logoPreview = signal<string | null>(null);

  protected readonly tabs: readonly TabItem[] = [
    { id: 'main', label: 'اطلاعات اصلی', icon: 'fas fa-circle-info' },
    { id: 'address', label: 'خطوط آدرس', icon: 'fas fa-map-pin' },
    { id: 'services', label: 'خدمات', icon: 'fas fa-stethoscope' },
    { id: 'socials', label: 'شبکه‌های اجتماعی', icon: 'fas fa-share-nodes' },
    { id: 'links', label: 'لینک‌ها', icon: 'fas fa-link' },
  ];

  protected readonly linkGroups = FOOTER_LINK_GROUPS;

  // Main form
  protected model: UpdateFooterDto = { ...EMPTY_FOOTER_MODEL };

  // Address lines
  protected newLineText = '';
  protected readonly editingLineId = signal<number | null>(null);
  protected editingLineText = '';

  // Service titles
  protected newServiceTitle = '';
  protected readonly editingServiceId = signal<number | null>(null);
  protected editingServiceTitle = '';

  // Socials
  protected newSocialIcon = '';
  protected newSocialLink = '';
  protected readonly editingSocialId = signal<number | null>(null);
  protected editSocialIcon = '';
  protected editSocialLink = '';

  // Links
  protected newLink: UpsertFooterLinkDto = { ...EMPTY_LINK };
  protected readonly editingLinkId = signal<number | null>(null);
  protected editLink: UpsertFooterLinkDto = { ...EMPTY_LINK };

  protected readonly activeLines = computed(() =>
    (this.footer()?.addressLines ?? []).filter((item) => !item.isDeleted),
  );
  protected readonly deletedLines = computed(() =>
    (this.footer()?.addressLines ?? []).filter((item) => item.isDeleted),
  );
  protected readonly activeServices = computed(() =>
    (this.footer()?.services ?? []).filter((item) => !item.isDeleted),
  );
  protected readonly deletedServices = computed(() =>
    (this.footer()?.services ?? []).filter((item) => item.isDeleted),
  );
  protected readonly activeSocials = computed(() =>
    (this.footer()?.socials ?? []).filter((item) => !item.isDeleted),
  );
  protected readonly deletedSocials = computed(() =>
    (this.footer()?.socials ?? []).filter((item) => item.isDeleted),
  );
  protected readonly activeLinks = computed(() =>
    [...(this.footer()?.links ?? [])]
      .filter((item) => !item.isDeleted)
      .sort((a, b) => a.group - b.group || a.sortOrder - b.sortOrder || a.id - b.id),
  );
  protected readonly deletedLinks = computed(() =>
    (this.footer()?.links ?? []).filter((item) => item.isDeleted),
  );

  protected readonly logoUrl = computed(() => {
    const preview = this.logoPreview();
    if (preview) {
      return preview;
    }

    return resolveMediaUrl(this.footer()?.logoUrl, '/assets/images/footerLogo/');
  });

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    this.isLoading.set(true);
    this.loadError.set(null);

    this.footerService.getFooter().subscribe({
      next: (footer) => {
        this.applyFooter(footer, true);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.footer.set(null);
        this.isLoading.set(false);

        // A 404 simply means no footer row exists yet; the screen then offers
        // to create it instead of showing an error banner.
        if (this.statusOf(error) !== 404) {
          this.loadError.set(apiErrorMessage(error));
        }
      },
    });
  }

  protected selectTab(tab: FooterTab): void {
    this.activeTab.set(tab);
  }

  protected fillMainFromFooter(): void {
    if (this.footer()) {
      this.syncModelFromFooter(this.footer()!);
    }
  }

  protected saveMain(): void {
    if (this.isSaving()) {
      return;
    }

    const title = (this.model.addressTitle ?? '').trim();
    if (!title) {
      this.toast.error('عنوان آدرس را وارد کنید');
      return;
    }

    const payload: UpdateFooterDto = {
      addressTitle: title,
      landline: this.clean(this.model.landline),
      mobile: this.clean(this.model.mobile),
      copyright: this.clean(this.model.copyright),
      email: this.clean(this.model.email),
      description: this.clean(this.model.description),
      isPublished: !!this.model.isPublished,
    };

    this.isSaving.set(true);

    const existing = this.footer();
    const request$: Observable<FooterAdminDto> = existing
      ? this.footerService.update(payload)
      : this.footerService.create(payload);

    request$.subscribe({
      next: (footer) => {
        this.applyFooter(footer, true);
        this.isSaving.set(false);
        this.toast.success(existing ? 'اطلاعات فوتر با موفقیت ذخیره شد' : 'فوتر با موفقیت ایجاد شد');
      },
      error: (error: unknown) => {
        this.isSaving.set(false);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  protected onLogoSelected(event: Event, input: HTMLInputElement): void {
    const file = input.files?.[0];
    if (!file || this.isUploadingLogo()) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      this.toast.error('فقط فایل تصویری مجاز است');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.toast.error('حجم تصویر نباید بیشتر از ۵ مگابایت باشد');
      input.value = '';
      return;
    }

    if (this.logoPreview()) {
      URL.revokeObjectURL(this.logoPreview()!);
    }

    const objectUrl = URL.createObjectURL(file);
    this.logoPreview.set(objectUrl);
    this.selectedLogoName.set(file.name);
    this.isUploadingLogo.set(true);

    this.footerService.uploadLogo(file).subscribe({
      next: (footer) => {
        this.isUploadingLogo.set(false);
        input.value = '';
        this.releaseLogoPreview();
        this.footer.set(footer);
        this.toast.success('لوگوی فوتر با موفقیت به‌روزرسانی شد');
      },
      error: (error: unknown) => {
        this.isUploadingLogo.set(false);
        input.value = '';
        this.selectedLogoName.set(null);
        this.releaseLogoPreview();
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  // ---------- Address lines ----------

  protected addLine(): void {
    const text = this.newLineText.trim();
    if (!text) {
      this.toast.error('متن خط آدرس را وارد کنید');
      return;
    }

    this.run('line-add', this.footerService.addAddressLine(text), () => {
      this.newLineText = '';
      this.toast.success('خط آدرس اضافه شد');
    });
  }

  protected startEditLine(id: number, text: string): void {
    this.editingLineId.set(id);
    this.editingLineText = text;
  }

  protected cancelEditLine(): void {
    this.editingLineId.set(null);
    this.editingLineText = '';
  }

  protected saveLine(id: number): void {
    const text = this.editingLineText.trim();
    if (!text) {
      this.toast.error('متن خط آدرس را وارد کنید');
      return;
    }

    this.run(`line-edit-${id}`, this.footerService.updateAddressLine(id, text), () => {
      this.cancelEditLine();
      this.toast.success('خط آدرس ویرایش شد');
    });
  }

  protected removeLine(id: number, text: string): void {
    if (!confirm(`آیا از حذف خط آدرس «${text}» اطمینان دارید؟`)) {
      return;
    }

    this.run(`line-del-${id}`, this.footerService.deleteAddressLine(id), () =>
      this.toast.success('خط آدرس به سطل بازیافت منتقل شد'),
    );
  }

  protected restoreLine(id: number): void {
    this.run(`line-restore-${id}`, this.footerService.restoreAddressLine(id), () =>
      this.toast.success('خط آدرس بازیابی شد'),
    );
  }

  // ---------- Service titles ----------

  protected addService(): void {
    const title = this.newServiceTitle.trim();
    if (!title) {
      this.toast.error('عنوان خدمت را وارد کنید');
      return;
    }

    this.run('service-add', this.footerService.addService(title), () => {
      this.newServiceTitle = '';
      this.toast.success('خدمت اضافه شد');
    });
  }

  protected startEditService(id: number, title: string): void {
    this.editingServiceId.set(id);
    this.editingServiceTitle = title;
  }

  protected cancelEditService(): void {
    this.editingServiceId.set(null);
    this.editingServiceTitle = '';
  }

  protected saveService(id: number): void {
    const title = this.editingServiceTitle.trim();
    if (!title) {
      this.toast.error('عنوان خدمت را وارد کنید');
      return;
    }

    this.run(`service-edit-${id}`, this.footerService.updateService(id, title), () => {
      this.cancelEditService();
      this.toast.success('خدمت ویرایش شد');
    });
  }

  protected removeService(id: number, title: string): void {
    if (!confirm(`آیا از حذف خدمت «${title}» اطمینان دارید؟`)) {
      return;
    }

    this.run(`service-del-${id}`, this.footerService.deleteService(id), () =>
      this.toast.success('خدمت به سطل بازیافت منتقل شد'),
    );
  }

  protected restoreService(id: number): void {
    this.run(`service-restore-${id}`, this.footerService.restoreService(id), () =>
      this.toast.success('خدمت بازیابی شد'),
    );
  }

  // ---------- Socials ----------

  protected addSocial(): void {
    const icon = this.newSocialIcon.trim();
    const link = this.newSocialLink.trim();

    if (!icon || !link) {
      this.toast.error('آیکون و لینک شبکه اجتماعی را وارد کنید');
      return;
    }

    this.run('social-add', this.footerService.addSocial(icon, link), () => {
      this.newSocialIcon = '';
      this.newSocialLink = '';
      this.toast.success('شبکه اجتماعی اضافه شد');
    });
  }

  protected startEditSocial(id: number, icon: string, link: string): void {
    this.editingSocialId.set(id);
    this.editSocialIcon = icon;
    this.editSocialLink = link;
  }

  protected cancelEditSocial(): void {
    this.editingSocialId.set(null);
    this.editSocialIcon = '';
    this.editSocialLink = '';
  }

  protected saveSocial(id: number): void {
    const icon = this.editSocialIcon.trim();
    const link = this.editSocialLink.trim();

    if (!icon || !link) {
      this.toast.error('آیکون و لینک شبکه اجتماعی را وارد کنید');
      return;
    }

    this.run(`social-edit-${id}`, this.footerService.updateSocial(id, icon, link), () => {
      this.cancelEditSocial();
      this.toast.success('شبکه اجتماعی ویرایش شد');
    });
  }

  protected removeSocial(id: number, icon: string): void {
    if (!confirm(`آیا از حذف شبکه اجتماعی «${icon}» اطمینان دارید؟`)) {
      return;
    }

    this.run(`social-del-${id}`, this.footerService.deleteSocial(id), () =>
      this.toast.success('شبکه اجتماعی به سطل بازیافت منتقل شد'),
    );
  }

  protected restoreSocial(id: number): void {
    this.run(`social-restore-${id}`, this.footerService.restoreSocial(id), () =>
      this.toast.success('شبکه اجتماعی بازیابی شد'),
    );
  }

  // ---------- Links ----------

  protected addLink(): void {
    const payload = this.normalizeLink(this.newLink);
    if (!payload) {
      return;
    }

    this.run('link-add', this.footerService.addLink(payload), () => {
      this.newLink = { ...EMPTY_LINK };
      this.toast.success('لینک اضافه شد');
    });
  }

  protected startEditLink(item: FooterLinkItem): void {
    this.editingLinkId.set(item.id);
    this.editLink = {
      title: item.title,
      url: item.url,
      group: item.group,
      sortOrder: item.sortOrder,
      isActive: item.isActive,
    };
  }

  protected cancelEditLink(): void {
    this.editingLinkId.set(null);
    this.editLink = { ...EMPTY_LINK };
  }

  protected saveLink(id: number): void {
    const payload = this.normalizeLink(this.editLink);
    if (!payload) {
      return;
    }

    this.run(`link-edit-${id}`, this.footerService.updateLink(id, payload), () => {
      this.cancelEditLink();
      this.toast.success('لینک ویرایش شد');
    });
  }

  protected removeLink(id: number, title: string): void {
    if (!confirm(`آیا از حذف لینک «${title}» اطمینان دارید؟`)) {
      return;
    }

    this.run(`link-del-${id}`, this.footerService.deleteLink(id), () =>
      this.toast.success('لینک به سطل بازیافت منتقل شد'),
    );
  }

  protected restoreLink(id: number): void {
    this.run(`link-restore-${id}`, this.footerService.restoreLink(id), () =>
      this.toast.success('لینک بازیابی شد'),
    );
  }

  // ---------- helpers ----------

  protected groupLabel(group: number): string {
    return footerLinkGroupLabel(group);
  }

  private normalizeLink(link: UpsertFooterLinkDto): UpsertFooterLinkDto | null {
    const title = (link.title ?? '').trim();
    const url = (link.url ?? '').trim();

    if (!title) {
      this.toast.error('عنوان لینک را وارد کنید');
      return null;
    }

    if (!url) {
      this.toast.error('آدرس لینک را وارد کنید');
      return null;
    }

    if (/^\s*(javascript|data|vbscript):/i.test(url)) {
      this.toast.error('آدرس لینک مجاز نیست');
      return null;
    }

    return {
      title,
      url,
      group: Number(link.group) || 1,
      sortOrder: Number.isFinite(Number(link.sortOrder)) ? Math.trunc(Number(link.sortOrder)) : 0,
      isActive: !!link.isActive,
    };
  }

  private run(
    key: string,
    request$: Observable<FooterAdminDto>,
    onSuccess: () => void,
  ): void {
    if (this.busyKey() !== null) {
      return;
    }

    this.busyKey.set(key);
    request$.subscribe({
      next: (footer) => {
        this.footer.set(footer);
        this.busyKey.set(null);
        onSuccess();
      },
      error: (error: unknown) => {
        this.busyKey.set(null);
        this.toast.error(apiErrorMessage(error));
      },
    });
  }

  private applyFooter(footer: FooterAdminDto, syncModel: boolean): void {
    this.footer.set(footer);
    if (syncModel) {
      this.syncModelFromFooter(footer);
    }
  }

  private syncModelFromFooter(footer: FooterAdminDto): void {
    this.model = {
      addressTitle: footer.addressTitle ?? '',
      landline: footer.landline ?? '',
      mobile: footer.mobile ?? '',
      copyright: footer.copyright ?? '',
      email: footer.email ?? '',
      description: footer.description ?? '',
      isPublished: footer.isPublished ?? true,
    };
  }

  private clean(value: string | null | undefined): string | null {
    const trimmed = (value ?? '').trim();
    return trimmed ? trimmed : null;
  }

  private statusOf(error: unknown): number | undefined {
    if (typeof error === 'object' && error !== null && 'status' in error) {
      return Number((error as { status?: unknown }).status);
    }
    return undefined;
  }

  private releaseLogoPreview(): void {
    const preview = this.logoPreview();
    if (preview) {
      URL.revokeObjectURL(preview);
    }
    this.logoPreview.set(null);
  }
}
