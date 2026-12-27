import { Inject, Injectable } from '@nestjs/common';
import type { Notification } from '@prisma/client';
import {
  NOTIFICATION_REPOSITORY,
  type CreateNotificationData,
  type NotificationRepository,
} from './notification-repository.interface';
import { NotificationNotFoundException } from './exceptions/notification-not-found.exception';

@Injectable()
export class NotificationsService {
  /** The bell shows a recent window, not the full history. */
  private static readonly LIST_LIMIT = 50;

  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
  ) {}

  list(userId: string): Promise<Notification[]> {
    return this.notifications.findManyByUser(userId, NotificationsService.LIST_LIMIT);
  }

  unreadCount(userId: string): Promise<number> {
    return this.notifications.countUnread(userId);
  }

  /** System-level: called by the in-app reminder notifier when a reminder fires. */
  create(userId: string, data: CreateNotificationData): Promise<Notification> {
    return this.notifications.create(userId, data);
  }

  async markRead(id: string, userId: string): Promise<Notification> {
    await this.assertOwned(id, userId);
    return this.notifications.markRead(id, userId);
  }

  markAllRead(userId: string): Promise<number> {
    return this.notifications.markAllRead(userId);
  }

  /** Throws 404 unless the notification exists and belongs to the user. */
  private async assertOwned(id: string, userId: string): Promise<Notification> {
    const notification = await this.notifications.findByIdForUser(id, userId);
    if (!notification) {
      throw new NotificationNotFoundException();
    }
    return notification;
  }
}
