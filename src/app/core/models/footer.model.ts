/** Public footer payload returned by `GET /api/Footer`. */
export interface FooterDto {
  address: AddressDto;
  services: string[];
  social: SocialDto[];
  copyright?: string | null;
  logoUrl?: string | null;
  email?: string | null;
  description?: string | null;
  navigationLinks?: FooterLinkDto[];
  usefulLinks?: FooterLinkDto[];
}

export interface AddressDto {
  title: string;
  lines: string[];
  phone: PhoneDto;
}

export interface PhoneDto {
  landline: string;
  mobile: string;
}

export interface SocialDto {
  icon: string;
  link: string;
}

export interface FooterLinkDto {
  id: number;
  title: string;
  url: string;
  /** 1 = Navigation, 2 = Useful, 3 = Service (ASP.NET enum serialised as a number). */
  group: number;
  sortOrder: number;
}

// ---------- Admin contract (`/api/FooterAdmin`) ----------

export interface FooterAddressLineItem {
  id: number;
  text: string;
  isDeleted: boolean;
}

export interface FooterServiceItem {
  id: number;
  title: string;
  isDeleted: boolean;
}

export interface FooterSocialItem {
  id: number;
  icon: string;
  link: string;
  isDeleted: boolean;
}

export interface FooterLinkItem {
  id: number;
  title: string;
  url: string;
  /** 1 = Navigation, 2 = Useful, 3 = Service. */
  group: number;
  sortOrder: number;
  isActive: boolean;
  isDeleted: boolean;
}

export interface FooterAdminDto {
  id: number;
  addressTitle?: string | null;
  landline?: string | null;
  mobile?: string | null;
  copyright?: string | null;
  logoUrl?: string | null;
  email?: string | null;
  description?: string | null;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string | null;
  addressLines: FooterAddressLineItem[];
  services: FooterServiceItem[];
  socials: FooterSocialItem[];
  links: FooterLinkItem[];
}

export interface UpdateFooterDto {
  addressTitle?: string | null;
  landline?: string | null;
  mobile?: string | null;
  copyright?: string | null;
  email?: string | null;
  description?: string | null;
  isPublished: boolean;
}

export interface UpsertFooterLinkDto {
  title: string;
  url: string;
  group: number;
  sortOrder: number;
  isActive: boolean;
}
