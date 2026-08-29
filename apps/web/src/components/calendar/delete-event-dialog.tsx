'use client';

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
    ? 'This will delete the entire recurring series and cannot be undone.'
    : 'This action is permanent and removes the event for all guests.';

  const confirmText = isRecurring
    ? `Delete all occurrences of "${event?.title ?? ''}"?`
    : `Delete "${event?.title ?? ''}"?`;

  return (
    <Dialog open={Boolean(event)} onClose={onClose} title="Delete event" description={description}>
      <p className="text-sm text-foreground">{confirmText}</p>
      {error && <p className="mt-3 text-sm text-danger">{error}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={mutation.isPending} onClick={confirm}>Delete</Button>
      </div>
    </Dialog>
  );
}
