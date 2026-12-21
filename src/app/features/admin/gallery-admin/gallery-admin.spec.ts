import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminGalleryComponent } from './gallery-admin';
import { testProviders } from '../../../../testing/test-providers';
import { environment } from '../../../../environments/environment';

const page = {
  items: [
    {
      id: 4,
      title: 'اتاق معاینه',
      imageUrl: 'https://www.dr-haghparast.ir/01.jpg',
      fullImageUrl: null,
      isActive: true,
    },
  ],
  pageNumber: 1,
  pageSize: 100,
  totalCount: 1,
  totalPages: 1,
};

describe('AdminGalleryComponent', () => {
  let component: AdminGalleryComponent;
  let fixture: ComponentFixture<AdminGalleryComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminGalleryComponent],
      providers: testProviders,
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminGalleryComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => httpMock.verify());

  it('loads the active gallery from the GalleryAdmin Index route', () => {
    fixture.detectChanges();

    const request = httpMock.expectOne(
      (req) =>
        req.url === `${environment.apiUrl}/GalleryAdmin/Index` &&
        req.params.get('pageNumber') === '1' &&
        req.params.get('pageSize') === '100',
    );
    expect(request.request.method).toBe('GET');
    request.flush(page);

    fixture.detectChanges();
    expect(component['items']().length).toBe(1);
    expect(component['isLoading']()).toBe(false);
  });

  it('loads deleted images from the Deleted route when the trash view is opened', () => {
    fixture.detectChanges();
    httpMock.expectOne((req) => req.url.endsWith('/GalleryAdmin/Index')).flush(page);

    component['toggleDeleted']();

    const request = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/GalleryAdmin/Deleted`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 100 });
    fixture.detectChanges();

    expect(component['showDeleted']()).toBe(true);
    expect(component['items']().length).toBe(0);
  });

  it('resolves legacy root-URL gallery rows to the legacy assets folder', () => {
    expect(
      component['previewUrl']({
        id: 4,
        title: 'اتاق معاینه',
        imageUrl: 'https://www.dr-haghparast.ir/01.jpg',
      }),
    ).toBe(`${environment.galleryImagePath}01.jpg`);
  });

  it('prefers the resolved fullImageUrl when the API provides one', () => {
    expect(
      component['previewUrl']({
        id: 5,
        title: 'نمای مطب',
        imageUrl: 'abc.png',
        fullImageUrl: 'https://www.dr-haghparast.ir/images/galleryImages/abc.png',
      }),
    ).toBe('https://www.dr-haghparast.ir/images/galleryImages/abc.png');
  });
});
