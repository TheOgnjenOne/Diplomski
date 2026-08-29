'use client';

import { useT } from '@/lib/i18n';

/** The color key under the calendar grid; grows with a busy/conflict key when a person is searched. */
export function CalendarLegend({ showPeople }: { showPeople: boolean }) {
  const t = useT();
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 font-mono text-xs text-muted">
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-signal" /> {t('calendar.legend.myEvents')}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full bg-mint" /> {t('calendar.legend.invited')}
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2 rounded-full border border-dashed border-muted" /> {t('calendar.legend.task')}
      </span>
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
