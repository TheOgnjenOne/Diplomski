import { Inject, Injectable } from '@nestjs/common';
import { Prisma, type GuestStatus } from '@prisma/client';
import type { GuestResponse } from '@aph/types';
import { UsersService } from '../users/users.service';
import { TasksService } from './tasks.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import {
  TASK_GUEST_REPOSITORY,
  type TaskGuestRepository,
  type TaskGuestSent,
  type TaskGuestWithTask,
  type TaskGuestWithUser,
} from './task-guest-repository.interface';
import { notificationTexts } from '../notifications/notification-texts';

@Injectable()
export class TaskGuestsService {
  constructor(
    @Inject(TASK_GUEST_REPOSITORY) private readonly guests: TaskGuestRepository,
    private readonly tasks: TasksService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    private readonly email: EmailService,
  ) {}

  async listGuests(taskId: string, userId: string): Promise<TaskGuestWithUser[]> {
    await this.tasks.getById(taskId, userId);
    return this.guests.findManyByTask(taskId);
  }

  async invite(taskId: string, ownerId: string, email: string): Promise<TaskGuestWithUser> {
    const task = await this.tasks.getById(taskId, ownerId);

    const invitee = await this.users.findByEmail(email);
    if (!invitee) {
      throw new (await import('../calendar/exceptions/guest-invite.exceptions')).InvitedUserNotFoundException();
    }
    if (invitee.id === ownerId) {
      throw new (await import('../calendar/exceptions/guest-invite.exceptions')).CannotInviteSelfException();
    }
    if (await this.guests.findByTaskAndUser(taskId, invitee.id)) {
      throw new (await import('../calendar/exceptions/guest-invite.exceptions')).GuestAlreadyInvitedException();
    }

    let guest: TaskGuestWithUser;
    try {
      guest = await this.guests.create(taskId, invitee.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new (await import('../calendar/exceptions/guest-invite.exceptions')).GuestAlreadyInvitedException();
      }
      throw error;
    }

    void this.notifications
      .create(invitee.id, {
        title: notificationTexts.taskInvite(task.title),
        body: null,
        kind: 'event_invite',
        entityId: taskId,
      })
      .catch(() => undefined);

    // Send email notification (best-effort).
    void this.email
      .send(
        invitee.email,
        `You've been assigned to task "${task.title}"`,
        `Hi${invitee.fullName ? ` ${invitee.fullName}` : ''},\n\nYou have been invited to collaborate on the task "${task.title}".\n\nOpen the app to accept or decline.\n\n— AI Productivity Hub`,
      )
      .catch(() => undefined);

    return guest;
  }

  async removeGuest(taskId: string, ownerId: string, guestId: string): Promise<void> {
    await this.tasks.getById(taskId, ownerId);
    const guest = await this.guests.findByIdForTask(guestId, taskId);
    if (!guest) {
      throw new (await import('../calendar/exceptions/guest-not-found.exception')).GuestNotFoundException();
    }
    await this.guests.delete(guestId);
  }

  listInvitations(userId: string): Promise<TaskGuestWithTask[]> {
    return this.guests.findInvitationsForUser(userId);
  }

  listSentInvitations(userId: string): Promise<TaskGuestSent[]> {
    return this.guests.findSentByOwner(userId);
  }

  async respond(invitationId: string, userId: string, status: GuestResponse): Promise<TaskGuestWithTask> {
    const invitation = await this.guests.findInvitationByIdForUser(invitationId, userId);
    if (!invitation) {
      throw new (await import('../calendar/exceptions/guest-not-found.exception')).GuestNotFoundException();
    }
    return this.guests.updateStatus(invitationId, status as GuestStatus);
  }
}
