'use client';

import type { Invitation } from '@aph/types';
import { Button } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { Mail } from 'lucide-react';
import { useRespondInvitation } from '@/hooks/use-invitations';
import { eventDayLabel, eventTimeRange } from '@/lib/calendar/format';
import { useT, useLocaleTag } from '@/lib/i18n';

/** Pending invitations awaiting the user's response — surfaced above the grid. */
export function InvitationsBanner({ invitations }: { invitations: Invitation[] }) {
  const respond = useRespondInvitation();
  const t = useT();
  const localeTag = useLocaleTag();

  return (
    <AnimatePresence>
      {invitations.length > 0 && (
        <motion.section
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <div className="rounded-2xl border border-signal/25 bg-signal/5 p-4">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-[0.15em] text-signal">
              <Mail className="size-4" />
              {t('calendar.invitations')} ({invitations.length})
            </p>
            <ul className="mt-3 space-y-2">
              {invitations.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{invitation.event.title}</p>
                    <p className="truncate text-sm text-muted">
                      {eventDayLabel(invitation.event.startTime, localeTag)} · {eventTimeRange(invitation.event, t('calendar.allDay'), localeTag)}
                      <span className="text-muted/70">
                        {' '}
                        — {invitation.organizer.fullName ?? invitation.organizer.email}
                      </span>
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: invitation.id, status: 'declined' })}
                    >
                      {t('calendar.guests.statusDeclined')}
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: invitation.id, status: 'maybe' })}
                    >
                      {t('calendar.guests.statusMaybe')}
                    </Button>
                    <Button
                      size="sm"
                      disabled={respond.isPending}
                      onClick={() => respond.mutate({ id: invitation.id, status: 'accepted' })}
                    >
                      {t('calendar.guests.statusAccepted')}
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
