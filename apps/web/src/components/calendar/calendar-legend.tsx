'use client';

import { UserRound } from 'lucide-react';
import { useT } from '@/lib/i18n';

/**
 * The color key under the calendar grid; grows with a busy/conflict key when a person is searched.
 * Each entry carries a plain-language hint, because "why is this one green and that one yellow?"
 * is the single most common question about this grid — the swatch alone never answers it.
 */
export function CalendarLegend({
  showPeople,
  showTimeStates,
}: {
  showPeople: boolean;
  /** Week/day views only — the month grid has no in-progress/finished shading. */
  showTimeStates: boolean;
}) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 font-mono text-xs text-muted">
      <span className="flex items-center gap-1.5" title={t('calendar.legend.myEventsHint')}>
        <span className="size-2 rounded-full bg-signal" /> {t('calendar.legend.myEvents')}
      </span>
      <span className="flex items-center gap-1.5" title={t('calendar.legend.invitedHint')}>
        <span className="flex items-center gap-1 rounded-sm border border-mint/40 bg-mint/10 px-1 py-0.5 text-mint">
          <UserRound className="size-2.5" aria-hidden />
          <span className="size-2 rounded-full bg-mint" />
        </span>
        {t('calendar.legend.invited')}
      </span>
      <span className="flex items-center gap-1.5" title={t('calendar.legend.taskHint')}>
        <span className="size-2 rounded-full border border-dashed border-muted" /> {t('calendar.legend.task')}
      </span>
      {showTimeStates && (
        <>
          <span className="flex items-center gap-1.5" title={t('calendar.legend.nowHint')}>
            <span className="size-2.5 rounded-sm border border-amber/60 bg-amber/25" /> {t('calendar.legend.now')}
          </span>
          <span className="flex items-center gap-1.5" title={t('calendar.legend.doneHint')}>
            <span className="size-2.5 rounded-sm border border-border bg-muted/10 opacity-60" /> {t('calendar.legend.done')}
          </span>
        </>
      )}
      {showPeople && (
        <>
          <span className="flex items-center gap-1.5">
            <span className="busy-hatch size-2.5 rounded-sm border border-muted/40" /> {t('calendar.freeBusy.busy')}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-danger/70 bg-danger/10" /> {t('calendar.legend.conflict')}
          </span>
        </>
      )}
      <span className="ml-auto hidden text-muted/60 sm:inline">
        M / W / D views · T today · ←/→ navigate
      </span>
    </div>
  );
}
