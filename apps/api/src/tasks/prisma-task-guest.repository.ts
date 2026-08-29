import { Injectable } from '@nestjs/common';
import type { GuestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  TaskGuestRepository,
  TaskGuestSent,
  TaskGuestWithTask,
  TaskGuestWithUser,
} from './task-guest-repository.interface';

const WITH_USER = { user: true } as const;
const WITH_TASK = {
  task: { include: { user: true, category: true, _count: { select: { updates: true } } } },
} as const;
const WITH_SENT = {
  user: true,
  task: { select: { id: true, title: true } },
} as const;

@Injectable()
export class PrismaTaskGuestRepository implements TaskGuestRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByTaskAndUser(taskId: string, userId: string): Promise<TaskGuestWithUser | null> {
    return this.prisma.taskGuest.findUnique({
      where: { taskId_userId: { taskId, userId } },
      include: WITH_USER,
    });
  }

  create(taskId: string, userId: string): Promise<TaskGuestWithUser> {
    return this.prisma.taskGuest.create({
      data: { taskId, userId },
      include: WITH_USER,
    });
  }

  findManyByTask(taskId: string): Promise<TaskGuestWithUser[]> {
    return this.prisma.taskGuest.findMany({
      where: { taskId },
      include: WITH_USER,
      orderBy: { createdAt: 'asc' },
    });
  }

  findByIdForTask(id: string, taskId: string): Promise<TaskGuestWithUser | null> {
    return this.prisma.taskGuest.findFirst({ where: { id, taskId }, include: WITH_USER });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.taskGuest.delete({ where: { id } });
  }

  findInvitationsForUser(userId: string): Promise<TaskGuestWithTask[]> {
    return this.prisma.taskGuest.findMany({
      where: { userId },
      include: WITH_TASK,
      orderBy: { createdAt: 'desc' },
    });
  }

  findInvitationByIdForUser(id: string, userId: string): Promise<TaskGuestWithTask | null> {
    return this.prisma.taskGuest.findFirst({ where: { id, userId }, include: WITH_TASK });
  }

  updateStatus(id: string, status: GuestStatus): Promise<TaskGuestWithTask> {
    return this.prisma.taskGuest.update({
      where: { id },
      data: { status },
      include: WITH_TASK,
    });
  }

  findSentByOwner(ownerUserId: string): Promise<TaskGuestSent[]> {
    return this.prisma.taskGuest.findMany({
      where: { task: { userId: ownerUserId } },
      include: WITH_SENT,
      orderBy: { createdAt: 'desc' },
    });
  }
}
