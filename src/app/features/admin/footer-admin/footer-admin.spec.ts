import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminFooterComponent, footerLinkGroupLabel } from './footer-admin';
import { testProviders } from '../../../../testing/test-providers';
import { environment } from '../../../../environments/environment';
import { FooterAdminDto } from '../../../core/models/footer.model';

const footer: FooterAdminDto = {
  id: 1,
  addressTitle: 'آدرس مطب',
  landline: '021-88888888',
  mobile: '09120000000',
  copyright: 'کلیه حقوق محفوظ است.',
  logoUrl: '/images/footer/logo.png',
  email: 'info@example.com',
  description: 'توضیح کوتاه',
  isPublished: true,
  addressLines: [
    { id: 11, text: 'تهران، خیابان ولیعصر', isDeleted: false },
    { id: 12, text: 'خط قدیمی', isDeleted: true },
  ],
  services: [{ id: 21, title: 'جراحی آب مروارید', isDeleted: false }],
  socials: [{ id: 31, icon: 'fa-brands fa-instagram', link: 'https://instagram.com/clinic', isDeleted: false }],
  links: [
    { id: 41, title: 'صفحه اصلی', url: '/', group: 1, sortOrder: 1, isActive: true, isDeleted: false },
    { id: 42, title: 'لینک حذف‌شده', url: '/old', group: 2, sortOrder: 2, isActive: false, isDeleted: true },
  ],
};

describe('AdminFooterComponent', () => {
  let component: AdminFooterComponent;
  let fixture: ComponentFixture<AdminFooterComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminFooterComponent],
      providers: testProviders,
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminFooterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  function flushFooter(): void {
    const request = httpMock.expectOne(`${environment.apiUrl}/FooterAdmin`);
    expect(request.request.method).toBe('GET');
    request.flush(footer);
    fixture.detectChanges();
  }

  it('loads the footer aggregate into signals and active/deleted lists', () => {
    flushFooter();

    expect(component['isLoading']()).toBe(false);
    expect(component['footer']()?.id).toBe(1);
    expect(component['activeLines']().length).toBe(1);
    expect(component['deletedLines']().length).toBe(1);
    expect(component['activeLinks']().length).toBe(1);
    expect(component['deletedLinks']().length).toBe(1);
    expect(component['model'].addressTitle).toBe('آدرس مطب');
  });

  it('offers creation instead of an error when no footer exists yet', () => {
    httpMock.expectOne(`${environment.apiUrl}/FooterAdmin`).flush(null, { status: 404, statusText: 'Not Found' });
    fixture.detectChanges();

    expect(component['footer']()).toBeNull();
    expect(component['loadError']()).toBeNull();
  });

  it('adds an address line and applies the refreshed footer from the response', () => {
    flushFooter();
    component['newLineText'] = 'واحد ۲، طبقه ۳';

    component['addLine']();

    const request = httpMock.expectOne(`${environment.apiUrl}/FooterAdmin/address-lines`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ text: 'واحد ۲، طبقه ۳' });
    request.flush({
      ...footer,
      addressLines: [...footer.addressLines, { id: 13, text: 'واحد ۲، طبقه ۳', isDeleted: false }],
    });
    fixture.detectChanges();

    expect(component['newLineText']).toBe('');
    expect(component['activeLines']().length).toBe(2);
    expect(component['busyKey']()).toBeNull();
  });

  it('updates the main footer fields with normalized payload', () => {
    flushFooter();
    component['model'] = {
      addressTitle: '  آدرس جدید  ',
      landline: ' 021-77777777 ',
      mobile: '',
      copyright: '  ',
      email: 'new@example.com',
      description: '',
      isPublished: false,
    };

    component['saveMain']();

    const request = httpMock.expectOne(`${environment.apiUrl}/FooterAdmin/Update`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      addressTitle: 'آدرس جدید',
      landline: '021-77777777',
      mobile: null,
      copyright: null,
      email: 'new@example.com',
      description: null,
      isPublished: false,
    });
    request.flush({ ...footer, addressTitle: 'آدرس جدید', isPublished: false });
    fixture.detectChanges();

    expect(component['footer']()?.addressTitle).toBe('آدرس جدید');
    expect(component['footer']()?.isPublished).toBe(false);
  });

  it('labels footer link groups', () => {
    flushFooter();

    expect(footerLinkGroupLabel(1)).toContain('ناوبری');
    expect(footerLinkGroupLabel(2)).toContain('مفید');
    expect(footerLinkGroupLabel(3)).toContain('خدمات');
  });
});
