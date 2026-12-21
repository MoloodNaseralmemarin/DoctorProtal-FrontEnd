import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/paged-result.model';
import { toPagedResult } from '../http/paged-result';
import { GalleryAdminDto, GalleryImageInput } from '../models/gallery-admin.model';

/**
 * Admin CRUD for the public gallery. Uploads and image replacements are
 * multipart; the API stores the file under wwwroot/images/galleryImages and
 * returns both the raw stored value and an absolute preview URL.
 */
@Injectable({
  providedIn: 'root',
})
export class GalleryAdminService {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = `${environment.apiUrl}/GalleryAdmin`;

  getPaged(
    pageNumber = 1,
    pageSize = 100,
    deleted = false,
  ): Observable<PagedResult<GalleryAdminDto>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    const url = deleted ? `${this.adminUrl}/Deleted` : `${this.adminUrl}/Index`;

    return this.http
      .get<GalleryAdminDto[] | Partial<PagedResult<GalleryAdminDto>>>(url, { params })
      .pipe(map((response) => toPagedResult(response, pageNumber, pageSize)));
  }

  upload(title: string, isActive: boolean, file: File): Observable<GalleryAdminDto> {
    const form = new FormData();
    form.append('Title', title.trim());
    form.append('IsActive', String(isActive));
    form.append('Image', file, file.name);

    return this.http.post<GalleryAdminDto>(`${this.adminUrl}/Upload`, form);
  }

  update(id: number, input: GalleryImageInput): Observable<GalleryAdminDto> {
    return this.http.put<GalleryAdminDto>(`${this.adminUrl}/Update/${id}`, input);
  }

  replaceImage(id: number, file: File): Observable<GalleryAdminDto> {
    const form = new FormData();
    form.append('file', file, file.name);

    return this.http.put<GalleryAdminDto>(`${this.adminUrl}/${id}/Image`, form);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/Delete/${id}`);
  }

  restore(id: number): Observable<void> {
    return this.http.post<void>(`${this.adminUrl}/${id}/Restore`, null);
  }
}
