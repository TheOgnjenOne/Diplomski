'use client';

import { cn } from '@aph/ui';
import { CALENDAR_VIEWS, type CalendarView } from '@/lib/calendar/week';
import { useT } from '@/lib/i18n';

/** Month / Week / Day segmented control for the calendar header. */
export function ViewSwitcher({
  view,
  onChange,
}: {
  view: CalendarView;
  onChange: (view: CalendarView) => void;
}) {
  const t = useT();
  const labels: Record<CalendarView, string> = {
    month: t('calendar.views.month'),
    week: t('calendar.views.week'),
    day: t('calendar.views.day'),
  };

  return (
    <div role="tablist" aria-label={t('ui.calendarView')} className="flex items-center rounded-xl border border-border bg-surface p-0.5">
      {CALENDAR_VIEWS.map((option) => (
        <button
          key={option}
          type="button"
          role="tab"
          aria-selected={view === option}
          onClick={() => onChange(option)}
          className={cn(
            'rounded-[0.6rem] px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors',
            view === option
              ? 'bg-elevated text-signal shadow-sm'
              : 'text-muted hover:text-foreground',
          )}
        >
          {labels[option]}
        </button>
      ))}
    </div>
  );
}
