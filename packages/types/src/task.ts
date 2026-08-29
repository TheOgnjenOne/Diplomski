/** Task contracts shared by the API and the web client. */

import type { Category } from './category';

export const TASK_STATUSES = ['pending', 'in_progress', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ['low', 'medium', 'high'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** Optional start date/time — when the task begins. */
  startDate: string | null;
  dueDate: string | null;
  /** The category this task belongs to, or null when uncategorized. */
  category: Category | null;
  /** When true, a task with a due date also appears on the calendar. */
  showOnCalendar: boolean;
  /** When true, hidden from contacts' availability views. */
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
  updatesCount: number;
}

export interface CreateTaskRequest {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  startDate?: string | null;
  dueDate?: string | null;
  categoryId?: string | null;
  showOnCalendar?: boolean;
  isPrivate?: boolean;
}

export interface UpdateTaskRequest {
  title?: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  startDate?: string | null;
  dueDate?: string | null;
  categoryId?: string | null;
  showOnCalendar?: boolean;
  isPrivate?: boolean;
}

export interface UpdateTaskStatusRequest {
  status: TaskStatus;
}

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  categoryId?: string;
}

/** A user invited to collaborate on a task. */
export interface TaskGuest {
  id: string;
  taskId: string;
  email: string;
  fullName: string | null;
  status: import('./calendar').GuestStatus;
  createdAt: string;
}

/** A task invitation from the invitee's perspective. */
export interface TaskInvitation {
  id: string;
  status: import('./calendar').GuestStatus;
  task: Task;
  organizer: { email: string; fullName: string | null };
  createdAt: string;
}

/** A task invitation from the task-owner's perspective (sent invitation). */
export interface TaskSentInvitation {
  id: string;
  status: import('./calendar').GuestStatus;
  task: { id: string; title: string };
  invitee: { email: string; fullName: string | null };
  createdAt: string;
}

export interface InviteTaskGuestRequest {
  email: string;
}

export interface TaskUpdate {
  id: string;
  taskId: string;
  content: string;
  author: { email: string; fullName: string | null };
  createdAt: string;
}

export interface CreateTaskUpdateRequest {
  content: string;
}
