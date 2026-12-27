import { Inject, Injectable } from '@nestjs/common';
import type { Contact as ContactDto, ContactSearchResult } from '@aph/types';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import {
  CONTACT_REPOSITORY,
  type ContactRepository,
  type ContactWithUsers,
} from './contact-repository.interface';
import {
  CannotAddSelfException,
  ContactAlreadyExistsException,
  ContactNotAcceptedException,
  ContactNotFoundException,
} from './exceptions/contact.exceptions';
import { notificationTexts } from '../notifications/notification-texts';

@Injectable()
export class ContactsService {
  constructor(
    @Inject(CONTACT_REPOSITORY) private readonly contacts: ContactRepository,
    private readonly users: UsersService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(userId: string): Promise<ContactDto[]> {
    const rows = await this.contacts.findAllForUser(userId);
    return rows.map((r) => this.toDto(r, userId));
  }

  async search(query: string, userId: string): Promise<ContactSearchResult[]> {
    if (!query || query.trim().length < 2) return [];

    const myContacts = await this.contacts.findAllForUser(userId);
    const knownIds = new Set(
      myContacts.flatMap((c) => [c.requesterId, c.addresseeId]),
    );

    const users = await this.contacts.searchUsers(query, [userId]);
    const results: ContactSearchResult[] = users.map((u) => {
      const existing = knownIds.has(u.id)
        ? myContacts.find((c) => c.requesterId === u.id || c.addresseeId === u.id) ?? null
        : null;
      return {
        user: { id: u.id, email: u.email, fullName: u.fullName },
        contact: existing ? this.toDto(existing, userId) : null,
      };
    });
    return results;
  }

  async sendRequest(requesterId: string, addresseeEmail: string): Promise<ContactDto> {
    const addressee = await this.users.findByEmail(addresseeEmail);
    if (!addressee) throw new ContactNotFoundException();
    if (addressee.id === requesterId) throw new CannotAddSelfException();

    const existing =
      (await this.contacts.findByPair(requesterId, addressee.id)) ??
      (await this.contacts.findByPair(addressee.id, requesterId));
    if (existing) throw new ContactAlreadyExistsException();

    const contact = await this.contacts.create(requesterId, addressee.id);

    const requester = await this.users.getById(requesterId);
    void this.notifications
      .create(addressee.id, {
        title: notificationTexts.contactRequest(requester.fullName ?? requester.email),
        body: null,
        kind: 'event_invite',
        entityId: contact.id,
      })
      .catch(() => undefined);

    return this.toDto(contact, requesterId);
  }

  async patch(
    id: string,
    userId: string,
    dto: { status?: 'accepted' | 'declined'; sharedCalendar?: boolean },
  ): Promise<ContactDto> {
    const contact = await this.contacts.findByIdForUser(id, userId);
    if (!contact) throw new ContactNotFoundException();

    let updated: ContactWithUsers = contact;
    if (dto.status !== undefined) {
      if (contact.addresseeId !== userId) {
        throw new ContactNotFoundException();
      }
      updated = await this.contacts.updateStatus(id, dto.status);
    } else if (dto.sharedCalendar !== undefined) {
      // Sharing is a decision between two accepted contacts; a pending request must not carry it in.
      if (contact.status !== 'accepted') throw new ContactNotAcceptedException();
      updated = await this.contacts.updateSharing(id, dto.sharedCalendar);
    }
    return this.toDto(updated, userId);
  }

  async remove(id: string, userId: string): Promise<void> {
    const contact = await this.contacts.findByIdForUser(id, userId);
    if (!contact) throw new ContactNotFoundException();
    await this.contacts.delete(id);
  }

  private toDto(contact: ContactWithUsers, currentUserId: string): ContactDto {
    const isSender = contact.requesterId === currentUserId;
    const other = isSender ? contact.addressee : contact.requester;
    return {
      id: contact.id,
      status: contact.status as ContactDto['status'],
      sharedCalendar: contact.sharedCalendar,
      createdAt: contact.createdAt.toISOString(),
      user: { id: other.id, email: other.email, fullName: other.fullName },
      isSender,
    };
  }
}
