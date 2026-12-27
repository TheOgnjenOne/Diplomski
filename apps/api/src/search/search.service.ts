import { Injectable } from '@nestjs/common';
import type { SearchResult } from '@aph/types';
import { PrismaService } from '../prisma/prisma.service';
import { toTaskDto } from '../tasks/mappers/task.mapper';
import { toCalendarEventDtoPlain } from '../calendar/mappers/calendar-event.mapper';
import { toReminderDto } from '../reminders/mappers/reminder.mapper';

const LIMIT = 6;

@Injectable()
export class SearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(userId: string, q: string): Promise<SearchResult> {
    const term = q.trim();
    if (term.length < 2) return { tasks: [], events: [], reminders: [] };

    const [tasks, events, reminders] = await Promise.all([
      this.prisma.task.findMany({
        where: {
          userId,
          OR: [
            { title: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
          ],
        },
        include: { category: true, _count: { select: { updates: true } } },
        take: LIMIT,
        orderBy: { updatedAt: 'desc' },
      }),

      this.prisma.calendarEvent.findMany({
        where: {
          userId,
          OR: [
            { title: { contains: term, mode: 'insensitive' } },
            { description: { contains: term, mode: 'insensitive' } },
            { location: { contains: term, mode: 'insensitive' } },
          ],
        },
        take: LIMIT,
        orderBy: { startTime: 'asc' },
      }),

      this.prisma.reminder.findMany({
        where: {
          userId,
          message: { contains: term, mode: 'insensitive' },
        },
        include: { task: true, event: true },
        take: LIMIT,
        orderBy: { reminderTime: 'asc' },
      }),
    ]);

    return {
      tasks: tasks.map(toTaskDto),
      events: events.map((e) => toCalendarEventDtoPlain(e, userId)),
      reminders: reminders.map(toReminderDto),
    };
  }
}
