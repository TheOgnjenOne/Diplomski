import type { Contact, ContactStatus, Prisma } from '@prisma/client';

export const CONTACT_REPOSITORY = Symbol('CONTACT_REPOSITORY');

export type ContactWithUsers = Prisma.ContactGetPayload<{
  include: { requester: true; addressee: true };
}>;

export interface ContactRepository {
  findByPair(requesterId: string, addresseeId: string): Promise<Contact | null>;
  findAllForUser(userId: string): Promise<ContactWithUsers[]>;
  /** Search by email or fullName (case-insensitive), excluding the caller and existing contacts. */
  searchUsers(query: string, excludeIds: string[]): Promise<Array<{ id: string; email: string; fullName: string | null }>>;
  create(requesterId: string, addresseeId: string): Promise<ContactWithUsers>;
  updateStatus(id: string, status: ContactStatus): Promise<ContactWithUsers>;
  updateSharing(id: string, sharedCalendar: boolean): Promise<ContactWithUsers>;
  delete(id: string): Promise<void>;
  findByIdForUser(id: string, userId: string): Promise<ContactWithUsers | null>;
}
