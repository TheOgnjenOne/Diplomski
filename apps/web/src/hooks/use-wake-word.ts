'use client';

import { useEffect, useRef } from 'react';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';

/** Minimal shape of the Web Speech Recognition API (absent from the DOM lib typings). */
interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;
  onresult: (event: SpeechRecognitionEventLike) => void;
  onerror: () => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

/**
 * Background wake-word listener using the Web Speech Recognition API (Chrome only).
 * Runs continuously while `wakeWordEnabled` is true and the voice session is idle.
 * On a keyword match → calls `requestStart()` to start the Gemini Live session.
 *
 * Note: Chrome sends audio to Google's speech servers. Firefox has no support.
 */
export function useWakeWord(): void {
  const wakeWordEnabled = usePreferencesStore((s) => s.wakeWordEnabled);
  const wakeWord = usePreferencesStore((s) => s.wakeWord);
  const voiceStatus = useVoiceStore((s) => s.status);
  const requestStart = useVoiceStore((s) => s.requestStart);
  const shouldRestartRef = useRef(false);

  useEffect(() => {
    if (!wakeWordEnabled || voiceStatus !== 'idle') return;

    const speechWindow = window as typeof window & {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const SpeechRecognitionAPI = speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
    if (!SpeechRecognitionAPI) return; // Not supported (Firefox, Safari)

    const recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-US';
    recognition.maxAlternatives = 1;
    shouldRestartRef.current = true;

    const keyword = wakeWord.toLowerCase().trim();

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = String(event.results[i][0].transcript).toLowerCase();
        if (transcript.includes(keyword)) {
          shouldRestartRef.current = false;
          try { recognition.stop(); } catch { /* ignore */ }
          requestStart(true);
          break;
        }
      }
    };

    recognition.onerror = () => {
      shouldRestartRef.current = false;
      try { recognition.stop(); } catch { /* ignore */ }
    };

    recognition.onend = () => {
      if (shouldRestartRef.current) {
        try { recognition.start(); } catch { /* ignore */ }
      }
    };

    try {
      recognition.start();
    } catch { /* ignore */ }

    return () => {
      shouldRestartRef.current = false;
      try { recognition.stop(); } catch { /* ignore */ }
    };
  }, [wakeWordEnabled, wakeWord, voiceStatus, requestStart]);
}
