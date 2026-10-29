import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import {
  REMINDER_REPOSITORY,
  type DueReminder,
  type ReminderRepository,
} from './reminder-repository.interface';
import { REMINDER_NOTIFIER, type ReminderNotifier } from './notifications/reminder-notifier.interface';

/**
 * Polls for open (`isSent = false`), due reminders once a minute and dispatches them through the
 * notifier. Delivery state is tracked per channel and saved after every pass, so a retry repeats
 * only the channels that have not delivered yet (no duplicate in-app notification). A reminder is
 * closed (`isSent`) only when every enabled channel is done: in-app is retried until it succeeds,
 * email until it succeeds or MAX_EMAIL_ATTEMPTS is reached, after which it is given up and logged.
 */
@Injectable()
export class ReminderSchedulerService {
  private readonly logger = new Logger('ReminderScheduler');
  private running = false;

  constructor(
    @Inject(REMINDER_REPOSITORY) private readonly reminders: ReminderRepository,
    @Inject(REMINDER_NOTIFIER) private readonly notifier: ReminderNotifier,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async dispatchDue(): Promise<void> {
    // Skip overlapping ticks so a slow notifier can never double-dispatch the same batch.
    if (this.running) return;
    this.running = true;
    try {
      const due = await this.reminders.findDuePending(new Date());
      if (due.length === 0) return;
      const results = await Promise.allSettled(due.map((reminder) => this.dispatch(reminder)));
      const closed = results.filter((r) => r.status === 'fulfilled' && r.value).length;
      results.forEach((r, i) => {
        if (r.status === 'rejected') {
          this.logger.error(`Saving delivery of reminder ${due[i].id} failed; will retry.`, r.reason as Error);
        }
      });
      const open = due.length - closed;
      this.logger.log(`Reminders closed: ${closed}${open > 0 ? `, still open (will retry): ${open}` : ''}.`);
    } catch (error) {
      this.logger.error('Sending reminders failed; will retry.', error as Error);
    } finally {
      this.running = false;
    }
  }

  /** Notifies one reminder and persists its channel progress; resolves true if it is now closed. */
  private async dispatch(reminder: DueReminder): Promise<boolean> {
    const { patch, done } = await this.notifier.notify(reminder);
    // Nothing changed (e.g. in-app failed and email is off): no write, the row simply stays open.
    if (Object.keys(patch).length > 0 || done) {
      await this.reminders.saveDelivery(reminder.id, { ...patch, isSent: done });
    }
    return done;
  }
}
