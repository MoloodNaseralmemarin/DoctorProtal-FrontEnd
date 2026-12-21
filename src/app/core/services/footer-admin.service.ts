import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

import { environment } from '../../../environments/environment';
import {
  FooterAdminDto,
  UpdateFooterDto,
  UpsertFooterLinkDto,
} from '../models/footer.model';

/**
 * Admin access to the single footer aggregate (`/api/FooterAdmin`).
 * Every child mutation returns the refreshed footer so the screen can update
 * from one response without a second round-trip.
 */
@Injectable({
  providedIn: 'root',
})
export class FooterAdminService {
  private readonly http = inject(HttpClient);
  private readonly adminUrl = `${environment.apiUrl}/FooterAdmin`;

  getFooter(): Observable<FooterAdminDto> {
    return this.http.get<FooterAdminDto>(this.adminUrl);
  }

  create(model: UpdateFooterDto): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(this.adminUrl, model);
  }

  update(model: UpdateFooterDto): Observable<FooterAdminDto> {
    return this.http.put<FooterAdminDto>(`${this.adminUrl}/Update`, model);
  }

  uploadLogo(file: File): Observable<FooterAdminDto> {
    const form = new FormData();
    form.append('file', file, file.name);

    return this.http.post<FooterAdminDto>(`${this.adminUrl}/logo`, form);
  }

  // ---------- Address lines ----------

  addAddressLine(text: string): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/address-lines`, { text });
  }

  updateAddressLine(id: number, text: string): Observable<FooterAdminDto> {
    return this.http.put<FooterAdminDto>(`${this.adminUrl}/address-lines/${id}`, { text });
  }

  deleteAddressLine(id: number): Observable<FooterAdminDto> {
    return this.http.delete<FooterAdminDto>(`${this.adminUrl}/address-lines/${id}`);
  }

  restoreAddressLine(id: number): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/address-lines/${id}/restore`, null);
  }

  // ---------- Service titles ----------

  addService(title: string): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/services`, { title });
  }

  updateService(id: number, title: string): Observable<FooterAdminDto> {
    return this.http.put<FooterAdminDto>(`${this.adminUrl}/services/${id}`, { title });
  }

  deleteService(id: number): Observable<FooterAdminDto> {
    return this.http.delete<FooterAdminDto>(`${this.adminUrl}/services/${id}`);
  }

  restoreService(id: number): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/services/${id}/restore`, null);
  }

  // ---------- Social links ----------

  addSocial(icon: string, link: string): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/socials`, { icon, link });
  }

  updateSocial(id: number, icon: string, link: string): Observable<FooterAdminDto> {
    return this.http.put<FooterAdminDto>(`${this.adminUrl}/socials/${id}`, { icon, link });
  }

  deleteSocial(id: number): Observable<FooterAdminDto> {
    return this.http.delete<FooterAdminDto>(`${this.adminUrl}/socials/${id}`);
  }

  restoreSocial(id: number): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/socials/${id}/restore`, null);
  }

  // ---------- Navigation / useful / service links ----------

  addLink(model: UpsertFooterLinkDto): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/links`, model);
  }

  updateLink(id: number, model: UpsertFooterLinkDto): Observable<FooterAdminDto> {
    return this.http.put<FooterAdminDto>(`${this.adminUrl}/links/${id}`, model);
  }

  deleteLink(id: number): Observable<FooterAdminDto> {
    return this.http.delete<FooterAdminDto>(`${this.adminUrl}/links/${id}`);
  }

  restoreLink(id: number): Observable<FooterAdminDto> {
    return this.http.post<FooterAdminDto>(`${this.adminUrl}/links/${id}/restore`, null);
  }
}
