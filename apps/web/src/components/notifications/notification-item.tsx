'use client';

import type { Notification } from '@aph/types';
import { cn } from '@aph/ui';
import { Bell, Check } from 'lucide-react';
import { useLocaleTag, useT } from '@/lib/i18n';

interface NotificationItemProps {
  notification: Notification;
  onRead: (id: string) => void;
  /** When true, shows an explicit mark-as-read button instead of relying on row click */
  showReadButton?: boolean;
}

export function NotificationItem({ notification, onRead, showReadButton }: NotificationItemProps) {
  const isUnread = !notification.readAt;
  const localeTag = useLocaleTag();
  const t = useT();

  return (
    <div
      className={cn(
        'group flex w-full gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface',
        !isUnread && 'opacity-70',
      )}
    >
      <span className={cn(
        'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg',
        isUnread ? 'bg-signal/15 text-signal' : 'bg-surface text-muted',
      )}>
        <Bell className="size-4" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {/* The kind used to be baked into the stored title, in English. It is a label now, so
                it follows the interface language and stays out of the text itself. */}
            <p className="font-mono text-[0.65rem] uppercase tracking-wider text-muted/70">
              {t(`notifications.kinds.${notification.kind}`)}
            </p>
            <p className={cn('text-sm leading-snug', isUnread ? 'font-medium text-foreground' : 'text-foreground/70')}>
              {notification.title}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {isUnread && !showReadButton && <span className="mt-1.5 size-2 rounded-full bg-signal" />}
            {isUnread && showReadButton && (
              <button
                type="button"
                onClick={() => onRead(notification.id)}
                title={t('notifications.markRead')}
                className="flex size-6 items-center justify-center rounded-lg text-muted opacity-0 transition-all hover:bg-signal/15 hover:text-signal group-hover:opacity-100"
              >
                <Check className="size-3.5" />
              </button>
            )}
          </div>
        </div>
        {notification.body && (
          <p className="mt-0.5 truncate text-xs text-muted">{notification.body}</p>
        )}
        <p className="mt-1 font-mono text-xs text-muted/60">
          {new Date(notification.createdAt).toLocaleString(localeTag, {
            month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
}
