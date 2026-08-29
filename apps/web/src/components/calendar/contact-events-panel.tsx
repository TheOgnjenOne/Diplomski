'use client';

import type { CalendarEvent } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronDown, Copy, Loader2, MapPin, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useContacts } from '@/hooks/use-contacts';
import { useContactEvents, useCreateEvent } from '@/hooks/use-calendar';

interface ContactOption {
  userId: string;
  email: string;
  fullName: string | null;
}

function formatEventTime(event: CalendarEvent): string {
  if (event.isAllDay) return 'All day';
  const start = new Date(event.startTime);
  const end = new Date(event.endTime);
  const dateStr = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const timeStr = `${start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} – ${end.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  return `${dateStr} · ${timeStr}`;
}

function ContactEventCard({
  event,
  onCopy,
  copying,
}: {
  event: CalendarEvent;
  onCopy: (e: CalendarEvent) => void;
  copying: boolean;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className="group relative rounded-xl border border-border bg-elevated p-3"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{event.title}</p>
          <p className="mt-0.5 font-mono text-xs text-muted">{formatEventTime(event)}</p>
          {event.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-muted">
              <MapPin className="size-3 shrink-0" />
              <span className="truncate">{event.location}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onCopy(event)}
          disabled={copying}
          title="Copy to my calendar"
          className="shrink-0 rounded-lg border border-border p-1.5 text-muted opacity-0 transition-all group-hover:opacity-100 hover:border-signal/40 hover:bg-signal/10 hover:text-signal disabled:opacity-40"
        >
          {copying ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </div>
    </motion.div>
  );
}

export function ContactEventsPanel() {
  const { data: contacts } = useContacts();
  const [selected, setSelected] = useState<ContactOption | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const createEvent = useCreateEvent();

  const { data: contactEvents, isLoading } = useContactEvents(selected?.userId ?? null);

  const accepted: ContactOption[] = (contacts ?? [])
    .filter((c) => c.status === 'accepted')
    .map((c) => ({ userId: c.user.id, email: c.user.email, fullName: c.user.fullName }));

  const filtered = accepted.filter((c) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return c.email.toLowerCase().includes(q) || (c.fullName ?? '').toLowerCase().includes(q);
  });

  useEffect(() => {
    function onPointer(e: PointerEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, []);

  async function handleCopy(event: CalendarEvent) {
    setCopyingId(event.id);
    try {
      await createEvent.mutateAsync({
        title: event.title,
        startTime: event.startTime,
        endTime: event.endTime,
        location: event.location ?? undefined,
        description: event.description ?? undefined,
        isAllDay: event.isAllDay,
      });
    } finally {
      setCopyingId(null);
    }
  }

  if (accepted.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays className="size-4 text-signal" />
        <span className="text-sm font-medium text-foreground">Contact events</span>
      </div>

      <div ref={dropRef} className="relative">
        <button
          type="button"
          onClick={() => setDropOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3 py-2 text-sm transition-colors hover:border-signal/40"
        >
          <span className={selected ? 'text-foreground' : 'text-muted'}>
            {selected ? (selected.fullName ?? selected.email) : 'Select a contact…'}
          </span>
          <div className="flex items-center gap-1.5 text-muted">
            {selected && (
              <span
                role="button"
                tabIndex={0}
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
                  placeholder="Search…"
                  className="w-full rounded-lg bg-surface py-1 pl-7 pr-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
                />
              </div>
              {filtered.length === 0 ? (
                <p className="px-3 py-3 text-center text-xs text-muted">No contacts found.</p>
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
          ) : (contactEvents ?? []).length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">
              {selected.fullName ?? selected.email} has no public events.
            </p>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {(contactEvents ?? []).map((event) => (
                  <ContactEventCard
                    key={event.id}
                    event={event}
                    onCopy={handleCopy}
                    copying={copyingId === event.id}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
