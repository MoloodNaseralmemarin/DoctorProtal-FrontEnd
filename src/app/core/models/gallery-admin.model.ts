/** Admin gallery item; `fullImageUrl` is an absolute URL resolved by the API. */
export interface GalleryAdminDto {
  id: number;
  title: string;
  /** Raw stored value (file name, root-relative path or absolute URL). */
  imageUrl: string;
  fullImageUrl?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string | null;
}

/** Body of `PUT /api/GalleryAdmin/Update/{id}`. */
export interface GalleryImageInput {
  title: string;
  imageUrl: string;
  isActive: boolean;
}
