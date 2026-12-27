'use client';

import type { Contact } from '@aph/types';
import { Badge, Button, Switch } from '@aph/ui';
import { UserCircle } from 'lucide-react';
import { useT } from '@/lib/i18n';
import { useDeleteContact, usePatchContact } from '@/hooks/use-contacts';

interface ContactCardProps {
  contact: Contact;
}

export function ContactCard({ contact }: ContactCardProps) {
  const t = useT();
  const patch = usePatchContact();
  const remove = useDeleteContact();

  const isPending = contact.status === 'pending';
  const isAccepted = contact.status === 'accepted';
  const isIncoming = isPending && !contact.isSender;

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-border bg-elevated/40 px-4 py-3">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface/60 text-muted">
        <UserCircle className="size-5" />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-foreground">
          {contact.user.fullName ?? contact.user.email}
        </p>
        {contact.user.fullName && (
          <p className="truncate font-mono text-xs text-muted">{contact.user.email}</p>
        )}
        <p className="mt-0.5 text-xs text-muted">
          {isIncoming
            ? t('contacts.incomingRequest')
            : isPending
              ? t('contacts.outgoingRequest')
              : null}
        </p>
      </div>

      <div className="flex shrink-0 flex-col items-end gap-2">
        {isAccepted && (
          <Switch
            checked={contact.sharedCalendar}
            onChange={(v) => patch.mutate({ id: contact.id, body: { sharedCalendar: v } })}
            label={t('contacts.sharedCalendar')}
          />
        )}

        {isIncoming && (
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="ghost"
              disabled={patch.isPending}
              onClick={() => patch.mutate({ id: contact.id, body: { status: 'declined' } })}
            >
              {t('contacts.decline')}
            </Button>
            <Button
              size="sm"
              disabled={patch.isPending}
              onClick={() => patch.mutate({ id: contact.id, body: { status: 'accepted' } })}
            >
              {t('contacts.accept')}
            </Button>
          </div>
        )}

        {!isPending && (
          <Button
            size="sm"
            variant="ghost"
            disabled={remove.isPending}
            onClick={() => remove.mutate(contact.id)}
            className="text-danger/70 hover:text-danger"
          >
            {t('contacts.remove')}
          </Button>
        )}

        {isPending && !isIncoming && (
          <Badge tone="neutral">{t('contacts.outgoingRequest')}</Badge>
        )}
      </div>
    </div>
  );
}
