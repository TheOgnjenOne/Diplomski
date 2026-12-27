import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { CalendarEvent } from '@prisma/client';
import { expandRecurring } from './recurrence';

const DAY = 86_400_000;

function master(start: Date, rule: string, until: Date | null = null): CalendarEvent {
  return {
    id: 'm1',
    userId: 'u1',
    title: 'Daily stand-up',
    description: null,
    location: null,
    startTime: start,
    endTime: new Date(start.getTime() + 15 * 60_000),
    isAllDay: false,
    isPrivate: false,
    recurrenceRule: rule,
    recurrenceUntil: until,
    createdAt: start,
    updatedAt: start,
  } as unknown as CalendarEvent;
}

describe('expandRecurring', () => {
  it('keeps a daily series that started years ago visible around today', () => {
    const start = new Date(Date.now() - 3 * 365 * DAY);
    const occ = expandRecurring(master(start, 'FREQ=DAILY'));
    const now = Date.now();
    assert.ok(occ.some((o) => Math.abs(o.startTime.getTime() - now) < DAY), 'an occurrence near today exists');
    assert.ok(occ.some((o) => o.startTime.getTime() > now + 300 * DAY), 'occurrences reach almost a year ahead');
    assert.ok(occ.every((o) => o.startTime.getTime() >= now - 366 * DAY), 'nothing older than a year back');
  });

  it('expands only inside an explicit range (free/busy)', () => {
    const start = new Date(Date.now() - 800 * DAY);
    const from = new Date(Date.now() + 400 * DAY);
    const to = new Date(from.getTime() + 7 * DAY);
    const occ = expandRecurring(master(start, 'FREQ=DAILY'), to, from);
    assert.ok(occ.length >= 7 && occ.length <= 8);
    assert.ok(occ.every((o) => o.startTime >= from && o.startTime <= to));
  });

  it('respects the series end date', () => {
    const start = new Date(Date.now() - 10 * DAY);
    const until = new Date(Date.now() + 5 * DAY);
    const occ = expandRecurring(master(start, 'FREQ=DAILY', until));
    assert.ok(occ.every((o) => o.startTime <= until));
    assert.ok(occ.length >= 15 && occ.length <= 16);
  });

  it('monthly series keeps its day of month', () => {
    const start = new Date(2020, 0, 15, 9, 0);
    const occ = expandRecurring(master(start, 'FREQ=MONTHLY'));
    assert.ok(occ.length >= 23 && occ.length <= 25);
    assert.ok(occ.every((o) => o.startTime.getDate() === 15));
  });
});
