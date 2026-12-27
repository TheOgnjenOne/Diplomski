'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchGuests, inviteGuest, removeGuest } from '@/lib/api/calendar';

const guestsKey = (eventId: string) => ['calendar', 'guests', eventId] as const;

export function useEventGuests(eventId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: guestsKey(eventId ?? ''),
    queryFn: () => fetchGuests(eventId as string),
    enabled: enabled && Boolean(eventId),
    refetchInterval: 30_000,
  });
}

function useInvalidateGuests(eventId: string): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: guestsKey(eventId) });
}

export function useInviteGuest(eventId: string) {
  const invalidate = useInvalidateGuests(eventId);
  return useMutation({
    mutationFn: (email: string) => inviteGuest(eventId, email),
    onSuccess: invalidate,
  });
}

export function useRemoveGuest(eventId: string) {
  const invalidate = useInvalidateGuests(eventId);
  return useMutation({
    mutationFn: (guestId: string) => removeGuest(eventId, guestId),
    onSuccess: invalidate,
  });
}
