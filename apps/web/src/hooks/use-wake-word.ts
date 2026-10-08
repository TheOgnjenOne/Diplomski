'use client';

import { useEffect, useState } from 'react';
import { matchesAnyWakeWord } from '@/lib/voice/wake-word';
import { useLocaleStore } from '@/stores/locale.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';

/** Minimal shape of the Web Speech Recognition API (absent from the DOM lib typings). */
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal?: boolean }>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: (event: SpeechRecognitionEventLike) => void;
  onerror: (event: SpeechRecognitionErrorEventLike) => void;
  onend: () => void;
  onstart: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

/** Errors that mean listening truly can't continue — everything else (esp. "no-speech", which
 *  fires constantly during silent gaps in continuous mode) is transient and should just restart. */
const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed']);

/** Consecutive "network" errors (recognition audio couldn't reach Google's servers) before we
 *  tell the user instead of retrying silently forever. */
const NETWORK_ISSUE_THRESHOLD = 2;
const NETWORK_RETRY_BASE_MS = 2000;
const NETWORK_RETRY_MAX_MS = 15000;
/** The mic was busy (another tab/app). Worth retrying — it usually frees up. */
const AUDIO_CAPTURE_RETRY_MS = 5000;
/** Normal restart gap after Chrome ends a continuous session on its own. */
const RESTART_DELAY_MS = 300;
/** Grace period before claiming the mic, so a previous recogniser can finish releasing it. */
const HANDOVER_DELAY_MS = 250;

/** Chrome silently ends continuous recognition after long silence, and `onend` is not always
 *  delivered. Poll and re-arm so the listener can never end up permanently deaf. */
const WATCHDOG_INTERVAL_MS = 4000;

/**
 * A long-lived Chrome recogniser eventually stops delivering results while still reporting
 * itself as running — the session looks armed and hears nothing, which is exactly what "the
 * wake word randomly dies" looks like. Recycle it after this much silence. Only ever done when
 * no result has arrived in the whole window, so a recycle can't cut off someone mid-sentence.
 */
const RENEW_AFTER_SILENCE_MS = 55_000;

/** Speech recognition returns more alternatives than the top one; a wake word may be in any. */
const MAX_ALTERNATIVES = 3;

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

/** BCP-47 tag per app locale — an en-US recogniser mangles speech from a Serbian speaker. */
const RECOGNITION_LANG: Record<string, string> = { en: 'en-US', sr: 'sr-RS' };
const FALLBACK_LANG = RECOGNITION_LANG.en;

/**
 * Only the newest listener may hold the microphone. Each effect run takes the next ticket;
 * a torn-down run's async callbacks check their ticket and do nothing. Without this, an
 * aborted recogniser's `onend` (which fires after the replacement has already started) would
 * restart it, leaving two recognisers fighting over the mic so neither ever heard anything.
 */
let listenerGeneration = 0;

const debug = (...args: unknown[]): void => {
  if (process.env.NODE_ENV !== 'production') console.info('[wake-word]', ...args);
};

/** Whether the microphone may be used: null while we're still finding out. */
type MicReadiness = boolean | null;

/**
 * Background wake-word listener using the Web Speech Recognition API (Chrome only).
 * Runs continuously while `wakeWordEnabled` is true and the voice session is idle.
 * On a keyword match → calls `requestStart()` to start the Gemini Live session.
 *
 * Note: Chrome sends audio to Google's speech servers. Firefox has no support.
 */
