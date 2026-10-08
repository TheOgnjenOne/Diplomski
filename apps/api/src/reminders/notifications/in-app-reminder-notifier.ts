import { Injectable, Logger } from '@nestjs/common';
import { NotificationKind } from '@prisma/client';
import { NotificationsService } from '../../notifications/notifications.service';
import { notificationTexts } from '../../notifications/notification-texts';
import type { DueReminder } from '../reminder-repository.interface';
import type { ReminderNotifier } from './reminder-notifier.interface';
import { reminderEntityId, reminderTargetTitle } from './reminder-target';

/** In-app channel: persists a Notification row so the bell/toast can surface the fired reminder. */
@Injectable()
export class InAppReminderNotifier implements ReminderNotifier {
  private readonly logger = new Logger('ReminderNotifier:InApp');

  constructor(private readonly notifications: NotificationsService) {}

  async notify(reminder: DueReminder): Promise<void> {
    if (!reminder.channelInApp) return;
    const title = reminderTargetTitle(reminder);
    await this.notifications.create(reminder.userId, {
      title: notificationTexts.reminder(title),
      body: reminder.message,
      kind: NotificationKind.reminder,
      entityId: reminderEntityId(reminder),
    });
    this.logger.log(`In-app notification created for ${reminder.user.email}: "${title}".`);
  }
}
