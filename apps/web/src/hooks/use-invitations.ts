'use client';

import type { GuestResponse } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchInvitations, respondInvitation } from '@/lib/api/calendar';
import { INVITATIONS_KEY } from './use-calendar';

export function useInvitations() {
  return useQuery({ queryKey: INVITATIONS_KEY, queryFn: fetchInvitations });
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
