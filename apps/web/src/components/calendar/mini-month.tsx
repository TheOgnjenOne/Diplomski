'use client';

import { useT } from '@/lib/i18n';
import { cn } from '@aph/ui';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  buildMonthGrid,
  localDateKey,
  monthLabel,
  shiftMonth,
  weekdayLabels,
} from '@/lib/calendar/month';

interface MiniMonthProps {
  /** The currently focused day (the main calendar cursor). */
  selected: Date;
  onPick: (date: Date) => void;
}

/** A compact month navigator: jumps the main calendar cursor and follows it when it moves. */
export function MiniMonth({ selected, onPick }: MiniMonthProps) {
  const t = useT();
  const [{ year, month }, setView] = useState({
    year: selected.getFullYear(),
    month: selected.getMonth(),
  });

  // Follow the main cursor into its month when it changes (e.g. prev/next week crosses a boundary).
  useEffect(() => {
    setView({ year: selected.getFullYear(), month: selected.getMonth() });
  }, [selected]);

  const weeks = buildMonthGrid(year, month);
  const selectedKey = localDateKey(selected);
  const shift = (delta: number): void => setView((v) => shiftMonth(v.year, v.month, delta));

  return (
    <div className="rounded-2xl border border-border bg-surface/40 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="font-display text-sm font-medium text-foreground">
          {monthLabel(year, month)}
        </span>
        <div className="flex gap-0.5">
          <button
            type="button"
            aria-label={t('a11y.prevMonth')}
            onClick={() => shift(-1)}
            className="rounded-md p-1 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            aria-label={t('a11y.nextMonth')}
            onClick={() => shift(1)}
            className="rounded-md p-1 text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-0.5 text-center">
        {weekdayLabels().map((label) => (
          <span key={label} className="py-1 font-mono text-[0.55rem] uppercase text-muted/70">
            {label.charAt(0)}
          </span>
        ))}
        {weeks.flat().map((cell) => {
          const isSelected = cell.key === selectedKey;
          return (
            <button
              key={cell.key}
              type="button"
              onClick={() => onPick(cell.date)}
              className={cn(
                'flex aspect-square items-center justify-center rounded-md font-mono text-xs tabular-nums transition-colors',
                !cell.inCurrentMonth && 'text-muted/40',
                cell.inCurrentMonth && 'text-foreground/80',
                isSelected && 'bg-signal font-semibold text-background',
                !isSelected && cell.isToday && 'text-signal ring-1 ring-signal/40',
                !isSelected && 'hover:bg-elevated',
              )}
            >
              {cell.dayOfMonth}
            </button>
          );
        })}
      </div>
    </div>
  );
}
