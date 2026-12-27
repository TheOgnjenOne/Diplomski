import type { TaskGuest, TaskInvitation, TaskSentInvitation } from '@aph/types';
import type { TaskGuestSent, TaskGuestWithTask, TaskGuestWithUser } from '../task-guest-repository.interface';
import { toTaskDto } from './task.mapper';

export function toTaskGuestDto(guest: TaskGuestWithUser): TaskGuest {
  return {
    id: guest.id,
    taskId: guest.taskId,
    email: guest.user.email,
    fullName: guest.user.fullName,
    status: guest.status,
    createdAt: guest.createdAt.toISOString(),
  };
}

export function toTaskInvitationDto(guest: TaskGuestWithTask): TaskInvitation {
  return {
    id: guest.id,
    status: guest.status,
    task: toTaskDto(guest.task),
    organizer: { email: guest.task.user.email, fullName: guest.task.user.fullName },
    createdAt: guest.createdAt.toISOString(),
  };
}

export function toTaskSentInvitationDto(guest: TaskGuestSent): TaskSentInvitation {
  return {
    id: guest.id,
    status: guest.status,
    task: { id: guest.task.id, title: guest.task.title },
    invitee: { email: guest.user.email, fullName: guest.user.fullName },
    createdAt: guest.createdAt.toISOString(),
  };
}
