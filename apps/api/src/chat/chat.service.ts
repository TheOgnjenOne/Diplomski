import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ChatMessage, ChatSession, ChatSessionDetail, ChatStreamEvent } from '@aph/types';
import {
  CHAT_REPOSITORY,
  type ChatRepository,
  type ChatSessionWithMessages,
} from './chat-repository.interface';
import { ChatSessionNotFoundException } from './exceptions/chat-session-not-found.exception';
import { toChatMessageDto, toChatSessionDetailDto, toChatSessionDto } from './mappers/chat.mapper';
import { AgentOrchestratorService } from './agent-orchestrator.service';
import type { AppendTranscriptDto } from './dto/append-transcript.dto';
import type { CreateChatSessionDto } from './dto/create-chat-session.dto';

const TITLE_MAX = 60;

@Injectable()
export class ChatService {
  private readonly logger = new Logger('ChatService');

  constructor(
    @Inject(CHAT_REPOSITORY) private readonly repo: ChatRepository,
    private readonly orchestrator: AgentOrchestratorService,
  ) {}

  async createSession(userId: string, dto: CreateChatSessionDto): Promise<ChatSession> {
    return toChatSessionDto(await this.repo.createSession(userId, dto.title ?? null));
  }

  async listSessions(userId: string): Promise<ChatSession[]> {
    return (await this.repo.findManyByUser(userId)).map(toChatSessionDto);
  }

  async getSession(id: string, userId: string): Promise<ChatSessionDetail> {
    return toChatSessionDetailDto(await this.ownedOrThrow(id, userId));
  }

  async deleteSession(id: string, userId: string): Promise<void> {
    const deleted = await this.repo.deleteSession(id, userId);
    if (deleted === 0) throw new ChatSessionNotFoundException();
  }

  /**
   * Runs one user turn end-to-end as a stream: persists the user message, drives the agent loop,
   * forwards text deltas + executed actions, then persists the assistant message. The first yield
   * happens only after the ownership check, so the controller can surface a clean 404 before
   * committing to a streamed response.
   */
  async *sendMessage(
    userId: string,
    sessionId: string,
    content: string,
    locale?: string,
    pageContext?: string,
  ): AsyncGenerator<ChatStreamEvent> {
    const session = await this.ownedOrThrow(sessionId, userId);
    // Cap at 20 messages (10 turns) — older history inflates the prompt and slows every response.
    const history = session.messages.slice(-20).map((m) => ({ role: m.role, content: m.content }));

    const userMessage = await this.repo.addMessage(sessionId, { role: 'user', content, actions: null });
    if (!session.title) await this.repo.updateTitle(sessionId, userId, this.deriveTitle(content));
    yield { type: 'user_message', message: toChatMessageDto(userMessage) };

    try {
      const turn = this.orchestrator.run(userId, history, content, locale, pageContext);
      let step = await turn.next();
      while (!step.done) {
        yield step.value.type === 'text'
          ? { type: 'text', delta: step.value.delta }
          : { type: 'action', action: step.value.action };
        step = await turn.next();
      }
      const result = step.value;
      const assistant = await this.repo.addMessage(sessionId, {
        role: 'assistant',
        content: result.content,
        actions: result.actions.length ? result.actions : null,
      });
      yield { type: 'done', message: toChatMessageDto(assistant) };
    } catch (error) {
      this.logger.error('Agent loop failed.', error as Error);
      // The message lands in the transcript, so it follows the language the user is writing in.
      const message =
        locale === 'sr'
          ? 'Izvini, došlo je do greške u komunikaciji sa AI servisom. Pokušaj ponovo za koji trenutak.'
          : 'Sorry, an error occurred while communicating with the AI service. Please try again in a moment.';
      await this.repo.addMessage(sessionId, { role: 'assistant', content: message, actions: null });
      yield { type: 'error', message };
    }
  }

  /**
   * Persists a finished voice-mode exchange verbatim (no agent loop — the voice model already
   * ran the tools client-side). The session ends up indistinguishable from a written one.
   */
  async appendTranscript(
    userId: string,
    sessionId: string,
    dto: AppendTranscriptDto,
  ): Promise<ChatMessage[]> {
    const session = await this.ownedOrThrow(sessionId, userId);
    const firstUser = dto.messages.find((m) => m.role === 'user');
    if (!session.title && firstUser) {
      await this.repo.updateTitle(sessionId, userId, this.deriveTitle(firstUser.content));
    }
    const saved: ChatMessage[] = [];
    for (const message of dto.messages) {
      const entity = await this.repo.addMessage(sessionId, {
        role: message.role,
        content: message.content,
        actions: message.actions?.length ? message.actions : null,
      });
      saved.push(toChatMessageDto(entity));
    }
    return saved;
  }

  private async ownedOrThrow(id: string, userId: string): Promise<ChatSessionWithMessages> {
    const session = await this.repo.findByIdForUser(id, userId);
    if (!session) throw new ChatSessionNotFoundException();
    return session;
  }

  private deriveTitle(content: string): string {
    const trimmed = content.trim().replace(/\s+/g, ' ');
    return trimmed.length > TITLE_MAX ? `${trimmed.slice(0, TITLE_MAX)}…` : trimmed;
  }
}
