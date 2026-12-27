'use client';

import type { GuestResponse } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchEventSentInvitations, fetchInvitations, respondInvitation } from '@/lib/api/calendar';
import { INVITATIONS_KEY } from './use-calendar';

export const EVENT_SENT_INVITATIONS_KEY = ['calendar', 'invitations', 'sent'] as const;

export function useInvitations() {
  return useQuery({ queryKey: INVITATIONS_KEY, queryFn: fetchInvitations });
}

export function useEventSentInvitations() {
  return useQuery({ queryKey: EVENT_SENT_INVITATIONS_KEY, queryFn: fetchEventSentInvitations });
}

/** Accept/decline an invitation — invalidates the list so the grid and banner re-derive. */
export function useRespondInvitation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: GuestResponse }) =>
      respondInvitation(id, status),
    onSuccess: () => void client.invalidateQueries({ queryKey: INVITATIONS_KEY }),
  });
}
