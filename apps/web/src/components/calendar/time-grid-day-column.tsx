'use client';

import { useT } from '@/lib/i18n';
import type { BusyInterval } from '@aph/types';
import { cn } from '@aph/ui';
import { useEventDrag } from '@/hooks/use-event-drag';
import type { CalendarItem } from '@/lib/calendar/item';
import { nowOffsetPercent, positionTimedItems } from '@/lib/calendar/layout';
import { aiTouchKey, useAiActivityStore } from '@/stores/ai-activity.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { TimeGridBusyOverlay } from './time-grid-busy-overlay';
import { TimeGridEventBlock } from './time-grid-event-block';

/** Two half-hour click targets per hour for quick event creation. */
const SLOTS = Array.from({ length: 48 }, (_, i) => i);

interface TimeGridDayColumnProps {
  day: Date;
  items: CalendarItem[];
  now: Date;
  /** A searched person's busy blocks for this day (free-busy overlay); empty when none. */
  busy?: BusyInterval[];
  personLabel?: string;
  onSelectItem: (item: CalendarItem) => void;
  onCreateAt: (date: Date) => void;
}

/** One 24-hour column: slot click targets, positioned event blocks (drag/resize aware), and today's now-line. */
export function TimeGridDayColumn({
  day,
  items,
  now,
  busy,
  personLabel,
  onSelectItem,
  onCreateAt,
}: TimeGridDayColumnProps) {
  const positioned = positionTimedItems(items, day);
  const t = useT();
  const nowOffset = nowOffsetPercent(day, now);
  const drag = useEventDrag(day);
  const hourPx = usePreferencesStore((s) => s.calendarHourPx);
  // Whole-map subscription (not useAiGlow) because blocks render in a loop, not per component.
  const aiTouched = useAiActivityStore((s) => s.touched);

  const createAtSlot = (slot: number): void => {
    onCreateAt(new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(slot / 2), (slot % 2) * 30));
  };

  return (
    <div className="relative min-w-0 flex-1 border-r border-border">
      {SLOTS.map((slot) => (
        <button
          key={slot}
          type="button"
          tabIndex={-1}
          aria-label={`${t('a11y.createEventAt')} ${String(Math.floor(slot / 2)).padStart(2, '0')}:${slot % 2 ? '30' : '00'}`}
          onClick={() => createAtSlot(slot)}
          style={{ height: hourPx / 2 }}
          className={cn(
            'block w-full transition-colors hover:bg-signal/5',
            slot % 2 === 0 && slot > 0 && 'border-t border-border/60',
          )}
        />
      ))}

      {busy && busy.length > 0 && (
        <TimeGridBusyOverlay
          busy={busy}
          myItems={items}
          day={day}
          personLabel={personLabel ?? 'Busy'}
          onSelectItem={onSelectItem}
        />
      )}

      {positioned.map(({ item, top, height, left, width, zIndex }) => {
        const owned = item.event.isOwner && !item.event.isAllDay;
        const previewGeom = owned ? drag.previewGeometry(item.event.id) : null;
        const geom = previewGeom
          ? { ...previewGeom, left, width, zIndex }
          : { top, height, left, width, zIndex };
        return (
          <TimeGridEventBlock
            key={item.event.id + (item.invitation?.id ?? '')}
            item={item}
            {...geom}
            now={now}
            aiTouched={aiTouched[aiTouchKey('event', item.event.id)] !== undefined}
            dragging={drag.draggingId === item.event.id}
            onSelect={onSelectItem}
            onBegin={owned ? drag.begin : undefined}
          />
        );
      })}

      {nowOffset !== null && (
        <div className="pointer-events-none absolute inset-x-0 z-10" style={{ top: `${nowOffset}%` }}>
          <div className="relative border-t-2 border-danger">
            <span className="absolute -left-1 -top-[5px] size-2 rounded-full bg-danger" />
          </div>
        </div>
      )}
    </div>
  );
}
