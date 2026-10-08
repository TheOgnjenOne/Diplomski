'use client';

import type { Task, TaskStatus } from '@aph/types';
import { Badge, Dropdown, cn } from '@aph/ui';
import { motion } from 'framer-motion';
import { Bell, CalendarClock, CalendarOff, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { forwardRef } from 'react';
import { useAiGlow } from '@/hooks/use-ai-glow';
import { formatDueDate, isOverdue } from '@/lib/tasks/dates';
import { PRIORITY_TONE, STATUS_CARD, STATUS_DOT, STATUS_DROPDOWN, STATUS_ORDER } from '@/lib/tasks/labels';
import { useT, useLocaleTag } from '@/lib/i18n';

interface TaskCardProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRemind: (task: Task) => void;
  onOpenUpdates: (task: Task) => void;
}

// forwardRef so AnimatePresence (mode="popLayout") can attach its ref directly to the animated element (clean exit animations, no ref warning).
export const TaskCard = forwardRef<HTMLElement, TaskCardProps>(function TaskCard(
  { task, onEdit, onDelete, onStatusChange, onRemind, onOpenUpdates },
  ref,
) {
  const overdue = task.dueDate && task.status !== 'done' && isOverdue(task.dueDate);
  const aiGlow = useAiGlow('task', task.id);
  const done = task.status === 'done';
  const t = useT();
  const localeTag = useLocaleTag();
  const statusOptions = STATUS_ORDER.map((value) => ({
    value,
    label: t(`tasks.status.${value}` as 'tasks.status.pending'),
    dotClass: STATUS_DOT[value],
  }));

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group rounded-2xl border p-4 backdrop-blur transition-colors',
        STATUS_CARD[task.status],
        aiGlow && 'ai-glow border-signal/50',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <h3
          className={cn(
            'font-display text-base font-medium leading-snug text-foreground',
            done && 'text-foreground/55 line-through decoration-foreground/25',
          )}
        >
          {task.title}
        </h3>
        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onRemind(task)}
            aria-label={t('a11y.setReminder')}
            title={t('a11y.setReminder')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-signal/10 hover:text-signal"
          >
            <Bell className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={t('tasks.editLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <Pencil className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={t('tasks.deleteLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-sm text-muted">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Badge tone={PRIORITY_TONE[task.priority]}>{t(`tasks.priority.${task.priority}` as 'tasks.priority.low')}</Badge>
        {task.category && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-elevated/40 px-2 py-0.5 text-[0.7rem] text-foreground/80">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: task.category.color }}
            />
            {task.category.name}
          </span>
        )}
        {task.dueDate && (
          <span
            className={`inline-flex items-center gap-1 font-mono text-xs ${overdue ? 'text-danger' : 'text-muted'}`}
          >
            <CalendarClock className="size-3.5" />
            {formatDueDate(task.dueDate, localeTag)}
          </span>
        )}
        {task.dueDate && !task.showOnCalendar && (
          <span
            className="inline-flex items-center gap-1 text-xs text-muted/70"
            title={t('tasks.hiddenFromCalendar')}
          >
            <CalendarOff className="size-3.5" />
          </span>
        )}
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-border/60 pt-3">
        <Dropdown
          aria-label={t('tasks.changeStatus')}
          value={task.status}
          onChange={(value) => onStatusChange(task, value as TaskStatus)}
          options={statusOptions}
          className={cn('h-9 flex-1 text-xs', STATUS_DROPDOWN[task.status])}
        />
        <button
          type="button"
          onClick={() => onOpenUpdates(task)}
          aria-label={t('a11y.viewUpdates')}
          title={t('a11y.viewUpdates')}
          className={cn(
            'flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs transition-colors hover:bg-signal/10 hover:text-signal',
            task.updatesCount > 0 ? 'text-signal' : 'text-muted',
          )}
        >
          <MessageSquare className="size-3.5" />
          {task.updatesCount > 0 && (
            <span className="font-mono text-[0.65rem] leading-none">{task.updatesCount}</span>
          )}
        </button>
      </div>
    </motion.article>
  );
});
