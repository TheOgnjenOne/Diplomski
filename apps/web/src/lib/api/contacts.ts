import type { Contact, ContactSearchResult } from '@aph/types';
import { apiClient } from './client';

export async function fetchContacts(): Promise<Contact[]> {
  const { data } = await apiClient.get<Contact[]>('/contacts');
  return data;
}

export async function searchContacts(q: string): Promise<ContactSearchResult[]> {
  const { data } = await apiClient.get<ContactSearchResult[]>('/contacts/search', { params: { q } });
  return data;
}

export async function sendContactRequest(email: string): Promise<Contact> {
  const { data } = await apiClient.post<Contact>('/contacts', { email });
  return data;
}

export async function patchContact(
  id: string,
  body: { status?: string; sharedCalendar?: boolean },
): Promise<Contact> {
  const { data } = await apiClient.patch<Contact>(`/contacts/${id}`, body);
  return data;
}

export async function deleteContact(id: string): Promise<void> {
  await apiClient.delete(`/contacts/${id}`);
}

export async function acceptContact(id: string): Promise<Contact> {
  return patchContact(id, { status: 'accepted' });
}

export async function declineContact(id: string): Promise<Contact> {
  return patchContact(id, { status: 'declined' });
}
