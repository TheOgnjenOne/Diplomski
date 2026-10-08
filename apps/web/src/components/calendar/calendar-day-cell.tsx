'use client';

import type { BusyInterval, Task } from '@aph/types';
import { activeLocaleTag } from '@/lib/i18n';
import { cn } from '@aph/ui';
import { EventChip } from './event-chip';
import { TaskChip } from './task-chip';
import type { CalendarItem } from '@/lib/calendar/item';
import type { DayCell } from '@/lib/calendar/month';
import { useT } from '@/lib/i18n';

interface CalendarDayCellProps {
  cell: DayCell;
  items: CalendarItem[];
  tasks: Task[];
  onSelectDay: (date: Date) => void;
  onSelectItem: (item: CalendarItem) => void;
  onSelectTask: (task: Task) => void;
  /** Jump into the day view (day number / overflow click). */
  onOpenDay: (date: Date) => void;
  /** Searched people's busy blocks on this day — the month-view form of the free/busy overlay. */
  busy?: BusyInterval[];
  /** Whose availability the busy marker belongs to, for the tooltip and screen readers. */
  personLabel?: string;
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
  busy,
  personLabel,
}: CalendarDayCellProps) {
  const t = useT();
  const visible = items.slice(0, MAX_VISIBLE);
  const overflow = items.length - visible.length;
  const busyCount = busy?.length ?? 0;
  // Name each block, not just its hours — a bare time range never answered "busy with what?".
  // Private events have no title to show, so they fall back to the localized placeholder.
  const busyTitle =
    busyCount > 0
      ? `${personLabel ?? t('calendar.freeBusy.busy')}: ${busy!
          .map((b) =>
            `${new Date(b.startTime).toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' })}–` +
            `${new Date(b.endTime).toLocaleTimeString(activeLocaleTag(), { hour: '2-digit', minute: '2-digit' })} ` +
            `${b.title ?? t('calendar.freeBusy.privateBlock')}`,
          )
          .join(', ')}`
      : undefined;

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
        title={t('ui.openDay')}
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

      {busyCount > 0 && (
        // Month view has no time axis to hatch, so the overlay becomes a counted marker. Same
        // hatch pattern as the week view so the two read as one feature.
        <span
          title={busyTitle}
          aria-label={busyTitle}
          className="busy-hatch -mt-6 flex items-center gap-1 self-end rounded-md border border-muted/40 px-1.5 py-0.5 font-mono text-[0.6rem] tabular-nums text-foreground/70"
        >
          {busyCount}
        </span>
      )}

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
