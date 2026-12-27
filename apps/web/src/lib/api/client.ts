import axios, { type AxiosError } from 'axios';
import { useAuthStore } from '@/stores/auth.store';
import { API_URL } from '../config';

/** Single axios instance: injects the Bearer token and clears the session on 401. */
export const apiClient = axios.create({ baseURL: API_URL });

apiClient.interceptors.request.use((config) => {
  const { token } = useAuthStore.getState();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clear();
    }
    return Promise.reject(error);
  },
);
