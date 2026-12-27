'use client';

import { cn } from '@aph/ui';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMarkAllRead, useMarkRead, useNotifications, useUnreadCount } from '@/hooks/use-notifications';
import { NotificationItem } from './notification-item';
import { useT } from '@/lib/i18n';

interface PanelPos { top: number; left: number }

const PANEL_W = 320;
const PANEL_MAX_H = 380;

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<PanelPos>({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const { data: notifications } = useNotifications();
  const { data: countData } = useUnreadCount();
  const markRead = useMarkRead();
  const markAllRead = useMarkAllRead();
  const t = useT();

  useEffect(() => { setMounted(true); }, []);

  const unread = countData?.unread ?? 0;

  const handleToggle = () => {
    if (!open && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      const isSidebar = window.innerWidth >= 1024; // lg breakpoint
      const clampTop = (t: number) => Math.min(t, window.innerHeight - PANEL_MAX_H - 8);
      if (isSidebar) {
        setPos({ top: clampTop(rect.top), left: rect.right + 12 });
      } else {
        setPos({ top: clampTop(rect.bottom + 8), left: Math.max(8, rect.right - PANEL_W) });
      }
    }
    setOpen((o) => !o);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent): void => {
      if (
        !buttonRef.current?.contains(e.target as Node) &&
        !panelRef.current?.contains(e.target as Node)
      ) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const sorted = [...(notifications ?? [])].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const panel = (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -6, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -6, scale: 0.97 }}
          transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
          ref={panelRef}
          style={{ position: 'fixed', top: pos.top, left: pos.left, zIndex: 200, width: PANEL_W }}
          className="rounded-2xl border border-border bg-elevated shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <p className="text-sm font-semibold text-foreground">{t('notifications.title')}</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={() => markAllRead.mutate()}
                className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs text-muted transition-colors hover:bg-surface hover:text-foreground"
              >
                <CheckCheck className="size-3.5" />
                {t('notifications.markAllRead')}
              </button>
            )}
          </div>

          <div className="panel-scroll max-h-80 overflow-y-auto p-1.5">
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center gap-2 py-8 text-center">
                <Bell className="size-8 text-muted/40" />
                <p className="text-sm text-muted">{t('notifications.empty')}</p>
              </div>
            ) : (
              sorted.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  onRead={(id) => markRead.mutate(id)}
                  showReadButton
                />
              ))
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={handleToggle}
        aria-label={`${t('a11y.notifications')}${unread > 0 ? ` (${unread} ${t('a11y.unreadCount')})` : ''}`}
        className={cn(
          'relative flex size-9 items-center justify-center rounded-xl text-muted transition-colors hover:bg-surface hover:text-foreground',
          open && 'bg-surface text-foreground',
        )}
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-signal text-[10px] font-bold leading-none text-background">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>
      {mounted && createPortal(panel, document.body)}
    </>
  );
}
