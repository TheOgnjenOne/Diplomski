import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import type {
  ChatMessageEntity,
  ChatRepository,
  ChatSessionEntity,
  ChatSessionWithMessages,
  PersistMessageInput,
} from './chat-repository.interface';

@Injectable()
export class PrismaChatRepository implements ChatRepository {
  constructor(private readonly prisma: PrismaService) {}

  createSession(userId: string, title: string | null): Promise<ChatSessionEntity> {
    return this.prisma.chatSession.create({ data: { userId, title } });
  }

  findManyByUser(userId: string): Promise<ChatSessionEntity[]> {
    return this.prisma.chatSession.findMany({
      where: { userId },
      orderBy: { updatedAt: 'desc' },
    });
  }

  findByIdForUser(id: string, userId: string): Promise<ChatSessionWithMessages | null> {
    return this.prisma.chatSession.findFirst({
      where: { id, userId },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async updateTitle(id: string, userId: string, title: string): Promise<void> {
    // id + userId so a foreign session matches nothing (defence in depth).
    await this.prisma.chatSession.updateMany({ where: { id, userId }, data: { title } });
  }

  // Persisting a message also bumps the session's updatedAt so it sorts to the top of the list.
  addMessage(sessionId: string, input: PersistMessageInput): Promise<ChatMessageEntity> {
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.chatMessage.create({
        data: {
          sessionId,
          role: input.role,
          content: input.content,
          toolCalls: input.actions ? (input.actions as unknown as Prisma.InputJsonValue) : Prisma.DbNull,
        },
      });
      await tx.chatSession.update({ where: { id: sessionId }, data: { updatedAt: new Date() } });
      return message;
    });
  }

  // id + userId so a foreign session matches nothing (defence in depth). Messages cascade.
  async deleteSession(id: string, userId: string): Promise<number> {
    const { count } = await this.prisma.chatSession.deleteMany({ where: { id, userId } });
    return count;
  }

  // System-level (NOT user-scoped): deletes sessions past the retention cutoff; messages cascade.
  async deleteOlderThan(cutoff: Date): Promise<number> {
    const { count } = await this.prisma.chatSession.deleteMany({
      where: { createdAt: { lt: cutoff } },
    });
    return count;
  }
}
