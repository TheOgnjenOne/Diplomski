/** Authentication contracts shared by the API and the web client. */

export interface UserProfile {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
  lastLogin: string | null;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}

export interface UpdateProfileRequest {
  fullName?: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}
