'use client';

import type { AgentAction } from '@aph/types';
import { motion } from 'framer-motion';
import { ChatBubble } from '@/components/chat/chat-bubble';
import { useT } from '@/lib/i18n';

/**
 * Static sample exchange for the landing page: one sentence in, one event created. Shows what the
 * assistant does before the visitor has an account, using the same bubble as the real chat.
 */
export function LandingPreview() {
  const t = useT();
  const action: AgentAction = {
    tool: 'create_calendar_event',
    ok: true,
    summary: t('landing.preview.action'),
  };

  return (
    <motion.section
      aria-label={t('landing.preview.title')}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md rounded-2xl border border-border bg-surface/70 p-6 backdrop-blur"
    >
      <span className="font-mono text-xs uppercase tracking-widest text-muted">
        {t('landing.preview.title')}
      </span>
      <div className="mt-5 space-y-4">
        <ChatBubble role="user" content={t('landing.preview.user')} actions={null} />
        <ChatBubble role="assistant" content={t('landing.preview.reply')} actions={[action]} />
      </div>
    </motion.section>
  );
}
