'use client';

import React from 'react';
import type { AgentAction, ChatRole } from '@aph/types';
import { cn } from '@aph/ui';
import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { ActionChip } from './action-chip';

interface ChatBubbleProps {
  role: ChatRole;
  content: string;
  actions: AgentAction[] | null;
  /** True while the assistant turn is still streaming — shows a typing indicator if empty. */
  pending?: boolean;
}

export function ChatBubble({ role, content, actions, pending }: ChatBubbleProps) {
  const isUser = role === 'user';
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn('flex gap-3', isUser ? 'justify-end' : 'justify-start')}
    >
      {!isUser && (
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-signal/15 text-signal">
          <Sparkles className="size-4" />
        </span>
      )}

      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed',
          isUser
            ? 'rounded-br-md bg-signal/15 text-foreground'
            : 'rounded-bl-md border border-border bg-surface/70 text-foreground backdrop-blur',
        )}
      >
        {actions && actions.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {actions.map((action, i) => (
              <ActionChip key={i} action={action} />
            ))}
          </div>
        )}

        {content ? (
          <p className="whitespace-pre-wrap break-words">
            {linkify(content)}
          </p>
        ) : (
          pending && <TypingDots />
        )}
      </div>
    </motion.div>
  );
}

function linkify(text: string) {
  const URL_RE = /https?:\/\/[^\s<>"']+/g;
  const parts: React.ReactNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = URL_RE.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const url = match[0];
    parts.push(
      <a
        key={match.index}
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-signal underline underline-offset-2 hover:opacity-80"
      >
        {url}
      </a>,
    );
    last = match.index + url.length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

function TypingDots() {
  return (
    <span className="flex gap-1 py-1">
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="size-1.5 rounded-full bg-muted"
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }}
        />
      ))}
    </span>
  );
}
