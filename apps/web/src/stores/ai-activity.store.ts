import type { AgentEntityKind } from '@aph/types';
import { create } from 'zustand';

/** How long a card stays spotlighted after the AI touches it. */
export const AI_GLOW_MS = 12_000;

interface AiActivityState {
  /** `${kind}:${id}` → when the AI last touched it (ms epoch). Entries expire on their own. */
  touched: Record<string, number>;
  mark: (kind: AgentEntityKind, id: string) => void;
}

export const aiTouchKey = (kind: AgentEntityKind, id: string): string => `${kind}:${id}`;

/**
 * Tracks which entities the AI just created or updated so their cards can glow — the user
 * sees exactly what the assistant changed. Each mark auto-expires after AI_GLOW_MS.
 */
export const useAiActivityStore = create<AiActivityState>((set) => ({
  touched: {},
  mark: (kind, id) => {
    const key = aiTouchKey(kind, id);
    set((s) => ({ touched: { ...s.touched, [key]: Date.now() } }));
    window.setTimeout(() => {
      set((s) => {
        const at = s.touched[key];
        // A newer mark on the same entity restarts the clock — let its own timeout clean up.
        if (at === undefined || Date.now() - at < AI_GLOW_MS - 100) return s;
        const next = { ...s.touched };
        delete next[key];
        return { touched: next };
      });
    }, AI_GLOW_MS);
  },
}));
