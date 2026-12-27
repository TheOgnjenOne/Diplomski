'use client';

import type { CreateCalendarEventRequest, UpdateCalendarEventRequest } from '@aph/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createEvent, deleteEvent, fetchContactEvents, fetchEvents, updateEvent } from '@/lib/api/calendar';

export const EVENTS_KEY = ['calendar', 'events'] as const;
export const INVITATIONS_KEY = ['calendar', 'invitations'] as const;

export function useCalendarEvents() {
  return useQuery({ queryKey: EVENTS_KEY, queryFn: fetchEvents });
}

function useInvalidateEvents(): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: EVENTS_KEY });
}

export function useCreateEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: (body: CreateCalendarEventRequest) => createEvent(body),
    onSuccess: invalidate,
  });
}

export function useUpdateEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateCalendarEventRequest }) =>
      updateEvent(id, body),
    onSuccess: invalidate,
  });
}

export function useDeleteEvent() {
  const invalidate = useInvalidateEvents();
  return useMutation({
    mutationFn: (id: string) => deleteEvent(id),
    onSuccess: invalidate,
  });
}

export function useContactEvents(userId: string | null) {
  return useQuery({
    queryKey: ['calendar', 'contact', userId],
    queryFn: () => fetchContactEvents(userId!),
    enabled: Boolean(userId),
  });
}
