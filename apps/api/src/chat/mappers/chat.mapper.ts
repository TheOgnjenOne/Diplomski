import type { AgentAction, ChatMessage, ChatSession, ChatSessionDetail } from '@aph/types';
import type {
  ChatMessageEntity,
  ChatSessionEntity,
  ChatSessionWithMessages,
} from '../chat-repository.interface';

/** Maps persistence entities to the public contract (dates → ISO strings, tool_calls → actions). */
export function toChatSessionDto(session: ChatSessionEntity): ChatSession {
  return {
    id: session.id,
    title: session.title,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function toChatMessageDto(message: ChatMessageEntity): ChatMessage {
  return {
    id: message.id,
    role: message.role,
    content: message.content,
    actions: (message.toolCalls as AgentAction[] | null) ?? null,
    createdAt: message.createdAt.toISOString(),
  };
}

export function toChatSessionDetailDto(session: ChatSessionWithMessages): ChatSessionDetail {
  return { ...toChatSessionDto(session), messages: session.messages.map(toChatMessageDto) };
}
