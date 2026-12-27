import { Injectable } from '@nestjs/common';
import type { CalendarEvent, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { CalendarEventRepository } from './calendar-event-repository.interface';

@Injectable()
export class PrismaCalendarEventRepository implements CalendarEventRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManyOwnedByUser(userId: string): Promise<CalendarEvent[]> {
    return this.prisma.calendarEvent.findMany({
      where: { userId },
      orderBy: { startTime: 'asc' },
    });
  }

  // Timed events the user is booked on (owns, or accepted an invite to) that can touch the window.
  // A recurring master usually starts long before the window, so it can never be matched by the
  // plain overlap test — it is pulled in by its series bounds and expanded by the caller instead.
  findBookedInRange(userId: string, start: Date, end: Date): Promise<CalendarEvent[]> {
    return this.findInRange(userId, start, end, false);
  }

  findVisibleInRange(userId: string, start: Date, end: Date): Promise<CalendarEvent[]> {
    return this.findInRange(userId, start, end, true);
  }

  private findInRange(userId: string, start: Date, end: Date, includeAllDay: boolean): Promise<CalendarEvent[]> {
    const booked: Prisma.CalendarEventWhereInput = {
      OR: [{ userId }, { guests: { some: { userId, status: 'accepted' } } }],
    };
    return this.prisma.calendarEvent.findMany({
      where: {
        ...(includeAllDay ? {} : { isAllDay: false }),
        AND: [
          booked,
          {
            OR: [
              // One-off events: the classic overlap test.
              { recurrenceRule: null, startTime: { lt: end }, endTime: { gt: start } },
              // Recurring series: started before the window ends and has not run out before it.
              {
                NOT: { recurrenceRule: null },
                startTime: { lt: end },
                OR: [{ recurrenceUntil: null }, { recurrenceUntil: { gt: start } }],
              },
            ],
          },
        ],
      },
      orderBy: { startTime: 'asc' },
    });
  }

  findPublicByUser(userId: string): Promise<CalendarEvent[]> {
    return this.prisma.calendarEvent.findMany({
      where: { userId, isPrivate: false },
      orderBy: { startTime: 'asc' },
    });
  }

  findByIdOwnedByUser(id: string, userId: string): Promise<CalendarEvent | null> {
    return this.prisma.calendarEvent.findFirst({ where: { id, userId } });
  }

  // Owner OR a guest (any status) may read the event.
  findByIdViewableByUser(id: string, userId: string): Promise<CalendarEvent | null> {
    return this.prisma.calendarEvent.findFirst({
      where: { id, OR: [{ userId }, { guests: { some: { userId } } }] },
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.calendarEvent.count({ where: { userId } });
  }

  create(userId: string, data: Prisma.CalendarEventCreateWithoutUserInput): Promise<CalendarEvent> {
    return this.prisma.calendarEvent.create({
      data: { ...data, user: { connect: { id: userId } } },
    });
  }

  // `where` combines id + userId so a mismatched owner matches nothing (defence in depth).
  update(id: string, userId: string, data: Prisma.CalendarEventUpdateInput): Promise<CalendarEvent> {
    return this.prisma.calendarEvent.update({ where: { id, userId }, data });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.calendarEvent.delete({ where: { id, userId } });
  }
}
