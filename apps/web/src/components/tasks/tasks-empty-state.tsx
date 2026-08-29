'use client';

import { Button } from '@aph/ui';
import { motion } from 'framer-motion';
import { ClipboardList, Plus } from 'lucide-react';
import { useT } from '@/lib/i18n';

export function TasksEmptyState({ onCreate }: { onCreate: () => void }) {
  const t = useT();
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-20 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-elevated text-signal">
        <ClipboardList className="size-7" />
      </span>
      <h2 className="mt-5 font-display text-xl font-semibold">{t('tasks.emptyTitle')}</h2>
      <p className="mt-1.5 max-w-xs text-sm text-muted">{t('tasks.emptyDesc')}</p>
      <Button className="mt-6" onClick={onCreate}>
        <Plus className="size-4" />
        {t('tasks.new')}
      </Button>
    </motion.div>
  );
}
