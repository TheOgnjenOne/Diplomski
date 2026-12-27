'use client';

import { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, BellRing, CalendarDays, ListChecks, Sparkles } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { TodaySchedule } from '@/components/dashboard/today-schedule';
import { UpcomingTasks } from '@/components/dashboard/upcoming-tasks';
import { greeting, todaysEvents, upcomingTasks } from '@/lib/dashboard/overview';
import { useCalendarEvents } from '@/hooks/use-calendar';
import { useTasks } from '@/hooks/use-tasks';
import { useAuthStore } from '@/stores/auth.store';
import { useT, useLocaleTag } from '@/lib/i18n';
import { usePageContextStore } from '@/stores/page-context.store';

interface Shortcut {
  href: string;
  labelKey: 'overview.shortcuts.tasks' | 'overview.shortcuts.calendar' | 'overview.shortcuts.reminders' | 'overview.shortcuts.chat';
  icon: LucideIcon;
}

const SHORTCUTS: Shortcut[] = [
  { href: '/dashboard/tasks', labelKey: 'overview.shortcuts.tasks', icon: ListChecks },
  { href: '/dashboard/calendar', labelKey: 'overview.shortcuts.calendar', icon: CalendarDays },
  { href: '/dashboard/reminders', labelKey: 'overview.shortcuts.reminders', icon: BellRing },
  { href: '/dashboard/chat', labelKey: 'overview.shortcuts.chat', icon: Sparkles },
];

const ease = [0.22, 1, 0.36, 1] as const;

export default function DashboardPage() {
  const user = useAuthStore((state) => state.user);
  const name = user?.fullName?.split(' ')[0] ?? 'there';
  const t = useT();
  const localeTag = useLocaleTag();

  const { data: tasks = [] } = useTasks({});
  const { data: events = [] } = useCalendarEvents();

  const today = todaysEvents(events);
  const upcoming = upcomingTasks(tasks);
  const openCount = tasks.filter((t) => t.status !== 'done').length;

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    const overdue = tasks.filter((tk) => tk.status !== 'done' && tk.dueDate && new Date(tk.dueDate) < new Date());
    setPageContext(
      `Page: Overview (Dashboard). ` +
      `Today's events: ${today.length}${today.length > 0 ? ` (next: "${today[0]?.title}")` : ''}. ` +
      `Open tasks: ${openCount}. Overdue tasks: ${overdue.length}.`,
    );
  }, [tasks, events, today, openCount, setPageContext]);

  return (
    <div className="mx-auto max-w-5xl px-6 py-12 lg:py-16">
      <motion.header
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease }}
      >
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">
          {new Date().toLocaleDateString(localeTag, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h1 className="mt-3 font-display text-5xl font-semibold leading-tight">
          {greeting(t)}, {name}.
        </h1>
        <p className="mt-3 max-w-md text-muted">
          {t('overview.dayAtGlance')}
        </p>

        <div className="mt-8 flex items-center gap-8 border-y border-border py-5">
          <Stat value={openCount} label={t('overview.openTasks')} />
          <div className="w-px self-stretch bg-border" />
          <Stat value={today.length} label={t('overview.eventsToday')} />
          <p className="ml-auto hidden items-center gap-2 font-mono text-xs text-muted sm:flex">
            <Sparkles className="size-3.5 text-signal" />
            {t('overview.askAssistant')}
            <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[0.65rem]">Ctrl</kbd>
            <kbd className="rounded-md border border-border bg-surface px-1.5 py-0.5 text-[0.65rem]">K</kbd>
          </p>
        </div>
      </motion.header>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1, ease }}
        >
          <TodaySchedule events={today} />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16, ease }}
        >
          <UpcomingTasks items={upcoming} />
        </motion.div>
      </div>

      <motion.nav
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.24, ease }}
        className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
      >
        {SHORTCUTS.map(({ href, labelKey, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-3 rounded-2xl border border-border bg-surface/60 px-4 py-3.5 backdrop-blur transition-colors hover:border-signal/40"
          >
            <span className="flex size-9 items-center justify-center rounded-xl bg-signal/10 text-signal">
              <Icon className="size-4" />
            </span>
            <span className="flex-1 font-medium">{t(labelKey)}</span>
            <ArrowUpRight className="size-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-signal" />
          </Link>
        ))}
      </motion.nav>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="font-display text-4xl font-semibold leading-none tabular-nums">{value}</p>
      <p className="mt-1.5 font-mono text-xs uppercase tracking-wider text-muted">{label}</p>
    </div>
  );
}
