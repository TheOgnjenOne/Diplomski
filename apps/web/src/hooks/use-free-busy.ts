'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchFreeBusy } from '@/lib/api/calendar';

/**
 * A person's busy blocks for one day. Disabled until an email is provided; the day is passed as the
 * client's local-midnight ISO so the backend windows the same calendar day the user is looking at.
 */
export function useFreeBusy(email: string | null, dayIso: string | null) {
  return useQuery({
    queryKey: ['calendar', 'free-busy', email, dayIso],
    queryFn: () => fetchFreeBusy(email as string, dayIso as string),
    enabled: Boolean(email && dayIso),
    retry: false,
  });
}
