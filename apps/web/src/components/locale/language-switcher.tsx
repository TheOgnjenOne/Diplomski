'use client';

import { cn } from '@aph/ui';
import type { Locale } from '@/stores/locale.store';
import { useLocaleStore } from '@/stores/locale.store';
import { useLocale } from '@/lib/i18n';

const LOCALES: { value: Locale; label: string }[] = [
  { value: 'en', label: 'EN' },
  { value: 'sr', label: 'SR' },
];

export function LanguageSwitcher() {
  const locale = useLocale();
  const setLocale = useLocaleStore((s) => s.setLocale);

  return (
    <div
      role="group"
      aria-label="Language / Jezik"
      className="flex items-center rounded-lg border border-border bg-surface/50 p-0.5"
    >
      {LOCALES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          onClick={() => setLocale(value)}
          aria-pressed={locale === value}
          className={cn(
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-signal focus-visible:ring-offset-1',
            'rounded-md px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-wider transition-colors',
            locale === value
              ? 'bg-elevated text-foreground'
              : 'text-muted hover:text-foreground',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
