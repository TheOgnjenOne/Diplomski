import { Injectable, Inject } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { TasksService } from '../tasks/tasks.service';
import { CalendarEventsService } from '../calendar/calendar-events.service';
import {
  REMINDER_REPOSITORY,
  type ReminderRepository,
  type ReminderWithTargets,
} from './reminder-repository.interface';
import { ReminderNotFoundException } from './exceptions/reminder-not-found.exception';
import { InvalidReminderTimeException } from './exceptions/invalid-reminder-time.exception';
import { ReminderTargetException } from './exceptions/reminder-target.exception';
import { ReminderChannelException } from './exceptions/reminder-channel.exception';
import type { CreateReminderDto } from './dto/create-reminder.dto';
import type { UpdateReminderDto } from './dto/update-reminder.dto';

/** A reminder's resolved, ownership-checked target — exactly one id is non-null. */
interface ResolvedTarget {
  taskId: string | null;
  eventId: string | null;
}

@Injectable()
export class RemindersService {
  constructor(
    @Inject(REMINDER_REPOSITORY) private readonly reminders: ReminderRepository,
    private readonly tasks: TasksService,
    private readonly events: CalendarEventsService,
  ) {}

  list(userId: string): Promise<ReminderWithTargets[]> {
    return this.reminders.findManyByUser(userId);
  }

  getById(id: string, userId: string): Promise<ReminderWithTargets> {
    return this.ownedOrThrow(id, userId);
  }

  async create(userId: string, dto: CreateReminderDto): Promise<ReminderWithTargets> {
    const target = await this.resolveTarget(userId, dto.taskId, dto.eventId);
    const reminderTime = this.toFutureTime(dto.reminderTime);
    const channelInApp = dto.channelInApp ?? true;
    const channelEmail = dto.channelEmail ?? false;
    this.assertChannel(channelInApp, channelEmail);
    return this.reminders.create(userId, {
      ...target,
      reminderTime,
      message: normalizeMessage(dto.message),
      channelInApp,
      channelEmail,
    });
  }

  async update(id: string, userId: string, dto: UpdateReminderDto): Promise<ReminderWithTargets> {
    const existing = await this.ownedOrThrow(id, userId);
    const data: Prisma.ReminderUpdateInput = {};

    // Re-target only when a target field was supplied; switching target clears the other side.
    if (dto.taskId !== undefined || dto.eventId !== undefined) {
      const target = await this.resolveTarget(userId, dto.taskId, dto.eventId);
      data.task = target.taskId ? { connect: { id: target.taskId } } : { disconnect: true };
      data.event = target.eventId ? { connect: { id: target.eventId } } : { disconnect: true };
    }

    if (dto.reminderTime !== undefined) {
      data.reminderTime = this.toFutureTime(dto.reminderTime);
      // Re-arm: a rescheduled reminder must fire again on every channel, even if it already fired
      // once, with a fresh email attempt budget.
      data.isSent = false;
      data.inAppSent = false;
      data.emailSent = false;
      data.emailAttempts = 0;
    }

    if (dto.message !== undefined) data.message = normalizeMessage(dto.message);

    if (dto.channelInApp !== undefined || dto.channelEmail !== undefined) {
      const channelInApp = dto.channelInApp ?? existing.channelInApp;
      const channelEmail = dto.channelEmail ?? existing.channelEmail;
      this.assertChannel(channelInApp, channelEmail);
      data.channelInApp = channelInApp;
      data.channelEmail = channelEmail;
    }

    return this.reminders.update(id, userId, data);
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.ownedOrThrow(id, userId);
    await this.reminders.delete(id, userId);
  }

  /**
   * Validates that exactly one target was given and that the caller owns/can-see it.
   * Reuses each domain's own 404 (unknown/foreign task or event never leaks existence).
   */
  private async resolveTarget(
    userId: string,
    taskId?: string,
    eventId?: string,
  ): Promise<ResolvedTarget> {
    const hasTask = Boolean(taskId);
    const hasEvent = Boolean(eventId);
    if (hasTask === hasEvent) {
      throw new ReminderTargetException();
    }
    if (hasTask) {
      await this.tasks.getById(taskId as string, userId);
      return { taskId: taskId as string, eventId: null };
    }
    await this.events.viewableOrThrow(eventId as string, userId);
    return { taskId: null, eventId: eventId as string };
  }

  private assertChannel(channelInApp: boolean, channelEmail: boolean): void {
    if (!channelInApp && !channelEmail) {
      throw new ReminderChannelException();
    }
  }

  /** Parses an incoming time and rejects anything not strictly in the future. */
  private toFutureTime(value: string): Date {
    const time = new Date(value);
    if (time.getTime() <= Date.now()) {
      throw new InvalidReminderTimeException();
    }
    return time;
  }

  private async ownedOrThrow(id: string, userId: string): Promise<ReminderWithTargets> {
    const reminder = await this.reminders.findByIdForUser(id, userId);
    if (!reminder) {
      throw new ReminderNotFoundException();
    }
    return reminder;
  }
}

/** Trims a message, collapsing empty/whitespace-only input to null. */
function normalizeMessage(message?: string | null): string | null {
  if (message == null) return null;
  const trimmed = message.trim();
  return trimmed.length > 0 ? trimmed : null;
}
