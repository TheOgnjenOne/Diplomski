'use client';

import type { Reminder } from '@aph/types';
import { Button, Dialog } from '@aph/ui';
import { useState } from 'react';
import { useDeleteReminder } from '@/hooks/use-reminders';
import { apiErrorMessage } from '@/lib/api';
import { useT } from '@/lib/i18n';

interface DeleteReminderDialogProps {
  reminder: Reminder | null;
  onClose: () => void;
}

export function DeleteReminderDialog({ reminder, onClose }: DeleteReminderDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const mutation = useDeleteReminder();
  const t = useT();

  const confirm = async (): Promise<void> => {
    if (!reminder) return;
    setError(null);
    try {
      await mutation.mutateAsync(reminder.id);
      onClose();
    } catch (e) {
      setError(apiErrorMessage(e, t('reminders.form.saveFail')));
    }
  };

  const targetTitle = reminder?.task?.title ?? reminder?.event?.title ?? 'this reminder';

  return (
    <Dialog
      open={Boolean(reminder)}
      onClose={onClose}
      title={t('reminders.delete.title')}
      description={t('reminders.delete.description')}
    >
      <p className="text-sm text-foreground">
        {t('reminders.delete.confirm')}{' '}
        <span className="font-medium">{'"'}{targetTitle}{'"'}</span>?
      </p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" loading={mutation.isPending} onClick={confirm}>
          {t('reminders.delete.action')}
        </Button>
      </div>
    </Dialog>
  );
}
