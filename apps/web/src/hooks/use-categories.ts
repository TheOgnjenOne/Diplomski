'use client';

import type { CreateCategoryRequest, UpdateCategoryRequest } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
} from '@/lib/api/categories';
import { TASKS_KEY } from './use-tasks';

export const CATEGORIES_KEY = ['categories'] as const;

export function useCategories() {
  return useQuery({ queryKey: CATEGORIES_KEY, queryFn: fetchCategories });
}

/** Category edits also touch tasks (their chips/dots), so both caches refresh. */
function useInvalidateCategories(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: CATEGORIES_KEY });
    void client.invalidateQueries({ queryKey: TASKS_KEY });
  };
}

export function useCreateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (body: CreateCategoryRequest) => createCategory(body),
    onSuccess: invalidate,
  });
}

export function useUpdateCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateCategoryRequest }) =>
      updateCategory(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteCategory() {
  const invalidate = useInvalidateCategories();
  return useMutation({
    mutationFn: (id: string) => deleteCategory(id),
    onSuccess: invalidate,
  });
}
