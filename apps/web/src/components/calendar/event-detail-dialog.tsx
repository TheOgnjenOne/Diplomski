'use client';

import { Badge, Button, Dialog } from '@aph/ui';
import { Bell, Clock, MapPin, Pencil, Repeat2, Trash2, User } from 'lucide-react';
import { apiErrorMessage } from '@/lib/api';
import { useRespondInvitation } from '@/hooks/use-invitations';
import { eventDayLabel, eventTimeRange } from '@/lib/calendar/format';
import { GUEST_STATUS_TONE } from '@/lib/calendar/labels';
import type { CalendarItem } from '@/lib/calendar/item';
import { EventGuestsPanel } from './event-guests-panel';
import { useState } from 'react';
import { useT, useLocaleTag } from '@/lib/i18n';

interface EventDetailDialogProps {
  item: CalendarItem | null;
  onClose: () => void;
  onEdit: (item: CalendarItem) => void;
  onDelete: (item: CalendarItem) => void;
  onRemind?: (item: CalendarItem) => void;
}

export function EventDetailDialog({ item, onClose, onEdit, onDelete, onRemind }: EventDetailDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const respond = useRespondInvitation();
  const t = useT();
  const localeTag = useLocaleTag();
  if (!item) return null;

  const { event, invitation } = item;

  const rsvp = async (status: 'accepted' | 'declined'): Promise<void> => {
    if (!invitation) return;
    setError(null);
    try {
      await respond.mutateAsync({ id: invitation.id, status });
      onClose();
    } catch (e) {
      setError(apiErrorMessage(e, 'Failed to save your response.'));
    }
  };

  return (
    <Dialog open={Boolean(item)} onClose={onClose} title={event.title}>
      <div className="space-y-5">
        <div className="space-y-2 text-sm">
          <p className="text-foreground">{eventDayLabel(event.startTime, localeTag)}</p>
          <p className="flex items-center gap-2 text-muted">
            <Clock className="size-4 text-signal" />
            <span className="font-mono">{eventTimeRange(event, t('calendar.allDay'), localeTag)}</span>
          </p>
          {(event.recurrenceRule || event.recurrenceParentId) && (
            <p className="flex items-center gap-2 text-muted">
              <Repeat2 className="size-4 text-signal" />
              <span>{t('calendar.form.fieldRecurrence')}</span>
            </p>
          )}
          {event.location && (
            <p className="flex items-center gap-2 text-muted">
              <MapPin className="size-4 text-signal" />
              {event.location}
            </p>
          )}
        </div>

        {event.description && (
          <p className="whitespace-pre-wrap rounded-xl border border-border bg-elevated/40 p-3 text-sm text-foreground/90">
            {event.description}
          </p>
        )}

        {event.isOwner ? (
          <>
            <EventGuestsPanel eventId={event.recurrenceParentId ?? event.id} />
            <div className="flex justify-end gap-2 border-t border-border pt-4">
              {onRemind && (
                <Button variant="ghost" size="sm" onClick={() => onRemind(item)}>
                  <Bell className="size-4" />
                  Remind
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                <Pencil className="size-4" />
                {t('common.edit')}
              </Button>
              <Button variant="danger" size="sm" onClick={() => onDelete(item)}>
                <Trash2 className="size-4" />
                {t('calendar.delete.action')}
              </Button>
            </div>
          </>
        ) : (
          <div className="space-y-3 border-t border-border pt-4">
            {invitation && (
              <p className="flex items-center gap-2 text-sm text-muted">
                <User className="size-4" />
                {t('calendar.guests.owner')}: {invitation.organizer.fullName ?? invitation.organizer.email}
              </p>
            )}
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-muted">
                {t('calendar.guests.title')}:
                {invitation && (
                  <Badge tone={GUEST_STATUS_TONE[invitation.status]}>
                    {t(`calendar.guests.status${invitation.status.charAt(0).toUpperCase() + invitation.status.slice(1)}` as 'calendar.guests.statusPending')}
                  </Badge>
                )}
              </span>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" loading={respond.isPending} onClick={() => rsvp('declined')}>
                  {t('calendar.guests.statusDeclined')}
                </Button>
                <Button size="sm" loading={respond.isPending} onClick={() => rsvp('accepted')}>
                  {t('calendar.guests.statusAccepted')}
                </Button>
              </div>
            </div>
            {error && <p className="text-sm text-danger">{error}</p>}
          </div>
        )}
      </div>
    </Dialog>
  );
}
