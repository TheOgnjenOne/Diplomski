'use client';

import type { CalendarEvent } from '@aph/types';
import { cn } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  ChevronDown,
  Copy,
  Loader2,
  Lock,
  MapPin,
  Pencil,
  Search,
  UserRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useContacts } from '@/hooks/use-contacts';
import { useCalendarEvents, useContactEvents } from '@/hooks/use-calendar';
import type { EventFormPrefill } from '@/components/calendar/event-form-dialog';
import { useT, useLocaleTag } from '@/lib/i18n';
import { useUiIntent } from '@/hooks/use-ui-intent';

interface ContactOption {
  userId: string;
  email: string;
  fullName: string | null;
}

interface ContactEventsPanelProps {
  /** Open the create form pre-filled from someone else's event — the user still picks the time. */
  onCopy: (prefill: EventFormPrefill) => void;
  /** Open one of the user's OWN events for editing. */
  onEdit: (event: CalendarEvent) => void;
}

function formatEventTime(event: CalendarEvent, localeTag: string, allDayLabel: string): string {
  const start = new Date(event.startTime);
  const dateStr = start.toLocaleDateString(localeTag, { weekday: 'short', month: 'short', day: 'numeric' });
  if (event.isAllDay) return `${dateStr} · ${allDayLabel}`;
  const end = new Date(event.endTime);
  const fmt = (d: Date): string =>
    d.toLocaleTimeString(localeTag, { hour: 'numeric', minute: '2-digit' });
  return `${dateStr} · ${fmt(start)} – ${fmt(end)}`;
}

/**
 * One event row. `tone` decides whose column it belongs to — mint for the contact's events,
 * marigold for the user's own — so the two sides stay distinguishable even when scrolled apart.
 */
function EventRow({
  event,
  tone,
  actionLabel,
  actionIcon,
  onAction,
  localeTag,
  allDayLabel,
}: {
  event: CalendarEvent;
  tone: 'theirs' | 'mine';
  actionLabel: string;
  actionIcon: 'copy' | 'edit';
  onAction: (event: CalendarEvent) => void;
  localeTag: string;
  allDayLabel: string;
}) {
  const theirs = tone === 'theirs';
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className={cn(
        'group relative rounded-xl border bg-elevated p-3',
        theirs ? 'border-mint/30' : 'border-signal/30',
      )}
    >
      <div className="flex items-start gap-2">
        <span
          className={cn('mt-1 size-2 shrink-0 rounded-full', theirs ? 'bg-mint' : 'bg-signal')}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{event.title}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">
            {formatEventTime(event, localeTag, allDayLabel)}
          </p>
          {event.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onAction(event)}
          title={actionLabel}
          aria-label={`${actionLabel}: ${event.title}`}
          className={cn(
            'shrink-0 rounded-lg border border-border p-1.5 text-muted transition-all',
            'opacity-100 hover:bg-signal/10 hover:text-signal focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/60',
            'sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100',
          )}
        >
          {actionIcon === 'copy' ? <Copy className="size-3.5" /> : <Pencil className="size-3.5" />}
        </button>
      </div>
    </motion.div>
  );
}

function ColumnHeader({
  tone,
  label,
  count,
}: {
  tone: 'theirs' | 'mine';
  label: string;
  count: number;
}) {
  const theirs = tone === 'theirs';
  return (
    <div className="mb-2 flex items-center gap-1.5 px-0.5">
      {theirs ? (
        <UserRound className="size-3.5 text-mint" aria-hidden />
      ) : (
        <span className="size-2 rounded-full bg-signal" aria-hidden />
      )}
      <span
        className={cn(
          'font-mono text-xs uppercase tracking-[0.15em]',
          theirs ? 'text-mint' : 'text-signal',
        )}
      >
        {label}
      </span>
      <span className="font-mono text-xs text-muted/60">{count}</span>
    </div>
  );
}

