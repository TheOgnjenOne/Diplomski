'use client';

import type { Task, TaskStatus } from '@aph/types';
import { Badge, Dropdown, cn } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CalendarClock, MessageSquare, Pencil, Trash2 } from 'lucide-react';
import { PRIORITY_TONE, STATUS_DOT, STATUS_DROPDOWN, STATUS_ORDER } from '@/lib/tasks/labels';
import { formatDueDate, isOverdue } from '@/lib/tasks/dates';
import { useAiGlow } from '@/hooks/use-ai-glow';
import { useT, useLocaleTag } from '@/lib/i18n';

interface TaskRowProps {
  task: Task;
  showCategory: boolean;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRemind: (task: Task) => void;
  onOpenUpdates: (task: Task) => void;
}

function TaskRow({ task, showCategory, onEdit, onDelete, onStatusChange, onRemind, onOpenUpdates }: TaskRowProps) {
  const t = useT();
  const localeTag = useLocaleTag();
  const aiGlow = useAiGlow('task', task.id);
  const done = task.status === 'done';
  const overdue = task.dueDate && task.status !== 'done' && isOverdue(task.dueDate);

  const statusOptions = STATUS_ORDER.map((value) => ({
    value,
    label: t(`tasks.status.${value}` as 'tasks.status.pending'),
    dotClass: STATUS_DOT[value],
  }));

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        'group flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors',
        done ? 'border-success/30 bg-success/[0.08]' : task.status === 'in_progress' ? 'border-amber/40 bg-amber/[0.1]' : 'border-border bg-surface/60',
        aiGlow && 'ai-glow border-signal/50',
      )}
    >
      <span className={cn('size-2.5 shrink-0 rounded-full', STATUS_DOT[task.status])} />

      <div className="min-w-0 flex-1">
        <p className={cn('truncate text-sm font-medium', done && 'text-foreground/50 line-through decoration-foreground/20')}>
          {task.title}
        </p>
        {task.description && (
          <p className="mt-0.5 truncate text-xs text-muted/70">{task.description}</p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {showCategory && task.category && (
          <span className="hidden items-center gap-1.5 rounded-full border border-border bg-elevated/60 px-2 py-0.5 font-mono text-[0.65rem] text-muted sm:flex">
            <span className="size-1.5 rounded-full" style={{ backgroundColor: task.category.color }} />
            {task.category.name}
          </span>
        )}
        {task.dueDate && (
          <span className={cn('flex items-center gap-1 font-mono text-xs', overdue ? 'text-danger' : 'text-muted')}>
            <CalendarClock className="size-3" />
            {formatDueDate(task.dueDate, localeTag)}
          </span>
        )}
        <Badge tone={PRIORITY_TONE[task.priority]} className="hidden sm:flex">
          {t(`tasks.priority.${task.priority}` as 'tasks.priority.low')}
        </Badge>
        <div className="w-28">
          <Dropdown
            aria-label={t('tasks.changeStatus')}
            value={task.status}
            onChange={(v) => onStatusChange(task, v as TaskStatus)}
            options={statusOptions}
            className={cn('h-8 text-xs', STATUS_DROPDOWN[task.status])}
          />
        </div>
        {/* Updates button — always visible when there are comments, else shown on hover */}
        <button
          type="button"
          onClick={() => onOpenUpdates(task)}
          aria-label={t('a11y.viewUpdates')}
          title={t('a11y.viewUpdates')}
          className={cn(
            'relative flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs transition-colors hover:bg-signal/10 hover:text-signal',
            task.updatesCount > 0 ? 'text-signal' : 'text-muted opacity-0 group-hover:opacity-100 focus:opacity-100',
          )}
        >
          <MessageSquare className="size-3.5" />
          {task.updatesCount > 0 && (
            <span className="font-mono text-[0.65rem] leading-none">{task.updatesCount}</span>
          )}
        </button>

        <div className="flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
          <button
            type="button"
            onClick={() => onRemind(task)}
            aria-label={t('a11y.setReminder')}
            title={t('a11y.setReminder')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-signal/10 hover:text-signal"
          >
            <Bell className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={t('tasks.editLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <Pencil className="size-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={t('tasks.deleteLabel')}
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

interface TaskListByCategoryProps {
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRemind: (task: Task) => void;
  onOpenUpdates: (task: Task) => void;
}

export function TaskListByCategory({ tasks, onEdit, onDelete, onStatusChange, onRemind, onOpenUpdates }: TaskListByCategoryProps) {
  // No single category is active (sidebar on "All"), so each row shows its own category tag.
  const showCategory = new Set(tasks.map((task) => task.category?.id)).size !== 1;

  return (
    <div className="space-y-1.5">
      <AnimatePresence mode="popLayout">
        {tasks.map((task) => (
          <TaskRow
            key={task.id}
            task={task}
            showCategory={showCategory}
            onEdit={onEdit}
            onDelete={onDelete}
            onStatusChange={onStatusChange}
            onRemind={onRemind}
            onOpenUpdates={onOpenUpdates}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
