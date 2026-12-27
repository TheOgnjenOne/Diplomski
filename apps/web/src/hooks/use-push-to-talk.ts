'use client';

import { useEffect, useRef } from 'react';
import {
  isEditableTarget,
  matchesCombo,
  releasesCombo,
  usesSpaceKey,
} from '@/lib/voice/hotkey';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';
import type { VoiceStatus } from './use-gemini-live';

/**
 * How long to keep the session open after the key is released, waiting for the assistant to
 * answer. Without this the socket would close while the reply is still on its way.
 */
const REPLY_GRACE_MS = 15_000;
/** Once the assistant has stopped speaking, close almost immediately. */
const AFTER_REPLY_MS = 600;
/** Ignore a stab at the key — it's almost always a mis-press, and it opens a session for nothing. */
const MIN_HOLD_MS = 200;
/**
 * A keyup can go missing (the OS swallowed it, another window took the key), and a hold that
 * is believed to still be down leaves the mic uploading and blocks every later press, because
 * a press is ignored while one is already active. Give up on the hold after this long.
 */
const MAX_HOLD_MS = 60_000;

interface PushToTalkOptions {
  status: VoiceStatus;
  /** Mute/unmute the upload without closing the session. */
  setMicMuted: (muted: boolean) => void;
  /** Close the session now. */
  stop: () => void;
}

/**
 * Hold-a-key-to-talk. Unlike the wake word this can't be set off by a conversation happening
 * next to the user: nothing is uploaded unless the key is down.
 *
 * Press → open a session (or unmute an open one) and stream.
 * Release → stop streaming immediately, but keep the session alive until the reply lands.
 */
export function usePushToTalk({ status, setMicMuted, stop }: PushToTalkOptions): void {
  const activation = usePreferencesStore((s) => s.voiceActivation);
  const hotkey = usePreferencesStore((s) => s.pushToTalkKey);
  const requestStart = useVoiceStore((s) => s.requestStart);
  const setPushToTalkHeld = useVoiceStore((s) => s.setPushToTalkHeld);

  const heldRef = useRef(false);
  const pressedAtRef = useRef(0);
  const awaitingReplyRef = useRef(false);
  const graceTimerRef = useRef<number | undefined>(undefined);
  const maxHoldTimerRef = useRef<number | undefined>(undefined);
  const statusRef = useRef<VoiceStatus>(status);
  statusRef.current = status;

  const clearGrace = (): void => {
    if (graceTimerRef.current !== undefined) {
      window.clearTimeout(graceTimerRef.current);
      graceTimerRef.current = undefined;
    }
  };

  useEffect(() => {
    if (activation !== 'push-to-talk' || !hotkey) return;

    const bareSpace = hotkey === 'Space';

    const clearMaxHold = (): void => {
      if (maxHoldTimerRef.current !== undefined) {
        window.clearTimeout(maxHoldTimerRef.current);
        maxHoldTimerRef.current = undefined;
      }
    };

    /**
     * End the turn: stop uploading, then wait for the answer. Used by the key coming back up
     * and by everything that means the hold is over without a keyup — losing window focus, the
     * tab going away, or a keyup that never arrived.
     */
    const release = (): void => {
      if (!heldRef.current) return;
      heldRef.current = false;
      clearMaxHold();
      setPushToTalkHeld(false);
      setMicMuted(true);

      // Too quick to be speech — treat it as a mis-press and don't leave a session hanging.
      if (Date.now() - pressedAtRef.current < MIN_HOLD_MS) {
        if (statusRef.current !== 'idle') stop();
        return;
      }

      awaitingReplyRef.current = true;
      clearGrace();
      graceTimerRef.current = window.setTimeout(() => {
        awaitingReplyRef.current = false;
        if (!heldRef.current) stop();
      }, REPLY_GRACE_MS);
    };

    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.repeat || heldRef.current) return;
      if (isEditableTarget(event.target)) return;
      if (!matchesCombo(event, hotkey)) return;
      // A bare Space is allowed as a hold key, so make sure the hold isn't also pressing
      // whatever the user last clicked. With a modifier there is nothing to collide with.
      if (bareSpace && usesSpaceKey(event.target)) return;

      event.preventDefault();
      heldRef.current = true;
      pressedAtRef.current = Date.now();
      awaitingReplyRef.current = false;
      clearGrace();
      clearMaxHold();
      maxHoldTimerRef.current = window.setTimeout(release, MAX_HOLD_MS);
      setPushToTalkHeld(true);

      // Unmute first. The session may still be connecting, and audio spoken before the socket
      // opens is buffered and sent on connect — so the mic must not be muted at that point,
      // or the first sentence is lost and it looks like nothing was heard at all.
      setMicMuted(false);
      if (statusRef.current === 'idle' || statusRef.current === 'error') {
        requestStart(false); // No greeting: the user is already talking.
      }
    };

    const onKeyUp = (event: KeyboardEvent): void => {
      if (!heldRef.current || !releasesCombo(event, hotkey)) return;
      release();
    };

    /**
     * Focus can leave mid-hold for reasons that are not the user's doing — most notably
     * Chrome's own microphone prompt on the very first press, which steals focus the instant
     * the session starts. This used to hang up the session outright, so the first-ever press
     * always failed. Treat it as a normal release instead: the reply still arrives, and the
     * grace timer closes the session on its own.
     */
    const onInterrupted = (): void => release();
    const onVisibilityChange = (): void => {
      if (document.visibilityState === 'hidden') release();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onInterrupted);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onInterrupted);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      clearGrace();
      clearMaxHold();
      heldRef.current = false;
      setPushToTalkHeld(false);
    };
  }, [activation, hotkey, requestStart, setMicMuted, stop, setPushToTalkHeld]);

  // A session opened by the hotkey starts muted if the key was already let go before it
  // connected — otherwise it would keep streaming the room after release.
  useEffect(() => {
    if (activation !== 'push-to-talk') return;
    if (status !== 'listening' && status !== 'speaking') return;
    if (!heldRef.current) setMicMuted(true);
  }, [activation, status, setMicMuted]);

  // Close as soon as the assistant has finished answering the released turn.
  const prevStatusRef = useRef<VoiceStatus>(status);
  useEffect(() => {
    if (activation !== 'push-to-talk') return;
    const wasSpeaking = prevStatusRef.current === 'speaking';
    prevStatusRef.current = status;
    if (!awaitingReplyRef.current || heldRef.current) return;
    if (!wasSpeaking || status === 'speaking') return;

    awaitingReplyRef.current = false;
    clearGrace();
    const timer = window.setTimeout(() => {
      if (!heldRef.current) stop();
    }, AFTER_REPLY_MS);
    return () => window.clearTimeout(timer);
  }, [activation, status, stop]);
}
