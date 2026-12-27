'use client';

import { cn } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Search, UserRound, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { useT, useLocaleTag } from '@/lib/i18n';
import { useContacts } from '@/hooks/use-contacts';

/** One visible day in the searched range, with how many blocks that person is booked for. */
export interface PersonDay {
  key: string;
  date: Date;
  busyCount: number;
  isLoading: boolean;
  isError: boolean;
}

export interface PersonStatus {
  email: string;
  fullName: string | null;
  /** Busy blocks across the WHOLE visible range, not just one day. */
  busyCount: number;
  isLoading: boolean;
  isError: boolean;
  /** The refusal is specifically "they have not shared their calendar", not a lookup failure. */
  isForbidden: boolean;
  days: PersonDay[];
}

export interface PeopleSearchProps {
  people: PersonStatus[];
  onAdd: (email: string) => void;
  onRemove: (email: string) => void;
}

/** Picks the singular/plural busy-count message for the day or the whole range. */
function busyKey(multiDay: boolean, count: number): string {
  if (multiDay) {
    return count === 1 ? 'calendar.freeBusy.busyBlocksRangeOne' : 'calendar.freeBusy.busyBlocksRange';
  }
  return count === 1 ? 'calendar.freeBusy.busyBlocksOne' : 'calendar.freeBusy.busyBlocks';
}

/**
 * A day-by-day strip for the searched range: one cell per visible day, so "busy this week" can be
 * read as "busy on Tue and Thu" without opening anything.
 */
function DayStrip({
  days,
  localeTag,
  t,
}: {
  days: PersonDay[];
  localeTag: string;
  t: (key: string) => string;
}) {
  return (
    <div className="mt-1.5 flex gap-1">
      {days.map((day) => {
        const label = day.date.toLocaleDateString(localeTag, { weekday: 'short' });
        const state = day.isError
          ? t('calendar.freeBusy.dayUnknown')
          : day.busyCount > 0
          ? t('calendar.freeBusy.dayBusy').replace('{count}', String(day.busyCount))
          : t('calendar.freeBusy.dayFree');
        return (
          <span
            key={day.key}
            title={`${day.date.toLocaleDateString(localeTag, { weekday: 'long', month: 'short', day: 'numeric' })} — ${state}`}
            className={cn(
              'flex min-w-6 flex-1 flex-col items-center rounded-md border px-1 py-0.5 text-[0.6rem] leading-tight',
              day.isLoading || day.isError
                ? 'border-border/60 bg-surface/40 text-muted'
                : day.busyCount > 0
                ? 'border-danger/40 bg-danger/10 text-danger'
                : 'border-success/40 bg-success/10 text-success',
            )}
          >
            <span className="font-mono uppercase opacity-80">{label.slice(0, 2)}</span>
            <span className="font-mono tabular-nums">
              {day.isError ? '?' : day.busyCount > 0 ? day.busyCount : '✓'}
            </span>
          </span>
        );
      })}
    </div>
  );
}

/** Look up multiple people and overlay their busy time on the day column (free-busy). */
export function PeopleSearch({ people, onAdd, onRemove }: PeopleSearchProps) {
  const [draft, setDraft] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const t = useT();
  const localeTag = useLocaleTag();
  const { data: contacts } = useContacts();

  // Week view asks about seven days at once, so "free all day" would be the wrong claim there.
  const multiDay = (people[0]?.days.length ?? 0) > 1;

  const activeEmails = new Set(people.map((p) => p.email));

  // Deduplicated contact suggestions (exclude already-added people).
  const seen = new Set<string>();
  const suggestions = draft.length >= 1
    ? (contacts ?? []).filter((c) => {
        if (c.status !== 'accepted') return false;
        if (seen.has(c.user.email)) return false;
        if (activeEmails.has(c.user.email)) return false;
        const matches =
          c.user.email.toLowerCase().includes(draft.toLowerCase()) ||
          (c.user.fullName ?? '').toLowerCase().includes(draft.toLowerCase());
        if (!matches) return false;
        seen.add(c.user.email);
        return true;
      }).slice(0, 5)
    : [];

  const submit = (e: React.FormEvent): void => {
    e.preventDefault();
    const email = draft.trim();
    if (email && !activeEmails.has(email)) {
      onAdd(email);
      setDraft('');
    }
  };

  const pick = (email: string): void => {
    if (!activeEmails.has(email)) onAdd(email);
    setDraft('');
    setShowSuggestions(false);
  };

  return (
    <div className="rounded-2xl border border-border bg-surface/40 p-3">
      <div className="mb-2 flex items-center gap-1.5 font-display text-sm font-medium text-foreground">
        <UserRound className="size-4 text-signal" />
        {t('calendar.freeBusy.checkAvailability')}
      </div>

      {/* Input to add a person */}
      <div className="relative">
        <form onSubmit={submit} className="flex gap-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
            placeholder={t('calendar.freeBusy.emailPlaceholder')}
            className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-surface/60 px-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-signal/40"
          />
          <button
            type="submit"
            className="flex h-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface/60 px-2.5 text-muted transition-colors hover:text-foreground"
            aria-label={t('calendar.freeBusy.checkAvailability')}
          >
            <Search className="size-4" />
          </button>
        </form>

        {/* Contact suggestions dropdown */}
        {showSuggestions && suggestions.length > 0 && (
          <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-elevated shadow-lg">
            {suggestions.map((c) => (
              <button
                key={c.id}
                type="button"
                onMouseDown={() => pick(c.user.email)}
                className="flex w-full flex-col px-3 py-2 text-left text-sm hover:bg-surface/60"
              >
                <span className="font-medium text-foreground">{c.user.fullName ?? c.user.email}</span>
                {c.user.fullName && <span className="text-xs text-muted">{c.user.email}</span>}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* List of searched people */}
      <AnimatePresence initial={false}>
        {people.map((person) => (
          <motion.div
            key={person.email}
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 8 }}
            exit={{ opacity: 0, height: 0, marginTop: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="flex items-start justify-between gap-2 rounded-xl border border-border/60 bg-elevated/40 p-2.5">
              <div className="min-w-0 text-xs">
                {person.isLoading ? (
                  <span className="flex items-center gap-1.5 text-muted">
                    <Loader2 className="size-3.5 animate-spin" />
                    {t('calendar.freeBusy.checking')}
                  </span>
                ) : person.isForbidden ? (
                  <span className="text-danger">{t('calendar.freeBusy.notShared')}</span>
                ) : person.isError ? (
                  <span className="text-danger">{t('calendar.freeBusy.noUser')}</span>
                ) : (
                  <>
                    <p className="truncate font-medium text-foreground">
                      {person.fullName ?? person.email}
                    </p>
                    <p className={cn('mt-0.5', person.busyCount > 0 ? 'text-danger' : 'text-success')}>
                      {person.busyCount > 0
                        ? t(busyKey(multiDay, person.busyCount)).replace('{count}', String(person.busyCount))
                        : t(multiDay ? 'calendar.freeBusy.freeWholeRange' : 'calendar.freeBusy.freeAllDay')}
                    </p>
                    {multiDay && <DayStrip days={person.days} localeTag={localeTag} t={t} />}
                  </>
                )}
              </div>
              <button
                type="button"
                onClick={() => onRemove(person.email)}
                aria-label={t('common.delete')}
                className="shrink-0 rounded-md p-1 text-muted transition-colors hover:bg-elevated hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
