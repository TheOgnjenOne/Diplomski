'use client';

import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useT } from '@/lib/i18n';

export function ChatEmptyState({ onExample }: { onExample: (text: string) => void }) {
  const t = useT();

  const examples = [
    t('chat.exampleTask'),
    t('chat.exampleSchedule'),
    t('chat.exampleEvent'),
    t('chat.exampleList'),
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-1 flex-col items-center justify-center gap-6 px-6 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-signal/15 text-signal">
        <Sparkles className="size-7" />
      </span>
      <div>
        <h2 className="font-display text-2xl font-semibold">{t('chat.emptyTitle')}</h2>
        <p className="mt-2 max-w-md text-sm text-muted">{t('chat.emptyDesc')}</p>
      </div>
      <div className="flex max-w-lg flex-wrap justify-center gap-2">
        {examples.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => onExample(example)}
            className="rounded-xl border border-border bg-surface/60 px-3 py-2 text-xs text-muted transition-colors hover:border-signal/40 hover:text-foreground"
          >
            {example}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
