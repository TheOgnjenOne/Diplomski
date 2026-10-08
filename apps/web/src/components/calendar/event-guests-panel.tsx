'use client';

import { useT } from '@/lib/i18n';

import { Badge, Button } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, Trash2, UserPlus } from 'lucide-react';
import { createPortal } from 'react-dom';
import { useEffect, useRef, useState } from 'react';
import { apiErrorMessage } from '@/lib/api';
import { useEventGuests, useInviteGuest, useRemoveGuest } from '@/hooks/use-event-guests';
import { useContacts } from '@/hooks/use-contacts';
import { GUEST_STATUS_LABEL, GUEST_STATUS_TONE } from '@/lib/calendar/labels';

interface ContactSuggestion {
  email: string;
  fullName: string | null;
}

/** Owner-only: invite guests by email and manage their RSVP. */
export function EventGuestsPanel({ eventId }: { eventId: string }) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const { data: guests, isLoading } = useEventGuests(eventId, true);
  const { data: contacts } = useContacts();
  const invite = useInviteGuest(eventId);
  const remove = useRemoveGuest(eventId);

  const acceptedContacts: ContactSuggestion[] = (contacts ?? [])
    .filter((c) => c.status === 'accepted')
    .map((c) => ({ email: c.user.email, fullName: c.user.fullName }));

  const suggestions = email.trim().length >= 1
    ? acceptedContacts.filter((c) => {
        const q = email.toLowerCase();
        return c.email.toLowerCase().includes(q) || (c.fullName ?? '').toLowerCase().includes(q);
      })
    : acceptedContacts;

  const computeRect = () => {
    const r = inputRef.current?.getBoundingClientRect();
    if (r) setRect(new DOMRect(r.x, r.y, r.width, r.height));
  };

  useEffect(() => {
    if (!open) { setRect(null); return; }
    computeRect();
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!inputRef.current?.contains(t) && !dropRef.current?.contains(t)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', computeRect);
    window.addEventListener('scroll', computeRect, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', computeRect);
      window.removeEventListener('scroll', computeRect, true);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const pick = (suggestion: ContactSuggestion) => {
    setEmail(suggestion.email);
    setOpen(false);
    inputRef.current?.focus();
  };

  const doInvite = async (targetEmail: string): Promise<void> => {
    if (!targetEmail.trim()) return;
    setError(null);
    try {
      await invite.mutateAsync(targetEmail.trim());
      setEmail('');
    } catch (err) {
      setError(apiErrorMessage(err, t('tasks.guests.inviteFailed')));
    }
  };

  const submit = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    await doInvite(email);
  };

  const dropStyle: React.CSSProperties | undefined = rect
    ? { position: 'fixed', top: rect.bottom + 4, left: rect.left, width: rect.width, zIndex: 9999 }
    : undefined;

  return (
    <div className="space-y-3">
      <p className="font-mono text-xs uppercase tracking-[0.15em] text-muted">{t('ui.guests.title')}</p>

      <form onSubmit={submit} className="flex items-start gap-2">
        <div className="relative flex-1">
          <input
            ref={inputRef}
            type="text"
            placeholder={t('ui.guests.placeholder')}
            value={email}
            autoComplete="off"
            onChange={(e) => { setEmail(e.target.value); setOpen(true); }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
            className="flex h-9 w-full rounded-xl border border-border bg-elevated px-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:ring-1 focus:ring-signal/40"
          />

          {/* Portal outside AnimatePresence — AnimatePresence drops portal children (they fail
              React.isValidElement), which is why these suggestions never appeared. */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {open && suggestions.length > 0 && dropStyle && (
                  <motion.div
                    key="guest-suggestions"
                    ref={dropRef}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.12 }}
                    style={dropStyle}
                    className="overflow-hidden rounded-xl border border-border bg-elevated shadow-2xl"
                  >
                    {suggestions.map((c) => (
                      <button
                        key={c.email}
                        type="button"
                        onMouseDown={(e) => { e.preventDefault(); pick(c); }}
                        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-signal/10"
                      >
                        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/20 text-xs font-semibold text-signal">
                          {(c.fullName ?? c.email)[0].toUpperCase()}
                        </span>
                        <span className="min-w-0">
                          {c.fullName && (
                            <p className="truncate text-xs font-medium text-foreground">{c.fullName}</p>
                          )}
                          <p className="truncate text-xs text-muted">{c.email}</p>
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body,
            )}
        </div>
        <Button type="submit" size="sm" variant="secondary" loading={invite.isPending}>
          <UserPlus className="size-4" />
          Invite
        </Button>
      </form>
      {error && <p className="text-sm text-danger">{error}</p>}

      {isLoading ? (
        <div className="flex justify-center py-4 text-muted">
          <Loader2 className="size-4 animate-spin" />
        </div>
      ) : guests && guests.length > 0 ? (
        <ul className="space-y-1.5">
          {guests.map((guest) => (
            <li
              key={guest.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-elevated/40 px-3 py-2"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">{guest.fullName ?? guest.email}</p>
                {guest.fullName && (
                  <p className="truncate font-mono text-xs text-muted">{guest.email}</p>
                )}
              </div>
              <Badge tone={GUEST_STATUS_TONE[guest.status]}>{GUEST_STATUS_LABEL[guest.status]}</Badge>
              <button
                type="button"
                onClick={() => remove.mutate(guest.id)}
                aria-label={t('tasks.guests.remove')}
                className="text-muted transition-colors hover:text-danger"
              >
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-2 text-sm text-muted">{t('ui.guests.empty')}</p>
      )}
    </div>
  );
}
