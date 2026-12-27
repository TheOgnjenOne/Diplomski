'use client';

import type { BusyInterval, Task } from '@aph/types';
import { motion } from 'framer-motion';
import { CalendarDayCell } from './calendar-day-cell';
import type { CalendarItem } from '@/lib/calendar/item';
import { weekdayLabels, type DayCell } from '@/lib/calendar/month';

interface CalendarGridProps {
  weeks: DayCell[][];
  itemMap: Map<string, CalendarItem[]>;
  taskMap: Map<string, Task[]>;
  onSelectDay: (date: Date) => void;
  onSelectItem: (item: CalendarItem) => void;
  onSelectTask: (task: Task) => void;
  /** Jump into the day view (day number / overflow click). */
  onOpenDay: (date: Date) => void;
}

export function CalendarGrid({
  weeks,
  itemMap,
  taskMap,
  onSelectDay,
  onSelectItem,
  onSelectTask,
  onOpenDay,
}: CalendarGridProps) {
  return (
    <div className="overflow-hidden rounded-2xl border-l border-t border-border bg-background/30">
      <div className="grid grid-cols-7 border-b border-border bg-surface/60">
        {weekdayLabels().map((label: string) => (
          <div
            key={label}
            className="border-r border-border px-2 py-2.5 text-center font-mono text-[0.65rem] uppercase tracking-[0.15em] text-muted"
          >
            {label}
          </div>
        ))}
      </div>

      {weeks.map((week, w) => (
        <motion.div
          key={week[0].key}
          className="grid grid-cols-7"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: w * 0.04, ease: [0.22, 1, 0.36, 1] }}
        >
          {week.map((cell) => (
            <CalendarDayCell
              key={cell.key}
              cell={cell}
              items={itemMap.get(cell.key) ?? []}
              tasks={taskMap.get(cell.key) ?? []}
              onSelectDay={onSelectDay}
              onSelectItem={onSelectItem}
              onSelectTask={onSelectTask}
              onOpenDay={onOpenDay}
            />
          ))}
        </motion.div>
      ))}
    </div>
  );
}
