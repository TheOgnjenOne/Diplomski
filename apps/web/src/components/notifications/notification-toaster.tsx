'use client';

import type { Notification } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useNewNotifications } from '@/hooks/use-notifications';
import { useAlarmStore } from '@/stores/alarm.store';

interface ToastItem {
  id: string;
  title: string;
  body: string | null;
}

export function NotificationToaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const triggerAlarm = useAlarmStore((s) => s.trigger);

  const dismiss = (id: string): void => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const onNew = useCallback((items: Notification[]) => {
    const regular: Notification[] = [];
    for (const n of items) {
      if (n.kind === 'reminder') {
        triggerAlarm(n);
      } else {
        regular.push(n);
      }
    }
    if (regular.length === 0) return;
    setToasts((prev) => [
      ...prev,
      ...regular.map((n) => ({ id: n.id, title: n.title, body: n.body })),
    ]);
    regular.forEach((n) => { setTimeout(() => dismiss(n.id), 6_000); });
  }, [triggerAlarm]);

  useNewNotifications(onNew);

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[200] flex flex-col gap-2">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex max-w-xs items-start gap-3 rounded-2xl border border-border bg-elevated px-4 py-3 shadow-2xl"
          >
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-signal/15 text-signal">
              <Bell className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-snug text-foreground">{toast.title}</p>
              {toast.body && <p className="mt-0.5 text-xs text-muted">{toast.body}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              className="mt-0.5 rounded-md p-0.5 text-muted transition-colors hover:text-foreground"
            >
              <X className="size-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
