import { create } from 'zustand';

interface FocusState {
  active: boolean;
  taskName: string;
  durationMinutes: number;
  startedAt: number | null;
  activate: (taskName: string, durationMinutes: number) => void;
  deactivate: () => void;
}

export const useFocusStore = create<FocusState>((set) => ({
  active: false,
  taskName: '',
  durationMinutes: 0,
  startedAt: null,
  activate: (taskName, durationMinutes) =>
    set({ active: true, taskName, durationMinutes, startedAt: Date.now() }),
  deactivate: () =>
    set({ active: false, taskName: '', durationMinutes: 0, startedAt: null }),
}));
