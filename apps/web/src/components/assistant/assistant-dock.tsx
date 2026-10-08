'use client';

import { useT } from '@/lib/i18n';
import type { AgentAction } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useActionInvalidator } from '@/hooks/use-action-invalidator';
import { useUiActionHandler } from '@/hooks/use-ui-action-handler';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useCreateChatSession, useRefreshChatSessions } from '@/hooks/use-chat';
import { useConversation } from '@/hooks/use-conversation';
import { useVoiceStore } from '@/stores/voice.store';
import { AssistantPanel } from './assistant-panel';

/**
 * The everywhere-assistant: a floating button on every dashboard page that opens a compact
 * conversation panel (Ctrl/⌘+K). It shares the chat sessions API, so a conversation started
 * here continues seamlessly on the full chat page. Hidden on /dashboard/chat itself.
 * Voice mode is owned by the always-mounted VoiceController; the panel only requests a start.
 *
 * Panel and button sit above dialogs (z-50): the agent fills forms while the user keeps talking,
 * so the conversation must stay readable and clickable over the dialog backdrop, which would
 * otherwise blur the panel and close the form on the first click into it.
 */
export function AssistantDock() {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const createSession = useCreateChatSession();
  const refreshSessions = useRefreshChatSessions();
  const invalidate = useActionInvalidator();
  const handleUiAction = useUiActionHandler();
  const onAction = useCallback((action: AgentAction) => {
    invalidate(action);
    handleUiAction(action);
  }, [invalidate, handleUiAction]);
  const { messages, live, isStreaming, error, send, reload } = useConversation(sessionId, onAction);
  const requestVoice = useVoiceStore((s) => s.requestStart);
  const savedSeq = useVoiceStore((s) => s.savedSeq);
  const savedSessionId = useVoiceStore((s) => s.savedSessionId);

  const onChatPage = pathname === '/dashboard/chat';

  const toggle = useCallback(() => setOpen((v) => !v), []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        toggle();
      }
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);

  useUiIntent('close_modal', useCallback(() => setOpen(false), []));

  // Follow the voice conversation: each saved exchange either reloads the open thread or
  // switches the panel to the voice session so the transcript is right there.
  useEffect(() => {
    if (savedSeq === 0 || !savedSessionId) return;
    if (sessionId === savedSessionId) reload();
    else setSessionId(savedSessionId);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- react to saves only, not session switches
  }, [savedSeq]);

  const handleSend = async (content: string): Promise<void> => {
    let id = sessionId;
    if (!id) {
      // Lazily create the session on the first message, mirroring the full chat page.
      const session = await createSession.mutateAsync();
      id = session.id;
      setSessionId(id);
    }
    await send(id, content);
    refreshSessions();
  };

  const startNew = async (): Promise<void> => {
    const session = await createSession.mutateAsync();
    setSessionId(session.id);
  };

  if (onChatPage) return null;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-24 right-4 z-[60] flex h-[34rem] max-h-[calc(100dvh-8rem)] w-[26rem] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-border bg-surface/95 shadow-2xl shadow-black/40 backdrop-blur-xl sm:right-6"
            role="dialog"
            aria-label={t('chat.subtitle')}
          >
            <AssistantPanel
              messages={messages}
              live={live}
              isStreaming={isStreaming}
              error={error}
              onSend={handleSend}
              onNewConversation={startNew}
              onStartVoice={requestVoice}
              onClose={() => setOpen(false)}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={toggle}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        title={open ? `${t('a11y.closeAssistant')} (Esc)` : `${t('a11y.openAssistant')} (Ctrl+K)`}
        aria-label={open ? t('a11y.closeAssistant') : t('a11y.openAssistant')}
        className="fixed bottom-6 right-4 z-[60] flex size-14 items-center justify-center rounded-full bg-signal text-background shadow-lg shadow-signal/25 sm:right-6"
      >
        {open ? <X className="size-6" /> : <Sparkles className="size-6" />}
        {!open && (
          <span className="absolute inset-0 -z-10 animate-ping rounded-full bg-signal/30 [animation-duration:3s]" />
        )}
      </motion.button>
    </>
  );
}
