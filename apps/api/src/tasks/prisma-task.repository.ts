import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { TaskRepository, TaskWithCategory } from './task-repository.interface';

/** Eager-load the category and update count on every read/write. */
const INCLUDE = { category: true, _count: { select: { updates: true } } } as const;

@Injectable()
export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly prisma: PrismaService) {}

  findManyByUser(userId: string, filters: Prisma.TaskWhereInput): Promise<TaskWithCategory[]> {
    return this.prisma.task.findMany({
      where: { userId, ...filters },
      include: INCLUDE,
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    });
  }

  findByIdForUser(id: string, userId: string): Promise<TaskWithCategory | null> {
    return this.prisma.task.findFirst({ where: { id, userId }, include: INCLUDE });
  }

  findPublicByUser(userId: string): Promise<TaskWithCategory[]> {
    return this.prisma.task.findMany({
      where: { userId, isPrivate: false },
      include: INCLUDE,
      orderBy: [{ dueDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'desc' }],
    });
  }

  countByUser(userId: string): Promise<number> {
    return this.prisma.task.count({ where: { userId } });
  }

  create(userId: string, data: Prisma.TaskCreateWithoutUserInput): Promise<TaskWithCategory> {
    return this.prisma.task.create({
      data: { ...data, user: { connect: { id: userId } } },
      include: INCLUDE,
    });
  }

  // `where` combines id + userId so a mismatched owner matches nothing (defence in depth).
  update(id: string, userId: string, data: Prisma.TaskUpdateInput): Promise<TaskWithCategory> {
    return this.prisma.task.update({ where: { id, userId }, data, include: INCLUDE });
  }

  async delete(id: string, userId: string): Promise<void> {
    await this.prisma.task.delete({ where: { id, userId } });
  }
}
