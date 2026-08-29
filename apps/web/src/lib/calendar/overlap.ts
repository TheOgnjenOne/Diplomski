/** Pure interval-intersection helpers for the free-busy overlap overlay. */

import type { BusyInterval, CalendarEvent } from '@aph/types';
import type { CalendarItem } from './item';

interface Span {
  start: number;
  end: number;
}

/** True when two half-open intervals [start, end) share any time. */
export function intervalsOverlap(a: Span, b: Span): boolean {
  return a.start < b.end && b.start < a.end;
}

const eventSpan = (event: CalendarEvent): Span => ({
  start: new Date(event.startTime).getTime(),
  end: new Date(event.endTime).getTime(),
});

const busySpan = (busy: BusyInterval): Span => ({
  start: new Date(busy.startTime).getTime(),
  end: new Date(busy.endTime).getTime(),
});

/** True when a person's busy block collides with any of my timed events (a scheduling conflict). */
export function busyConflictsWithMine(busy: BusyInterval, myItems: CalendarItem[]): boolean {
  const span = busySpan(busy);
  return myItems.some((item) => !item.event.isAllDay && intervalsOverlap(span, eventSpan(item.event)));
}

/** Returns the first of my timed events that conflicts with the busy block, or null. */
export function busyConflictingItem(busy: BusyInterval, myItems: CalendarItem[]): CalendarItem | null {
  const span = busySpan(busy);
  return myItems.find((item) => !item.event.isAllDay && intervalsOverlap(span, eventSpan(item.event))) ?? null;
}
