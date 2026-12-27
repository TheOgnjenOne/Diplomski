import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createTransport, type Transporter } from 'nodemailer';
import type { DueReminder } from '../reminder-repository.interface';
import type { ReminderDelivery, ReminderNotifier } from './reminder-notifier.interface';
import { reminderTargetTitle } from './reminder-target';
import { emailTexts } from '../../notifications/notification-texts';

/**
 * Upper bound on SMTP attempts per reminder. The scheduler ticks once a minute, so a failing
 * mailbox is retried for about ten minutes before the email is given up.
 */
export const MAX_EMAIL_ATTEMPTS = 10;

/**
 * Email channel: sends via SMTP when `SMTP_HOST` is configured, otherwise logs the message so the
 * channel is demoable today and becomes real email the moment SMTP env vars are set (Mailpit/SMTP).
 * Log-only mode counts as delivered. A failed send is NOT delivered: `emailAttempts` grows and the
 * scheduler retries next tick. After MAX_EMAIL_ATTEMPTS failures the email is given up (logged as
 * an error with reminder id + address) and the channel reports done, so the reminder can close.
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

  async notify(reminder: DueReminder): Promise<ReminderDelivery> {
    if (!reminder.channelEmail || reminder.emailSent) return { patch: {}, done: true };
    // Already given up in an earlier tick (another channel kept the reminder open): don't resend.
    if (reminder.emailAttempts >= MAX_EMAIL_ATTEMPTS) return { patch: {}, done: true };

    const title = reminderTargetTitle(reminder);
    const subject = emailTexts.reminderSubject(title);
    const text = emailTexts.reminderBody(reminder.message, reminder.reminderTime);

    if (!this.transport) {
      this.logger.log(
        `[log-only, no SMTP] → ${reminder.user.email} | ${subject} | ${text.replace(/\n+/g, ' ')}`,
      );
      return { patch: { emailSent: true }, done: true };
    }

    const attempt = reminder.emailAttempts + 1;
    try {
      await this.transport.sendMail({ from: this.from, to: reminder.user.email, subject, text });
      this.logger.log(`Email sent to ${reminder.user.email}: "${title}" (attempt ${attempt}).`);
      return { patch: { emailSent: true, emailAttempts: attempt }, done: true };
    } catch (error) {
      if (attempt >= MAX_EMAIL_ATTEMPTS) {
        this.logger.error(
          `Email for reminder ${reminder.id} to ${reminder.user.email} failed ${attempt} times; giving up.`,
          error as Error,
        );
        return { patch: { emailAttempts: attempt }, done: true };
      }
      this.logger.warn(
        `Email for reminder ${reminder.id} to ${reminder.user.email} failed ` +
          `(attempt ${attempt}/${MAX_EMAIL_ATTEMPTS}); will retry: ${(error as Error).message}`,
      );
      return { patch: { emailAttempts: attempt }, done: false };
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
