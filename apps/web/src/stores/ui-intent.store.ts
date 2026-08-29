'use client';

import type { AgentUiAction } from '@aph/types';
import { create } from 'zustand';

/**
 * How long a dispatched-but-unconsumed intent stays live. Long enough that a page navigated to
 * by an earlier intent can mount and still pick up the follow-up intents; short enough that a
 * stale intent never fires minutes later. Consumers use the same window on mount.
 */
export const INTENT_TTL_MS = 5000;

export interface QueuedIntent {
  /** Monotonic id — consumers track which entries they've handled and consume by this id. */
  seq: number;
  action: AgentUiAction;
  /** Epoch ms of dispatch — used to prune intents no live consumer claimed within the TTL. */
  at: number;
}

interface UiIntentState {
  /**
   * FIFO of pending intents. The AI often dispatches several intents in a burst (e.g. open the
   * form then fill five fields). The previous single-slot design kept only the most recent one,
   * so every field but the last was silently dropped — the root cause of most form-fill bugs.
   * A queue delivers all of them, in order.
   */
  queue: QueuedIntent[];
  seq: number;
  dispatch: (action: AgentUiAction) => void;
  /** Removes the handled intent by seq, and prunes anything past the TTL so the queue can't grow. */
  consume: (seq: number) => void;
}

export const useUiIntentStore = create<UiIntentState>((set) => ({
  queue: [],
  seq: 0,
  dispatch: (action) =>
    set((s) => {
      const now = Date.now();
      const nextSeq = s.seq + 1;
      const fresh = s.queue.filter((q) => now - q.at <= INTENT_TTL_MS);
      return { queue: [...fresh, { seq: nextSeq, action, at: now }], seq: nextSeq };
    }),
  consume: (seq) =>
    set((s) => {
      const now = Date.now();
      return { queue: s.queue.filter((q) => q.seq !== seq && now - q.at <= INTENT_TTL_MS) };
    }),
}));
