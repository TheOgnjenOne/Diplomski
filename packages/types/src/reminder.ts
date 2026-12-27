/** Reminder contracts shared by the API and the web client. */

/** The task a reminder points at — embedded so the client can render it without a second fetch. */
export interface ReminderTaskRef {
  id: string;
  title: string;
}

/** The calendar event a reminder points at — a reminder targets a task OR an event, never both. */
export interface ReminderEventRef {
  id: string;
  title: string;
}

export interface Reminder {
  id: string;
  reminderTime: string;
  /** Optional note carried into the notification ("bring the printed draft"). */
  message: string | null;
  /** Delivery channels; in-app is on by default, email opt-in. */
  channelInApp: boolean;
  channelEmail: boolean;
  /** Flipped to true by the scheduler once the reminder has fired; never set by the client. */
  isSent: boolean;
  /** Exactly one of task/event is set — the reminder's target. */
  task: ReminderTaskRef | null;
  event: ReminderEventRef | null;
  createdAt: string;
}

export interface CreateReminderRequest {
  /** Provide exactly one of taskId / eventId — the reminder's target. */
  taskId?: string;
  eventId?: string;
  reminderTime: string;
  message?: string | null;
  channelInApp?: boolean;
  channelEmail?: boolean;
}

export interface UpdateReminderRequest {
  /** Provide at most one of taskId / eventId to re-target the reminder. */
  taskId?: string;
  eventId?: string;
  reminderTime?: string;
  message?: string | null;
  channelInApp?: boolean;
  channelEmail?: boolean;
}

/**
 * Lead-time presets for "remind me N before" pickers. `minutes` is how long before the base
 * time (a task's due date or an event's start) the reminder fires; 0 = at the exact time.
 */
export const REMINDER_OFFSETS = [
  { minutes: 0, label: 'At time' },
  { minutes: 5, label: '5 minutes before' },
  { minutes: 10, label: '10 minutes before' },
  { minutes: 15, label: '15 minutes before' },
  { minutes: 30, label: '30 minutes before' },
  { minutes: 60, label: '1 hour before' },
  { minutes: 120, label: '2 hours before' },
  { minutes: 1440, label: '1 day before' },
] as const;

export type ReminderOffset = (typeof REMINDER_OFFSETS)[number];
