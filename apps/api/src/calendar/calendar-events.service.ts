import { Inject, Injectable } from '@nestjs/common';
import type { CalendarEvent, Prisma } from '@prisma/client';
import type { FreeBusyResponse } from '@aph/types';
import { UsersService } from '../users/users.service';
import {
  CALENDAR_EVENT_REPOSITORY,
  type CalendarEventRepository,
} from './calendar-event-repository.interface';
import { CalendarEventNotFoundException } from './exceptions/calendar-event-not-found.exception';
import { EventLimitReachedException } from './exceptions/event-limit-reached.exception';
import { InvalidEventTimeException } from './exceptions/invalid-event-time.exception';
import { CalendarNotSharedException } from './exceptions/calendar-not-shared.exception';
import type { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import type { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';
import { expandRecurring, type OccurrenceRow } from './recurrence';
import { PrismaService } from '../prisma/prisma.service';

/** Spec §7: maximum number of calendar events a single user may own. */
const MAX_EVENTS_PER_USER = 500;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Longest free/busy window a single request may scan — two months, so "the whole month" works
 * (including a month view's leading/trailing days) while an absurd range stays bounded.
 */
const MAX_FREE_BUSY_DAYS = 62;

export type EventRow = CalendarEvent & { recurrenceParentId?: string | null };

@Injectable()
export class CalendarEventsService {
  constructor(
    @Inject(CALENDAR_EVENT_REPOSITORY) private readonly events: CalendarEventRepository,
    private readonly users: UsersService,
    private readonly prisma: PrismaService,
  ) {}

  /** Returns owned events, with recurring masters replaced by their virtual occurrences. */
  async list(userId: string): Promise<EventRow[]> {
    const masters = await this.events.findManyOwnedByUser(userId);
    const result: EventRow[] = [];
    for (const master of masters) {
      if (master.recurrenceRule) {
        const occurrences: OccurrenceRow[] = expandRecurring(master);
        result.push(...occurrences);
      } else {
        result.push(master);
      }
    }
    return result;
  }

  /**
   * Everything on the user's calendar that touches [start, end): owned events plus events of other
   * users the user accepted as a guest, all-day ones included, recurring series expanded inside the
   * range. This is what the assistant's schedule tools read, so "what do I have on Friday" also
   * covers meetings someone else organised.
   */
  async listInRange(userId: string, start: Date, end: Date): Promise<EventRow[]> {
    const rows = await this.events.findVisibleInRange(userId, start, end);
    const result: EventRow[] = [];
    for (const event of rows) {
      const candidates: EventRow[] = event.recurrenceRule ? expandRecurring(event, end, start) : [event];
      for (const occurrence of candidates) {
        if (occurrence.startTime < end && occurrence.endTime > start) result.push(occurrence);
      }
    }
    return result.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  /**
   * A registered person's busy blocks for the day starting at `dateIso` (their local midnight sent
   * by the client). Times only, no titles — privacy-safe availability, like Google's free-busy.
   *
   * Access is NOT public: the person must have shared their calendar with `requesterId`, otherwise
   * this is a way to read a stranger's schedule. Looking at your own availability is always allowed.
   */
  async freeBusy(
    requesterId: string,
    email: string,
    dateIso: string,
    endDateIso?: string,
  ): Promise<FreeBusyResponse> {
    const person = await this.users.findByEmail(email);
    // Unknown email and "did not share" are answered identically, see CalendarNotSharedException.
    if (!person) {
      throw new CalendarNotSharedException();
    }
    await this.assertCalendarSharedWith(requesterId, person.id);
    const dayStart = new Date(dateIso);
    // One scan over the whole window: asking for a week or a month used to mean one HTTP round
    // trip and one query per day, which is why callers quietly settled for showing a single day.
    const requestedEnd = endDateIso ? new Date(endDateIso) : dayStart;
    const lastDayStart = requestedEnd >= dayStart ? requestedEnd : dayStart;
    const spanDays = Math.min(
      Math.floor((lastDayStart.getTime() - dayStart.getTime()) / DAY_MS) + 1,
      MAX_FREE_BUSY_DAYS,
    );
    const rangeEnd = new Date(dayStart.getTime() + spanDays * DAY_MS);
    return {
      email: person.email,
      fullName: person.fullName,
      busy: (await this.busyBlocks(person.id, dayStart, rangeEnd)).map((b) => ({
        startTime: b.startTime.toISOString(),
        endTime: b.endTime.toISOString(),
        title: b.title,
      })),
      rangeStart: dayStart.toISOString(),
      rangeEnd: rangeEnd.toISOString(),
    };
  }

  /**
   * Busy intervals inside [start, end), with recurring series expanded into their occurrences.
   * Without the expansion a weekly meeting would only ever look "busy" on the week it was created,
   * so anyone checking availability for a later week would be told the person is free.
   *
   * Public events carry their title so "busy" can say WHAT the person is doing; private ones are
   * reported as an anonymous block. Titles here reveal nothing `listContactEvents` doesn't already
   * hand the same requester — both sit behind the identical calendar-sharing gate.
   */
  private async busyBlocks(
    userId: string,
    start: Date,
    end: Date,
  ): Promise<{ startTime: Date; endTime: Date; title: string | null }[]> {
    const booked = await this.events.findBookedInRange(userId, start, end);
    const blocks: { startTime: Date; endTime: Date; title: string | null }[] = [];
    for (const event of booked) {
      const candidates = event.recurrenceRule ? expandRecurring(event, end, start) : [event];
      for (const occurrence of candidates) {
        if (occurrence.startTime < end && occurrence.endTime > start) {
          blocks.push({
            startTime: occurrence.startTime,
            endTime: occurrence.endTime,
            title: occurrence.isPrivate ? null : occurrence.title,
          });
        }
      }
    }
    return blocks.sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }

  /** Read access: the owner or any invited guest. */
  viewableOrThrow(id: string, userId: string): Promise<CalendarEvent> {
    return this.events
      .findByIdViewableByUser(id, userId)
      .then((event) => event ?? this.notFound());
  }

  /** Mutation access: the owner only. */
  ownedOrThrow(id: string, userId: string): Promise<CalendarEvent> {
    return this.events
      .findByIdOwnedByUser(id, userId)
      .then((event) => event ?? this.notFound());
  }

  async create(userId: string, dto: CreateCalendarEventDto): Promise<CalendarEvent> {
    if ((await this.events.countByUser(userId)) >= MAX_EVENTS_PER_USER) {
      throw new EventLimitReachedException(MAX_EVENTS_PER_USER);
    }
    const startTime = new Date(dto.startTime);
    const endTime = new Date(dto.endTime);
    this.assertChronological(startTime, endTime);
    return this.events.create(userId, {
      title: dto.title,
      startTime,
      endTime,
      location: dto.location ?? null,
      description: dto.description ?? null,
      isAllDay: dto.isAllDay ?? false,
      recurrenceRule: dto.recurrenceRule ?? null,
      recurrenceUntil: dto.recurrenceUntil ? new Date(dto.recurrenceUntil) : null,
      isPrivate: dto.isPrivate ?? false,
    });
  }

  async update(id: string, userId: string, dto: UpdateCalendarEventDto): Promise<CalendarEvent> {
    const existing = await this.ownedOrThrow(id, userId);
    const startTime = dto.startTime ? new Date(dto.startTime) : existing.startTime;
    let endTime = dto.endTime ? new Date(dto.endTime) : existing.endTime;
    // When only start changes, shift end proportionally so the duration is preserved.
    const effectiveDto = { ...dto };
    if (dto.startTime && !dto.endTime) {
      const durationMs = existing.endTime.getTime() - existing.startTime.getTime();
      endTime = new Date(startTime.getTime() + durationMs);
      effectiveDto.endTime = endTime.toISOString();
    }
    this.assertChronological(startTime, endTime);
    return this.events.update(id, userId, this.toUpdateData(effectiveDto));
  }

  /** Returns public events of `targetUserId` — only if they have shared their calendar. */
  async listContactEvents(requesterId: string, targetUserId: string): Promise<CalendarEvent[]> {
    await this.assertCalendarSharedWith(requesterId, targetUserId);
    return this.events.findPublicByUser(targetUserId);
  }

  /**
   * The single gate for reading someone else's calendar. Being contacts is NOT enough: the contact
   * row must also have sharing switched on, otherwise the "Share calendar" toggle would be
   * decorative and turning it back off would not actually revoke anything.
   */
  private async assertCalendarSharedWith(requesterId: string, targetUserId: string): Promise<void> {
    if (requesterId === targetUserId) return;
    const contact = await this.prisma.contact.findFirst({
      where: {
        status: 'accepted',
        sharedCalendar: true,
        OR: [
          { requesterId, addresseeId: targetUserId },
          { requesterId: targetUserId, addresseeId: requesterId },
        ],
      },
    });
    if (!contact) throw new CalendarNotSharedException();
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.ownedOrThrow(id, userId);
    await this.events.delete(id, userId);
  }

  private assertChronological(startTime: Date, endTime: Date): void {
    if (endTime <= startTime) {
      throw new InvalidEventTimeException();
    }
  }

  private notFound(): never {
    throw new CalendarEventNotFoundException();
  }

  /** Builds a Prisma update from a partial DTO — only touches fields that were provided. */
  private toUpdateData(dto: UpdateCalendarEventDto): Prisma.CalendarEventUpdateInput {
    const data: Prisma.CalendarEventUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.startTime !== undefined) data.startTime = new Date(dto.startTime);
    if (dto.endTime !== undefined) data.endTime = new Date(dto.endTime);
    if (dto.location !== undefined) data.location = dto.location;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.isAllDay !== undefined) data.isAllDay = dto.isAllDay;
    if (dto.recurrenceRule !== undefined) data.recurrenceRule = dto.recurrenceRule;
    if (dto.recurrenceUntil !== undefined) {
      data.recurrenceUntil = dto.recurrenceUntil ? new Date(dto.recurrenceUntil) : null;
    }
    if (dto.isPrivate !== undefined) data.isPrivate = dto.isPrivate;
    return data;
  }
}
