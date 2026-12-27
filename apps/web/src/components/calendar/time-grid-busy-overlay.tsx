'use client';

import type { BusyInterval } from '@aph/types';
import { cn } from '@aph/ui';
import { AlertTriangle, Edit2, UserX, X } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import type { CalendarItem } from '@/lib/calendar/item';
import { columnGeometry } from '@/lib/calendar/layout';
import { busyConflictingItem, busyConflictsWithMine } from '@/lib/calendar/overlap';
import { useT } from '@/lib/i18n';

interface TimeGridBusyOverlayProps {
  busy: BusyInterval[];
  /** My timed items for this day — used to flag blocks that collide with my schedule. */
  myItems: CalendarItem[];
  day: Date;
  personLabel: string;
  onSelectItem?: (item: CalendarItem) => void;
}

interface Popup {
  conflictItem: CalendarItem;
  personLabel: string;
  /** What the other person has then — their event title, or the "private" placeholder. */
  busyLabel: string;
  x: number;
  y: number;
}

/**
 * A searched person's busy blocks laid over the day column: hatched ghost strips on the right half,
 * with a danger treatment + marker on any block that collides with one of my events.
 * Conflict blocks are clickable — a mini popup lets the user choose to edit their own event.
 */
export function TimeGridBusyOverlay({ busy, myItems, day, personLabel, onSelectItem }: TimeGridBusyOverlayProps) {
  const [popup, setPopup] = useState<Popup | null>(null);
  const t = useT();
  // Public events come back with their title; private ones are deliberately anonymous.
  const blockLabel = (block: BusyInterval): string => block.title ?? t('calendar.freeBusy.privateBlock');

  return (
    <>
      <div className="pointer-events-none absolute inset-0 z-[15]">
        {busy.map((block, i) => {
          const { top, height } = columnGeometry(
            new Date(block.startTime).getTime(),
            new Date(block.endTime).getTime(),
            day,
          );
          const conflictItem = busyConflictingItem(block, myItems);
          const conflict = conflictItem !== null;
          return (
            <div
              key={`${block.startTime}-${i}`}
              title={
                t('calendar.freeBusy.busyWith')
                  .replace('{name}', personLabel)
                  .replace('{title}', blockLabel(block)) +
                (conflict ? ` — ${t('calendar.freeBusy.conflict')}` : '')
              }
              style={{ top: `${top}%`, height: `${height}%` }}
              onClick={
                conflict
                  ? (e) => {
                      e.stopPropagation();
                      setPopup({
                        conflictItem,
                        personLabel,
                        busyLabel: blockLabel(block),
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }
                  : undefined
              }
              className={cn(
                'busy-hatch absolute right-0 w-1/2 rounded-md border',
                conflict
                  ? 'pointer-events-auto cursor-pointer border-danger/70 bg-danger/10 ring-1 ring-danger/40 transition-colors hover:bg-danger/20'
                  : 'border-muted/40 bg-muted/5',
              )}
            >
              {conflict && (
                <span className="absolute right-1 top-1 text-danger">
                  <AlertTriangle className="size-3.5" />
                </span>
              )}
              {/* "Busy" alone tells the user nothing — name the block whenever it is tall enough. */}
              {height > 4 && (
                <span
                  className={cn(
                    'pointer-events-none absolute inset-x-1 top-0.5 truncate text-[0.6rem] font-medium leading-tight',
                    conflict ? 'text-danger' : 'text-foreground/70',
                    block.title ? '' : 'italic',
                    conflict ? 'pr-4' : '',
                  )}
                >
                  {blockLabel(block)}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {popup &&
        createPortal(
          <>
            {/* Backdrop — click outside to dismiss */}
            <div className="fixed inset-0 z-[9998]" onClick={() => setPopup(null)} />

            <div
              className="fixed z-[9999] min-w-[220px] overflow-hidden rounded-xl border border-border bg-surface shadow-xl shadow-black/30"
              style={{
                top: popup.y + 10,
                left: Math.min(popup.x - 110, window.innerWidth - 240),
              }}
            >
              <div className="flex items-center justify-between border-b border-border px-3 py-2">
                <p className="text-xs font-medium text-muted">{t('ui.conflict')}</p>
                <button
                  type="button"
                  onClick={() => setPopup(null)}
                  className="rounded p-0.5 text-muted transition-colors hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              </div>

              <div className="p-1">
                <button
                  type="button"
                  onClick={() => {
                    onSelectItem?.(popup.conflictItem);
                    setPopup(null);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-elevated"
                >
                  <Edit2 className="size-3.5 shrink-0 text-signal" />
                  <span className="min-w-0 truncate">
                    Edit mine:{' '}
                    <span className="font-medium text-foreground">{popup.conflictItem.event.title}</span>
                  </span>
                </button>

                <div className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted">
                  <UserX className="size-3.5 shrink-0" />
                  <span className="truncate">
                    {popup.personLabel} is busy here
                    {popup.busyLabel ? `: ${popup.busyLabel}` : ''}
                  </span>
                </div>
              </div>
            </div>
          </>,
          document.body,
        )}
    </>
  );
}
