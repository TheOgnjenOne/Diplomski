'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { GuestResponse } from '@aph/types';
import {
  fetchTaskGuests,
  fetchTaskInvitations,
  fetchTaskSentInvitations,
  inviteTaskGuest,
  removeTaskGuest,
  respondTaskInvitation,
} from '@/lib/api/tasks';

export const TASK_INVITATIONS_KEY = ['tasks', 'task-invitations', 'me'] as const;
export const TASK_SENT_INVITATIONS_KEY = ['tasks', 'task-invitations', 'sent'] as const;

export function useTaskInvitations() {
  return useQuery({
    queryKey: TASK_INVITATIONS_KEY,
    queryFn: fetchTaskInvitations,
  });
}

export function useRespondTaskInvitation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: GuestResponse }) =>
      respondTaskInvitation(id, status),
    onSuccess: () => void client.invalidateQueries({ queryKey: TASK_INVITATIONS_KEY }),
  });
}

export function useTaskSentInvitations() {
  return useQuery({
    queryKey: TASK_SENT_INVITATIONS_KEY,
    queryFn: fetchTaskSentInvitations,
  });
}

export const taskGuestsKey = (taskId: string) => ['tasks', 'guests', taskId] as const;

export function useTaskGuests(taskId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: taskGuestsKey(taskId ?? ''),
    queryFn: () => fetchTaskGuests(taskId as string),
    enabled: enabled && Boolean(taskId),
    refetchInterval: 30_000,
  });
}

function useInvalidateGuests(taskId: string): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: taskGuestsKey(taskId) });
    void client.invalidateQueries({ queryKey: TASK_SENT_INVITATIONS_KEY });
  };
}

export function useInviteTaskGuest(taskId: string) {
  const invalidate = useInvalidateGuests(taskId);
  return useMutation({
    mutationFn: (email: string) => inviteTaskGuest(taskId, { email }),
    onSuccess: invalidate,
  });
}

export function useRemoveTaskGuest(taskId: string) {
  const invalidate = useInvalidateGuests(taskId);
  return useMutation({
    mutationFn: (guestId: string) => removeTaskGuest(taskId, guestId),
    onSuccess: invalidate,
  });
}