/**
 * Side-by-side comparison of a contact's public calendar against the user's own: their column on
 * the left, yours on the right. Their events can be copied onto your calendar (the form opens
 * pre-filled so you choose the time), yours can be edited in place.
 */
export function ContactEventsPanel({ onCopy, onEdit }: ContactEventsPanelProps) {
  const { data: contacts } = useContacts();
  const [selected, setSelected] = useState<ContactOption | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [query, setQuery] = useState('');
  /** Set when the assistant asked to compare with someone who cannot be selected here. */
  const [intentError, setIntentError] = useState<string | null>(null);
  /** Email requested via ui_compare_calendar, resolved once the contact list is available. */
  const [pendingCompare, setPendingCompare] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const t = useT();
  const localeTag = useLocaleTag();

  const { data: contactEvents, isLoading, isError, error } = useContactEvents(selected?.userId ?? null);
  const { data: myEvents } = useCalendarEvents();

  // Only accepted contacts who actually share their calendar can be inspected — offering the rest
  // would just produce a 403 after the click.
  const accepted: ContactOption[] = (contacts ?? [])
    .filter((c) => c.status === 'accepted' && c.sharedCalendar)
    .map((c) => ({ userId: c.user.id, email: c.user.email, fullName: c.user.fullName }));

  const filtered = accepted.filter((c) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return c.email.toLowerCase().includes(q) || (c.fullName ?? '').toLowerCase().includes(q);
  });

  // Both columns show what is still ahead — a side-by-side of last month's events helps nobody.
  const now = Date.now();
  const theirUpcoming = useMemo(
    () =>
      (contactEvents ?? [])
        .filter((e) => new Date(e.endTime).getTime() >= now)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [contactEvents],
  );
  const myUpcoming = useMemo(
    () =>
      (myEvents ?? [])
        .filter((e) => e.isOwner && new Date(e.endTime).getTime() >= now)
        .sort((a, b) => a.startTime.localeCompare(b.startTime))
        .slice(0, 20),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [myEvents],
  );

  useEffect(() => {
    function onPointer(e: PointerEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, []);

  // ui_compare_calendar(email): pick the contact for the user and scroll the panel into view, so
  // the assistant can drive this panel instead of only describing where it is. The email is parked
  // in state rather than resolved inline — the intent can land before the contact list has loaded,
  // and matching against an empty list would wrongly report "not a shared contact".
  useUiIntent('compare_calendar', (intent) => {
    setIntentError(null);
    setPendingCompare(intent.email.trim().toLowerCase());
    panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  useEffect(() => {
    if (!pendingCompare || contacts === undefined) return;
    const match = accepted.find((c) => c.email.toLowerCase() === pendingCompare);
    if (match) {
      setSelected(match);
      setDropOpen(false);
      setQuery('');
    } else {
      setIntentError(t('calendar.compare.cannotCompare').replace('{email}', pendingCompare));
    }
    setPendingCompare(null);
    // `accepted` is derived from `contacts` on every render; depending on `contacts` is equivalent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingCompare, contacts]);

  /** Their event → a prefill for MY new event. Their id and owner never come along. */
  const handleCopy = (event: CalendarEvent): void => {
    onCopy({
      title: event.title,
      startTime: event.startTime,
      endTime: event.endTime,
      location: event.location ?? undefined,
      description: event.description ?? undefined,
    });
  };

  const isForbidden = (error as { response?: { status?: number } } | null)?.response?.status === 403;

  // No shareable contact yet: show WHY the comparison is unavailable instead of rendering nothing
  // — a silently missing panel is indistinguishable from a broken one.
  if (accepted.length === 0) {
    return (
      <div ref={panelRef} className="rounded-2xl border border-border bg-surface p-4">
        <div className="mb-2 flex items-center gap-2">
          <CalendarDays className="size-4 text-muted" />
          <span className="text-sm font-medium text-foreground">{t('calendar.compare.title')}</span>
        </div>
        <p className="text-xs text-muted">{t('calendar.compare.noSharedContacts')}</p>
      </div>
    );
  }

  return (
    <div ref={panelRef} className="rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays className="size-4 text-signal" />
        <span className="text-sm font-medium text-foreground">{t('calendar.compare.title')}</span>
      </div>

      {intentError && (
        <p role="status" className="mb-2 rounded-lg border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
          {intentError}
        </p>
      )}

      <div ref={dropRef} className="relative">
        <button
          type="button"
          onClick={() => setDropOpen((o) => !o)}
          aria-expanded={dropOpen}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3 py-2 text-sm transition-colors hover:border-signal/40"
        >
          <span className={selected ? 'text-foreground' : 'text-muted'}>
            {selected ? (selected.fullName ?? selected.email) : t('calendar.compare.selectContact')}
          </span>
          <div className="flex items-center gap-1.5 text-muted">
            {selected && (
              <span
                role="button"
                tabIndex={0}
                aria-label={t('common.delete')}
                onPointerDown={(e) => { e.stopPropagation(); setSelected(null); setQuery(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { setSelected(null); setQuery(''); } }}
                className="rounded p-0.5 hover:text-foreground"
              >
                <X className="size-3.5" />
              </span>
            )}
            <ChevronDown className={`size-4 transition-transform ${dropOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        <AnimatePresence>
          {dropOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-elevated shadow-lg"
            >
              <div className="relative border-b border-border px-2 py-1.5">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('calendar.compare.searchPlaceholder')}
                  className="w-full rounded-lg bg-surface py-1 pl-7 pr-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
                />
              </div>
              {filtered.length === 0 ? (
                <p className="px-3 py-3 text-center text-xs text-muted">
                  {t('calendar.compare.noContacts')}
                </p>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.userId}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setSelected(c);
                      setDropOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-signal/10"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/20 text-xs font-semibold text-signal">
                      {(c.fullName ?? c.email)[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      {c.fullName && <p className="truncate font-medium text-foreground">{c.fullName}</p>}
                      <p className="truncate text-xs text-muted">{c.email}</p>
                    </span>
                  </button>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {selected && (
        <div className="mt-3">
          {isLoading ? (
            <div className="flex justify-center py-6 text-muted">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : isError ? (
            <p className="flex items-center justify-center gap-2 rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
              <Lock className="size-4 shrink-0" />
              {isForbidden ? t('calendar.freeBusy.notShared') : t('calendar.compare.loadError')}
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {/* Theirs */}
              <section>
                <ColumnHeader
                  tone="theirs"
                  label={selected.fullName ?? selected.email}
                  count={theirUpcoming.length}
                />
                {theirUpcoming.length === 0 ? (
                  <p className="rounded-xl border border-border/60 bg-elevated/40 p-3 text-xs text-muted">
                    {t('calendar.compare.theirsEmpty')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <AnimatePresence initial={false}>
                      {theirUpcoming.map((event) => (
                        <EventRow
                          key={event.id}
                          event={event}
                          tone="theirs"
                          actionIcon="copy"
                          actionLabel={t('calendar.compare.copy')}
                          onAction={handleCopy}
                          localeTag={localeTag}
                          allDayLabel={t('calendar.allDay')}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </section>

              {/* Mine */}
              <section>
                <ColumnHeader tone="mine" label={t('calendar.compare.mine')} count={myUpcoming.length} />
                {myUpcoming.length === 0 ? (
                  <p className="rounded-xl border border-border/60 bg-elevated/40 p-3 text-xs text-muted">
                    {t('calendar.compare.mineEmpty')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    <AnimatePresence initial={false}>
                      {myUpcoming.map((event) => (
                        <EventRow
                          key={event.id}
                          event={event}
                          tone="mine"
                          actionIcon="edit"
                          actionLabel={t('common.edit')}
                          onAction={onEdit}
                          localeTag={localeTag}
                          allDayLabel={t('calendar.allDay')}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
