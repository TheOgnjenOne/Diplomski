import type { Notification, NotificationKind } from '@prisma/client';

/** Injection token + contract for notification persistence — services depend on this, not Prisma (DIP). */
export const NOTIFICATION_REPOSITORY = Symbol('NOTIFICATION_REPOSITORY');

/** What the in-app notifier hands over to persist a new notification. */
export interface CreateNotificationData {
  title: string;
  body?: string | null;
  kind: NotificationKind;
  entityId?: string | null;
}

/** Every method is scoped by `userId` so a user can never reach another user's notifications. */
export interface NotificationRepository {
  findManyByUser(userId: string, limit: number): Promise<Notification[]>;
  findByIdForUser(id: string, userId: string): Promise<Notification | null>;
  countUnread(userId: string): Promise<number>;
  create(userId: string, data: CreateNotificationData): Promise<Notification>;
  markRead(id: string, userId: string): Promise<Notification>;
  /** Marks every unread notification read; returns how many were affected. */
  markAllRead(userId: string): Promise<number>;
}
