import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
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
import { InvitedUserNotFoundException } from './exceptions/guest-invite.exceptions';
import type { CreateCalendarEventDto } from './dto/create-calendar-event.dto';
import type { UpdateCalendarEventDto } from './dto/update-calendar-event.dto';
import { expandRecurring, type OccurrenceRow } from './recurrence';
import { PrismaService } from '../prisma/prisma.service';

/** Spec §7: maximum number of calendar events a single user may own. */
const MAX_EVENTS_PER_USER = 500;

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
   * A registered person's busy blocks for the day starting at `dateIso` (their local midnight sent
   * by the client). Times only, no titles — privacy-safe availability, like Google's free-busy.
   */
  async freeBusy(email: string, dateIso: string): Promise<FreeBusyResponse> {
    const person = await this.users.findByEmail(email);
    if (!person) {
      throw new InvitedUserNotFoundException();
    }
    const dayStart = new Date(dateIso);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    const busy = await this.events.findBusyInRange(person.id, dayStart, dayEnd);
    return {
      email: person.email,
      fullName: person.fullName,
      busy: busy.map((b) => ({
        startTime: b.startTime.toISOString(),
        endTime: b.endTime.toISOString(),
      })),
    };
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

  /** Returns public events of `targetUserId` — only if `requesterId` is an accepted contact. */
  async listContactEvents(requesterId: string, targetUserId: string): Promise<CalendarEvent[]> {
    if (requesterId !== targetUserId) {
      const contact = await this.prisma.contact.findFirst({
        where: {
          status: 'accepted',
          OR: [
            { requesterId, addresseeId: targetUserId },
            { requesterId: targetUserId, addresseeId: requesterId },
          ],
        },
      });
      if (!contact) throw new ForbiddenException('You are not connected with this user.');
    }
    return this.events.findPublicByUser(targetUserId);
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
