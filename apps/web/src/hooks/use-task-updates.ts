'use client';

import type { CreateTaskUpdateRequest } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createTaskUpdate, fetchTaskUpdates } from '@/lib/api/tasks';

export function taskUpdatesKey(taskId: string) {
  return ['task-updates', taskId] as const;
}

export function useTaskUpdates(taskId: string | undefined) {
  return useQuery({
    queryKey: taskUpdatesKey(taskId ?? ''),
    queryFn: () => fetchTaskUpdates(taskId!),
    enabled: Boolean(taskId),
  });
}

export function useCreateTaskUpdate(taskId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: CreateTaskUpdateRequest) => createTaskUpdate(taskId, body),
    onSuccess: () => void client.invalidateQueries({ queryKey: taskUpdatesKey(taskId) }),
  });
}
