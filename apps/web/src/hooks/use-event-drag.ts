'use client';

import type { CalendarEvent } from '@aph/types';
import { useQueryClient } from '@tanstack/react-query';
import type React from 'react';
import { useCallback, useRef, useState } from 'react';
import { SNAP_MINUTES, columnGeometry } from '@/lib/calendar/layout';
import { usePreferencesStore } from '@/stores/preferences.store';
import { EVENTS_KEY, useUpdateEvent } from './use-calendar';

/** Whole-block move, or a top/bottom edge resize. */
export type DragMode = 'move' | 'resize-start' | 'resize-end';

const MS_PER_MIN = 60_000;
const MIN_DURATION_MS = SNAP_MINUTES * MS_PER_MIN;

interface ActiveDrag {
  id: string;
  mode: DragMode;
  pointerStartY: number;
  originStartMs: number;
  originEndMs: number;
  curStartMs: number;
  curEndMs: number;
  moved: boolean;
  onTap?: () => void;
}

/**
 * Pointer-driven drag + resize for owned, timed events in one day column. Snaps to 15 min, previews
 * live, and on drop optimistically writes the new times to the events cache (reverting on error).
 * A press that never moves is treated as a tap (selection) instead of a drag.
 */
export function useEventDrag(day: Date) {
  const client = useQueryClient();
  const update = useUpdateEvent();
  const active = useRef<ActiveDrag | null>(null);
  const [preview, setPreview] = useState<{ id: string; startMs: number; endMs: number } | null>(null);
  const hourPxRef = useRef(64);
  hourPxRef.current = usePreferencesStore((s) => s.calendarHourPx);

  const commit = useCallback(
    (id: string, startMs: number, endMs: number): void => {
      const prev = client.getQueryData<CalendarEvent[]>(EVENTS_KEY);
      const body = {
        startTime: new Date(startMs).toISOString(),
        endTime: new Date(endMs).toISOString(),
      };
      client.setQueryData<CalendarEvent[]>(EVENTS_KEY, (old) =>
        old?.map((ev) => (ev.id === id ? { ...ev, ...body } : ev)),
      );
      const at = id.indexOf('@');
      const apiId = at >= 0 ? id.slice(0, at) : id;
      update.mutate(
        { id: apiId, body },
        { onError: () => prev && client.setQueryData(EVENTS_KEY, prev) },
      );
    },
    [client, update],
  );

  const onMove = useCallback((e: PointerEvent): void => {
    const a = active.current;
    if (!a) return;
    const deltaMin =
      Math.round(((e.clientY - a.pointerStartY) * 60) / hourPxRef.current / SNAP_MINUTES) * SNAP_MINUTES;
    const deltaMs = deltaMin * MS_PER_MIN;
    if (a.mode === 'move') {
      a.curStartMs = a.originStartMs + deltaMs;
      a.curEndMs = a.originEndMs + deltaMs;
    } else if (a.mode === 'resize-start') {
      a.curStartMs = Math.min(a.originStartMs + deltaMs, a.originEndMs - MIN_DURATION_MS);
    } else {
      a.curEndMs = Math.max(a.originEndMs + deltaMs, a.originStartMs + MIN_DURATION_MS);
    }
    if (deltaMin !== 0) a.moved = true;
    setPreview({ id: a.id, startMs: a.curStartMs, endMs: a.curEndMs });
  }, []);

  const end = useCallback((): void => {
    const a = active.current;
    active.current = null;
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', end);
    setPreview(null);
    if (!a) return;
    if (a.moved) commit(a.id, a.curStartMs, a.curEndMs);
    else a.onTap?.();
  }, [onMove, commit]);

  const begin = useCallback(
    (e: React.PointerEvent, event: CalendarEvent, mode: DragMode, onTap?: () => void): void => {
      if (!event.isOwner || event.isAllDay) return;
      e.preventDefault();
      e.stopPropagation();
      const startMs = new Date(event.startTime).getTime();
      const endMs = new Date(event.endTime).getTime();
      active.current = {
        id: event.id,
        mode,
        pointerStartY: e.clientY,
        originStartMs: startMs,
        originEndMs: endMs,
        curStartMs: startMs,
        curEndMs: endMs,
        moved: false,
        onTap,
      };
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', end);
    },
    [onMove, end],
  );

  return {
    begin,
    draggingId: preview?.id ?? null,
    /** Preview top/height (%) for the event mid-drag, or null when it isn't being dragged. */
    previewGeometry: (id: string): { top: number; height: number } | null =>
      preview && preview.id === id ? columnGeometry(preview.startMs, preview.endMs, day) : null,
  };
}
