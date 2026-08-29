import { Injectable } from '@nestjs/common';
import type { Contact, ContactStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type { ContactRepository, ContactWithUsers } from './contact-repository.interface';

const INCLUDE = { include: { requester: true, addressee: true } } as const;

@Injectable()
export class PrismaContactRepository implements ContactRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByPair(requesterId: string, addresseeId: string): Promise<Contact | null> {
    return this.prisma.contact.findUnique({ where: { requesterId_addresseeId: { requesterId, addresseeId } } });
  }

  findAllForUser(userId: string): Promise<ContactWithUsers[]> {
    return this.prisma.contact.findMany({
      where: { OR: [{ requesterId: userId }, { addresseeId: userId }] },
      ...INCLUDE,
      orderBy: { createdAt: 'desc' },
    });
  }

  searchUsers(query: string, excludeIds: string[]): Promise<Array<{ id: string; email: string; fullName: string | null }>> {
    const q = query.trim().toLowerCase();
    return this.prisma.user.findMany({
      where: {
        id: { notIn: excludeIds },
        OR: [
          { email: { contains: q, mode: 'insensitive' } },
          { fullName: { contains: q, mode: 'insensitive' } },
        ],
      },
      select: { id: true, email: true, fullName: true },
      take: 10,
    });
  }

  create(requesterId: string, addresseeId: string): Promise<ContactWithUsers> {
    return this.prisma.contact.create({ data: { requesterId, addresseeId }, ...INCLUDE });
  }

  updateStatus(id: string, status: ContactStatus): Promise<ContactWithUsers> {
    return this.prisma.contact.update({ where: { id }, data: { status }, ...INCLUDE });
  }

  updateSharing(id: string, sharedCalendar: boolean): Promise<ContactWithUsers> {
    return this.prisma.contact.update({ where: { id }, data: { sharedCalendar }, ...INCLUDE });
  }

  delete(id: string): Promise<void> {
    return this.prisma.contact.delete({ where: { id } }).then(() => undefined);
  }

  findByIdForUser(id: string, userId: string): Promise<ContactWithUsers | null> {
    return this.prisma.contact.findFirst({
      where: { id, OR: [{ requesterId: userId }, { addresseeId: userId }] },
      ...INCLUDE,
    });
  }
}
