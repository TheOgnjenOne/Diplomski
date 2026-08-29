'use client';

import type { CreateTaskRequest, TaskFilters, TaskStatus, UpdateTaskRequest } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createTask,
  deleteTask,
  fetchContactTasks,
  fetchTasks,
  updateTask,
  updateTaskStatus,
} from '@/lib/api/tasks';

export const TASKS_KEY = ['tasks'] as const;

export function useTasks(filters: TaskFilters) {
  return useQuery({
    queryKey: [...TASKS_KEY, filters],
    queryFn: () => fetchTasks(filters),
  });
}

/** Shared invalidation: every mutation refetches the task lists. */
function useInvalidateTasks(): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: TASKS_KEY });
}

export function useCreateTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: (body: CreateTaskRequest) => createTask(body),
    onSuccess: invalidate,
  });
}

export function useUpdateTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateTaskRequest }) => updateTask(id, body),
    onSuccess: invalidate,
  });
}

export function useUpdateTaskStatus() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: TaskStatus }) => updateTaskStatus(id, status),
    onSuccess: invalidate,
  });
}

export function useDeleteTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: (id: string) => deleteTask(id),
    onSuccess: invalidate,
  });
}

export function useContactTasks(contactUserId: string | null) {
  return useQuery({
    queryKey: ['tasks', 'contact', contactUserId],
    queryFn: () => fetchContactTasks(contactUserId as string),
    enabled: Boolean(contactUserId),
  });
}
