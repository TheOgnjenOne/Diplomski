import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { TaskUpdate } from '@aph/types';
import { PrismaService } from '../prisma/prisma.service';
import { TasksService } from './tasks.service';

const UPDATE_INCLUDE = {
  user: { select: { email: true, fullName: true } },
} satisfies Prisma.TaskUpdateInclude;

type TaskUpdateWithUser = Prisma.TaskUpdateGetPayload<{ include: typeof UPDATE_INCLUDE }>;

function toDto(u: TaskUpdateWithUser): TaskUpdate {
  return {
    id: u.id,
    taskId: u.taskId,
    content: u.content,
    author: { email: u.user.email, fullName: u.user.fullName },
    createdAt: u.createdAt.toISOString(),
  };
}

@Injectable()
export class TaskUpdatesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tasks: TasksService,
  ) {}

  async list(taskId: string, userId: string): Promise<TaskUpdate[]> {
    await this.tasks.getById(taskId, userId);
    const rows = await this.prisma.taskUpdate.findMany({
      where: { taskId },
      include: UPDATE_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
    return rows.map(toDto);
  }

  async create(taskId: string, userId: string, content: string): Promise<TaskUpdate> {
    await this.tasks.getById(taskId, userId);
    const row = await this.prisma.taskUpdate.create({
      data: { taskId, userId, content },
      include: UPDATE_INCLUDE,
    });
    return toDto(row);
  }
}
