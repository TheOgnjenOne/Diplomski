import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Locale = 'en' | 'sr';

interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

/** Persisted locale — survives reloads via localStorage. Defaults to English. */
export const useLocaleStore = create<LocaleState>()(
  persist(
    (set) => ({
      locale: 'en' as Locale,
      setLocale: (locale) => set({ locale }),
    }),
    { name: 'aph-locale', partialize: (s) => ({ locale: s.locale }) },
  ),
);
