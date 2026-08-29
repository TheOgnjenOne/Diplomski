'use client';

import type { CalendarEvent } from '@aph/types';
import { motion } from 'framer-motion';
import { CalendarDays, Clock, MapPin } from 'lucide-react';
import Link from 'next/link';
import { chipTime } from '@/lib/calendar/format';
import { useT, useLocaleTag } from '@/lib/i18n';

interface TodayScheduleProps {
  events: CalendarEvent[];
}

export function TodaySchedule({ events }: TodayScheduleProps) {
  const t = useT();
  const localeTag = useLocaleTag();

  return (
    <section className="rounded-3xl border border-border bg-surface/60 p-6 backdrop-blur">
      <header className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <CalendarDays className="size-4 text-signal" />
          <h2 className="font-display text-lg font-semibold">{t('overview.todaySchedule')}</h2>
        </div>
        <span className="font-mono text-xs text-muted">{events.length} {t('overview.eventsToday')}</span>
      </header>

      {events.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">
          {t('calendar.noEvents')}
        </p>
      ) : (
        <ul className="space-y-2">
          {events.map((event, i) => (
            <motion.li
              key={event.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] }}
              className="flex items-center gap-4 rounded-2xl border border-transparent px-3 py-2.5 transition-colors hover:border-border hover:bg-elevated/40"
            >
              <span className="flex w-16 shrink-0 items-center gap-1.5 font-mono text-xs text-signal">
                <Clock className="size-3" />
                {chipTime(event, t('calendar.allDay'), localeTag)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium leading-snug text-foreground">{event.title}</p>
                {event.location && (
                  <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-muted">
                    <MapPin className="size-3" />
                    {event.location}
                  </span>
                )}
              </div>
            </motion.li>
          ))}
        </ul>
      )}

      <Link
        href="/dashboard/calendar"
        className="mt-5 inline-block font-mono text-xs text-muted underline-offset-4 transition-colors hover:text-signal hover:underline"
      >
        {t('nav.calendar')} →
      </Link>
    </section>
  );
}
