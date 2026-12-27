'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  deleteContact,
  fetchContacts,
  patchContact,
  searchContacts,
  sendContactRequest,
} from '@/lib/api/contacts';

export const CONTACTS_KEY = ['contacts'] as const;
const searchKey = (q: string) => ['contacts', 'search', q] as const;

export function useContacts() {
  return useQuery({ queryKey: CONTACTS_KEY, queryFn: fetchContacts });
}

export function useContactSearch(q: string) {
  return useQuery({
    queryKey: searchKey(q),
    queryFn: () => searchContacts(q),
    enabled: q.trim().length >= 2,
  });
}

function useInvalidate() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: CONTACTS_KEY });
}

export function useSendContactRequest() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: sendContactRequest, onSuccess: invalidate });
}

export function usePatchContact() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: { status?: string; sharedCalendar?: boolean } }) =>
      patchContact(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteContact() {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: deleteContact, onSuccess: invalidate });
}
