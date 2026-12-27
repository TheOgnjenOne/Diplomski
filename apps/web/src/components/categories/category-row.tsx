'use client';

import type { Category } from '@aph/types';
import { cn } from '@aph/ui';
import { Palette, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useDeleteCategory, useUpdateCategory } from '@/hooks/use-categories';
import { useT } from '@/lib/i18n';
import { ColorPicker } from './color-picker';

interface CategoryRowProps {
  category: Category;
}

/** One editable category: recolor (palette toggle), rename on blur, delete. */
export function CategoryRow({ category }: CategoryRowProps) {
  const [name, setName] = useState(category.name);
  const [showColors, setShowColors] = useState(false);
  const update = useUpdateCategory();
  const remove = useDeleteCategory();
  const t = useT();

  const commitName = (): void => {
    const trimmed = name.trim();
    if (trimmed && trimmed !== category.name) {
      update.mutate({ id: category.id, body: { name: trimmed } });
    } else if (!trimmed) {
      setName(category.name);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-surface/50 p-2">
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={t('categories.changeColor')}
          onClick={() => setShowColors((s) => !s)}
          style={{ backgroundColor: category.color }}
          className={cn('size-5 shrink-0 rounded-full ring-offset-2 ring-offset-surface', showColors && 'ring-2 ring-foreground/60')}
        />
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={commitName}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          maxLength={40}
          className="min-w-0 flex-1 bg-transparent text-sm text-foreground focus:outline-none"
        />
        <button
          type="button"
          aria-label={t('categories.changeColor')}
          onClick={() => setShowColors((s) => !s)}
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-elevated hover:text-foreground"
        >
          <Palette className="size-4" />
        </button>
        <button
          type="button"
          aria-label={t('categories.deleteCategory')}
          onClick={() => remove.mutate(category.id)}
          className="rounded-lg p-1.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
        >
          <Trash2 className="size-4" />
        </button>
      </div>

      {showColors && (
        <div className="mt-2 border-t border-border/60 pt-2">
          <ColorPicker
            value={category.color}
            onChange={(color) => {
              update.mutate({ id: category.id, body: { color } });
              setShowColors(false);
            }}
          />
        </div>
      )}
    </div>
  );
}
