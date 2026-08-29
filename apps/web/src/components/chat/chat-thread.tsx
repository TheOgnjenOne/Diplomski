'use client';

import type { ChatMessage } from '@aph/types';
import { useEffect, useRef } from 'react';
import type { LiveTurn } from '@/hooks/use-conversation';
import { ChatBubble } from './chat-bubble';

export function ChatThread({ messages, live }: { messages: ChatMessage[]; live: LiveTurn | null }) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, live]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-1 py-2">
      {messages.map((message) => (
        <ChatBubble
          key={message.id}
          role={message.role}
          content={message.content}
          actions={message.actions}
        />
      ))}
      {live && <ChatBubble role="assistant" content={live.content} actions={live.actions} pending />}
      <div ref={endRef} />
    </div>
  );
}
