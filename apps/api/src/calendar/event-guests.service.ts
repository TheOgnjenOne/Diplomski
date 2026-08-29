import { Inject, Injectable } from '@nestjs/common';
import { Prisma, type GuestStatus } from '@prisma/client';
import type { GuestResponse } from '@aph/types';
import { UsersService } from '../users/users.service';
import { CalendarEventsService } from './calendar-events.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import {
  EVENT_GUEST_REPOSITORY,
  type EventGuestRepository,
  type GuestWithEvent,
  type GuestWithUser,
} from './event-guest-repository.interface';
import { GuestNotFoundException } from './exceptions/guest-not-found.exception';
import {
  CannotInviteSelfException,
  GuestAlreadyInvitedException,
  InvitedUserNotFoundException,
} from './exceptions/guest-invite.exceptions';

@Injectable()
export class EventGuestsService {
  constructor(
    @Inject(EVENT_GUEST_REPOSITORY) private readonly guests: EventGuestRepository,
    private readonly events: CalendarEventsService,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
    private readonly email: EmailService,
  ) {}

  /** Owner or any guest may see who is attending. */
  async listGuests(eventId: string, userId: string): Promise<GuestWithUser[]> {
    await this.events.viewableOrThrow(eventId, userId);
    return this.guests.findManyByEvent(eventId);
  }

  /** Only the organizer may invite; the invitee must be a registered user other than the organizer. */
  async invite(eventId: string, ownerId: string, email: string): Promise<GuestWithUser> {
    const event = await this.events.ownedOrThrow(eventId, ownerId);

    const invitee = await this.users.findByEmail(email);
    if (!invitee) {
      throw new InvitedUserNotFoundException();
    }
    if (invitee.id === ownerId) {
      throw new CannotInviteSelfException();
    }
    if (await this.guests.findByEventAndUser(eventId, invitee.id)) {
      throw new GuestAlreadyInvitedException();
    }

    let guest: GuestWithUser;
    try {
      guest = await this.guests.create(eventId, invitee.id);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new GuestAlreadyInvitedException();
      }
      throw error;
    }

    // Notify the invitee in-app (best-effort — never fail the invite on notification error).
    void this.notifications
      .create(invitee.id, {
        title: `You were invited to "${event.title}"`,
        body: null,
        kind: 'event_invite',
        entityId: eventId,
      })
      .catch(() => undefined);

    // Send email notification (best-effort).
    const start = new Date(event.startTime).toLocaleString('en-US', {
      weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });
    void this.email
      .send(
        invitee.email,
        `You're invited to "${event.title}"`,
        `Hi${invitee.fullName ? ` ${invitee.fullName}` : ''},\n\nYou have been invited to the event "${event.title}" on ${start}.\n\nOpen the app to accept or decline.\n\n— AI Productivity Hub`,
      )
      .catch(() => undefined);

    return guest;
  }

  async removeGuest(eventId: string, ownerId: string, guestId: string): Promise<void> {
    await this.events.ownedOrThrow(eventId, ownerId);
    const guest = await this.guests.findByIdForEvent(guestId, eventId);
    if (!guest) {
      throw new GuestNotFoundException();
    }
    await this.guests.delete(guestId);
  }

  listInvitations(userId: string): Promise<GuestWithEvent[]> {
    return this.guests.findInvitationsForUser(userId);
  }

  async respond(invitationId: string, userId: string, status: GuestResponse): Promise<GuestWithEvent> {
    const invitation = await this.guests.findInvitationByIdForUser(invitationId, userId);
    if (!invitation) {
      throw new GuestNotFoundException();
    }
    const updated = await this.guests.updateStatus(invitationId, status as GuestStatus);

    // Notify the event organizer of the RSVP (best-effort).
    void (async () => {
      try {
        const event = updated.event;
        const guest = await this.users.getById(userId);
        const guestName = guest.fullName ?? guest.email;
        const statusLabel =
          status === 'accepted' ? 'accepted' : status === 'maybe' ? 'tentatively accepted' : 'declined';
        await this.notifications.create(event.userId, {
          title: `${guestName} ${statusLabel} "${event.title}"`,
          body: null,
          kind: 'rsvp_response',
          entityId: event.id,
        });
      } catch {
        // non-critical
      }
    })();

    return updated;
  }
}
