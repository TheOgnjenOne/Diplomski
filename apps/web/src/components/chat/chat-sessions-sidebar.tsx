'use client';

import type { ChatSession } from '@aph/types';
import { Button, cn } from '@aph/ui';
import { Check, MessageSquarePlus, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { sessionLabel } from '@/lib/chat/format';
import { useT } from '@/lib/i18n';

interface ChatSessionsSidebarProps {
  sessions: ChatSession[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  creating: boolean;
}

export function ChatSessionsSidebar({
  sessions,
  activeId,
  onSelect,
  onNew,
  onDelete,
  creating,
}: ChatSessionsSidebarProps) {
  const t = useT();
  const [confirmingId, setConfirmingId] = useState<string | null>(null);

  return (
    <aside className="hidden w-60 shrink-0 flex-col gap-3 border-r border-border pr-4 lg:flex">
      <Button size="sm" onClick={onNew} disabled={creating} className="w-full justify-center">
        <MessageSquarePlus className="size-4" />
        {t('chat.newChat')}
      </Button>
      <div className="panel-scroll flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
        {sessions.map((session) => {
          const confirming = confirmingId === session.id;
          return (
            <div
              key={session.id}
              className={cn(
                'group relative flex items-center rounded-xl transition-colors',
                session.id === activeId ? 'bg-elevated' : 'hover:bg-elevated/50',
              )}
            >
              <button
                type="button"
                onClick={() => onSelect(session.id)}
                className={cn(
                  'min-w-0 flex-1 truncate px-3 py-2 text-left text-sm transition-colors',
                  session.id === activeId ? 'text-foreground' : 'text-muted group-hover:text-foreground',
                )}
              >
                {sessionLabel(session.title)}
              </button>
              {confirming ? (
                <span className="flex items-center gap-0.5 pr-1.5">
                  <button
                    type="button"
                    onClick={() => { onDelete(session.id); setConfirmingId(null); }}
                    title={t('common.delete')}
                    aria-label={t('common.delete')}
                    className="flex size-7 items-center justify-center rounded-lg text-danger transition-colors hover:bg-danger/15"
                  >
                    <Check className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingId(null)}
                    title={t('common.cancel')}
                    aria-label={t('common.cancel')}
                    className="flex size-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingId(session.id)}
                  title={t('common.delete')}
                  aria-label={t('common.delete')}
                  className="mr-1.5 flex size-7 shrink-0 items-center justify-center rounded-lg text-muted opacity-0 transition-all hover:bg-danger/15 hover:text-danger focus:opacity-100 group-hover:opacity-100"
                >
                  <Trash2 className="size-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
