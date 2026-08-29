import { Injectable } from '@nestjs/common';
import type { GuestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  EventGuestRepository,
  GuestWithEvent,
  GuestWithUser,
} from './event-guest-repository.interface';

const WITH_USER = { user: true } as const;
const WITH_EVENT = { event: { include: { user: true } } } as const;

@Injectable()
export class PrismaEventGuestRepository implements EventGuestRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEventAndUser(eventId: string, userId: string): Promise<GuestWithUser | null> {
    return this.prisma.eventGuest.findUnique({
      where: { eventId_userId: { eventId, userId } },
      include: WITH_USER,
    });
  }

  create(eventId: string, userId: string): Promise<GuestWithUser> {
    return this.prisma.eventGuest.create({
      data: { eventId, userId },
      include: WITH_USER,
    });
  }

  findManyByEvent(eventId: string): Promise<GuestWithUser[]> {
    return this.prisma.eventGuest.findMany({
      where: { eventId },
      include: WITH_USER,
      orderBy: { createdAt: 'asc' },
    });
  }

  findByIdForEvent(id: string, eventId: string): Promise<GuestWithUser | null> {
    return this.prisma.eventGuest.findFirst({ where: { id, eventId }, include: WITH_USER });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.eventGuest.delete({ where: { id } });
  }

  findInvitationsForUser(userId: string): Promise<GuestWithEvent[]> {
    return this.prisma.eventGuest.findMany({
      where: { userId },
      include: WITH_EVENT,
      orderBy: { event: { startTime: 'asc' } },
    });
  }

  findInvitationByIdForUser(id: string, userId: string): Promise<GuestWithEvent | null> {
    return this.prisma.eventGuest.findFirst({ where: { id, userId }, include: WITH_EVENT });
  }

  updateStatus(id: string, status: GuestStatus): Promise<GuestWithEvent> {
    return this.prisma.eventGuest.update({
      where: { id },
      data: { status },
      include: WITH_EVENT,
    });
  }
}
