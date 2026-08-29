'use client';

import type { AgentUiAction } from '@aph/types';
import { useEffect, useRef } from 'react';
import { useUiIntentStore } from '@/stores/ui-intent.store';

/**
 * Subscribe to a specific UI intent type. `handler` fires once per matching dispatch, in dispatch
 * order — including for intents dispatched just before this consumer mounted (still within the
 * store's TTL), so a page that mounts because of a navigate intent still catches the follow-up
 * intents that came with it.
 *
 * The store keeps a QUEUE, so a burst of same-type dispatches (e.g. the AI filling five form
 * fields) are ALL delivered — not just the last one, as the old single-slot store did.
 *
 * `handler` may be an inline closure; it's read through a ref so it always sees fresh state and
 * callers don't need to memoize it.
 */
export function useUiIntent<T extends AgentUiAction['type']>(
  type: T,
  handler: (intent: Extract<AgentUiAction, { type: T }>) => void,
): void {
  const queue = useUiIntentStore((s) => s.queue);
  const consume = useUiIntentStore((s) => s.consume);
  const handledRef = useRef<Set<number>>(new Set());
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    const matches = queue.filter((q) => q.action.type === type && !handledRef.current.has(q.seq));
    for (const entry of matches) {
      handledRef.current.add(entry.seq);
      handlerRef.current(entry.action as Extract<AgentUiAction, { type: T }>);
      consume(entry.seq);
    }
    // Keep the handled-set bounded: forget ids that are no longer anywhere in the queue.
    const live = new Set(queue.map((q) => q.seq));
    for (const seq of handledRef.current) {
      if (!live.has(seq)) handledRef.current.delete(seq);
    }
  }, [queue, type, consume]);
}
