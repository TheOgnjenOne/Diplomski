import type {
  CreateTaskRequest,
  CreateTaskUpdateRequest,
  GuestResponse,
  InviteTaskGuestRequest,
  Task,
  TaskFilters,
  TaskGuest,
  TaskInvitation,
  TaskSentInvitation,
  TaskStatus,
  TaskUpdate,
  UpdateTaskRequest,
} from '@aph/types';
import { apiClient } from './client';

export async function fetchTasks(filters: TaskFilters = {}): Promise<Task[]> {
  const { data } = await apiClient.get<Task[]>('/tasks', { params: filters });
  return data;
}

export async function createTask(body: CreateTaskRequest): Promise<Task> {
  const { data } = await apiClient.post<Task>('/tasks', body);
  return data;
}

export async function updateTask(id: string, body: UpdateTaskRequest): Promise<Task> {
  const { data } = await apiClient.put<Task>(`/tasks/${id}`, body);
  return data;
}

export async function updateTaskStatus(id: string, status: TaskStatus): Promise<Task> {
  const { data } = await apiClient.patch<Task>(`/tasks/${id}/status`, { status });
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  await apiClient.delete(`/tasks/${id}`);
}

export async function fetchTaskGuests(taskId: string): Promise<TaskGuest[]> {
  const { data } = await apiClient.get<TaskGuest[]>(`/tasks/${taskId}/guests`);
  return data;
}

export async function inviteTaskGuest(taskId: string, body: InviteTaskGuestRequest): Promise<TaskGuest> {
  const { data } = await apiClient.post<TaskGuest>(`/tasks/${taskId}/guests`, body);
  return data;
}

export async function removeTaskGuest(taskId: string, guestId: string): Promise<void> {
  await apiClient.delete(`/tasks/${taskId}/guests/${guestId}`);
}

export async function fetchTaskInvitations(): Promise<TaskInvitation[]> {
  const { data } = await apiClient.get<TaskInvitation[]>('/tasks/task-invitations/me');
  return data;
}

export async function respondTaskInvitation(id: string, status: GuestResponse): Promise<TaskInvitation> {
  const { data } = await apiClient.patch<TaskInvitation>(`/tasks/task-invitations/${id}`, { status });
  return data;
}

export async function fetchTaskSentInvitations(): Promise<TaskSentInvitation[]> {
  const { data } = await apiClient.get<TaskSentInvitation[]>('/tasks/task-invitations/sent');
  return data;
}

export async function fetchContactTasks(contactUserId: string): Promise<Task[]> {
  const { data } = await apiClient.get<Task[]>(`/tasks/contact/${contactUserId}`);
  return data;
}

export async function fetchTaskUpdates(taskId: string): Promise<TaskUpdate[]> {
  const { data } = await apiClient.get<TaskUpdate[]>(`/tasks/${taskId}/updates`);
  return data;
}

export async function createTaskUpdate(taskId: string, body: CreateTaskUpdateRequest): Promise<TaskUpdate> {
  const { data } = await apiClient.post<TaskUpdate>(`/tasks/${taskId}/updates`, body);
  return data;
}
