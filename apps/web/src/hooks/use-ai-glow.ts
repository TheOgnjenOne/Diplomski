'use client';

import type { AgentEntityKind } from '@aph/types';
import { aiTouchKey, useAiActivityStore } from '@/stores/ai-activity.store';

/** True while the AI recently created/updated this entity — drives the marigold spotlight. */
export function useAiGlow(kind: AgentEntityKind, id: string): boolean {
  return useAiActivityStore((s) => s.touched[aiTouchKey(kind, id)] !== undefined);
}
