'use client';

import { Badge } from '@aph/ui';
import { motion } from 'framer-motion';
import { AlertTriangle, ListChecks } from 'lucide-react';
import Link from 'next/link';
import { PRIORITY_TONE } from '@/lib/tasks/labels';
import { formatDueDate } from '@/lib/tasks/dates';
import type { UpcomingTask } from '@/lib/dashboard/overview';
import { useT, useLocaleTag } from '@/lib/i18n';

interface UpcomingTasksProps {
  items: UpcomingTask[];
}

export function UpcomingTasks({ items }: UpcomingTasksProps) {
  const t = useT();
  const localeTag = useLocaleTag();

  return (
    <section className="rounded-3xl border border-border bg-surface/60 p-6 backdrop-blur">
      <header className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <ListChecks className="size-4 text-signal" />
          <h2 className="font-display text-lg font-semibold">{t('overview.upcomingTasks')}</h2>
        </div>
        <span className="font-mono text-xs text-muted">{items.length} {t('overview.openTasks')}</span>
      </header>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          {t('tasks.emptyColumn')}
        </p>
      ) : (
        <ul className="space-y-2">
          {items.map(({ task, overdue }, i) => (
            <motion.li
              key={task.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-3 rounded-2xl border border-transparent px-3 py-2.5 transition-colors hover:border-border hover:bg-elevated/40"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium leading-snug text-foreground">{task.title}</p>
                {task.dueDate && (
                  <span
                    className={`mt-0.5 inline-flex items-center gap-1 font-mono text-xs ${
                      overdue ? 'text-danger' : 'text-muted'
                    }`}
                  >
                    {overdue && <AlertTriangle className="size-3" />}
                    {formatDueDate(task.dueDate, localeTag)}
                  </span>
                )}
              </div>
              <Badge tone={PRIORITY_TONE[task.priority]}>{t(`tasks.priority.${task.priority}`)}</Badge>
            </motion.li>
          ))}
        </ul>
      )}

      <Link
        href="/dashboard/tasks"
        className="mt-5 inline-block font-mono text-xs text-muted underline-offset-4 transition-colors hover:text-signal hover:underline"
      >
        {t('nav.tasks')} →
      </Link>
    </section>
  );
}
