/** Pure geometry for the time grid: places timed events in a 24h column, resolving overlaps. */

import type { CalendarItem } from './item';

export interface PositionedItem {
  item: CalendarItem;
  /** CSS percentages within the 24-hour column. */
  top: number;
  height: number;
  left: number;
  width: number;
  /** Stacking order within an overlap cluster — later columns sit on top (Google-style cascade). */
  zIndex: number;
}

/** Each block fills its own column exactly — no stretching into neighbours. Every event stays fully clickable. */
const OVERLAP_SPREAD = 1.0;

const DAY_MINUTES = 24 * 60;
/** Events shorter than this still render tall enough to be readable/clickable. */
const MIN_VISUAL_MINUTES = 30;

/** Pixel height of one hour row in the time grid (two h-8 half-hour slots). Single source of truth. */
export const HOUR_PX = 64;
/** Drag/resize snap granularity, in minutes. */
export const SNAP_MINUTES = 15;

interface Interval {
  item: CalendarItem;
  startMin: number;
  endMin: number;
}

/** All-day items go to the banner row; timed items get positioned in the hour grid. */
export function splitDayItems(items: CalendarItem[]): {
  allDay: CalendarItem[];
  timed: CalendarItem[];
} {
  return {
    allDay: items.filter((i) => i.event.isAllDay),
    timed: items.filter((i) => !i.event.isAllDay),
  };
}

/**
 * Computes top/height from the event times (clamped to the day) and left/width from overlap
 * clusters: overlapping events share the column width via greedy column assignment.
 */
export function positionTimedItems(items: CalendarItem[], day: Date): PositionedItem[] {
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const dayEnd = dayStart + DAY_MINUTES * 60_000;

  const intervals: Interval[] = items
    .map((item) => {
      const start = Math.max(new Date(item.event.startTime).getTime(), dayStart);
      const end = Math.min(new Date(item.event.endTime).getTime(), dayEnd);
      const startMin = (start - dayStart) / 60_000;
      const endMin = Math.min(
        Math.max((end - dayStart) / 60_000, startMin + MIN_VISUAL_MINUTES),
        DAY_MINUTES,
      );
      return { item, startMin, endMin };
    })
    .sort((a, b) => a.startMin - b.startMin || b.endMin - a.endMin);

  const positioned: PositionedItem[] = [];
  let cluster: Interval[] = [];
  let clusterEnd = -1;

  const flush = (): void => {
    if (!cluster.length) return;
    const columnEnds: number[] = [];
    const placed = cluster.map((interval) => {
      let column = columnEnds.findIndex((end) => end <= interval.startMin);
      if (column === -1) {
        column = columnEnds.length;
        columnEnds.push(0);
      }
      columnEnds[column] = interval.endMin;
      return { interval, column };
    });
    const columns = columnEnds.length;
    const colWidth = 100 / columns;
    for (const { interval, column } of placed) {
      const left = column * colWidth;
      // One column → full width. Otherwise each block stretches into its neighbour and later
      // columns render on top, so overlaps cascade like Google Calendar instead of thin strips.
      const width = columns === 1 ? 100 : Math.min(colWidth * OVERLAP_SPREAD, 100 - left);
      positioned.push({
        item: interval.item,
        top: (interval.startMin / DAY_MINUTES) * 100,
        height: ((interval.endMin - interval.startMin) / DAY_MINUTES) * 100,
        left,
        width,
        zIndex: column + 1,
      });
    }
    cluster = [];
    clusterEnd = -1;
  };

  for (const interval of intervals) {
    if (cluster.length && interval.startMin >= clusterEnd) flush();
    cluster.push(interval);
    clusterEnd = Math.max(clusterEnd, interval.endMin);
  }
  flush();

  return positioned;
}

/** Top/height (in column %) for an event with these epoch-ms bounds, clamped to `day`. */
export function columnGeometry(
  startMs: number,
  endMs: number,
  day: Date,
): { top: number; height: number } {
  const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate()).getTime();
  const dayEnd = dayStart + DAY_MINUTES * 60_000;
  const start = Math.max(startMs, dayStart);
  const end = Math.min(endMs, dayEnd);
  const startMin = (start - dayStart) / 60_000;
  const endMin = Math.min(
    Math.max((end - dayStart) / 60_000, startMin + MIN_VISUAL_MINUTES),
    DAY_MINUTES,
  );
  return { top: (startMin / DAY_MINUTES) * 100, height: ((endMin - startMin) / DAY_MINUTES) * 100 };
}

/** Vertical position of "now" within the day as a percentage; null outside the day. */
export function nowOffsetPercent(day: Date, now: Date): number | null {
  if (
    day.getFullYear() !== now.getFullYear() ||
    day.getMonth() !== now.getMonth() ||
    day.getDate() !== now.getDate()
  ) {
    return null;
  }
  return ((now.getHours() * 60 + now.getMinutes()) / DAY_MINUTES) * 100;
}
