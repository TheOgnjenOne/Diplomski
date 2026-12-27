'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createChatSession, deleteChatSession, fetchChatSessions } from '@/lib/api/chat';

export const CHAT_SESSIONS_KEY = ['chat', 'sessions'] as const;

export function useChatSessions() {
  return useQuery({ queryKey: CHAT_SESSIONS_KEY, queryFn: fetchChatSessions });
}

export function useCreateChatSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => createChatSession(),
    onSuccess: () => void client.invalidateQueries({ queryKey: CHAT_SESSIONS_KEY }),
  });
}

export function useDeleteChatSession() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteChatSession(id),
    onSuccess: () => void client.invalidateQueries({ queryKey: CHAT_SESSIONS_KEY }),
  });
}

/** Refresh the session list so a new conversation's derived title appears in the sidebar. */
export function useRefreshChatSessions(): () => void {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ queryKey: CHAT_SESSIONS_KEY });
}
