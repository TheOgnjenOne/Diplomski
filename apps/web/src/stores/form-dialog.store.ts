'use client';

import { create } from 'zustand';

/**
 * Tracks how many create/edit form dialogs are currently mounted (event, task, reminder).
 *
 * The dashboard layout routes on UI intents, and a route change unmounts the page that owns the
 * open dialog — losing everything the user (or the AI) has filled in so far. While a form is open
 * we therefore let only an EXPLICIT ui_navigate move the route; implicit page changes that come
 * along for the ride with another intent are ignored.
 */
interface FormDialogState {
  openCount: number;
  open: () => void;
  close: () => void;
}

export const useFormDialogStore = create<FormDialogState>((set) => ({
  openCount: 0,
  open: () => set((s) => ({ openCount: s.openCount + 1 })),
  close: () => set((s) => ({ openCount: Math.max(0, s.openCount - 1) })),
}));

export const isFormDialogOpen = (): boolean => useFormDialogStore.getState().openCount > 0;
