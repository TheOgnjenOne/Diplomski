'use client';
import { activeLocaleTag, useT } from '@/lib/i18n';

import type { BusyInterval, Task } from '@aph/types';
import { cn } from '@aph/ui';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import type { CalendarItem } from '@/lib/calendar/item';
import { splitDayItems } from '@/lib/calendar/layout';
import type { DayCell } from '@/lib/calendar/month';
import { usePreferencesStore } from '@/stores/preferences.store';
import { EventChip } from './event-chip';
import { TaskChip } from './task-chip';
import { TimeGridDayColumn } from './time-grid-day-column';

const MORNING_SCROLL_HOUR = 7;
const HOURS = Array.from({ length: 24 }, (_, h) => h);

interface TimeGridProps {
  days: DayCell[];
  itemMap: Map<string, CalendarItem[]>;
  taskMap: Map<string, Task[]>;
  /** Free-busy overlay: searched people's busy blocks, keyed by day (see useCalendarPeople). */
  busyByDay?: Map<string, BusyInterval[]>;
  personLabel?: string;
  onSelectItem: (item: CalendarItem) => void;
  onSelectTask: (task: Task) => void;
  onCreateAt: (date: Date) => void;
  onSelectDay?: (date: Date) => void;
}

/** Shared week/day time grid: day headers, all-day + due-task banner row, scrollable 24h columns. */
export function TimeGrid({
  days,
  itemMap,
  taskMap,
  busyByDay,
  personLabel,
  onSelectItem,
  onSelectTask,
  onCreateAt,
  onSelectDay,
}: TimeGridProps) {
  const t = useT();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => new Date());
  const hourPx = usePreferencesStore((s) => s.calendarHourPx);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const behavior: ScrollBehavior = isFirstRender.current ? 'auto' : 'smooth';
    isFirstRender.current = false;
    scrollRef.current?.scrollTo({ top: MORNING_SCROLL_HOUR * hourPx, behavior });
  }, [hourPx]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const buckets = days.map((day) => splitDayItems(itemMap.get(day.key) ?? []));
  const dayTasks = days.map((day) => taskMap.get(day.key) ?? []);
  const hasAllDay = buckets.some((b) => b.allDay.length > 0) || dayTasks.some((t) => t.length > 0);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="flex max-h-[calc(100dvh-16rem)] min-h-[24rem] flex-col overflow-hidden rounded-2xl border border-border bg-background/30"
    >
      <div className="flex border-b border-border bg-surface/60">
        <div className="w-14 shrink-0 border-r border-border" />
        {days.map((day) => (
          <button
            key={day.key}
            type="button"
            onClick={() => onSelectDay?.(day.date)}
            className={cn(
              'flex min-w-0 flex-1 items-center justify-center gap-2 border-r border-border px-2 py-2.5 transition-colors',
              onSelectDay && 'hover:bg-elevated/40',
            )}
          >
            <span className="font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted">
              {day.date.toLocaleDateString(activeLocaleTag(), { weekday: 'short' })}
            </span>
            <span
              className={cn(
                'flex size-6 items-center justify-center rounded-full font-mono text-xs tabular-nums',
                day.isToday ? 'bg-signal font-semibold text-background' : 'text-foreground/80',
              )}
            >
              {day.dayOfMonth}
            </span>
          </button>
        ))}
      </div>

      {hasAllDay && (
        <div className="flex border-b border-border bg-surface/30">
          <div className="flex w-14 shrink-0 items-center justify-end border-r border-border pr-2 font-mono text-[0.6rem] uppercase text-muted">
            {t('calendar.allDayRow')}
          </div>
          {buckets.map((bucket, i) => (
            <div key={days[i].key} className="min-w-0 flex-1 space-y-1 border-r border-border p-1">
              {bucket.allDay.map((item) => (
                <EventChip key={item.event.id + (item.invitation?.id ?? '')} item={item} onSelect={onSelectItem} />
              ))}
              {dayTasks[i].map((task) => (
                <TaskChip key={task.id} task={task} onSelect={onSelectTask} />
              ))}
            </div>
          ))}
        </div>
      )}

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto panel-scroll">
        <div className="flex" style={{ height: 24 * hourPx }}>
          <div className="relative w-14 shrink-0 border-r border-border">
            {HOURS.map((hour) => (
              <span
                key={hour}
                className="absolute right-2 -translate-y-1/2 font-mono text-[0.65rem] tabular-nums text-muted"
                style={{ top: hour * hourPx }}
              >
                {hour > 0 ? `${String(hour).padStart(2, '0')}:00` : ''}
              </span>
            ))}
          </div>
          {days.map((day, i) => (
            <TimeGridDayColumn
              key={day.key}
              day={day.date}
              items={buckets[i].timed}
              now={now}
              busy={busyByDay?.get(day.key)}
              personLabel={personLabel}
              onSelectItem={onSelectItem}
              onCreateAt={onCreateAt}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
