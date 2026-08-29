import type { Category, CreateCategoryRequest, UpdateCategoryRequest } from '@aph/types';
import { apiClient } from './client';

export async function fetchCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>('/categories');
  return data;
}

export async function createCategory(body: CreateCategoryRequest): Promise<Category> {
  const { data } = await apiClient.post<Category>('/categories', body);
  return data;
}

export async function updateCategory(id: string, body: UpdateCategoryRequest): Promise<Category> {
  const { data } = await apiClient.patch<Category>(`/categories/${id}`, body);
  return data;
}

export async function deleteCategory(id: string): Promise<void> {
  await apiClient.delete(`/categories/${id}`);
}
