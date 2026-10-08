import type { GuestStatus, Prisma } from '@prisma/client';

/** Injection token + contract for event guest persistence — services depend on this, not Prisma (DIP). */
export const EVENT_GUEST_REPOSITORY = Symbol('EVENT_GUEST_REPOSITORY');

/** A guest row joined with the invited user (for email / full name). */
export type GuestWithUser = Prisma.EventGuestGetPayload<{ include: { user: true } }>;

/** A guest row joined with its event and the event's owner (the organizer). */
export type GuestWithEvent = Prisma.EventGuestGetPayload<{
  include: { event: { include: { user: true } } };
}>;

/** A guest row joined with the invited user and a slim projection of the event (sent invitations). */
export type GuestSent = Prisma.EventGuestGetPayload<{
  include: {
    user: true;
    event: { select: { id: true; title: true; startTime: true; endTime: true; isAllDay: true } };
  };
}>;

export interface EventGuestRepository {
  findByEventAndUser(eventId: string, userId: string): Promise<GuestWithUser | null>;
  create(eventId: string, userId: string): Promise<GuestWithUser>;
  findManyByEvent(eventId: string): Promise<GuestWithUser[]>;
  findByIdForEvent(id: string, eventId: string): Promise<GuestWithUser | null>;
  delete(id: string): Promise<void>;
  findInvitationsForUser(userId: string): Promise<GuestWithEvent[]>;
  findInvitationByIdForUser(id: string, userId: string): Promise<GuestWithEvent | null>;
  updateStatus(id: string, status: GuestStatus): Promise<GuestWithEvent>;
  findSentByOwner(ownerUserId: string): Promise<GuestSent[]>;
}
