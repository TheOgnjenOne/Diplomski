'use client';
import { activeLocaleTag } from '@/lib/i18n';

import type { Task } from '@aph/types';
import { cn } from '@aph/ui';
import { Check } from 'lucide-react';
import { useAiGlow } from '@/hooks/use-ai-glow';

interface TaskChipProps {
  task: Task;
  onSelect: (task: Task) => void;
}

/** A due task on the calendar: dashed pill, category color dot, check when done. */
export function TaskChip({ task, onSelect }: TaskChipProps) {
  const done = task.status === 'done';
  const aiGlow = useAiGlow('task', task.id);
  const time = task.dueDate
    ? new Date(task.dueDate).toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' })
    : '';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(task);
      }}
      title={`${task.title}${task.category ? ` · ${task.category.name}` : ''}`}
      className={cn(
        'flex w-full items-center gap-1.5 rounded-md border border-dashed border-border/70 bg-surface/60 px-1.5 py-1 text-left text-xs transition-colors hover:border-signal/40',
        aiGlow && 'ai-glow',
      )}
    >
      <span
        className={cn('size-2 shrink-0 rounded-full', !task.category && 'bg-muted')}
        style={task.category ? { backgroundColor: task.category.color } : undefined}
      />
      <Check className={cn('size-3 shrink-0', done ? 'text-success' : 'text-muted/40')} />
      <span className="shrink-0 font-mono text-[0.6rem] tabular-nums text-muted">{time}</span>
      <span
        className={cn(
          'truncate text-foreground/90',
          done && 'text-foreground/50 line-through decoration-foreground/25',
        )}
      >
        {task.title}
      </span>
    </button>
  );
}
