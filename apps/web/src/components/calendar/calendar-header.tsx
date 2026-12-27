'use client';

import { Button } from '@aph/ui';
import { ChevronLeft, ChevronRight, Minus, Plus, ZoomIn } from 'lucide-react';
import type { CalendarView } from '@/lib/calendar/week';
import { useT } from '@/lib/i18n';
import { HOUR_PX_MAX, HOUR_PX_MIN, HOUR_PX_STEP, usePreferencesStore } from '@/stores/preferences.store';
import { ViewSwitcher } from './view-switcher';

interface CalendarHeaderProps {
  label: string;
  view: CalendarView;
  onViewChange: (view: CalendarView) => void;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onCreate: () => void;
}

export function CalendarHeader({
  label,
  view,
  onViewChange,
  onPrev,
  onNext,
  onToday,
  onCreate,
}: CalendarHeaderProps) {
  const t = useT();
  const { calendarHourPx, setCalendarHourPx } = usePreferencesStore();

  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('calendar.subtitle')}</p>
        <h1 className="mt-2 font-display text-4xl font-semibold capitalize leading-tight">
          {label}
        </h1>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <ViewSwitcher view={view} onChange={onViewChange} />
        {view !== 'month' && (
          <div className="flex items-center rounded-xl border border-border bg-surface">
            <button
              type="button"
              onClick={() => setCalendarHourPx(Math.max(HOUR_PX_MIN, calendarHourPx - HOUR_PX_STEP))}
              disabled={calendarHourPx <= HOUR_PX_MIN}
              aria-label={t('a11y.zoomOut')}
              className="flex size-9 items-center justify-center rounded-l-xl text-muted transition-colors hover:bg-elevated hover:text-foreground disabled:opacity-30"
            >
              <Minus className="size-3.5" />
            </button>
            <span className="flex items-center gap-1 border-x border-border px-2 py-2 font-mono text-[0.6rem] uppercase tracking-wider text-muted">
              <ZoomIn className="size-3" />
              {Math.round((calendarHourPx / 64) * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setCalendarHourPx(Math.min(HOUR_PX_MAX, calendarHourPx + HOUR_PX_STEP))}
              disabled={calendarHourPx >= HOUR_PX_MAX}
              aria-label={t('a11y.zoomIn')}
              className="flex size-9 items-center justify-center rounded-r-xl text-muted transition-colors hover:bg-elevated hover:text-foreground disabled:opacity-30"
            >
              <Plus className="size-3.5" />
            </button>
          </div>
        )}
        <div className="flex items-center rounded-xl border border-border bg-surface">
          <button
            type="button"
            onClick={onPrev}
            aria-label={t(`calendar.prev${view[0].toUpperCase()}${view.slice(1)}`)}
            className="flex size-9 items-center justify-center rounded-l-xl text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={onToday}
            className="border-x border-border px-3 py-2 font-mono text-xs uppercase tracking-wider text-muted transition-colors hover:text-foreground"
          >
            {t('calendar.today')}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label={t(`calendar.next${view[0].toUpperCase()}${view.slice(1)}`)}
            className="flex size-9 items-center justify-center rounded-r-xl text-muted transition-colors hover:bg-elevated hover:text-foreground"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <Button size="sm" onClick={onCreate}>
          <Plus className="size-4" />
          {t('calendar.newEvent')}
        </Button>
      </div>
    </header>
  );
}
