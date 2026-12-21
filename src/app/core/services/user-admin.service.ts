import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';

import { environment } from '../../../environments/environment';
import { PagedResult } from '../models/paged-result.model';
import { toPagedResult } from '../http/paged-result';
import { CreateUserInput, UpdateUserInput, UserDto } from '../models/user.model';

/** Admin user management (`/api/UserAdmin`). Passwords are sent once and never read back. */
@Injectable({
  providedIn: 'root',
})
export class UserAdminService {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = `${environment.apiUrl}/UserAdmin`;

  getPaged(
    pageNumber = 1,
    pageSize = 100,
    deleted = false,
    search?: string,
  ): Observable<PagedResult<UserDto>> {
    let params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);
    const term = (search ?? '').trim();
    if (term) {
      params = params.set('search', term);
    }
    const url = deleted ? `${this.adminUrl}/Deleted` : `${this.adminUrl}/Index`;

    return this.http
      .get<UserDto[] | Partial<PagedResult<UserDto>>>(url, { params })
      .pipe(map((response) => toPagedResult(response, pageNumber, pageSize)));
  }

  create(input: CreateUserInput): Observable<UserDto> {
    return this.http.post<UserDto>(`${this.adminUrl}/Create`, input);
  }

  update(id: number, input: UpdateUserInput): Observable<UserDto> {
    return this.http.put<UserDto>(`${this.adminUrl}/Update/${id}`, input);
  }

  changePassword(id: number, password: string): Observable<void> {
    return this.http.put<void>(`${this.adminUrl}/${id}/Password`, { password });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.adminUrl}/Delete/${id}`);
  }

  restore(id: number): Observable<void> {
    return this.http.post<void>(`${this.adminUrl}/${id}/Restore`, null);
  }
}
