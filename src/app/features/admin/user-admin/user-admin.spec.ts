import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController } from '@angular/common/http/testing';

import { AdminUserComponent } from './user-admin';
import { testProviders } from '../../../../testing/test-providers';
import { environment } from '../../../../environments/environment';

const alice = {
  id: 1,
  fullName: 'مدیر سیستم',
  userName: 'admin',
  role: 'Admin',
  isActive: true,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: null,
};

const bob = {
  id: 2,
  fullName: 'کاربر بیننده',
  userName: 'viewer',
  role: 'Viewer',
  isActive: true,
  createdAt: '2026-01-02T00:00:00Z',
  updatedAt: null,
};

describe('AdminUserComponent', () => {
  let component: AdminUserComponent;
  let fixture: ComponentFixture<AdminUserComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminUserComponent],
      providers: testProviders,
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AdminUserComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  function flushPage(items: unknown[] = [alice, bob], totalCount = 2): void {
    const request = httpMock.expectOne(
      (req) =>
        req.url === `${environment.apiUrl}/UserAdmin/Index` &&
        req.params.get('pageNumber') === '1' &&
        req.params.get('pageSize') === '8',
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items, pageNumber: 1, pageSize: 8, totalCount, totalPages: 1 });
    fixture.detectChanges();
  }

  it('loads the first page of users from UserAdmin/Index', () => {
    flushPage();

    expect(component['isLoading']()).toBe(false);
    expect(component['items']().length).toBe(2);
    expect(component['totalCount']()).toBe(2);
    expect(component['totalPages']()).toBe(1);
  });

  it('creates a user with the Create endpoint', () => {
    flushPage();
    component['startCreate']();
    component['model'] = {
      fullName: '  دکتر تست  ',
      userName: 'dr.test',
      password: 'secret123',
      role: 'Viewer',
      isActive: true,
    };

    component['save']();

    const request = httpMock.expectOne(`${environment.apiUrl}/UserAdmin/Create`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      fullName: 'دکتر تست',
      userName: 'dr.test',
      password: 'secret123',
      role: 'Viewer',
      isActive: true,
    });
    request.flush({ ...bob, id: 3, fullName: 'دکتر تست', userName: 'dr.test' });

    const refresh = httpMock.expectOne((req) => req.url === `${environment.apiUrl}/UserAdmin/Index`);
    refresh.flush({ items: [alice, bob], totalCount: 2, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    expect(component['showForm']()).toBe(false);
  });

  it('rejects short passwords before calling the API', () => {
    flushPage();
    component['startCreate']();
    component['model'] = {
      fullName: 'کاربر تست',
      userName: 'tester',
      password: 'short',
      role: 'Admin',
      isActive: true,
    };

    component['save']();

    httpMock.expectNone((req) => req.url.endsWith('/UserAdmin/Create'));
  });

  it('updates a user and optionally resets the password', () => {
    flushPage();
    component['startEdit'](bob as never);
    component['model'].fullName = 'نام جدید';
    component['model'].role = 'Admin';
    component['model'].isActive = false;
    component['model'].password = 'newpassword';

    component['save']();

    const update = httpMock.expectOne(`${environment.apiUrl}/UserAdmin/Update/2`);
    expect(update.request.method).toBe('PUT');
    expect(update.request.body).toEqual({ fullName: 'نام جدید', role: 'Admin', isActive: false });
    update.flush({ ...bob, fullName: 'نام جدید', role: 'Admin', isActive: false });

    const password = httpMock.expectOne(`${environment.apiUrl}/UserAdmin/2/Password`);
    expect(password.request.method).toBe('PUT');
    expect(password.request.body).toEqual({ password: 'newpassword' });
    password.flush(null, { status: 204, statusText: 'No Content' });

    const refresh = httpMock.expectOne((req) => req.url === `${environment.apiUrl}/UserAdmin/Index`);
    refresh.flush({ items: [alice, bob], totalCount: 2, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    expect(component['showForm']()).toBe(false);
  });

  it('sends search terms to the server and pages by 8 items', () => {
    flushPage();
    component['searchTerm'].set('viewer');

    component['applySearch']();

    const search = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/UserAdmin/Index` && req.params.get('search') === 'viewer',
    );
    search.flush({ items: [bob], totalCount: 1, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    component['searchTerm'].set('');
    component['clearSearch']();
    const cleared = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/UserAdmin/Index` && !req.params.has('search'),
    );
    cleared.flush({ items: [alice, bob], totalCount: 10, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    expect(component['totalPages']()).toBe(2);
    component['nextPage']();
    const page2 = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/UserAdmin/Index` && req.params.get('pageNumber') === '2',
    );
    page2.flush({ items: [bob], totalCount: 10, pageNumber: 2, pageSize: 8 });
    fixture.detectChanges();

    expect(component['currentPage']()).toBe(2);
  });

  it('loads and restores from the Deleted endpoint in trash view', () => {
    flushPage();
    component['toggleDeleted']();

    const deleted = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/UserAdmin/Deleted` && req.params.get('pageNumber') === '1',
    );
    deleted.flush({ items: [bob], totalCount: 1, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    expect(component['showDeleted']()).toBe(true);
    expect(component['showForm']()).toBe(false);

    component['restore'](bob as never);
    const restore = httpMock.expectOne(`${environment.apiUrl}/UserAdmin/2/Restore`);
    expect(restore.request.method).toBe('POST');
    restore.flush(null, { status: 204, statusText: 'No Content' });

    const refresh = httpMock.expectOne(
      (req) => req.url === `${environment.apiUrl}/UserAdmin/Deleted` && req.params.get('pageNumber') === '1',
    );
    refresh.flush({ items: [], totalCount: 0, pageNumber: 1, pageSize: 8 });
    fixture.detectChanges();

    expect(component['items']().length).toBe(0);
  });
});
