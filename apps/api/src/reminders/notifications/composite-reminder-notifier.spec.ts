import { before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import type { NotificationsService } from '../../notifications/notifications.service';
import type { DueReminder } from '../reminder-repository.interface';
import { CompositeReminderNotifier } from './composite-reminder-notifier';
import { InAppReminderNotifier } from './in-app-reminder-notifier';
import { EmailReminderNotifier, MAX_EMAIL_ATTEMPTS } from './email-reminder-notifier';

function dueReminder(overrides: Partial<DueReminder> = {}): DueReminder {
  return {
    id: 'rem-1',
    userId: 'user-1',
    taskId: 'task-1',
    eventId: null,
    reminderTime: new Date('2026-10-27T09:00:00Z'),
    message: 'Test',
    channelInApp: true,
    channelEmail: true,
    isSent: false,
    inAppSent: false,
    emailSent: false,
    emailAttempts: 0,
    createdAt: new Date('2026-10-26T09:00:00Z'),
    task: null,
    event: null,
    user: { id: 'user-1', email: 'ana@example.com' } as DueReminder['user'],
    ...overrides,
  };
}

/** Real channels with stubbed edges: notifications store + SMTP transport. */
function build(opts: { smtp: boolean; sendMail?: () => Promise<unknown>; createNotification?: () => Promise<unknown> }) {
  const created: unknown[] = [];
  const notifications = {
    create: async (...args: unknown[]) => {
      if (opts.createNotification) await opts.createNotification();
      created.push(args);
    },
  } as unknown as NotificationsService;
  const env: Record<string, string> = opts.smtp ? { SMTP_HOST: 'smtp.test' } : {};
  const config = { get: (key: string) => env[key] } as unknown as ConfigService;
  const email = new EmailReminderNotifier(config);
  let sendCalls = 0;
  if (opts.smtp) {
    (email as unknown as { transport: unknown }).transport = {
      sendMail: async () => {
        sendCalls++;
        return opts.sendMail ? opts.sendMail() : {};
      },
    };
  }
  const composite = new CompositeReminderNotifier(new InAppReminderNotifier(notifications), email);
  return { composite, created, sendCalls: () => sendCalls };
}

describe('CompositeReminderNotifier', () => {
  before(() => Logger.overrideLogger(false));

  it('delivers both channels and reports done', async () => {
    const { composite, created, sendCalls } = build({ smtp: true });
    const result = await composite.notify(dueReminder());
    assert.deepEqual(result, { patch: { inAppSent: true, emailSent: true, emailAttempts: 1 }, done: true });
    assert.equal(created.length, 1);
    assert.equal(sendCalls(), 1);
  });

  it('keeps the in-app flag when email fails, and reports not done', async () => {
    const { composite, created } = build({
      smtp: true,
      sendMail: () => Promise.reject(new Error('SMTP down')),
    });
    const result = await composite.notify(dueReminder());
    assert.deepEqual(result, { patch: { inAppSent: true, emailAttempts: 1 }, done: false });
    assert.equal(created.length, 1);
  });

  it('keeps the email flag when in-app throws, and reports not done', async () => {
    const { composite, created } = build({
      smtp: true,
      createNotification: () => Promise.reject(new Error('DB down')),
    });
    const result = await composite.notify(dueReminder());
    assert.deepEqual(result, { patch: { emailSent: true, emailAttempts: 1 }, done: false });
    assert.equal(created.length, 0);
  });

  it('skips channels that already delivered', async () => {
    const { composite, created, sendCalls } = build({ smtp: true });
    const result = await composite.notify(dueReminder({ inAppSent: true, emailSent: true }));
    assert.deepEqual(result, { patch: {}, done: true });
    assert.equal(created.length, 0);
    assert.equal(sendCalls(), 0);
  });

  it('skips disabled channels', async () => {
    const { composite, created, sendCalls } = build({ smtp: true });
    const result = await composite.notify(dueReminder({ channelEmail: false }));
    assert.deepEqual(result, { patch: { inAppSent: true }, done: true });
    assert.equal(created.length, 1);
    assert.equal(sendCalls(), 0);
  });

  it('gives up on email at the attempt limit and reports done', async () => {
    const { composite } = build({ smtp: true, sendMail: () => Promise.reject(new Error('SMTP down')) });
    const result = await composite.notify(
      dueReminder({ inAppSent: true, emailAttempts: MAX_EMAIL_ATTEMPTS - 1 }),
    );
    assert.deepEqual(result, { patch: { emailAttempts: MAX_EMAIL_ATTEMPTS }, done: true });
  });

  it('does not resend an email that was already given up', async () => {
    const { composite, sendCalls } = build({ smtp: true });
    const result = await composite.notify(dueReminder({ emailAttempts: MAX_EMAIL_ATTEMPTS }));
    assert.deepEqual(result, { patch: { inAppSent: true }, done: true });
    assert.equal(sendCalls(), 0);
  });

  it('counts log-only email (no SMTP) as delivered', async () => {
    const { composite } = build({ smtp: false });
    const result = await composite.notify(dueReminder());
    assert.deepEqual(result, { patch: { inAppSent: true, emailSent: true }, done: true });
  });
});
