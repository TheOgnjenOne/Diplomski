'use client';
import { activeLocaleTag } from '@/lib/i18n';

import type { CalendarEvent } from '@aph/types';
import { cn } from '@aph/ui';
import { UserRound } from 'lucide-react';
import type { CalendarItem } from '@/lib/calendar/item';
import { type EventTemporalState, eventTemporalState } from '@/lib/calendar/status';
import type { DragMode } from '@/hooks/use-event-drag';

/**
 * Block + time-label styling per temporal state: active = amber "in progress", past = faded grey.
 *
 * Past events deliberately do NOT use the success green: mint/green already means "someone else
 * invited me" on this grid, and having green mean two unrelated things made the colours unreadable.
 * Ownership stays legible in every state through the person icon in the block body.
 */
const BLOCK_STYLE: Record<EventTemporalState, { owned: string; guest: string; label: string }> = {
  upcoming: {
    owned: 'border-signal/30 bg-signal/15 hover:bg-signal/25',
    guest: 'border-mint/30 bg-mint/15 hover:bg-mint/25',
    label: 'text-signal',
  },
  active: {
    owned: 'border-amber/60 bg-amber/25 ring-1 ring-amber/40 hover:bg-amber/30',
    guest: 'border-amber/60 bg-amber/25 ring-1 ring-amber/40 hover:bg-amber/30',
    label: 'text-amber',
  },
  past: {
    owned: 'border-border bg-muted/10 opacity-60 hover:bg-muted/15',
    guest: 'border-border bg-muted/10 opacity-60 hover:bg-muted/15',
    label: 'text-muted',
  },
};

interface TimeGridEventBlockProps {
  item: CalendarItem;
  top: number;
  height: number;
  left: number;
  width: number;
  zIndex: number;
  now: Date;
  aiTouched: boolean;
  dragging: boolean;
  onSelect: (item: CalendarItem) => void;
  /** Present only for owned, timed events — enables move + resize; absent renders a static block. */
  onBegin?: (e: React.PointerEvent, event: CalendarEvent, mode: DragMode, onTap?: () => void) => void;
}

/** One positioned event block: draggable/resizable when owned, a plain select target for guests. */
export function TimeGridEventBlock({
  item,
  top,
  height,
  left,
  width,
  zIndex,
  now,
  aiTouched,
  dragging,
  onSelect,
  onBegin,
}: TimeGridEventBlockProps) {
  const owned = item.event.isOwner;
  const state = eventTemporalState(item.event.startTime, item.event.endTime, now);
  const style = BLOCK_STYLE[state];
  const startLabel = new Date(item.event.startTime).toLocaleTimeString(activeLocaleTag(), {
    hour: '2-digit',
    minute: '2-digit',
  });

  const position = {
    top: `${top}%`,
    height: `${height}%`,
    left: `${left}%`,
    width: `calc(${width}% - 3px)`,
    zIndex: dragging ? 30 : zIndex,
  };
  const shell = cn(
    'absolute overflow-hidden rounded-lg border px-1.5 py-1 text-left text-xs leading-tight backdrop-blur-sm transition-colors',
    owned ? style.owned : style.guest,
    zIndex > 1 && 'shadow-lg',
    aiTouched && 'ai-glow',
    dragging && 'shadow-xl ring-1 ring-signal/50',
  );

  const body = (
    <>
      <span className={cn('flex items-center gap-1 truncate font-mono text-[0.65rem]', style.label)}>
        {/* Guest events are marked, not just tinted — the tint alone disappears once an event is
            active or past, since those states share one colour for owner and guest alike. */}
        {!owned && <UserRound className="size-2.5 shrink-0" aria-hidden />}
        {startLabel}
      </span>
      <span
        className={cn(
          'block truncate font-medium text-foreground/90',
          state === 'past' && 'line-through decoration-foreground/20',
        )}
      >
        {item.event.title}
      </span>
    </>
  );

  if (!onBegin) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(item);
        }}
        title={item.event.title}
        style={position}
        className={shell}
      >
        {body}
      </button>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      title={item.event.title}
      style={position}
      onPointerDown={(e) => onBegin(e, item.event, 'move', () => onSelect(item))}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(item);
        }
      }}
      className={cn(shell, 'touch-none select-none', dragging ? 'cursor-grabbing' : 'cursor-grab')}
    >
      <span
        onPointerDown={(e) => onBegin(e, item.event, 'resize-start')}
        className="absolute inset-x-0 top-0 h-1.5 cursor-ns-resize"
        aria-hidden
      />
      {body}
      <span
        onPointerDown={(e) => onBegin(e, item.event, 'resize-end')}
        className="absolute inset-x-0 bottom-0 h-1.5 cursor-ns-resize"
        aria-hidden
      />
    </div>
  );
}
