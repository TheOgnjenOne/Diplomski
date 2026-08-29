'use client';

import { useEffect } from 'react';
import { usePreferencesStore } from '@/stores/preferences.store';

/** Keeps the <html> class in sync with the persisted theme preference. */
export function ThemeSync() {
  const theme = usePreferencesStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('light', theme === 'light');
  }, [theme]);

  return null;
}
