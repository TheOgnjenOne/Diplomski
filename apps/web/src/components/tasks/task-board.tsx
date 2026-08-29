'use client';

import type { Task, TaskStatus } from '@aph/types';
import { AnimatePresence } from 'framer-motion';
import { STATUS_ORDER } from '@/lib/tasks/labels';
import { useT } from '@/lib/i18n';
import { TaskCard } from './task-card';

interface TaskBoardProps {
  tasks: Task[];
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  onStatusChange: (task: Task, status: TaskStatus) => void;
  onRemind: (task: Task) => void;
  onOpenUpdates: (task: Task) => void;
}

export function TaskBoard({ tasks, onEdit, onDelete, onStatusChange, onRemind, onOpenUpdates }: TaskBoardProps) {
  const t = useT();
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {STATUS_ORDER.map((status) => {
        const column = tasks.filter((t) => t.status === status);
        return (
          <section key={status} className="flex flex-col gap-3">
            <header className="flex items-center justify-between px-1">
              <h2 className="font-mono text-xs uppercase tracking-[0.15em] text-muted">
                {t(`tasks.status.${status}` as 'tasks.status.pending')}
              </h2>
              <span className="font-mono text-xs text-muted/60">{column.length}</span>
            </header>

            <div className="flex min-h-[80px] flex-col gap-3 rounded-2xl border border-dashed border-border/50 p-2">
              <AnimatePresence mode="popLayout">
                {column.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    onStatusChange={onStatusChange}
                    onRemind={onRemind}
                    onOpenUpdates={onOpenUpdates}
                  />
                ))}
              </AnimatePresence>
              {column.length === 0 && (
                <p className="px-2 py-4 text-center text-xs text-muted/50">{t('tasks.emptyColumn')}</p>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
