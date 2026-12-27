'use client';

import { useEffect } from 'react';
import { useFormDialogStore } from '@/stores/form-dialog.store';

/**
 * Marks a create/edit form dialog as open for as long as `open` is true, so the dashboard layout
 * won't navigate the page out from under it. See `form-dialog.store.ts`.
 */
export function useFormDialogGuard(open: boolean): void {
  useEffect(() => {
    if (!open) return;
    const { open: markOpen, close } = useFormDialogStore.getState();
    markOpen();
    return close;
  }, [open]);
}
