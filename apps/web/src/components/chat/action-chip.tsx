'use client';

import type { AgentAction } from '@aph/types';
import { cn } from '@aph/ui';
import { Check, TriangleAlert } from 'lucide-react';
import { actionLabel } from '@/lib/chat/action-labels';
import { useLocale } from '@/lib/i18n';

/** Renders one executed agent action (spec §6.3 "display of executed actions"). */
export function ActionChip({ action }: { action: AgentAction }) {
  const label = actionLabel(action, useLocale());
  return (
    <span
      title={label === action.summary ? undefined : action.summary}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 font-mono text-[0.7rem]',
        action.ok
          ? 'border-success/30 bg-success/10 text-success'
          : 'border-danger/30 bg-danger/10 text-danger',
      )}
    >
      {action.ok ? <Check className="size-3 shrink-0" /> : <TriangleAlert className="size-3 shrink-0" />}
      {label}
    </span>
  );
}
