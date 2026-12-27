import { activeLocaleTag } from '@/lib/i18n';
/** Pure month-grid math for the calendar. Monday-start, always 6 weeks for a stable layout. */

export interface DayCell {
  date: Date;
  /** Local "yyyy-MM-dd" — the bucketing key (events are grouped by their LOCAL start day). */
  key: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
}

/**
 * Short weekday names for the active locale, Monday first. Built from a known Monday
 * (2024-01-01) so the order never depends on the runtime's first-day-of-week setting.
 */
export function weekdayLabels(): string[] {
  const monday = new Date(2024, 0, 1);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.toLocaleDateString(activeLocaleTag(), { weekday: 'short' });
  });
}

/** A Date → local "yyyy-MM-dd" (never UTC, so day bucketing matches what the user sees). */
export function localDateKey(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** An event's local day bucket, derived from its ISO start time. */
export function eventDayKey(iso: string): string {
  return localDateKey(new Date(iso));
}

/** Builds a Monday-start month grid of 6 weeks (42 cells) around the given month. */
export function buildMonthGrid(year: number, month: number, today: Date = new Date()): DayCell[][] {
  const first = new Date(year, month, 1);
  // getDay(): 0=Sun..6=Sat → shift so Monday is column 0.
  const mondayOffset = (first.getDay() + 6) % 7;
  const start = new Date(year, month, 1 - mondayOffset);
  const todayKey = localDateKey(today);

  const weeks: DayCell[][] = [];
  for (let w = 0; w < 6; w += 1) {
    const row: DayCell[] = [];
    for (let d = 0; d < 7; d += 1) {
      const offset = w * 7 + d;
      const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + offset);
      const key = localDateKey(date);
      row.push({
        date,
        key,
        dayOfMonth: date.getDate(),
        inCurrentMonth: date.getMonth() === month,
        isToday: key === todayKey,
        isWeekend: d >= 5,
      });
    }
    weeks.push(row);
  }
  return weeks;
}

/** "June 2026" — capitalized month + year for the header. */
export function monthLabel(year: number, month: number): string {
  const label = new Date(year, month, 1).toLocaleDateString(activeLocaleTag(), {
    month: 'long',
    year: 'numeric',
  });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Returns { year, month } shifted by `delta` months, normalizing year rollover. */
export function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const base = new Date(year, month + delta, 1);
  return { year: base.getFullYear(), month: base.getMonth() };
}
