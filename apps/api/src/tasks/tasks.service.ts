import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { CategoriesService } from '../categories/categories.service';
import { PrismaService } from '../prisma/prisma.service';
import {
  TASK_REPOSITORY,
  type TaskRepository,
  type TaskWithCategory,
} from './task-repository.interface';
import { TaskNotFoundException } from './exceptions/task-not-found.exception';
import { TaskLimitReachedException } from './exceptions/task-limit-reached.exception';
import type { CreateTaskDto } from './dto/create-task.dto';
import type { UpdateTaskDto } from './dto/update-task.dto';
import type { TaskFiltersDto } from './dto/task-filters.dto';

/** Spec §7: maximum number of tasks a single user may hold. */
const MAX_TASKS_PER_USER = 1000;

@Injectable()
export class TasksService {
  constructor(
    @Inject(TASK_REPOSITORY) private readonly tasks: TaskRepository,
    private readonly categories: CategoriesService,
    private readonly prisma: PrismaService,
  ) {}

  list(userId: string, filters: TaskFiltersDto): Promise<TaskWithCategory[]> {
    const where: Prisma.TaskWhereInput = {};
    if (filters.status) where.status = filters.status;
    if (filters.priority) where.priority = filters.priority;
    if (filters.categoryId) where.categoryId = filters.categoryId;
    return this.tasks.findManyByUser(userId, where);
  }

  getById(id: string, userId: string): Promise<TaskWithCategory> {
    return this.ownedOrThrow(id, userId);
  }

  async create(userId: string, dto: CreateTaskDto): Promise<TaskWithCategory> {
    if ((await this.tasks.countByUser(userId)) >= MAX_TASKS_PER_USER) {
      throw new TaskLimitReachedException(MAX_TASKS_PER_USER);
    }
    if (dto.categoryId) await this.categories.assertOwned(dto.categoryId, userId);
    return this.tasks.create(userId, {
      title: dto.title,
      description: dto.description ?? null,
      status: dto.status,
      priority: dto.priority,
      startDate: dto.startDate ? new Date(dto.startDate) : null,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
      ...(dto.showOnCalendar !== undefined ? { showOnCalendar: dto.showOnCalendar } : {}),
      ...(dto.isPrivate !== undefined ? { isPrivate: dto.isPrivate } : {}),
      ...(dto.categoryId ? { category: { connect: { id: dto.categoryId } } } : {}),
    });
  }

  async update(id: string, userId: string, dto: UpdateTaskDto): Promise<TaskWithCategory> {
    await this.ownedOrThrow(id, userId);
    if (dto.categoryId) await this.categories.assertOwned(dto.categoryId, userId);
    return this.tasks.update(id, userId, this.toUpdateData(dto));
  }

  async updateStatus(
    id: string,
    userId: string,
    status: TaskWithCategory['status'],
  ): Promise<TaskWithCategory> {
    await this.ownedOrThrow(id, userId);
    return this.tasks.update(id, userId, { status });
  }

  async remove(id: string, userId: string): Promise<void> {
    await this.ownedOrThrow(id, userId);
    await this.tasks.delete(id, userId);
  }

  /** Returns public tasks of `targetUserId` — only if `requesterId` has an accepted contact relationship with them. */
  async listContactTasks(requesterId: string, targetUserId: string): Promise<TaskWithCategory[]> {
    if (requesterId === targetUserId) return this.tasks.findPublicByUser(targetUserId);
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
    return this.tasks.findPublicByUser(targetUserId);
  }

  private async ownedOrThrow(id: string, userId: string): Promise<TaskWithCategory> {
    const task = await this.tasks.findByIdForUser(id, userId);
    if (!task) {
      throw new TaskNotFoundException();
    }
    return task;
  }

  /** Builds a Prisma update from a partial DTO — only touches fields that were provided. */
  private toUpdateData(dto: UpdateTaskDto): Prisma.TaskUpdateInput {
    const data: Prisma.TaskUpdateInput = {};
    if (dto.title !== undefined) data.title = dto.title;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.status !== undefined) data.status = dto.status;
    if (dto.priority !== undefined) data.priority = dto.priority;
    if (dto.startDate !== undefined) data.startDate = dto.startDate ? new Date(dto.startDate) : null;
    if (dto.dueDate !== undefined) data.dueDate = dto.dueDate ? new Date(dto.dueDate) : null;
    if (dto.showOnCalendar !== undefined) data.showOnCalendar = dto.showOnCalendar;
    if (dto.isPrivate !== undefined) data.isPrivate = dto.isPrivate;
    // null/'' clears the category (disconnect); a value re-points it (connect).
    if (dto.categoryId !== undefined) {
      data.category = dto.categoryId
        ? { connect: { id: dto.categoryId } }
        : { disconnect: true };
    }
    return data;
  }
}
