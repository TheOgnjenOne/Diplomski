import { Injectable } from '@nestjs/common';
import type { CalendarEvent, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { BusyBlock, CalendarEventRepository } from './calendar-event-repository.interface';

@Injectable()
export class PrismaCalendarEventRepository implements CalendarEventRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManyOwnedByUser(userId: string): Promise<CalendarEvent[]> {
    return this.prisma.calendarEvent.findMany({
      where: { userId },
      orderBy: { startTime: 'asc' },
    });
  }

  // Timed events the user is booked on (owns, or accepted an invite to) that overlap the window.
  findBusyInRange(userId: string, start: Date, end: Date): Promise<BusyBlock[]> {
    return this.prisma.calendarEvent.findMany({
      where: {
        isAllDay: false,
        startTime: { lt: end },
        endTime: { gt: start },
        OR: [{ userId }, { guests: { some: { userId, status: 'accepted' } } }],
      },
      select: { startTime: true, endTime: true },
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
