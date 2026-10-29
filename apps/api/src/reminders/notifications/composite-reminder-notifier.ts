import { Injectable, Logger } from '@nestjs/common';
import type { DueReminder } from '../reminder-repository.interface';
import type { ReminderDelivery, ReminderNotifier } from './reminder-notifier.interface';
import { InAppReminderNotifier } from './in-app-reminder-notifier';
import { EmailReminderNotifier } from './email-reminder-notifier';

/**
 * Composite of per-channel notifiers (Strategy + Composite). Each child decides for itself whether
 * it applies (channel flag) and skips itself once delivered, so adding a channel = adding a child.
 * Channels run independently: one channel's failure never discards another's success, so the
 * merged patch keeps every delivered flag and a retry repeats only the channels still owed.
 * `done` is true only when every child is done; a child that throws counts as not done.
 */
@Injectable()
export class CompositeReminderNotifier implements ReminderNotifier {
  private readonly logger = new Logger('ReminderNotifier');
  private readonly channels: ReminderNotifier[];

  constructor(inApp: InAppReminderNotifier, email: EmailReminderNotifier) {
    this.channels = [inApp, email];
  }

  async notify(reminder: DueReminder): Promise<ReminderDelivery> {
    const results = await Promise.allSettled(this.channels.map((c) => c.notify(reminder)));
    const delivery: ReminderDelivery = { patch: {}, done: true };
    results.forEach((result, i) => {
      if (result.status === 'fulfilled') {
        Object.assign(delivery.patch, result.value.patch);
        delivery.done &&= result.value.done;
      } else {
        delivery.done = false;
        const channel = this.channels[i].constructor.name;
        this.logger.error(`${channel} failed for reminder ${reminder.id}; will retry.`, result.reason as Error);
      }
    });
    return delivery;
  }
}
