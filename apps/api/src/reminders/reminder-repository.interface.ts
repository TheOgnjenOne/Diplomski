import type { Prisma } from '@prisma/client';
import type { ReminderDeliveryPatch } from './notifications/reminder-notifier.interface';

/** Injection token + contract for reminder persistence — services depend on this, not Prisma (DIP). */
export const REMINDER_REPOSITORY = Symbol('REMINDER_REPOSITORY');

/** A reminder with its target (task OR event) eager-loaded — what the API returns. */
export type ReminderWithTargets = Prisma.ReminderGetPayload<{ include: { task: true; event: true } }>;

/** A due reminder enriched with target + owner — everything a notifier needs to dispatch. */
export type DueReminder = Prisma.ReminderGetPayload<{
  include: { task: true; event: true; user: true };
}>;

/** Resolved, validated fields the service hands the repository to persist a reminder. */
export interface CreateReminderData {
  taskId: string | null;
  eventId: string | null;
  reminderTime: Date;
  message: string | null;
  channelInApp: boolean;
  channelEmail: boolean;
}

export interface ReminderRepository {
  // --- User-scoped (IDOR convention): every method matches on id + userId. ---
  findManyByUser(userId: string): Promise<ReminderWithTargets[]>;
  findByIdForUser(id: string, userId: string): Promise<ReminderWithTargets | null>;
  create(userId: string, data: CreateReminderData): Promise<ReminderWithTargets>;
  update(id: string, userId: string, data: Prisma.ReminderUpdateInput): Promise<ReminderWithTargets>;
  delete(id: string, userId: string): Promise<void>;

  // --- System-level (intentionally NOT user-scoped): the scheduler runs across all users. ---
  findDuePending(now: Date): Promise<DueReminder[]>;
  saveDelivery(id: string, state: ReminderDeliveryPatch & { isSent: boolean }): Promise<void>;
}
