'use client';

import { cn } from '@aph/ui';
import { motion } from 'framer-motion';
import { AudioLines } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ChatComposer } from '@/components/chat/chat-composer';
import { ChatEmptyState } from '@/components/chat/chat-empty-state';
import { ChatSessionsSidebar } from '@/components/chat/chat-sessions-sidebar';
import { ChatThread } from '@/components/chat/chat-thread';
import { useActionInvalidator } from '@/hooks/use-action-invalidator';
import { useUiActionHandler } from '@/hooks/use-ui-action-handler';
import { useChatSessions, useCreateChatSession, useDeleteChatSession, useRefreshChatSessions } from '@/hooks/use-chat';
import { useConversation } from '@/hooks/use-conversation';
import { useVoiceStore } from '@/stores/voice.store';
import { useT } from '@/lib/i18n';

export default function ChatPage() {
  const { data: sessions } = useChatSessions();
  const createSession = useCreateChatSession();
  const deleteSession = useDeleteChatSession();
  const refreshSessions = useRefreshChatSessions();
  const invalidate = useActionInvalidator();
  const handleUiAction = useUiActionHandler();
  const [activeId, setActiveId] = useState<string | null>(null);
  const { messages, live, isStreaming, error, send, reload } = useConversation(
    activeId,
    (action) => { invalidate(action); handleUiAction(action); },
  );
  const requestVoiceRaw = useVoiceStore((s) => s.requestStart);
  const requestVoice = () => requestVoiceRaw();
  const t = useT();
  const voiceStatus = useVoiceStore((s) => s.status);
  const savedSeq = useVoiceStore((s) => s.savedSeq);
  const savedSessionId = useVoiceStore((s) => s.savedSessionId);
  const voiceActive = voiceStatus !== 'idle';

  // Open the most recent conversation on first load.
  useEffect(() => {
    if (activeId === null && sessions && sessions.length > 0) {
      setActiveId(sessions[0].id);
    }
  }, [sessions, activeId]);

  // Follow the live voice conversation: every saved exchange lands in the open thread.
  useEffect(() => {
    if (savedSeq === 0 || !savedSessionId) return;
    if (activeId === savedSessionId) reload();
    else setActiveId(savedSessionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to saves only, not session switches
  }, [savedSeq]);

  const handleSend = async (content: string): Promise<void> => {
    let id = activeId;
    if (!id) {
      // Lazily create a session on the first message so empty sessions never pile up.
      const session = await createSession.mutateAsync();
      id = session.id;
      setActiveId(id);
    }
    await send(id, content);
    refreshSessions();
  };

  const startNew = async (): Promise<void> => {
    const session = await createSession.mutateAsync();
    setActiveId(session.id);
  };

  const handleDelete = async (id: string): Promise<void> => {
    await deleteSession.mutateAsync(id);
    if (activeId === id) {
      // Fall back to the next remaining session, or an empty state.
      const remaining = (sessions ?? []).filter((s) => s.id !== id);
      setActiveId(remaining[0]?.id ?? null);
    }
  };

  const hasConversation = messages.length > 0 || live !== null;

  return (
    <div className="flex h-dvh flex-col">
      <motion.header
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex items-end justify-between gap-4 border-b border-border px-6 py-4"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('chat.subtitle')}</p>
          <h1 className="mt-1 font-display text-2xl font-semibold leading-tight">{t('chat.title')}</h1>
        </div>
        <button
          type="button"
          onClick={requestVoice}
          disabled={voiceActive}
          title={voiceActive ? t('chat.voiceInProgress') : t('chat.startVoice')}
          className={cn(
            'flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors',
            voiceActive
              ? 'border-signal/40 bg-signal/15 text-signal'
              : 'border-border text-muted hover:border-signal/40 hover:bg-signal/10 hover:text-signal',
          )}
        >
          <AudioLines className={cn('size-4', voiceActive && 'animate-pulse')} />
          {voiceActive ? t('chat.liveActive') : t('chat.liveVoice')}
        </button>
      </motion.header>

      <div className="flex min-h-0 flex-1 gap-4 px-4 py-4 lg:px-6">
        <ChatSessionsSidebar
          sessions={sessions ?? []}
          activeId={activeId}
          onSelect={setActiveId}
          onNew={startNew}
          onDelete={handleDelete}
          creating={createSession.isPending}
        />

        <section className="flex min-h-0 flex-1 flex-col gap-3">
          <div className="panel-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
            {hasConversation ? (
              <ChatThread messages={messages} live={live} />
            ) : (
              <ChatEmptyState onExample={handleSend} />
            )}
          </div>

          {error && (
            <p className="mx-auto w-full max-w-3xl rounded-xl border border-danger/30 bg-danger/10 px-4 py-2 text-sm text-danger">
              {error}
            </p>
          )}

          <ChatComposer onSend={handleSend} busy={isStreaming} />
        </section>
      </div>
    </div>
  );
}
