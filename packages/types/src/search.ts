import type { Task } from './task';
import type { CalendarEvent } from './calendar';
import type { Reminder } from './reminder';

export interface SearchResult {
  tasks: Task[];
  events: CalendarEvent[];
  reminders: Reminder[];
}
