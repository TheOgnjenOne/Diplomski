'use client';

import type { Task } from '@aph/types';
import { cn } from '@aph/ui';
import { useMemo } from 'react';
import { useCategories } from '@/hooks/use-categories';
import { useT } from '@/lib/i18n';

interface CategorySidebarProps {
  tasks: Task[];
  categoryId: string;
  onSelect: (categoryId: string) => void;
}

/** Left-hand category nav for the tasks list view: pick a category, see counts. */
export function CategorySidebar({ tasks, categoryId, onSelect }: CategorySidebarProps) {
  const { data: categories } = useCategories();
  const t = useT();

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const task of tasks) {
      const key = task.category?.id;
      if (key) map.set(key, (map.get(key) ?? 0) + 1);
    }
    return map;
  }, [tasks]);

  return (
    <nav className="w-44 shrink-0 space-y-0.5">
      <button
        type="button"
        onClick={() => onSelect('')}
        className={cn(
          'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors',
          categoryId === '' ? 'bg-elevated font-medium text-foreground' : 'text-muted hover:bg-elevated/60 hover:text-foreground',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full bg-muted/40" />
          <span className="truncate">{t('tasks.filter.allCategories')}</span>
        </span>
        <span className="shrink-0 font-mono text-xs text-muted/60">{tasks.length}</span>
      </button>

      {(categories ?? []).map((category) => (
        <button
          key={category.id}
          type="button"
          onClick={() => onSelect(category.id)}
          className={cn(
            'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors',
            categoryId === category.id ? 'bg-elevated font-medium text-foreground' : 'text-muted hover:bg-elevated/60 hover:text-foreground',
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />
            <span className="truncate">{category.name}</span>
          </span>
          <span className="shrink-0 font-mono text-xs text-muted/60">{counts.get(category.id) ?? 0}</span>
        </button>
      ))}
    </nav>
  );
}
