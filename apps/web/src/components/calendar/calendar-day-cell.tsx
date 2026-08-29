'use client';

import type { Task } from '@aph/types';
import { cn } from '@aph/ui';
import { EventChip } from './event-chip';
import { TaskChip } from './task-chip';
import type { CalendarItem } from '@/lib/calendar/item';
import type { DayCell } from '@/lib/calendar/month';

interface CalendarDayCellProps {
  cell: DayCell;
  items: CalendarItem[];
  tasks: Task[];
  onSelectDay: (date: Date) => void;
  onSelectItem: (item: CalendarItem) => void;
  onSelectTask: (task: Task) => void;
  /** Jump into the day view (day number / overflow click). */
  onOpenDay: (date: Date) => void;
}

const MAX_VISIBLE = 3;

export function CalendarDayCell({
  cell,
  items,
  tasks,
  onSelectDay,
  onSelectItem,
  onSelectTask,
  onOpenDay,
}: CalendarDayCellProps) {
  const visible = items.slice(0, MAX_VISIBLE);
  const overflow = items.length - visible.length;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelectDay(cell.date)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelectDay(cell.date);
        }
      }}
      className={cn(
        'group flex min-h-[7rem] cursor-pointer flex-col gap-1 border-b border-r border-border p-1.5 text-left transition-colors focus:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-signal/50',
        cell.inCurrentMonth ? 'bg-surface/40 hover:bg-elevated/40' : 'bg-background/40',
        cell.isWeekend && cell.inCurrentMonth && 'bg-surface/20',
      )}
    >
      <span
        role="button"
        tabIndex={-1}
        title="Open day view"
        onClick={(e) => {
          e.stopPropagation();
          onOpenDay(cell.date);
        }}
        className={cn(
          'flex size-6 items-center justify-center self-start rounded-full font-mono text-xs tabular-nums transition-colors hover:ring-1 hover:ring-signal/50',
          cell.isToday
            ? 'bg-signal font-semibold text-background'
            : cell.inCurrentMonth
              ? 'text-foreground/70 group-hover:text-foreground'
              : 'text-muted/40',
        )}
      >
        {cell.dayOfMonth}
      </span>

      <div className="flex flex-col gap-1">
        {visible.map((item) => (
          <EventChip
            key={item.event.id + (item.invitation?.id ?? '')}
            item={item}
            onSelect={onSelectItem}
          />
        ))}
        {tasks.map((task) => (
          <TaskChip key={task.id} task={task} onSelect={onSelectTask} />
        ))}
        {overflow > 0 && (
          <span
            role="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              onOpenDay(cell.date);
            }}
            className="pl-1 font-mono text-[0.65rem] text-muted transition-colors hover:text-signal"
          >
            +{overflow} more
          </span>
        )}
      </div>
    </div>
  );
}
