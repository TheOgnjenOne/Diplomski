'use client';

import type { Notification } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from '@/lib/api/notifications';

export const NOTIFICATIONS_KEY = ['notifications'] as const;
export const UNREAD_COUNT_KEY = ['notifications', 'unread-count'] as const;

const POLL_MS = 25_000;

export function useNotifications() {
  return useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: fetchNotifications,
    refetchInterval: POLL_MS,
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: UNREAD_COUNT_KEY,
    queryFn: fetchUnreadCount,
    refetchInterval: POLL_MS,
  });
}

/**
 * Returns ids that appeared since the previous fetch — skips the initial load.
 * Pass onNew to receive newly-arrived notifications (for toasting).
 */
export function useNewNotifications(onNew: (items: Notification[]) => void): void {
  const { data } = useNotifications();
  const seenIds = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!data) return;
    if (seenIds.current === null) {
      // First load — baseline only, no toast.
      seenIds.current = new Set(data.map((n) => n.id));
      return;
    }
    const novel = data.filter((n) => !seenIds.current!.has(n.id));
    if (novel.length > 0) {
      novel.forEach((n) => seenIds.current!.add(n.id));
      onNew(novel);
    }
  }, [data, onNew]);
}

function useInvalidateNotifications(): () => void {
  const client = useQueryClient();
  return () => {
    void client.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    void client.invalidateQueries({ queryKey: UNREAD_COUNT_KEY });
  };
}

export function useMarkRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: (id: string) => markNotificationRead(id),
    onSuccess: invalidate,
  });
}

export function useMarkAllRead() {
  const invalidate = useInvalidateNotifications();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
  });
}
