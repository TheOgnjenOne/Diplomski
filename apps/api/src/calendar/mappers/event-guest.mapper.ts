import type { EventGuest, EventSentInvitation, Invitation } from '@aph/types';
import type { GuestSent, GuestWithEvent, GuestWithUser } from '../event-guest-repository.interface';
import { toCalendarEventDto } from './calendar-event.mapper';

/** Maps a guest row (joined with its user) to the public contract. */
export function toEventGuestDto(guest: GuestWithUser): EventGuest {
  return {
    id: guest.id,
    eventId: guest.eventId,
    email: guest.user.email,
    fullName: guest.user.fullName,
    status: guest.status,
    createdAt: guest.createdAt.toISOString(),
  };
}

/** Maps a guest row (joined with its event + organizer) to the invitee's view. */
export function toInvitationDto(guest: GuestWithEvent): Invitation {
  return {
    id: guest.id,
    status: guest.status,
    event: toCalendarEventDto(guest.event, guest.userId),
    organizer: { email: guest.event.user.email, fullName: guest.event.user.fullName },
    createdAt: guest.createdAt.toISOString(),
  };
}

/** Maps a guest row (joined with the invitee + a slim event projection) to the organizer's view. */
export function toEventSentInvitationDto(guest: GuestSent): EventSentInvitation {
  return {
    id: guest.id,
    status: guest.status,
    event: {
      id: guest.event.id,
      title: guest.event.title,
      startTime: guest.event.startTime.toISOString(),
      endTime: guest.event.endTime.toISOString(),
      isAllDay: guest.event.isAllDay,
    },
    invitee: { email: guest.user.email, fullName: guest.user.fullName },
    createdAt: guest.createdAt.toISOString(),
  };
}
