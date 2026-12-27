'use client';
import { activeLocaleTag, useT } from '@/lib/i18n';

import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, CheckSquare, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuthStore } from '@/stores/auth.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';
import { useCalendarEvents } from '@/hooks/use-calendar';
import { useTasks } from '@/hooks/use-tasks';

function greetingText(name: string | null | undefined, t: (key: string) => string): string {
  const hour = new Date().getHours();
  const salutation = hour < 12 ? t('overview.greetingMorning') : hour < 18 ? t('overview.greetingAfternoon') : t('overview.greetingEvening');
  const first = name?.split(' ')[0];
  return first ? `${salutation}, ${first}` : salutation;
}

function isToday(iso: string): boolean {
  const d = new Date(iso);
  const t = new Date();
  return (
    d.getDate() === t.getDate() &&
    d.getMonth() === t.getMonth() &&
    d.getFullYear() === t.getFullYear()
  );
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString(activeLocaleTag(), { hour: 'numeric', minute: '2-digit' });
}

function MorningBriefingCard({ onDismiss }: { onDismiss: () => void }) {
  const t = useT();
  const user = useAuthStore((s) => s.user);
  const events = useCalendarEvents();
  const tasks = useTasks({});

  const todayEvents = (events.data ?? [])
    .filter((e) => isToday(e.startTime) && !e.isAllDay)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const firstEvent = todayEvents[0];
  const openTasks = (tasks.data ?? []).filter((t) => t.status !== 'done');
  const highPriority = openTasks.filter((t) => t.priority === 'high').length;
  const loaded = !events.isLoading && !tasks.isLoading;

  const dateLabel = new Date().toLocaleDateString(activeLocaleTag(), {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 20 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      onClick={(e) => e.stopPropagation()}
      className="relative w-full max-w-md rounded-3xl border border-border bg-surface px-8 py-10 shadow-2xl shadow-black/40"
    >
      {/* Subtle signal ambient glow */}
      <div className="pointer-events-none absolute -inset-px rounded-3xl bg-signal/5" />

      {/* Icon */}
      <div className="mb-6 flex justify-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-signal/10 text-signal">
          <Sparkles className="size-6" />
        </span>
      </div>

      {/* Greeting */}
      <h1 className="mb-1 text-center font-display text-3xl font-semibold leading-tight text-foreground">
        {greetingText(user?.fullName, t)}
      </h1>
      <p className="mb-8 text-center text-sm text-muted">{dateLabel}</p>

      {/* Stats */}
      {loaded && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mb-8 grid grid-cols-2 gap-3"
        >
          {/* Events card */}
          <div className="rounded-2xl border border-border bg-elevated p-4">
            <div className="mb-2 flex items-center gap-1.5 text-signal">
              <CalendarDays className="size-3.5" />
              <span className="text-[0.65rem] font-medium uppercase tracking-wider">{t('ui.briefing.eventsToday')}</span>
            </div>
            <p className="font-display text-2xl font-semibold text-foreground">{todayEvents.length}</p>
            <p className="mt-1 truncate text-xs text-muted">
              {firstEvent ? `${t('ui.briefing.nextAt')} ${formatTime(firstEvent.startTime)}` : t('ui.briefing.free')}
            </p>
          </div>

          {/* Tasks card */}
          <div className="rounded-2xl border border-border bg-elevated p-4">
            <div className="mb-2 flex items-center gap-1.5 text-signal">
              <CheckSquare className="size-3.5" />
              <span className="text-[0.65rem] font-medium uppercase tracking-wider">{t('ui.briefing.openTasks')}</span>
            </div>
            <p className="font-display text-2xl font-semibold text-foreground">{openTasks.length}</p>
            <p className="mt-1 text-xs text-muted">
              {openTasks.length === 0
                ? t('ui.briefing.allDone')
                : highPriority > 0
                ? `${highPriority} ${t('ui.briefing.highPriority')}`
                : t('ui.briefing.noHigh')}
            </p>
          </div>
        </motion.div>
      )}

      {/* CTA */}
      <button
        type="button"
        onClick={onDismiss}
        className="w-full rounded-xl bg-signal py-3 text-sm font-semibold text-background transition-opacity hover:opacity-90"
      >
        {t('ui.briefing.start')}
      </button>
      <p className="mt-3 text-center text-xs text-muted/60">{t('ui.briefing.dismiss')}</p>
    </motion.div>
  );
}

function todayKey(): string {
  const d = new Date();
  return `aph-briefing-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Mounts in DashboardLayout — shows a briefing overlay once per day on first app open. */
export function MorningBriefing() {
  const autoBriefingEnabled = usePreferencesStore((s) => s.autoBriefingEnabled);
  const autoBriefingVoice = usePreferencesStore((s) => s.autoBriefingVoice);
  const requestVoiceStart = useVoiceStore((s) => s.requestStart);
  const setBriefingActive = useVoiceStore((s) => s.setBriefingActive);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!autoBriefingEnabled) return;
    const key = todayKey();
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
    setVisible(true);
    // Claim the screen so the "connect voice on login" auto-start doesn't fire underneath us.
    setBriefingActive(true);
  }, [autoBriefingEnabled, setBriefingActive]);

  const dismiss = useCallback(() => {
    setVisible(false);
    setBriefingActive(false);
    if (autoBriefingVoice) setTimeout(() => requestVoiceStart(true), 700);
  }, [autoBriefingVoice, requestVoiceStart, setBriefingActive]);

  // Auto-dismiss after 20 s in case the user walks away
  useEffect(() => {
    if (!visible) return;
    const id = setTimeout(dismiss, 20_000);
    return () => clearTimeout(id);
  }, [visible, dismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="morning-briefing"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 px-4 backdrop-blur-md"
          onClick={dismiss}
        >
          <MorningBriefingCard onDismiss={dismiss} />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
