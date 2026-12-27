import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ReminderDeliveryPatch } from './notifications/reminder-notifier.interface';
import type {
  CreateReminderData,
  DueReminder,
  ReminderRepository,
  ReminderWithTargets,
} from './reminder-repository.interface';

/** Task + event are both eager-loaded so callers can render whichever target is set. */
const withTargets = { task: true, event: true } as const;

@Injectable()
export class PrismaReminderRepository implements ReminderRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManyByUser(userId: string): Promise<ReminderWithTargets[]> {
    return this.prisma.reminder.findMany({
      where: { userId },
      include: withTargets,
      orderBy: { reminderTime: 'asc' },
    });
  }

  findByIdForUser(id: string, userId: string): Promise<ReminderWithTargets | null> {
    return this.prisma.reminder.findFirst({ where: { id, userId }, include: withTargets });
  }

  create(userId: string, data: CreateReminderData): Promise<ReminderWithTargets> {
    return this.prisma.reminder.create({
      data: {
        user: { connect: { id: userId } },
        task: data.taskId ? { connect: { id: data.taskId } } : undefined,
        event: data.eventId ? { connect: { id: data.eventId } } : undefined,
        reminderTime: data.reminderTime,
        message: data.message,
        channelInApp: data.channelInApp,
        channelEmail: data.channelEmail,
      },
      include: withTargets,
    });
  }

  // `where` combines id + userId so a mismatched owner matches nothing (defence in depth).
  update(id: string, userId: string, data: Prisma.ReminderUpdateInput): Promise<ReminderWithTargets> {
    return this.prisma.reminder.update({ where: { id, userId }, data, include: withTargets });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.reminder.delete({ where: { id, userId } });
  }

  // System-level (NOT user-scoped): the scheduler dispatches every user's unsent, due reminders.
  findDuePending(now: Date): Promise<DueReminder[]> {
    return this.prisma.reminder.findMany({
      where: { isSent: false, reminderTime: { lte: now } },
      include: { task: true, event: true, user: true },
      orderBy: { reminderTime: 'asc' },
    });
  }

  // System-level (NOT user-scoped): persists one dispatch pass (per-channel flags, attempts, isSent).
  // One row per call on purpose: a reminder's channel progress is saved as soon as it happens.
  async saveDelivery(id: string, state: ReminderDeliveryPatch & { isSent: boolean }): Promise<void> {
    await this.prisma.reminder.update({ where: { id }, data: state });
  }
}
