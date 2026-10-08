'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useActionInvalidator } from '@/hooks/use-action-invalidator';
import { useUiActionHandler } from '@/hooks/use-ui-action-handler';
import { useRefreshChatSessions } from '@/hooks/use-chat';
import { useGeminiLive } from '@/hooks/use-gemini-live';
import { usePushToTalk } from '@/hooks/use-push-to-talk';
import { useWakeWord } from '@/hooks/use-wake-word';
import { useAuthStore } from '@/stores/auth.store';
import { useVoiceStore } from '@/stores/voice.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { VoiceBackground, VoiceWidget } from './voice-widget';
import { WakeWordIndicator } from './wake-word-indicator';

/** Remembers which login already got its greeting, so a page navigation doesn't re-trigger it. */
const LOGIN_GREETED_KEY = 'aph-voice-login-greeted';
/** Let the dashboard paint (and the briefing claim the screen) before opening a session. */
const LOGIN_START_DELAY_MS = 1200;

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
  const requestStart = useVoiceStore((s) => s.requestStart);
  const voiceBgMode = usePreferencesStore((s) => s.voiceBgMode);
  const voiceOnLogin = usePreferencesStore((s) => s.voiceOnLogin);
  const activation = usePreferencesStore((s) => s.voiceActivation);
  const token = useAuthStore((s) => s.token);

  const voice = useGeminiLive({
    onAction: (action) => { invalidate(action); handleUiAction(action); },
    onTranscriptSaved: (sessionId) => {
      refreshSessions();
      noteSaved(sessionId);
    },
  });
  const { status, start, stop, setMicMuted } = voice;

  useWakeWord();
  usePushToTalk({ status, setMicMuted, stop });

  const lastHandledSignalRef = useRef(0);
  const greetNextRef = useRef(false);
  greetNextRef.current = greetNext;
  useEffect(() => {
    if (startSignal > lastHandledSignalRef.current) {
      lastHandledSignalRef.current = startSignal;
      void start(greetNextRef.current);
    }
  }, [startSignal, start]);

  // Greet on sign-in. Keyed by the token itself: one greeting per login, so moving between
  // dashboard pages (or reloading) doesn't reopen the session, but logging back in does.
  useEffect(() => {
    if (!voiceOnLogin || !token) return;
    let greeted: string | null = null;
    try {
      greeted = sessionStorage.getItem(LOGIN_GREETED_KEY);
    } catch {
      return; // Storage blocked — skip rather than greet on every navigation.
    }
    if (greeted === token) return;

    const timer = window.setTimeout(() => {
      const { status: current, briefingActive } = useVoiceStore.getState();
      // The morning briefing starts its own session on dismiss when configured to.
      if (briefingActive || current !== 'idle') return;
      try {
        sessionStorage.setItem(LOGIN_GREETED_KEY, token);
      } catch {
        return;
      }
      requestStart(true);
    }, LOGIN_START_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [voiceOnLogin, token, requestStart]);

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

      {/* Hands-free state, only while no session is open — it owns the same corner. */}
      {!active && activation !== 'off' && <WakeWordIndicator />}

    </>
  );
}
