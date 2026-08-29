'use client';

import { CATEGORY_COLORS } from '@aph/types';
import { Button, Dialog, Input } from '@aph/ui';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useCategories, useCreateCategory } from '@/hooks/use-categories';
import { apiErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';
import { ColorPicker } from './color-picker';
import { CategoryRow } from './category-row';

interface CategoryManagerDialogProps {
  open: boolean;
  onClose: () => void;
}

/** Create, recolor, rename and delete task categories. */
export function CategoryManagerDialog({ open, onClose }: CategoryManagerDialogProps) {
  const { data: categories } = useCategories();
  const create = useCreateCategory();
  const [name, setName] = useState('');
  const [color, setColor] = useState<string>(CATEGORY_COLORS[0]);
  const [error, setError] = useState<string | null>(null);
  const t = useT();

  const add = async (): Promise<void> => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setError(null);
    try {
      await create.mutateAsync({ name: trimmed, color });
      setName('');
      setColor(CATEGORY_COLORS[0]);
    } catch (e) {
      setError(apiErrorMessage(e, t('tasks.form.saveFail')));
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('categories.title')}
      description={t('categories.description')}
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-surface/40 p-3">
          <div className="flex items-center gap-2">
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void add()}
              placeholder={t('categories.namePlaceholder')}
              maxLength={40}
              className="h-9"
            />
            <Button size="sm" onClick={() => void add()} loading={create.isPending} disabled={!name.trim()}>
              <Plus className="size-4" />
              {t('categories.add')}
            </Button>
          </div>
          <div className="mt-3">
            <ColorPicker value={color} onChange={setColor} />
          </div>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
        </div>

        <div className="panel-scroll max-h-72 space-y-2 overflow-y-auto pr-1">
          {(categories ?? []).map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
          {categories && categories.length === 0 && (
            <p className="py-6 text-center text-sm text-muted">{t('categories.empty')}</p>
          )}
        </div>
      </div>
    </Dialog>
  );
}
