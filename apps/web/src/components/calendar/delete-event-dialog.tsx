'use client';

import { useT } from '@/lib/i18n';

import type { CalendarEvent } from '@aph/types';
import { Button, Dialog } from '@aph/ui';
import { useState } from 'react';
import { apiErrorMessage } from '@/lib/api';
import { useDeleteEvent } from '@/hooks/use-calendar';

interface DeleteEventDialogProps {
  event: CalendarEvent | null;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteEventDialog({ event, onClose, onDeleted }: DeleteEventDialogProps) {
  const t = useT();
  const [error, setError] = useState<string | null>(null);
  const mutation = useDeleteEvent();
  const isRecurring = Boolean(event?.recurrenceParentId);

  const confirm = async (): Promise<void> => {
    if (!event) return;
    setError(null);
    try {
      // Occurrences carry a synthetic id — target the real master row.
      await mutation.mutateAsync(event.recurrenceParentId ?? event.id);
      onDeleted();
    } catch (e) {
      setError(apiErrorMessage(e, 'Failed to delete.'));
    }
  };

  const description = isRecurring
    ? t('ui.delEvent.series')
    : t('ui.delEvent.single');

  const confirmText = isRecurring
    ? `${t('ui.delEvent.confirmAll')} „${event?.title ?? ''}"?`
    : `${t('ui.delEvent.confirm')} „${event?.title ?? ''}"?`;

  return (
    <Dialog open={Boolean(event)} onClose={onClose} title={t('ui.delEvent.title')} description={description}>
      <p className="text-sm text-foreground">{confirmText}</p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="danger" loading={mutation.isPending} onClick={confirm}>{t('ui.delete')}</Button>
      </div>
    </Dialog>
  );
}
