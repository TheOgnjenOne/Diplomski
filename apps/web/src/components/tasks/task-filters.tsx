'use client';

import type { TaskPriority } from '@aph/types';
import { Dropdown } from '@aph/ui';
import { useCategories } from '@/hooks/use-categories';
import { useT } from '@/lib/i18n';

interface TaskFiltersProps {
  priority: TaskPriority | '';
  onPriorityChange: (value: TaskPriority | '') => void;
  categoryId: string;
  onCategoryChange: (value: string) => void;
  hideCategory?: boolean;
}

export function TaskFilters({
  priority,
  onPriorityChange,
  categoryId,
  onCategoryChange,
  hideCategory,
}: TaskFiltersProps) {
  const { data: categories } = useCategories();
  const t = useT();

  const priorityFilter = [
    { value: '', label: t('tasks.filter.allPriorities') },
    ...(['low', 'medium', 'high'] as TaskPriority[]).map((v) => ({
      value: v,
      label: t(`tasks.priority.${v}` as 'tasks.priority.low'),
    })),
  ];

  const categoryFilter = [
    { value: '', label: t('tasks.filter.allCategories') },
    ...(categories ?? []).map((c) => ({ value: c.id, label: c.name, dotColor: c.color })),
  ];

  return (
    <div className="flex items-center gap-2">
      {!hideCategory && (
        <div className="w-40">
          <Dropdown
            aria-label={t('tasks.filter.allCategories')}
            value={categoryId}
            onChange={onCategoryChange}
            options={categoryFilter}
            className="h-9 text-xs"
          />
        </div>
      )}
      <div className="w-40">
        <Dropdown
          aria-label={t('tasks.filter.allPriorities')}
          value={priority}
          onChange={(value) => onPriorityChange(value as TaskPriority | '')}
          options={priorityFilter}
          className="h-9 text-xs"
        />
      </div>
    </div>
  );
}
