import type { EventGuest, Invitation } from '@aph/types';
import type { GuestWithEvent, GuestWithUser } from '../event-guest-repository.interface';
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
