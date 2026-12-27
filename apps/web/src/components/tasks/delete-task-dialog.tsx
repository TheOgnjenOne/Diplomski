'use client';

import type { Task } from '@aph/types';
import { Button, Dialog } from '@aph/ui';
import { useState } from 'react';
import { apiErrorMessage } from '@/lib/api';
import { useDeleteTask } from '@/hooks/use-tasks';
import { useT } from '@/lib/i18n';

interface DeleteTaskDialogProps {
  task: Task | null;
  onClose: () => void;
}

export function DeleteTaskDialog({ task, onClose }: DeleteTaskDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const mutation = useDeleteTask();
  const t = useT();

  const confirm = async (): Promise<void> => {
    if (!task) return;
    setError(null);
    try {
      await mutation.mutateAsync(task.id);
      onClose();
    } catch (e) {
      setError(apiErrorMessage(e, 'Failed to delete.'));
    }
  };

  return (
    <Dialog
      open={Boolean(task)}
      onClose={onClose}
      title={t('tasks.delete.title')}
      description="This action is permanent and cannot be undone."
    >
      <p className="text-sm text-foreground">
        {t('tasks.delete.confirm')} <span className="font-medium">&ldquo;{task?.title}&rdquo;</span>?
      </p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button variant="danger" loading={mutation.isPending} onClick={confirm}>
          {t('tasks.delete.action')}
        </Button>
      </div>
    </Dialog>
  );
}
