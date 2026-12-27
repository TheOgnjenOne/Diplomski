import type { Prisma } from '@prisma/client';

/** Injection token + contract for task persistence — services depend on this, not Prisma (DIP). */
export const TASK_REPOSITORY = Symbol('TASK_REPOSITORY');

/** A task with its category eager-loaded and update count included. */
export type TaskWithCategory = Prisma.TaskGetPayload<{
  include: { category: true; _count: { select: { updates: true } } };
}>;

/** Every method is scoped by `userId` so a user can never reach another user's tasks. */
export interface TaskRepository {
  findManyByUser(userId: string, filters: Prisma.TaskWhereInput): Promise<TaskWithCategory[]>;
  findByIdForUser(id: string, userId: string): Promise<TaskWithCategory | null>;
  /** Returns public (non-private) tasks of any user — used for contact-tasks overlay. */
  findPublicByUser(userId: string): Promise<TaskWithCategory[]>;
  countByUser(userId: string): Promise<number>;
  create(userId: string, data: Prisma.TaskCreateWithoutUserInput): Promise<TaskWithCategory>;
  update(id: string, userId: string, data: Prisma.TaskUpdateInput): Promise<TaskWithCategory>;
  delete(id: string, userId: string): Promise<void>;
}
