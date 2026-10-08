import { activeLocaleTag } from '@/lib/i18n';
import type { CalendarEvent } from '@aph/types';

/** "10:00" in local time. */
function time(iso: string, locale = activeLocaleTag()): string {
  return new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });
}

/** The compact label shown on an event chip: "All day" or "10:00". */
export function chipTime(event: CalendarEvent, allDayLabel = 'All day', locale = activeLocaleTag()): string {
  return event.isAllDay ? allDayLabel : time(event.startTime, locale);
}

/** Full time range for the detail view: "10:00–11:00" or "All day". */
export function eventTimeRange(event: CalendarEvent, allDayLabel = 'All day', locale = activeLocaleTag()): string {
  if (event.isAllDay) return allDayLabel;
  return `${time(event.startTime, locale)}–${time(event.endTime, locale)}`;
}

/** "Monday, June 1, 2026" — the human day heading. */
export function eventDayLabel(iso: string, locale = activeLocaleTag()): string {
  return new Date(iso).toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}
