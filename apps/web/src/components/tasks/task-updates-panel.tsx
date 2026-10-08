'use client';

import { activeLocaleTag } from '@/lib/i18n';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Send } from 'lucide-react';
import { useRef, useState } from 'react';
import { useTaskUpdates, useCreateTaskUpdate } from '@/hooks/use-task-updates';

function initials(email: string, fullName: string | null): string {
  if (fullName) {
    const parts = fullName.trim().split(' ');
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0].slice(0, 2).toUpperCase();
  }
  return email.slice(0, 2).toUpperCase();
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(activeLocaleTag(), {
    month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

interface TaskUpdatesPanelProps {
  taskId: string;
}

export function TaskUpdatesPanel({ taskId }: TaskUpdatesPanelProps) {
  const { data: updates, isLoading } = useTaskUpdates(taskId);
  const create = useCreateTaskUpdate(taskId);
  const [draft, setDraft] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const content = draft.trim();
    if (!content) return;
    await create.mutateAsync({ content });
    setDraft('');
    textareaRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit(e as unknown as React.FormEvent);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Message list */}
      <div className="panel-scroll max-h-64 overflow-y-auto space-y-3 pr-1">
        {isLoading && (
          <div className="flex justify-center py-4 text-muted">
            <Loader2 className="size-4 animate-spin" />
          </div>
        )}
        {!isLoading && (!updates || updates.length === 0) && (
          <p className="py-3 text-center text-xs text-muted">No updates yet. Be the first to post.</p>
        )}
        <AnimatePresence initial={false}>
          {(updates ?? []).map((u) => (
            <motion.div
              key={u.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="flex gap-2.5"
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/20 text-[0.6rem] font-bold text-signal">
                {initials(u.author.email, u.author.fullName)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-medium text-foreground">
                    {u.author.fullName ?? u.author.email}
                  </span>
                  <span className="text-[0.65rem] text-muted">{formatTime(u.createdAt)}</span>
                </div>
                <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-foreground/80 leading-relaxed">
                  {u.content}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Compose */}
      <form onSubmit={handleSubmit} className="flex gap-2 items-end">
        <textarea
          ref={textareaRef}
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Write an update… (Enter to send)"
          className="flex-1 resize-none rounded-xl border border-border/60 bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-signal/40"
        />
        <button
          type="submit"
          disabled={create.isPending || !draft.trim()}
          className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-signal text-background transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {create.isPending
            ? <Loader2 className="size-4 animate-spin" />
            : <Send className="size-4" />}
        </button>
      </form>
    </div>
  );
}
