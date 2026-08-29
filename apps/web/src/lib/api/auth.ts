import type { AuthResponse, ChangePasswordRequest, LoginRequest, RegisterRequest, UpdateProfileRequest, UserProfile } from '@aph/types';
import { apiClient } from './client';

export async function registerRequest(body: RegisterRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', body);
  return data;
}

export async function loginRequest(body: LoginRequest): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', body);
  return data;
}

export async function fetchProfile(): Promise<UserProfile> {
  const { data } = await apiClient.get<UserProfile>('/auth/profile');
  return data;
}

export async function updateProfileRequest(body: UpdateProfileRequest): Promise<UserProfile> {
  const { data } = await apiClient.patch<UserProfile>('/auth/profile', body);
  return data;
}

export async function changePasswordRequest(body: ChangePasswordRequest): Promise<void> {
  await apiClient.patch('/auth/password', body);
}
