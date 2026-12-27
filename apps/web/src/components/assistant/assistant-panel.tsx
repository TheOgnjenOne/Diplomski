'use client';

import { useT } from '@/lib/i18n';

import { AudioLines, Sparkles, SquarePen, Expand, X } from 'lucide-react';
import Link from 'next/link';
import { ChatComposer } from '@/components/chat/chat-composer';
import { ChatThread } from '@/components/chat/chat-thread';
import type { LiveTurn } from '@/hooks/use-conversation';
import type { ChatMessage } from '@aph/types';
import { useAuthStore } from '@/stores/auth.store';

const SUGGESTION_KEYS = ['chat.exampleEvent', 'chat.exampleSchedule', 'chat.exampleTask'];

interface AssistantPanelProps {
  messages: ChatMessage[];
  live: LiveTurn | null;
  isStreaming: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onNewConversation: () => void;
  onStartVoice: () => void;
  onClose: () => void;
}

/** The slide-in assistant surface: header actions, thread (or suggestions), composer with voice. */
export function AssistantPanel(props: AssistantPanelProps) {
  const { messages, live, isStreaming, error, onSend, onNewConversation, onStartVoice, onClose } =
    props;
  const hasConversation = messages.length > 0 || live !== null;
  const user = useAuthStore((s) => s.user);
  const firstName = user?.fullName?.split(' ')[0] ?? null;
  const t = useT();

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-signal/15 text-signal">
          <Sparkles className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{t('ui.panel.title')}</p>
          <p className="truncate font-mono text-[0.65rem] text-muted">
            {t('ui.panel.subtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={onNewConversation}
          title={t('chat.newConversation')}
          aria-label={t('chat.newConversation')}
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
        >
          <SquarePen className="size-4" />
        </button>
        <button
          type="button"
          onClick={onStartVoice}
          title={t('ui.panel.voiceMode')}
          aria-label={t('chat.startVoice')}
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
        >
          <AudioLines className="size-4" />
        </button>
        <Link
          href="/dashboard/chat"
          onClick={onClose}
          title={t('ui.panel.openFull')}
          aria-label={t('ui.panel.openFull')}
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
        >
          <Expand className="size-4" />
        </Link>
        <button
          type="button"
          onClick={onClose}
          title="Close (Esc)"
          aria-label={t('ui.panel.close')}
          className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </header>

      <div className="panel-scroll min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {hasConversation ? (
          <ChatThread messages={messages} live={live} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-4 px-2 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-signal/15 text-signal">
              <Sparkles className="size-6" />
            </span>
            <div>
              {firstName && (
                <p className="mb-1 font-display text-base font-semibold">
                  {t('ui.panel.hi')}, {firstName}!
                </p>
              )}
              <p className="max-w-[16rem] text-sm text-muted">
                {t('ui.panel.intro')}
              </p>
            </div>
            <div className="flex flex-col gap-2">
              {SUGGESTION_KEYS.map((key) => t(key)).map((text) => (
                <button
                  key={text}
                  type="button"
                  onClick={() => onSend(text)}
                  className="rounded-xl border border-border bg-surface/60 px-3 py-2 text-xs text-muted transition-colors hover:border-signal/40 hover:text-foreground"
                >
                  {text}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {error && (
        <p className="mx-3 mb-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
          {error}
        </p>
      )}

      <div className="border-t border-border p-2">
        <ChatComposer onSend={onSend} busy={isStreaming} />
      </div>
    </div>
  );
}
