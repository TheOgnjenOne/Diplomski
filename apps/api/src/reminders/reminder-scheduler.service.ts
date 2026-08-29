import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { REMINDER_REPOSITORY, type ReminderRepository } from './reminder-repository.interface';
import { REMINDER_NOTIFIER, type ReminderNotifier } from './notifications/reminder-notifier.interface';

/**
 * Polls for unsent, due reminders once a minute and dispatches them through the notifier.
 * Delivery is at-least-once: rows are marked sent only after notification succeeds, so a
 * failed tick simply retries next minute.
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
      const results = await Promise.allSettled(due.map((reminder) => this.notifier.notify(reminder)));
      const sentIds = due
        .filter((_, i) => results[i].status === 'fulfilled')
        .map((r) => r.id);
      if (sentIds.length > 0) await this.reminders.markManySent(sentIds);
      const failed = due.length - sentIds.length;
      this.logger.log(`Reminders sent: ${sentIds.length}${failed > 0 ? `, failed (will retry): ${failed}` : ''}.`);
    } catch (error) {
      this.logger.error('Sending reminders failed; will retry.', error as Error);
    } finally {
      this.running = false;
    }
  }
}