export function useWakeWord(): void {
  const wakeWordEnabled = usePreferencesStore((s) => s.voiceActivation === 'wake-word');
  const wakeWord = usePreferencesStore((s) => s.wakeWord);
  const aiName = usePreferencesStore((s) => s.aiName);
  const locale = useLocaleStore((s) => s.locale);
  const voiceStatus = useVoiceStore((s) => s.status);
  const requestStart = useVoiceStore((s) => s.requestStart);
  const setWakeWordIssue = useVoiceStore((s) => s.setWakeWordIssue);
  const setWakeWordListening = useVoiceStore((s) => s.setWakeWordListening);

  /**
   * Recognition is only started once the microphone is known to be usable. Chrome refuses to
   * run recognition on a page that has never been granted the mic — waiting for the grant here
   * is what removes the old "press the voice button once, then the wake word works" dance,
   * and it avoids racing two permission prompts against each other.
   */
  const [micReady, setMicReady] = useState<MicReadiness>(null);
  /**
   * Chrome rejects some locales outright with `language-not-supported`. That error was not
   * handled before: the listener restarted forever, the badge said "listening", and no wake
   * word could ever land. Fall back to English rather than dying silently.
   */
  const [langFallback, setLangFallback] = useState(false);
  useEffect(() => setLangFallback(false), [locale]);

  useEffect(() => {
    if (!wakeWordEnabled) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicReady(false);
      return;
    }
    let cancelled = false;

    /** Ask for the mic just to obtain the grant; recognition opens its own capture after. */
    const requestGrant = (): void => {
      navigator.mediaDevices
        .getUserMedia({ audio: true })
        .then((stream) => {
          stream.getTracks().forEach((track) => track.stop());
          if (cancelled) return;
          debug('microphone granted');
          setWakeWordIssue(null);
          setMicReady(true);
        })
        .catch(() => {
          if (cancelled) return;
          debug('microphone denied');
          setWakeWordIssue('mic-blocked');
          setMicReady(false);
        });
    };

    let permission: PermissionStatus | null = null;
    /** React to the user answering the prompt or flipping the site setting later on. */
    const onPermissionChange = (): void => {
      if (cancelled || !permission) return;
      const granted = permission.state === 'granted';
      debug('permission changed ->', permission.state);
      setWakeWordIssue(granted ? null : 'mic-blocked');
      setMicReady(granted);
    };

    const query = navigator.permissions?.query;
    if (!query) {
      requestGrant(); // Firefox/Safari don't expose the microphone permission — just ask.
    } else {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((result) => {
          if (cancelled) return;
          permission = result;
          result.addEventListener('change', onPermissionChange);
          if (result.state === 'granted') {
            setMicReady(true);
          } else if (result.state === 'denied') {
            setWakeWordIssue('mic-blocked');
            setMicReady(false);
          } else {
            requestGrant(); // 'prompt' — ask now instead of waiting for a voice session.
          }
        })
        .catch(requestGrant);
    }

    return () => {
      cancelled = true;
      permission?.removeEventListener('change', onPermissionChange);
    };
  }, [wakeWordEnabled, setWakeWordIssue]);

  useEffect(() => {
    if (!wakeWordEnabled || voiceStatus !== 'idle' || !micReady) return;

    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionAPI =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) {
      // Firefox and Safari have no speech recognition. Say so — an enabled toggle that does
      // nothing, with no explanation, is the worst of both worlds.
      setWakeWordIssue('unsupported');
      return;
    }

    const generation = ++listenerGeneration;
    /** This run still owns the microphone (not torn down, not superseded). */
    const owns = (): boolean => generation === listenerGeneration;

    const lang = langFallback
      ? FALLBACK_LANG
      : RECOGNITION_LANG[locale] ?? FALLBACK_LANG;

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang;
    recognition.maxAlternatives = MAX_ALTERNATIVES;

    // The assistant's own name always wakes it, on top of whatever phrase is configured —
    // people say "Nova?", not the full "hey nova" they typed into settings once.
    const keywords = Array.from(
      new Set([wakeWord, aiName].map((k) => k.trim()).filter(Boolean)),
    );
    debug('arming', { generation, lang, keywords });

    let networkErrorStreak = 0;
    let lastErrorWasNetwork = false;
    let running = false;
    let triggered = false;
    let lastActivityAt = Date.now();
    let restartTimer: ReturnType<typeof setTimeout> | undefined;

    const startRecognition = (): void => {
      if (!owns() || triggered || running) return;
      try {
        recognition.start();
        running = true;
        lastActivityAt = Date.now();
      } catch {
        // Chrome throws if the previous capture hasn't fully released yet. `running` stays
        // false, so the watchdog tries again shortly.
      }
    };

    const scheduleRestart = (delay: number): void => {
      if (restartTimer) clearTimeout(restartTimer);
      restartTimer = setTimeout(startRecognition, delay);
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      if (!owns() || triggered) return;
      lastActivityAt = Date.now();
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const alternatives = event.results[i];
        for (let a = 0; a < alternatives.length; a++) {
          const transcript = String(alternatives[a].transcript);
          if (!matchesAnyWakeWord(transcript, keywords)) {
            // The single most useful thing when someone says "it doesn't hear me": what the
            // recogniser actually returned. Final results only, or the log is unreadable.
            if (alternatives.isFinal && a === 0) debug('heard (no match):', transcript.trim());
            continue;
          }
          debug('wake word heard:', transcript.trim());
          triggered = true;
          // abort(), not stop(): stop() flushes a final result and holds the mic for a beat,
          // delaying the Gemini session that is about to grab it.
          try {
            recognition.abort();
          } catch {
            /* ignore */
          }
          running = false;
          setWakeWordListening(false);
          requestStart(true);
          return;
        }
      }
    };

    recognition.onstart = () => {
      if (!owns()) return;
      running = true;
      lastActivityAt = Date.now();
      networkErrorStreak = 0;
      lastErrorWasNetwork = false;
      setWakeWordIssue(null);
      setWakeWordListening(true);
    };

    recognition.onerror = (event: SpeechRecognitionErrorEventLike) => {
      if (!owns() || triggered) return;
      // "no-speech" fires routinely on every silent gap during continuous listening, and
      // "aborted" is our own teardown — neither is a problem. onend follows either way.
      if (FATAL_ERRORS.has(event.error)) {
        debug('fatal error, standing down:', event.error);
        triggered = true; // Nothing more to do until the permission changes.
        try {
          recognition.abort();
        } catch {
          /* ignore */
        }
        // Say why it stopped. Silently dying here is what made the feature look broken: the
        // toggle stayed on, nothing listened, and nothing on screen explained it.
        setWakeWordListening(false);
        setWakeWordIssue('mic-blocked');
        return;
      }
      if (event.error === 'language-not-supported' || event.error === 'bad-grammar') {
        // Chrome won't recognise this locale. English always works, so retry there instead of
        // looping on an error the user can do nothing about.
        debug('language rejected:', lang);
        triggered = true;
        try {
          recognition.abort();
        } catch {
          /* ignore */
        }
        setWakeWordListening(false);
        if (lang !== FALLBACK_LANG) setLangFallback(true);
        else setWakeWordIssue('unsupported');
        return;
      }
      if (event.error === 'audio-capture') {
        // Mic taken by another tab or app — keep retrying, it usually comes back.
        setWakeWordIssue('mic-busy');
        scheduleRestart(AUDIO_CAPTURE_RETRY_MS);
        return;
      }
      lastErrorWasNetwork = event.error === 'network';
      if (lastErrorWasNetwork) {
        networkErrorStreak += 1;
        if (networkErrorStreak >= NETWORK_ISSUE_THRESHOLD) {
          setWakeWordIssue('network');
        }
      } else {
        networkErrorStreak = 0;
      }
    };

    recognition.onend = () => {
      running = false;
      // Deliberately NOT clearing `wakeWordListening` here. Chrome ends a continuous session
      // every few seconds (and on every silent gap) and we restart within 300 ms; reporting
      // "not listening" across that gap made the on-screen badge strobe. The flag means
      // "armed", and it is cleared only when listening genuinely stops: teardown, a fatal
      // error, or a wake-word hit.
      if (!owns() || triggered) return;
      // Back off on a weak connection instead of hammering it with instant restarts.
      const delay = lastErrorWasNetwork
        ? Math.min(NETWORK_RETRY_BASE_MS * networkErrorStreak, NETWORK_RETRY_MAX_MS)
        : RESTART_DELAY_MS;
      scheduleRestart(delay);
    };

    // A previous recogniser may still be releasing the microphone (React remounts effects in
    // development, and settings changes rebuild this one). Give it a beat before claiming it.
    scheduleRestart(HANDOVER_DELAY_MS);

    // Safety net, twice over: re-arm when `onend` never arrived (tab was backgrounded, Chrome
    // dropped the session), and recycle a session that has gone quietly deaf.
    const watchdog = setInterval(() => {
      if (!owns() || triggered) return;
      if (!running) {
        startRecognition();
        return;
      }
      if (Date.now() - lastActivityAt < RENEW_AFTER_SILENCE_MS) return;
      debug('no results for a while — recycling the recogniser');
      lastActivityAt = Date.now();
      try {
        recognition.abort(); // `onend` schedules the restart.
      } catch {
        /* ignore */
      }
    }, WATCHDOG_INTERVAL_MS);

    return () => {
      // Retiring the ticket first is what makes the async callbacks above no-ops.
      if (owns()) listenerGeneration++;
      clearInterval(watchdog);
      if (restartTimer) clearTimeout(restartTimer);
      try {
        recognition.abort();
      } catch {
        /* ignore */
      }
      running = false;
      setWakeWordListening(false);
      setWakeWordIssue(null);
      debug('disarmed', { generation });
    };
  }, [
    wakeWordEnabled,
    wakeWord,
    aiName,
    locale,
    langFallback,
    voiceStatus,
    micReady,
    requestStart,
    setWakeWordIssue,
    setWakeWordListening,
  ]);
}
