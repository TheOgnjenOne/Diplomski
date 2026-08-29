import type { DueReminder } from '../reminder-repository.interface';

/** The display title of whichever target a fired reminder points at. */
export function reminderTargetTitle(reminder: DueReminder): string {
  return reminder.task?.title ?? reminder.event?.title ?? 'Reminder';
}

/** The id of the target entity (for deep-linking from a notification); null if somehow untargeted. */
export function reminderEntityId(reminder: DueReminder): string | null {
  return reminder.taskId ?? reminder.eventId ?? null;
}
