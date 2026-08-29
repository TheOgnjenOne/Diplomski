'use client';

import { AnimatePresence } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useActionInvalidator } from '@/hooks/use-action-invalidator';
import { useUiActionHandler } from '@/hooks/use-ui-action-handler';
import { useRefreshChatSessions } from '@/hooks/use-chat';
import { useGeminiLive } from '@/hooks/use-gemini-live';
import { useWakeWord } from '@/hooks/use-wake-word';
import { useVoiceStore } from '@/stores/voice.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { VoiceBackground, VoiceWidget } from './voice-widget';

export function VoiceController() {
  const invalidate = useActionInvalidator();
  const handleUiAction = useUiActionHandler();
  const refreshSessions = useRefreshChatSessions();
  const startSignal = useVoiceStore((s) => s.startSignal);
  const greetNext = useVoiceStore((s) => s.greetNext);
  const setStatus = useVoiceStore((s) => s.setStatus);
  const noteSaved = useVoiceStore((s) => s.noteSaved);
  const pendingStop = useVoiceStore((s) => s.pendingStop);
  const clearPendingStop = useVoiceStore((s) => s.clearPendingStop);
  const voiceBgMode = usePreferencesStore((s) => s.voiceBgMode);

  const voice = useGeminiLive({
    onAction: (action) => { invalidate(action); handleUiAction(action); },
    onTranscriptSaved: (sessionId) => {
      refreshSessions();
      noteSaved(sessionId);
    },
  });
  const { status, start, stop } = voice;

  useWakeWord();

  const lastHandledSignalRef = useRef(0);
  const greetNextRef = useRef(false);
  greetNextRef.current = greetNext;
  useEffect(() => {
    if (startSignal > lastHandledSignalRef.current) {
      lastHandledSignalRef.current = startSignal;
      void start(greetNextRef.current);
    }
  }, [startSignal, start]);

  // Farewell-then-close. The flag is cleared INSIDE the timer, not before it: clearing it up
  // front flipped `pendingStop` false, re-ran this effect, and the cleanup cancelled the timer
  // so stop() never fired and the session hung open (BUG-02). Let the AI speak, then close.
  useEffect(() => {
    if (!pendingStop) return;
    const timer = window.setTimeout(() => {
      stop();
      clearPendingStop();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [pendingStop, clearPendingStop, stop]);

  useEffect(() => {
    setStatus(status);
  }, [status, setStatus]);

  const active = status !== 'idle';

  return (
    <>
      {/* Full-page background wave mode */}
      <AnimatePresence>
        {active && voiceBgMode === 'full' && (
          <VoiceBackground key="voice-bg" status={status} />
        )}
      </AnimatePresence>

      {/* Floating voice panel */}
      <AnimatePresence>
        {active && (
          <VoiceWidget
            key="voice-widget"
            status={status}
            errorMessage={voice.errorMessage}
            lines={voice.lines}
            liveUser={voice.liveUser}
            liveModel={voice.liveModel}
            actions={voice.actions}
            activeTool={voice.activeTool}
            onClose={voice.stop}
          />
        )}
      </AnimatePresence>
    </>
  );
}
