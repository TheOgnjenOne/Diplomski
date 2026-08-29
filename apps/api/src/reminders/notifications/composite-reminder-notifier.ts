import { Injectable } from '@nestjs/common';
import type { DueReminder } from '../reminder-repository.interface';
import type { ReminderNotifier } from './reminder-notifier.interface';
import { InAppReminderNotifier } from './in-app-reminder-notifier';
import { EmailReminderNotifier } from './email-reminder-notifier';

/**
 * Composite of per-channel notifiers (Strategy + Composite). Each child decides for itself whether
 * it applies (based on the reminder's channel flags), so adding a channel = adding a child here.
 * In-app persistence errors bubble up (scheduler retries, at-least-once); email is best-effort.
 */
@Injectable()
export class CompositeReminderNotifier implements ReminderNotifier {
  private readonly channels: ReminderNotifier[];

  constructor(inApp: InAppReminderNotifier, email: EmailReminderNotifier) {
    this.channels = [inApp, email];
  }

  async notify(reminder: DueReminder): Promise<void> {
    await Promise.all(this.channels.map((channel) => channel.notify(reminder)));
  }
}
