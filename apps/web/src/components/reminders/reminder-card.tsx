'use client';

import type { Reminder } from '@aph/types';
import { Badge, cn } from '@aph/ui';
import { motion } from 'framer-motion';
import { BellRing, Calendar, Check, CheckSquare, Clock, Mail, Pencil, Trash2 } from 'lucide-react';
import { forwardRef } from 'react';
import { useAiGlow } from '@/hooks/use-ai-glow';
import { formatReminderTime } from '@/lib/reminders/format';
import { useT } from '@/lib/i18n';

interface ReminderCardProps {
  reminder: Reminder;
  onEdit: (reminder: Reminder) => void;
  onDelete: (reminder: Reminder) => void;
}

export const ReminderCard = forwardRef<HTMLElement, ReminderCardProps>(function ReminderCard(
  { reminder, onEdit, onDelete },
  ref,
) {
  const { isSent } = reminder;
  const aiGlow = useAiGlow('reminder', reminder.id);
  const t = useT();

  const title = reminder.task?.title ?? reminder.event?.title ?? 'Untitled';
  const isEvent = Boolean(reminder.event);

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group flex items-start gap-4 rounded-2xl border border-border bg-surface/70 p-4 backdrop-blur transition-colors hover:border-border/80',
        aiGlow && 'ai-glow border-signal/50',
      )}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
          isSent ? 'bg-success/10 text-success' : 'bg-signal/10 text-signal'
        }`}
      >
        {isSent ? <Check className="size-5" /> : <BellRing className="size-5" />}
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {isEvent ? (
            <Calendar className="size-3.5 shrink-0 text-muted" />
          ) : (
            <CheckSquare className="size-3.5 shrink-0 text-muted" />
          )}
          <h3 className="truncate font-display text-base font-medium leading-snug text-foreground">
            {title}
          </h3>
        </div>

        {reminder.message && (
          <p className="mt-0.5 truncate text-sm text-muted">{reminder.message}</p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
            <Clock className="size-3.5" />
            {formatReminderTime(reminder.reminderTime)}
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-xs text-muted">
            {reminder.channelInApp && <BellRing className="size-3" aria-label={t('reminders.form.inApp')} />}
            {reminder.channelEmail && <Mail className="size-3" aria-label={t('reminders.form.email')} />}
          </span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        <Badge tone={isSent ? 'success' : 'signal'}>
          {isSent ? t('reminders.badge.sent') : t('reminders.badge.scheduled')}
        </Badge>
        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onEdit(reminder)}
            aria-label={t('tasks.editLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(reminder)}
            aria-label={t('tasks.deleteLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
    </motion.article>
  );
});
