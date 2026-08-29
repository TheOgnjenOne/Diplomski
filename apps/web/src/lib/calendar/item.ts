import type { CalendarEvent, Invitation, Task } from '@aph/types';
import { eventDayKey } from './month';

/** A thing rendered on the grid: an owned event, or an accepted invitation (carries the invitation for RSVP). */
export interface CalendarItem {
  event: CalendarEvent;
  invitation?: Invitation;
}

/** Merges owned events + accepted invitations, bucketed by local start day and sorted within each day. */
export function buildItemMap(
  events: CalendarEvent[],
  invitations: Invitation[],
): Map<string, CalendarItem[]> {
  const items: CalendarItem[] = [
    ...events.map((event) => ({ event })),
    ...invitations
      .filter((invitation) => invitation.status === 'accepted')
      .map((invitation) => ({ event: invitation.event, invitation })),
  ];

  const map = new Map<string, CalendarItem[]>();
  for (const item of items) {
    const key = eventDayKey(item.event.startTime);
    const bucket = map.get(key);
    if (bucket) bucket.push(item);
    else map.set(key, [item]);
  }

  for (const bucket of map.values()) {
    bucket.sort((a, b) => {
      if (a.event.isAllDay !== b.event.isAllDay) return a.event.isAllDay ? -1 : 1;
      return a.event.startTime.localeCompare(b.event.startTime);
    });
  }
  return map;
}

/** Buckets tasks-with-a-due-date by their local due day, so the calendar can show them with a category dot. */
export function buildTaskMap(tasks: Task[]): Map<string, Task[]> {
  const map = new Map<string, Task[]>();
  for (const task of tasks) {
    if (!task.dueDate || !task.showOnCalendar) continue;
    const key = eventDayKey(task.dueDate);
    const bucket = map.get(key);
    if (bucket) bucket.push(task);
    else map.set(key, [task]);
  }
  for (const bucket of map.values()) {
    bucket.sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''));
  }
  return map;
}
