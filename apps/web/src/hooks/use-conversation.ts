'use client';

import type { AgentAction, ChatMessage } from '@aph/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchChatSession, streamChatMessage } from '@/lib/api/chat';
import { useLocaleStore } from '@/stores/locale.store';
import { usePageContextStore } from '@/stores/page-context.store';

/** The assistant turn while it streams, before it is committed to the message list. */
export interface LiveTurn {
  content: string;
  actions: AgentAction[];
}

/**
 * Owns the conversation for the active session: loads history, then drives one streamed turn at a
 * time — optimistic user message, live text deltas + action chips, then the committed assistant
 * message. The thread renders `messages` plus the transient `live` turn. `onAction` fires for each
 * executed agent action so callers can refresh the affected data views mid-stream.
 */
export function useConversation(
  sessionId: string | null,
  onAction?: (action: AgentAction) => void,
) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [live, setLive] = useState<LiveTurn | null>(null);
  const [isStreaming, setStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const loadToken = useRef(0);
  // True while a turn is streaming. Guards the loader from resetting state when `setActiveId`
  // fires the effect for a session we just created and are already streaming into (lazy-create race).
  const streamingRef = useRef(false);

  useEffect(() => {
    if (streamingRef.current) return;
    const token = ++loadToken.current;
    setError(null);
    setLive(null);
    if (!sessionId) {
      setMessages([]);
      return;
    }
    fetchChatSession(sessionId)
      .then((detail) => {
        if (loadToken.current === token) setMessages(detail.messages);
      })
      .catch(() => {
        if (loadToken.current === token) setError('Failed to load the conversation.');
      });
  }, [sessionId, reloadKey]);

  /** Refetches the open session — used when voice mode appends turns to it out-of-band. */
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  const send = useCallback(async (id: string, content: string) => {
    streamingRef.current = true;
    setError(null);
    const optimisticId = `tmp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: 'user', content, actions: null, createdAt: new Date().toISOString() },
    ]);
    setLive({ content: '', actions: [] });
    setStreaming(true);
    const locale = useLocaleStore.getState().locale;
    const pageContext = usePageContextStore.getState().context || undefined;

    try {
      await streamChatMessage(id, content, (event) => {
        switch (event.type) {
          case 'user_message':
            setMessages((prev) => prev.map((m) => (m.id === optimisticId ? event.message : m)));
            break;
          case 'text':
            setLive((prev) => (prev ? { ...prev, content: prev.content + event.delta } : prev));
            break;
          case 'action':
            setLive((prev) => (prev ? { ...prev, actions: [...prev.actions, event.action] } : prev));
            onAction?.(event.action);
            break;
          case 'done':
            setMessages((prev) => [...prev, event.message]);
            setLive(null);
            break;
          case 'error':
            setError(event.message);
            setLive(null);
            break;
        }
      }, locale, pageContext);
    } catch {
      setError('Error communicating with the AI service.');
      setLive(null);
    } finally {
      setStreaming(false);
      streamingRef.current = false;
    }
  }, [onAction]);

  return { messages, live, isStreaming, error, send, reload };
}
