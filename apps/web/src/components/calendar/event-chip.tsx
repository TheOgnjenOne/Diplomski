'use client';

import { cn } from '@aph/ui';
import { Repeat2 } from 'lucide-react';
import { useAiGlow } from '@/hooks/use-ai-glow';
import type { CalendarItem } from '@/lib/calendar/item';
import { chipTime } from '@/lib/calendar/format';
import { useT, useLocaleTag } from '@/lib/i18n';

interface EventChipProps {
  item: CalendarItem;
  onSelect: (item: CalendarItem) => void;
}

/** A compact event pill inside a day cell. Marigold = you own it; mint = you're a guest. */
export function EventChip({ item, onSelect }: EventChipProps) {
  const owned = item.event.isOwner;
  const aiGlow = useAiGlow('event', item.event.id);
  const recurring = Boolean(item.event.recurrenceRule || item.event.recurrenceParentId);
  const t = useT();
  const localeTag = useLocaleTag();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onSelect(item);
      }}
      title={item.event.title}
      className={cn(
        'flex w-full items-center gap-1.5 rounded-md border px-1.5 py-1 text-left text-xs transition-colors',
        owned
          ? 'border-signal/25 bg-signal/10 text-signal hover:bg-signal/20'
          : 'border-mint/25 bg-mint/10 text-mint hover:bg-mint/20',
        aiGlow && 'ai-glow',
      )}
    >
      <span className={cn('size-1.5 shrink-0 rounded-full', owned ? 'bg-signal' : 'bg-mint')} />
      <span className="shrink-0 font-mono text-[0.65rem] tabular-nums opacity-80">
        {chipTime(item.event, t('calendar.allDay'), localeTag)}
      </span>
      <span className="truncate text-foreground/90">{item.event.title}</span>
      {recurring && <Repeat2 className="ml-auto size-2.5 shrink-0 opacity-60" />}
    </button>
  );
}
