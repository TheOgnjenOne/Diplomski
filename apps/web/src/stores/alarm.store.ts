import { create } from 'zustand';
import type { Notification } from '@aph/types';

interface AlarmState {
  active: Notification | null;
  snoozedUntil: number | null;
  trigger: (n: Notification) => void;
  snooze: (ms?: number) => void;
  dismiss: () => void;
}

export const useAlarmStore = create<AlarmState>((set) => ({
  active: null,
  snoozedUntil: null,
  trigger: (n) =>
    set((s) => {
      if (s.snoozedUntil && Date.now() < s.snoozedUntil) return s;
      return { active: n };
    }),
  snooze: (ms = 10 * 60 * 1000) =>
    set({ active: null, snoozedUntil: Date.now() + ms }),
  dismiss: () => set({ active: null, snoozedUntil: null }),
}));
