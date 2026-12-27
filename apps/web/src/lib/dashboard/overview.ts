import type { CalendarEvent, Task } from '@aph/types';

type TFn = (key: 'overview.greetingMorning' | 'overview.greetingAfternoon' | 'overview.greetingEvening') => string;

/** Time-of-day greeting in local time, using the active locale's translation. */
export function greeting(t: TFn, now: Date = new Date()): string {
  const h = now.getHours();
  if (h < 12) return t('overview.greetingMorning');
  if (h < 18) return t('overview.greetingAfternoon');
  return t('overview.greetingEvening');
}

/** True when an ISO timestamp falls on the given local calendar day. */
function isSameLocalDay(iso: string, day: Date): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === day.getFullYear() &&
    d.getMonth() === day.getMonth() &&
    d.getDate() === day.getDate()
  );
}

/** Today's events, all-day first, then chronological by start. */
export function todaysEvents(events: CalendarEvent[], now: Date = new Date()): CalendarEvent[] {
  return events
    .filter((e) => isSameLocalDay(e.startTime, now))
    .sort((a, b) => {
      if (a.isAllDay !== b.isAllDay) return a.isAllDay ? -1 : 1;
      return a.startTime.localeCompare(b.startTime);
    });
}

export interface UpcomingTask {
  task: Task;
  overdue: boolean;
}

/**
 * Open tasks (not done) ordered for attention: overdue first, then by due date
 * (dated before undated), capped to keep the overview glanceable.
 */
export function upcomingTasks(
  tasks: Task[],
  limit = 5,
  now: number = Date.now(),
): UpcomingTask[] {
  return tasks
    .filter((t) => t.status !== 'done')
    .map((task) => ({
      task,
      overdue: task.dueDate ? new Date(task.dueDate).getTime() < now : false,
    }))
    .sort((a, b) => {
      if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
      const at = a.task.dueDate ? new Date(a.task.dueDate).getTime() : Infinity;
      const bt = b.task.dueDate ? new Date(b.task.dueDate).getTime() : Infinity;
      return at - bt;
    })
    .slice(0, limit);
}
