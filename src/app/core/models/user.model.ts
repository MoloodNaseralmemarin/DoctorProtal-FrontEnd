export type UserRole = 'Admin' | 'Viewer';

/** Admin read model returned by `/api/UserAdmin`; never contains a password hash. */
export interface UserDto {
  id: number;
  fullName: string;
  userName: string;
  role: UserRole | string;
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string | null;
}

export interface CreateUserInput {
  fullName: string;
  userName: string;
  password: string;
  role: UserRole;
  isActive: boolean;
}

export interface UpdateUserInput {
  fullName: string;
  role: UserRole;
  isActive: boolean;
}
