import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { Prisma } from '@prisma/client';
import type { TasksService } from '../tasks/tasks.service';
import type { CalendarEventsService } from '../calendar/calendar-events.service';
import type { ReminderRepository, ReminderWithTargets } from './reminder-repository.interface';
import { RemindersService } from './reminders.service';

function setup() {
  const existing = {
    id: 'rem-1',
    userId: 'user-1',
    channelInApp: true,
    channelEmail: true,
    isSent: true,
    inAppSent: true,
    emailSent: false,
    emailAttempts: 10,
  } as ReminderWithTargets;
  const updates: Prisma.ReminderUpdateInput[] = [];
  const repo = {
    findByIdForUser: async () => existing,
    update: async (_id: string, _userId: string, data: Prisma.ReminderUpdateInput) => {
      updates.push(data);
      return existing;
    },
  } as unknown as ReminderRepository;
  const service = new RemindersService(repo, {} as TasksService, {} as CalendarEventsService);
  return { service, updates };
}

describe('RemindersService.update', () => {
  it('re-arms every channel and the email attempt budget when rescheduled', async () => {
    const { service, updates } = setup();
    const reminderTime = new Date(Date.now() + 3_600_000).toISOString();
    await service.update('rem-1', 'user-1', { reminderTime });
    assert.equal(updates.length, 1);
    assert.equal(updates[0].isSent, false);
    assert.equal(updates[0].inAppSent, false);
    assert.equal(updates[0].emailSent, false);
    assert.equal(updates[0].emailAttempts, 0);
  });

  it('leaves delivery state alone when only the message changes', async () => {
    const { service, updates } = setup();
    await service.update('rem-1', 'user-1', { message: 'Nova poruka' });
    assert.equal(updates[0].isSent, undefined);
    assert.equal(updates[0].inAppSent, undefined);
    assert.equal(updates[0].emailAttempts, undefined);
  });
});
