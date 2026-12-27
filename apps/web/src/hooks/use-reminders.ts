'use client';

import type { CreateReminderRequest, UpdateReminderRequest } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createReminder,
  deleteReminder,
  fetchReminders,
  updateReminder,
} from '@/lib/api/reminders';

export const REMINDERS_KEY = ['reminders'] as const;

export function useReminders() {
  return useQuery({
    queryKey: REMINDERS_KEY,
    queryFn: fetchReminders,
    // Poll so the scheduler's "sent" flips show up live during a demo, without a manual refresh.
    refetchInterval: 30_000,
  });
}

/** Shared invalidation: every mutation refetches the reminder list. */
function useInvalidateReminders(): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: REMINDERS_KEY });
}

export function useCreateReminder() {
  const invalidate = useInvalidateReminders();
  return useMutation({
    mutationFn: (body: CreateReminderRequest) => createReminder(body),
    onSuccess: invalidate,
  });
}

export function useUpdateReminder() {
  const invalidate = useInvalidateReminders();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateReminderRequest }) =>
      updateReminder(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteReminder() {
  const invalidate = useInvalidateReminders();
  return useMutation({
    mutationFn: (id: string) => deleteReminder(id),
    onSuccess: invalidate,
  });
}
