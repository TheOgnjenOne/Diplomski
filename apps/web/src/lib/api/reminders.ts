import type { CreateReminderRequest, Reminder, UpdateReminderRequest } from '@aph/types';
import { apiClient } from './client';

export async function fetchReminders(): Promise<Reminder[]> {
  const { data } = await apiClient.get<Reminder[]>('/reminders');
  return data;
}

export async function createReminder(body: CreateReminderRequest): Promise<Reminder> {
  const { data } = await apiClient.post<Reminder>('/reminders', body);
  return data;
}

export async function updateReminder(id: string, body: UpdateReminderRequest): Promise<Reminder> {
  const { data } = await apiClient.put<Reminder>(`/reminders/${id}`, body);
  return data;
}

export async function deleteReminder(id: string): Promise<void> {
  await apiClient.delete(`/reminders/${id}`);
}
