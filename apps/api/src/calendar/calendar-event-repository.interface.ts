import type { CalendarEvent, Prisma } from '@prisma/client';

/** Injection token + contract for calendar event persistence — services depend on this, not Prisma (DIP). */
export const CALENDAR_EVENT_REPOSITORY = Symbol('CALENDAR_EVENT_REPOSITORY');

/**
 * Access is split by intent:
 * - `Owned` methods match only the owner — used for every mutation and the personal list.
 * - `Viewable` matches the owner OR any invited guest — used for reads, so a guest can see
 *   the event they must accept or decline.
 */
/** A busy time block (start/end only) — no title, for privacy-safe free-busy. */
export type BusyBlock = Pick<CalendarEvent, 'startTime' | 'endTime'>;

export interface CalendarEventRepository {
  findManyOwnedByUser(userId: string): Promise<CalendarEvent[]>;
  /** Returns public (non-private) events owned by any user — for contact-events panel. */
  findPublicByUser(userId: string): Promise<CalendarEvent[]>;
  /** Timed events (owned or accepted-as-guest) for a user overlapping [start, end) — free-busy source. */
  /**
   * Timed events the user is booked on that could touch [start, end): non-recurring ones that
   * overlap it, plus every recurring master whose series can still reach into it. Recurring
   * masters are returned unexpanded — the service expands them and keeps what really overlaps.
   */
  findBookedInRange(userId: string, start: Date, end: Date): Promise<CalendarEvent[]>;
  /** Same candidates as `findBookedInRange`, but all-day events included — the assistant's schedule source. */
  findVisibleInRange(userId: string, start: Date, end: Date): Promise<CalendarEvent[]>;
  findByIdOwnedByUser(id: string, userId: string): Promise<CalendarEvent | null>;
  findByIdViewableByUser(id: string, userId: string): Promise<CalendarEvent | null>;
  countByUser(userId: string): Promise<number>;
  create(userId: string, data: Prisma.CalendarEventCreateWithoutUserInput): Promise<CalendarEvent>;
  update(id: string, userId: string, data: Prisma.CalendarEventUpdateInput): Promise<CalendarEvent>;
  delete(id: string, userId: string): Promise<void>;
}
