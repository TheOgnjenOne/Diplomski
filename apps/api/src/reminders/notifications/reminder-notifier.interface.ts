import type { Reminder } from '@prisma/client';
import type { DueReminder } from '../reminder-repository.interface';

/**
 * Strategy seam for delivering a fired reminder. A channel is a class implementing this contract;
 * the composite fans out to every channel, so adding one means no scheduler change.
 */
export const REMINDER_NOTIFIER = Symbol('REMINDER_NOTIFIER');

/** Per-channel delivery fields a notifier asks the scheduler to persist (subset of the row). */
export type ReminderDeliveryPatch = Partial<
  Pick<Reminder, 'inAppSent' | 'emailSent' | 'emailAttempts'>
>;

/** What one dispatch pass did for a reminder. */
export interface ReminderDelivery {
  /** Delivery state to persist even when another channel failed, so a retry never repeats it. */
  patch: ReminderDeliveryPatch;
  /** True when nothing more is owed: channel off, already delivered, delivered now, or given up. */
  done: boolean;
}

export interface ReminderNotifier {
  notify(reminder: DueReminder): Promise<ReminderDelivery>;
}
