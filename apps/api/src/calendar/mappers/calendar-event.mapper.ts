import type { CalendarEvent as CalendarEventEntity } from '@prisma/client';
import type { CalendarEvent } from '@aph/types';
import type { EventRow } from '../calendar-events.service';

/** Maps the persistence entity (or a virtual occurrence row) to the public contract. */
export function toCalendarEventDto(event: EventRow, currentUserId: string): CalendarEvent {
  return {
    id: event.id,
    title: event.title,
    startTime: event.startTime.toISOString(),
    endTime: event.endTime.toISOString(),
    location: event.location,
    description: event.description,
    isAllDay: event.isAllDay,
    isOwner: event.userId === currentUserId,
    recurrenceRule: event.recurrenceRule ?? null,
    recurrenceUntil: event.recurrenceUntil?.toISOString() ?? null,
    recurrenceParentId: event.recurrenceParentId ?? null,
    isPrivate: event.isPrivate,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

/** Overload for a plain Prisma entity (no recurrenceParentId). */
export function toCalendarEventDtoPlain(
  event: CalendarEventEntity,
  currentUserId: string,
): CalendarEvent {
  return toCalendarEventDto(event, currentUserId);
}
