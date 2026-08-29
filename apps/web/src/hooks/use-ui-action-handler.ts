'use client';

import type { AgentAction } from '@aph/types';
import { useCallback } from 'react';
import { useUiIntentStore } from '@/stores/ui-intent.store';

/**
 * Returns a callback that, when called with an agent action, dispatches any embedded
 * UI intent to the intent store. Wire alongside useActionInvalidator in AssistantDock,
 * ChatPage, and VoiceController.
 */
export function useUiActionHandler(): (action: AgentAction) => void {
  const dispatch = useUiIntentStore((s) => s.dispatch);
  return useCallback(
    (action: AgentAction) => {
      if (action.ok && action.uiAction) dispatch(action.uiAction);
    },
    [dispatch],
  );
}
