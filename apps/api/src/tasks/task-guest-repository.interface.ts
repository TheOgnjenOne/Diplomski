import type { GuestStatus, Prisma } from '@prisma/client';

export const TASK_GUEST_REPOSITORY = Symbol('TASK_GUEST_REPOSITORY');

/** A task-guest row joined with the invited user. */
export type TaskGuestWithUser = Prisma.TaskGuestGetPayload<{ include: { user: true } }>;

/** A task-guest row joined with the task (+ category + owner + update count). */
export type TaskGuestWithTask = Prisma.TaskGuestGetPayload<{
  include: {
    task: {
      include: {
        user: true;
        category: true;
        _count: { select: { updates: true } };
      };
    };
  };
}>;

/** A task-guest row joined with the invited user + minimal task info (for sent-invitations view). */
export type TaskGuestSent = Prisma.TaskGuestGetPayload<{
  include: { user: true; task: { select: { id: true; title: true } } };
}>;

export interface TaskGuestRepository {
  findByTaskAndUser(taskId: string, userId: string): Promise<TaskGuestWithUser | null>;
  create(taskId: string, userId: string): Promise<TaskGuestWithUser>;
  findManyByTask(taskId: string): Promise<TaskGuestWithUser[]>;
  findByIdForTask(id: string, taskId: string): Promise<TaskGuestWithUser | null>;
  delete(id: string): Promise<void>;
  findInvitationsForUser(userId: string): Promise<TaskGuestWithTask[]>;
  findInvitationByIdForUser(id: string, userId: string): Promise<TaskGuestWithTask | null>;
  updateStatus(id: string, status: GuestStatus): Promise<TaskGuestWithTask>;
  findSentByOwner(ownerUserId: string): Promise<TaskGuestSent[]>;
}
