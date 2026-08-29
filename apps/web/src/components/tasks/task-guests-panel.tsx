'use client';

import type { TaskGuest } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Search, UserMinus, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from '@/lib/api';
import { useContacts } from '@/hooks/use-contacts';
import { useInviteTaskGuest, useRemoveTaskGuest, useTaskGuests } from '@/hooks/use-task-guests';

const STATUS_COLOR: Record<TaskGuest['status'], string> = {
  pending: 'text-muted',
  accepted: 'text-success',
  declined: 'text-danger',
  maybe: 'text-warning',
};

interface TaskGuestsPanelProps {
  taskId: string;
}

export function TaskGuestsPanel({ taskId }: TaskGuestsPanelProps) {
  const { data: guests, isLoading } = useTaskGuests(taskId, true);
  const { data: contacts } = useContacts();
  const invite = useInviteTaskGuest(taskId);
  const remove = useRemoveTaskGuest(taskId);

  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removingIds, setRemovingIds] = useState<Set<string>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Accepted contacts only — these are the people you can invite
  const acceptedContacts = (contacts ?? []).filter((c) => c.status === 'accepted');

  // Already-invited emails so we don't show them as suggestions
  const invitedEmails = new Set((guests ?? []).map((g) => g.email));

  const suggestions = acceptedContacts.filter((c) => {
    if (invitedEmails.has(c.user.email)) return false;
    if (!query.trim()) return true; // show all when empty (frequent contacts)
    const q = query.toLowerCase();
    return (
      c.user.email.toLowerCase().includes(q) ||
      (c.user.fullName ?? '').toLowerCase().includes(q)
    );
  });

  function selectSuggestion(email: string) {
    setQuery(email);
    setOpen(false);
    void doInvite(email);
  }

  async function doInvite(emailToInvite: string) {
    const trimmed = emailToInvite.trim();
    if (!trimmed) return;
    setError(null);
    try {
      await invite.mutateAsync(trimmed);
      setQuery('');
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to invite.'));
    }
  }

  async function handleRemove(guestId: string) {
    setRemovingIds((prev) => new Set(prev).add(guestId));
    try {
      await remove.mutateAsync(guestId);
    } catch {
      /* ignore */
    } finally {
      setRemovingIds((prev) => { const next = new Set(prev); next.delete(guestId); return next; });
    }
  }

  // Close dropdown when clicking outside
  useEffect(() => {
    function onPointer(e: PointerEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        !inputRef.current?.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, []);

  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-surface/40 p-3">
      <p className="text-xs font-medium text-muted uppercase tracking-wide">Collaborators</p>

      {/* Invite row with autocomplete */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void doInvite(query); } }}
            placeholder="Search contacts or type email…"
            autoComplete="off"
            className="w-full rounded-lg border border-border/60 bg-surface py-1.5 pl-8 pr-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-signal/40"
          />

          {/* Dropdown */}
          <AnimatePresence>
            {open && suggestions.length > 0 && (
              <motion.div
                ref={dropdownRef}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.12 }}
                className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-elevated shadow-lg"
              >
                {suggestions.slice(0, 6).map((c) => (
                  <button
                    key={c.user.email}
                    type="button"
                    onPointerDown={(e) => { e.preventDefault(); selectSuggestion(c.user.email); }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-signal/10"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/20 font-medium text-xs text-signal">
                      {(c.user.fullName ?? c.user.email)[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      {c.user.fullName && (
                        <p className="truncate font-medium text-foreground">{c.user.fullName}</p>
                      )}
                      <p className="truncate text-muted">{c.user.email}</p>
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          type="button"
          onClick={() => void doInvite(query)}
          disabled={invite.isPending || !query.trim()}
          className="flex shrink-0 items-center gap-1.5 rounded-lg bg-signal px-3 py-1.5 text-sm font-medium text-background hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {invite.isPending
            ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
            : <UserPlus className="h-3.5 w-3.5" />}
          Invite
        </button>
      </div>

      {error && <p className="text-xs text-danger">{error}</p>}

      {/* Guest list */}
      {isLoading ? (
        <Loader2 className="mx-auto h-4 w-4 animate-spin text-muted" />
      ) : (
        <AnimatePresence initial={false}>
          {(guests ?? []).length === 0 ? (
            <p className="py-1 text-center text-xs text-muted">No collaborators yet.</p>
          ) : (
            (guests ?? []).map((guest) => (
              <motion.div
                key={guest.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="flex items-center gap-2 py-1">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-foreground">
                      {guest.fullName ?? guest.email}
                    </p>
                    {guest.fullName && (
                      <p className="truncate text-xs text-muted">{guest.email}</p>
                    )}
                  </div>
                  <span className={`text-xs capitalize ${STATUS_COLOR[guest.status]}`}>
                    {guest.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleRemove(guest.id)}
                    disabled={removingIds.has(guest.id)}
                    aria-label={`Remove ${guest.email}`}
                    className="rounded p-0.5 text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-40"
                  >
                    {removingIds.has(guest.id)
                      ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      : <X className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </motion.div>
            ))
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
