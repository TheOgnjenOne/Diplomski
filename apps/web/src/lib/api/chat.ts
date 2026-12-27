import type {
  ChatMessage,
  ChatSession,
  ChatSessionDetail,
  ChatStreamEvent,
  CreateChatSessionRequest,
  TranscriptMessage,
} from '@aph/types';
import { useAuthStore } from '@/stores/auth.store';
import { API_URL } from '../config';
import { apiClient } from './client';

export async function fetchChatSessions(): Promise<ChatSession[]> {
  const { data } = await apiClient.get<ChatSession[]>('/chat/sessions');
  return data;
}

export async function fetchChatSession(id: string): Promise<ChatSessionDetail> {
  const { data } = await apiClient.get<ChatSessionDetail>(`/chat/sessions/${id}`);
  return data;
}

export async function createChatSession(
  body: CreateChatSessionRequest = {},
): Promise<ChatSession> {
  const { data } = await apiClient.post<ChatSession>('/chat/sessions', body);
  return data;
}

export async function deleteChatSession(id: string): Promise<void> {
  await apiClient.delete(`/chat/sessions/${id}`);
}

/** Persists one finished voice exchange into the session so it reads like a written conversation. */
export async function appendTranscript(
  sessionId: string,
  messages: TranscriptMessage[],
): Promise<ChatMessage[]> {
  const { data } = await apiClient.post<ChatMessage[]>(
    `/chat/sessions/${sessionId}/transcript`,
    { messages },
  );
  return data;
}

/**
 * Sends a message and consumes the NDJSON stream the API writes (one ChatStreamEvent per line).
 * Uses fetch (not axios/EventSource) because the response is a streamed POST body read incrementally.
 */
export async function streamChatMessage(
  sessionId: string,
  content: string,
  onEvent: (event: ChatStreamEvent) => void,
  locale?: string,
  pageContext?: string,
): Promise<void> {
  const token = useAuthStore.getState().token;
  const response = await fetch(`${API_URL}/chat/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      content,
      ...(locale ? { locale } : {}),
      ...(pageContext ? { pageContext } : {}),
    }),
  });

  if (!response.ok || !response.body) {
    throw new Error(`Slanje poruke nije uspelo (HTTP ${response.status}).`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  const flushLine = (line: string): void => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      onEvent(JSON.parse(trimmed) as ChatStreamEvent);
    } catch {
      // Ignore a partial/garbled line rather than breaking the stream.
    }
  };

  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let newline: number;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      flushLine(buffer.slice(0, newline));
      buffer = buffer.slice(newline + 1);
    }
  }
  flushLine(buffer);
}
