import type {
  CalendarEvent,
  CreateCalendarEventRequest,
  EventGuest,
  EventSentInvitation,
  FreeBusyResponse,
  GuestResponse,
  Invitation,
  UpdateCalendarEventRequest,
} from '@aph/types';
import { apiClient } from './client';

export async function fetchEvents(): Promise<CalendarEvent[]> {
  const { data } = await apiClient.get<CalendarEvent[]>('/calendar/events');
  return data;
}

export async function createEvent(body: CreateCalendarEventRequest): Promise<CalendarEvent> {
  const { data } = await apiClient.post<CalendarEvent>('/calendar/events', body);
  return data;
}

export async function updateEvent(
  id: string,
  body: UpdateCalendarEventRequest,
): Promise<CalendarEvent> {
  const { data } = await apiClient.put<CalendarEvent>(`/calendar/events/${id}`, body);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  await apiClient.delete(`/calendar/events/${id}`);
}

export async function fetchGuests(eventId: string): Promise<EventGuest[]> {
  const { data } = await apiClient.get<EventGuest[]>(`/calendar/events/${eventId}/guests`);
  return data;
}

export async function inviteGuest(eventId: string, email: string): Promise<EventGuest> {
  const { data } = await apiClient.post<EventGuest>(`/calendar/events/${eventId}/guests`, { email });
  return data;
}

export async function removeGuest(eventId: string, guestId: string): Promise<void> {
  await apiClient.delete(`/calendar/events/${eventId}/guests/${guestId}`);
}

export async function fetchContactEvents(userId: string): Promise<CalendarEvent[]> {
  const { data } = await apiClient.get<CalendarEvent[]>(`/calendar/events/contact/${userId}`);
  return data;
}

/** Busy blocks for one day, or for `date`..`endDate` inclusive in a single request. */
export async function fetchFreeBusy(
  email: string,
  date: string,
  endDate?: string,
): Promise<FreeBusyResponse> {
  const { data } = await apiClient.get<FreeBusyResponse>('/calendar/events/free-busy', {
    params: { email, date, ...(endDate ? { endDate } : {}) },
  });
  return data;
}

export async function fetchInvitations(): Promise<Invitation[]> {
  const { data } = await apiClient.get<Invitation[]>('/calendar/invitations');
  return data;
}

export async function fetchEventSentInvitations(): Promise<EventSentInvitation[]> {
  const { data } = await apiClient.get<EventSentInvitation[]>('/calendar/invitations/sent');
  return data;
}

export async function respondInvitation(id: string, status: GuestResponse): Promise<Invitation> {
  const { data } = await apiClient.patch<Invitation>(`/calendar/invitations/${id}`, { status });
  return data;
}
