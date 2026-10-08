/** Pure date math for the week and day calendar views (Monday-start, mirroring month.ts). */

import { activeLocaleTag } from '@/lib/i18n';
import { localDateKey, type DayCell } from './month';

export const CALENDAR_VIEWS = ['month', 'week', 'day'] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

function toCell(date: Date, todayKey: string): DayCell {
  const key = localDateKey(date);
  const weekday = (date.getDay() + 6) % 7;
  return {
    date,
    key,
    dayOfMonth: date.getDate(),
    inCurrentMonth: true,
    isToday: key === todayKey,
    isWeekend: weekday >= 5,
  };
}

/** The Monday-start week containing `anchor`, as 7 day cells. */
export function buildWeekDays(anchor: Date, today: Date = new Date()): DayCell[] {
  const mondayOffset = (anchor.getDay() + 6) % 7;
  const monday = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate() - mondayOffset);
  const todayKey = localDateKey(today);
  return Array.from({ length: 7 }, (_, i) =>
    toCell(new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i), todayKey),
  );
}

/** A single day cell for the day view. */
export function buildSingleDay(anchor: Date, today: Date = new Date()): DayCell[] {
  return [toCell(new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate()), localDateKey(today))];
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** How far prev/next jumps for each view, in a cursor-shifting function. */
export function shiftCursor(view: CalendarView, cursor: Date, delta: number): Date {
  if (view === 'month') return new Date(cursor.getFullYear(), cursor.getMonth() + delta, 1);
  return addDays(cursor, view === 'week' ? delta * 7 : delta);
}

const shortDay = (d: Date): string => d.toLocaleDateString(activeLocaleTag(), { month: 'short', day: 'numeric' });

/** The header title for the current view: "June 2026", "Jun 8 – 14, 2026", "Monday, June 8, 2026". */
export function viewLabel(view: CalendarView, cursor: Date): string {
  if (view === 'month') {
    return cursor.toLocaleDateString(activeLocaleTag(), { month: 'long', year: 'numeric' });
  }
  if (view === 'week') {
    const days = buildWeekDays(cursor);
    const first = days[0].date;
    const last = days[6].date;
    // Built by hand: asking Intl for {day, year} without a month yields a nonsense
    // fallback pattern in sr-Latn ("2026. (dan: 27)"), so the parts are composed here.
    const tag = activeLocaleTag();
    const month = (d: Date): string => d.toLocaleDateString(tag, { month: 'short' });
    const sameMonth = first.getMonth() === last.getMonth();
    const head = `${first.getDate()}. ${sameMonth ? '' : month(first) + ' '}`.trim();
    const tail = `${last.getDate()}. ${month(last)} ${last.getFullYear()}.`;
    return `${head} – ${tail}`;
  }
  return cursor.toLocaleDateString(activeLocaleTag(), {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}
