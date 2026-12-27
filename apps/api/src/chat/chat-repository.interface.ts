import type { Prisma } from '@prisma/client';
import type { AgentAction, ChatRole } from '@aph/types';

/** Injection token + contract for chat persistence — the service depends on this, not Prisma (DIP). */
export const CHAT_REPOSITORY = Symbol('CHAT_REPOSITORY');

export type ChatSessionEntity = Prisma.ChatSessionGetPayload<object>;
export type ChatMessageEntity = Prisma.ChatMessageGetPayload<object>;
export type ChatSessionWithMessages = Prisma.ChatSessionGetPayload<{ include: { messages: true } }>;

export interface PersistMessageInput {
  role: ChatRole;
  content: string;
  /** Executed actions stored in the `tool_calls` JSONB; null on user turns. */
  actions: AgentAction[] | null;
}

export interface ChatRepository {
  // --- User-scoped (IDOR convention): every accessor matches on id + userId. ---
  createSession(userId: string, title: string | null): Promise<ChatSessionEntity>;
  findManyByUser(userId: string): Promise<ChatSessionEntity[]>;
  findByIdForUser(id: string, userId: string): Promise<ChatSessionWithMessages | null>;
  updateTitle(id: string, userId: string, title: string): Promise<void>;
  addMessage(sessionId: string, input: PersistMessageInput): Promise<ChatMessageEntity>;
  /** Deletes a session (messages cascade). Returns how many rows matched — 0 means not owned. */
  deleteSession(id: string, userId: string): Promise<number>;

  // --- System-level (NOT user-scoped): the retention sweep runs across all users (spec §7). ---
  deleteOlderThan(cutoff: Date): Promise<number>;
}
