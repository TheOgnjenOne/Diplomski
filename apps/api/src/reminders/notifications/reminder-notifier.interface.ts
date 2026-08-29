import type { DueReminder } from '../reminder-repository.interface';

/**
 * Strategy seam for delivering a fired reminder. The default impl logs; swapping in an
 * email/push channel later means binding a new class to this token — no scheduler change.
 */
export const REMINDER_NOTIFIER = Symbol('REMINDER_NOTIFIER');

export interface ReminderNotifier {
  notify(reminder: DueReminder): Promise<void>;
}
