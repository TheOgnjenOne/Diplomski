import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { NotificationsService } from '../notifications/notifications.service';
import type { DueReminder, ReminderRepository } from './reminder-repository.interface';
import type { ReminderDeliveryPatch } from './notifications/reminder-notifier.interface';
import { ReminderSchedulerService } from './reminder-scheduler.service';
import { CompositeReminderNotifier } from './notifications/composite-reminder-notifier';
import { InAppReminderNotifier } from './notifications/in-app-reminder-notifier';
import { EmailReminderNotifier, MAX_EMAIL_ATTEMPTS } from './notifications/email-reminder-notifier';

function dueReminder(overrides: Partial<DueReminder> = {}): DueReminder {
  return {
    id: 'rem-1',
    userId: 'user-1',
    taskId: 'task-1',
    eventId: null,
    reminderTime: new Date(Date.now() - 60_000),
    message: 'Test',
    channelInApp: true,
    channelEmail: true,
    isSent: false,
    inAppSent: false,
    emailSent: false,
    emailAttempts: 0,
    createdAt: new Date(Date.now() - 3_600_000),
    task: null,
    event: null,
    user: { id: 'user-1', email: 'ana@example.com' } as DueReminder['user'],
    ...overrides,
  };
}

/** In-memory stand-in for the reminders table: only the two scheduler methods are used. */
class FakeReminderRepository {
  readonly rows = new Map<string, DueReminder>();

  constructor(...reminders: DueReminder[]) {
    reminders.forEach((r) => this.rows.set(r.id, r));
  }

  async findDuePending(now: Date): Promise<DueReminder[]> {
    return [...this.rows.values()]
      .filter((r) => !r.isSent && r.reminderTime <= now)
      .map((r) => ({ ...r }));
  }

  async saveDelivery(id: string, state: ReminderDeliveryPatch & { isSent: boolean }): Promise<void> {
    const row = this.rows.get(id);
    if (!row) throw new Error(`No reminder ${id}`);
    this.rows.set(id, { ...row, ...state });
  }

  get(id = 'rem-1'): DueReminder {
    return this.rows.get(id)!;
  }
}

/**
 * Wires the real scheduler, composite and both channels; only the edges are stubbed:
 * the notification store and the SMTP transport (`sendMail` results are scripted per call).
 */
function setup(opts: { smtp: boolean; sendMail?: (call: number) => Promise<unknown> }, ...rows: DueReminder[]) {
  const repo = new FakeReminderRepository(...rows);
  const inAppCreated: unknown[] = [];
  const notifications = {
    create: async (...args: unknown[]) => void inAppCreated.push(args),
  } as unknown as NotificationsService;
  const env: Record<string, string> = opts.smtp ? { SMTP_HOST: 'smtp.test' } : {};
  const email = new EmailReminderNotifier({ get: (key: string) => env[key] } as unknown as ConfigService);
  let sendCalls = 0;
  if (opts.smtp) {
    (email as unknown as { transport: unknown }).transport = {
      sendMail: async () => {
        sendCalls++;
        return opts.sendMail ? opts.sendMail(sendCalls) : {};
      },
    };
  }
  const notifier = new CompositeReminderNotifier(new InAppReminderNotifier(notifications), email);
  const scheduler = new ReminderSchedulerService(repo as unknown as ReminderRepository, notifier);
  return { scheduler, repo, inAppCreated, sendCalls: () => sendCalls };
}

const smtpDown = () => Promise.reject(new Error('SMTP down'));

describe('ReminderSchedulerService', () => {
  before(() => Logger.overrideLogger(false));

  it('closes a reminder once every enabled channel delivered', async () => {
    const { scheduler, repo, inAppCreated, sendCalls } = setup({ smtp: true }, dueReminder());
    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, true);
    assert.equal(repo.get().inAppSent, true);
    assert.equal(repo.get().emailSent, true);
    assert.equal(inAppCreated.length, 1);
    assert.equal(sendCalls(), 1);
  });

  it('keeps the reminder open when email fails and retries without a duplicate in-app notification', async () => {
    const { scheduler, repo, inAppCreated, sendCalls } = setup(
      { smtp: true, sendMail: (call) => (call === 1 ? smtpDown() : Promise.resolve({})) },
      dueReminder(),
    );

    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, false, 'failed email must not mark the reminder sent');
    assert.equal(repo.get().inAppSent, true);
    assert.equal(repo.get().emailSent, false);
    assert.equal(repo.get().emailAttempts, 1);
    assert.equal(inAppCreated.length, 1);

    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, true);
    assert.equal(repo.get().emailSent, true);
    assert.equal(repo.get().emailAttempts, 2);
    assert.equal(inAppCreated.length, 1, 'in-app must not be repeated on retry');
    assert.equal(sendCalls(), 2);

    await scheduler.dispatchDue();
    assert.equal(sendCalls(), 2, 'a closed reminder is not dispatched again');
  });

  it('sends an email-only reminder on the second attempt', async () => {
    const { scheduler, repo, inAppCreated } = setup(
      { smtp: true, sendMail: (call) => (call === 1 ? smtpDown() : Promise.resolve({})) },
      dueReminder({ channelInApp: false }),
    );
    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, false);
    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, true);
    assert.equal(repo.get().emailSent, true);
    assert.equal(repo.get().emailAttempts, 2);
    assert.equal(inAppCreated.length, 0);
  });

  it(`gives up on email after ${MAX_EMAIL_ATTEMPTS} failed attempts and closes the reminder`, async () => {
    const { scheduler, repo, inAppCreated, sendCalls } = setup(
      { smtp: true, sendMail: smtpDown },
      dueReminder(),
    );
    for (let tick = 1; tick < MAX_EMAIL_ATTEMPTS; tick++) await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, false);
    assert.equal(repo.get().emailAttempts, MAX_EMAIL_ATTEMPTS - 1);

    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, true, 'closed so it does not spin forever');
    assert.equal(repo.get().emailSent, false, 'stays truthful: the email was never delivered');
    assert.equal(repo.get().emailAttempts, MAX_EMAIL_ATTEMPTS);
    assert.equal(inAppCreated.length, 1);

    await scheduler.dispatchDue();
    assert.equal(sendCalls(), MAX_EMAIL_ATTEMPTS, 'no attempts past the limit');
  });

  it('counts log-only email as delivered when SMTP is not configured', async () => {
    const { scheduler, repo, inAppCreated } = setup({ smtp: false }, dueReminder());
    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, true);
    assert.equal(repo.get().emailSent, true);
    assert.equal(repo.get().emailAttempts, 0);
    assert.equal(inAppCreated.length, 1);
  });

  it('handles reminders independently within one tick', async () => {
    const { scheduler, repo } = setup(
      { smtp: true, sendMail: smtpDown },
      dueReminder({ id: 'email-only', channelInApp: false }),
      dueReminder({ id: 'in-app-only', channelEmail: false }),
    );
    await scheduler.dispatchDue();
    assert.equal(repo.get('email-only').isSent, false);
    assert.equal(repo.get('in-app-only').isSent, true);
  });

  it('ignores reminders that are not due yet', async () => {
    const { scheduler, repo, inAppCreated } = setup(
      { smtp: true },
      dueReminder({ reminderTime: new Date(Date.now() + 3_600_000) }),
    );
    await scheduler.dispatchDue();
    assert.equal(repo.get().isSent, false);
    assert.equal(inAppCreated.length, 0);
  });
});
