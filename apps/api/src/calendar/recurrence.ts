import type { CalendarEvent } from '@prisma/client';

/** Occurrences are computed in a window around today (a year back, a year ahead), not from the
 * start of the series, so a daily meeting that has run for years never drops out of the calendar
 * or the free/busy check. The cap only bounds a single expansion (daily for two years). */
const MAX_OCCURRENCES = 2 * 366;
const YEAR_MS = 365 * 86_400_000;
const WEEKDAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

export type OccurrenceRow = CalendarEvent & { recurrenceParentId: string };

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Step to the next occurrence date (daily or weekly logic — caller iterates one day at a time). */
function dailyOccurrences(start: Date, until: Date, from: Date, freq: string, bydays: string[] | null): Date[] {
  // Determine which weekdays to emit.
  // For DAILY: all days (empty targetDays = no filter).
  // For WEEKLY with no BYDAY: same weekday as start.
  // For WEEKLY with BYDAY list: those weekdays only.
  const targetDays: number[] =
    freq === 'DAILY'
      ? []
      : bydays
        ? bydays.map((d) => WEEKDAY_CODES.indexOf(d as (typeof WEEKDAY_CODES)[number])).filter((d) => d >= 0)
        : [start.getDay()];

  const cur = new Date(start);
  const results: Date[] = [];
  while (cur <= until && results.length < MAX_OCCURRENCES) {
    if (cur >= from && (targetDays.length === 0 || targetDays.includes(cur.getDay()))) {
      results.push(new Date(cur));
    }
    cur.setDate(cur.getDate() + 1);
  }
  return results;
}

function monthlyOccurrences(start: Date, until: Date, from: Date): Date[] {
  const day = start.getDate();
  const results: Date[] = [];
  let y = start.getFullYear();
  let m = start.getMonth();
  while (results.length < MAX_OCCURRENCES) {
    const d = new Date(y, m, day, start.getHours(), start.getMinutes(), start.getSeconds(), start.getMilliseconds());
    if (d > until) break;
    // Validate the month has this day (JS Date rolls over for invalid days).
    if (d.getDate() === day && d >= from) results.push(d);
    m += 1;
    if (m > 11) { m = 0; y += 1; }
  }
  return results;
}

/**
 * Expands a recurring master event into virtual occurrences within [from, horizon] (by default a
 * year before and a year after now; free/busy passes its own range).
 * The master row itself is excluded from the result — every returned item has a synthetic id and
 * a recurrenceParentId pointing back to the master.
 */
export function expandRecurring(
  master: CalendarEvent,
  horizon: Date = new Date(Date.now() + YEAR_MS),
  from: Date = new Date(Date.now() - YEAR_MS),
): OccurrenceRow[] {
  if (!master.recurrenceRule) return [];

  const params: Record<string, string> = {};
  for (const part of master.recurrenceRule.split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0) params[part.slice(0, eq)] = part.slice(eq + 1);
  }
  const freq = params['FREQ'] ?? '';
  const bydays = params['BYDAY'] ? params['BYDAY'].split(',') : null;

  const until = master.recurrenceUntil
    ? new Date(Math.min(master.recurrenceUntil.getTime(), horizon.getTime()))
    : horizon;

  const durMs = master.endTime.getTime() - master.startTime.getTime();

  const dates =
    freq === 'MONTHLY'
      ? monthlyOccurrences(master.startTime, until, from)
      : dailyOccurrences(master.startTime, until, from, freq, bydays);

  return dates.slice(0, MAX_OCCURRENCES).map((start) => ({
    ...master,
    id: `${master.id}@${toDateKey(start)}`,
    startTime: start,
    endTime: new Date(start.getTime() + durMs),
    recurrenceParentId: master.id,
  }));
}
