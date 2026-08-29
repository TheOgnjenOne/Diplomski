'use client';

import type { Dispatch, SetStateAction } from 'react';
import { useEffect } from 'react';
import { shiftCursor, type CalendarView } from '@/lib/calendar/week';

interface CalendarShortcutOptions {
  view: CalendarView;
  /** Disabled while a dialog is open, so its own keys aren't hijacked. */
  enabled: boolean;
  setView: Dispatch<SetStateAction<CalendarView>>;
  setCursor: Dispatch<SetStateAction<Date>>;
}

/** Power-user keys (idle only): M/W/D switch views, T jumps to today, ←/→ move the cursor. */
export function useCalendarShortcuts({ view, enabled, setView, setCursor }: CalendarShortcutOptions): void {
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (!enabled || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const key = e.key.toLowerCase();
      if (key === 'm') setView('month');
      else if (key === 'w') setView('week');
      else if (key === 'd') setView('day');
      else if (key === 't') setCursor(new Date());
      else if (key === 'arrowleft') setCursor((c) => shiftCursor(view, c, -1));
      else if (key === 'arrowright') setCursor((c) => shiftCursor(view, c, 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [view, enabled, setView, setCursor]);
}
