'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/stores/locale.store';
import { useLocaleStore } from '@/stores/locale.store';
import { en } from './messages/en';
import { sr } from './messages/sr';

const MESSAGES = { en, sr } as const;

/** BCP-47 locale tag for use with Intl APIs. */
export const LOCALE_TAG: Record<Locale, string> = { en: 'en-US', sr: 'sr-Latn' };

/**
 * Active locale, SSR-safe — returns 'en' before the zustand store has hydrated
 * from localStorage (mirrors the use-auth-hydrated pattern).
 */
export function useLocale(): Locale {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    setLocale(useLocaleStore.getState().locale);
    return useLocaleStore.subscribe((s) => setLocale(s.locale));
  }, []);
  return locale;
}

type Messages = typeof en;

export type TranslationKey = string;

function lookup(messages: Messages, key: string): string | undefined {
  const parts = key.split('.');
  let cur: unknown = messages;
  for (const part of parts) {
    if (cur !== null && typeof cur === 'object') {
      cur = (cur as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

/** Returns a t() function bound to the active locale, falling back to English. */
export function useT(): (key: TranslationKey) => string {
  const locale = useLocale();
  const messages = MESSAGES[locale] as Messages;
  return (key: TranslationKey) => lookup(messages, key) ?? lookup(en, key) ?? key;
}

/** Returns the BCP-47 tag for the active locale (for Intl APIs). */
export function useLocaleTag(): string {
  return LOCALE_TAG[useLocale()];
}

/**
 * Locale tag for plain (non-React) formatting helpers, read straight from the store.
 * Date and time helpers live outside components, so they cannot use the hook. Components that
 * render their output already subscribe to the locale through `useT`/`useLocale`, so a switch
 * still repaints them.
 */
export function activeLocaleTag(): string {
  try {
    return LOCALE_TAG[useLocaleStore.getState().locale];
  } catch {
    return LOCALE_TAG.en;
  }
}
