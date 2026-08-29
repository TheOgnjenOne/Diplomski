import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { DueReminder } from '../reminder-repository.interface';
import type { ReminderNotifier } from './reminder-notifier.interface';
import { reminderTargetTitle } from './reminder-target';

/**
 * Email channel: sends via SMTP when `SMTP_HOST` is configured, otherwise logs the message so the
 * channel is demoable today and becomes real email the moment SMTP env vars are set (Mailpit/SMTP).
 * Send failures are caught and logged — email is best-effort and never blocks the scheduler.
 */
@Injectable()
export class EmailReminderNotifier implements ReminderNotifier {
  private readonly logger = new Logger('ReminderNotifier:Email');
  private readonly transport: Transporter | null;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    this.from = this.config.get<string>('SMTP_FROM') ?? 'AI Productivity Hub <no-reply@aph.local>';
    this.transport = this.buildTransport();
  }

  async notify(reminder: DueReminder): Promise<void> {
    if (!reminder.channelEmail) return;
    const title = reminderTargetTitle(reminder);
    const subject = `Reminder: ${title}`;
    const scheduled = reminder.reminderTime.toISOString();
    const text = reminder.message
      ? `${reminder.message}\n\nScheduled for ${scheduled}.`
      : `This is your reminder, scheduled for ${scheduled}.`;

    if (!this.transport) {
      this.logger.log(
        `[log-only, no SMTP] → ${reminder.user.email} | ${subject} | ${text.replace(/\n+/g, ' ')}`,
      );
      return;
    }
    try {
      await this.transport.sendMail({ from: this.from, to: reminder.user.email, subject, text });
      this.logger.log(`Email sent to ${reminder.user.email}: "${title}".`);
    } catch (error) {
      this.logger.error(`Email to ${reminder.user.email} failed.`, error as Error);
    }
  }

  private buildTransport(): Transporter | null {
    const host = this.config.get<string>('SMTP_HOST');
    if (!host) return null;
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');
    return createTransport({
      host,
      port: Number(this.config.get<string>('SMTP_PORT') ?? 587),
      secure: this.config.get<string>('SMTP_SECURE') === 'true',
      auth: user && pass ? { user, pass } : undefined,
    });
  }
}
