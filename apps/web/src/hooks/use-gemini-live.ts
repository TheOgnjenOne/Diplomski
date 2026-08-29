'use client';

import {
  GoogleGenAI,
  Modality,
  type LiveServerMessage,
  type LiveServerToolCall,
  type Session,
} from '@google/genai';
import type { AgentAction } from '@aph/types';
import { useCallback, useEffect, useRef, useState } from 'react';
import { floatToPcm16Base64, pcm16Base64ToFloat } from '@/lib/pcm-audio';
import { buildVoiceInstruction } from '@/lib/voice/instruction';
import { detectTone } from '@/lib/voice/tone';
import { useLocaleStore } from '@/stores/locale.store';
import { usePageContextStore } from '@/stores/page-context.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useVoiceStore } from '@/stores/voice.store';
import { VOICE_TOOL_DECLARATIONS } from '@/lib/voice/tool-declarations';
import { executeVoiceTool } from '@/lib/voice/tool-executor';
import { VoiceTranscriptRecorder } from '@/lib/voice/transcript-recorder';

export type VoiceStatus = 'idle' | 'connecting' | 'listening' | 'speaking' | 'error';

export interface VoiceLine {
  role: 'user' | 'assistant';
  text: string;
}

export interface UseGeminiLiveOptions {
  /** Fires per executed tool so callers can invalidate caches + glow the touched card. */
  onAction?: (action: AgentAction) => void;
  /** Fires after each exchange is persisted to its chat session. */
  onTranscriptSaved?: (sessionId: string) => void;
}

const MODELS = ['gemini-3.1-flash-live-preview', 'gemini-2.0-flash-live-001'];
const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;
const SILENCE_RMS_THRESHOLD = 0.01;
/** Long idle window — the user may be clicking around the app between voice commands. */
const SILENCE_DISCONNECT_MS = 60_000;
const SILENCE_CHECK_MS = 100;
/** Hard cap just under Gemini's 15-min server limit — always terminates regardless of keepalive. */
const SESSION_MAX_MS = 13 * 60 * 1000;
/** Sustained mic level while the model speaks → cut playback locally (instant barge-in). */
const BARGE_IN_RMS = 0.02;
const BARGE_IN_FRAMES = 2;
const MAX_LINES = 8;
/**
 * Hard fallback for "hang up" (BUG-15): if the user clearly asks to end the session but the model
 * fails to call end_voice_session, we close it ourselves. Word-boundaried and specific to avoid
 * firing on incidental speech ("don't hang up", "how did the call go").
 */
const HANGUP_RE = /\b(hang ?up|end (the )?(session|call)|zatvori sesiju|prekini vezu)\b/i;

/**
 * Drives a Gemini Live voice session in the browser: streams 16kHz PCM mic audio up, plays the
 * 24kHz replies, executes the app's agent tools against the REST API, transcribes both sides,
 * and persists finished exchanges into a chat session. Barge-in is immediate: sustained user
 * speech cuts playback locally, and the server's own `interrupted` signal is honored too.
 */
export function useGeminiLive(options?: UseGeminiLiveOptions) {
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lines, setLines] = useState<VoiceLine[]>([]);
  const [liveUser, setLiveUser] = useState('');
  const [liveModel, setLiveModel] = useState('');
  const [actions, setActions] = useState<AgentAction[]>([]);
  const [activeTool, setActiveTool] = useState<string | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  const statusRef = useRef<VoiceStatus>('idle');
  const sessionRef = useRef<Session | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const playbackSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const nextPlayTimeRef = useRef(0);
  const recorderRef = useRef<VoiceTranscriptRecorder | null>(null);
  const liveUserRef = useRef('');
  const liveModelRef = useRef('');
  const activeToolRef = useRef<string | null>(null);
  // After a local barge-in, stale audio of the cut reply keeps arriving until the server's own
  // VAD catches up — swallow it so the interruption stays silent.
  const suppressPlaybackRef = useRef(false);

  const updateStatus = useCallback((next: VoiceStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  /** Stops all queued playback immediately — used for both local and server-signaled barge-in. */
  const cutPlayback = useCallback(() => {
    playbackSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // Source already ended.
      }
    });
    playbackSourcesRef.current.clear();
    nextPlayTimeRef.current = 0;
    if (statusRef.current === 'speaking') updateStatus('listening');
  }, [updateStatus]);

  /** Finalizes the running exchange: moves partials into lines and persists via the recorder. */
  const commitTurn = useCallback(() => {
    const user = liveUserRef.current.trim();
    const model = liveModelRef.current.trim();
    liveUserRef.current = '';
    liveModelRef.current = '';
    setLiveUser('');
    setLiveModel('');
    if (model) useVoiceStore.getState().setLastTone(detectTone(model));
    if (user || model) {
      setLines((prev) => {
        const next = [...prev];
        if (user) next.push({ role: 'user', text: user });
        if (model) next.push({ role: 'assistant', text: model });
        return next.slice(-MAX_LINES);
      });
    }
    recorderRef.current?.flushTurn();
  }, []);

  const stop = useCallback(() => {
    commitTurn();
    if (silenceTimerRef.current !== null) {
      window.clearInterval(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    try {
      sessionRef.current?.close();
    } catch {
      // Session already closed by the server; nothing to release.
    }
    sessionRef.current = null;
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    cutPlayback();
    void inputCtxRef.current?.close().catch(() => undefined);
    void outputCtxRef.current?.close().catch(() => undefined);
    inputCtxRef.current = null;
    outputCtxRef.current = null;
    activeToolRef.current = null;
    setActiveTool(null);
    useVoiceStore.getState().setMicVolume(0);
    updateStatus('idle');
  }, [commitTurn, cutPlayback, updateStatus]);

  /** Queue a base64 PCM reply chunk for gapless playback on the output context. */
  const playChunk = useCallback(
    (base64: string) => {
      const ctx = outputCtxRef.current;
      if (!ctx || suppressPlaybackRef.current) return;
      const samples = pcm16Base64ToFloat(base64);
      const buffer = ctx.createBuffer(1, samples.length, OUTPUT_SAMPLE_RATE);
      buffer.copyToChannel(samples, 0);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      const startAt = Math.max(ctx.currentTime, nextPlayTimeRef.current);
      source.start(startAt);
      nextPlayTimeRef.current = startAt + buffer.duration;
      playbackSourcesRef.current.add(source);
      updateStatus('speaking');
      source.onended = () => {
        playbackSourcesRef.current.delete(source);
        if (playbackSourcesRef.current.size === 0 && statusRef.current === 'speaking') {
          updateStatus('listening');
        }
      };
    },
    [updateStatus],
  );

  /** Executes the model's function calls against the app API and streams the results back. */
  const runToolCalls = useCallback(async (toolCall: LiveServerToolCall) => {
    for (const call of toolCall.functionCalls ?? []) {
      activeToolRef.current = call.name ?? 'tool';
      setActiveTool(activeToolRef.current);
      const { action, response } = await executeVoiceTool(call.name ?? '', call.args ?? {});
      recorderRef.current?.addAction(action);
      setActions((prev) => [...prev, action]);
      optionsRef.current?.onAction?.(action);
      try {
        sessionRef.current?.sendToolResponse({
          functionResponses: [{ id: call.id, name: call.name, response }],
        });
      } catch {
        // Session closed while the tool ran; onclose handles cleanup.
      }
    }
    activeToolRef.current = null;
    setActiveTool(null);
  }, []);

  const handleMessage = useCallback(
    (message: LiveServerMessage) => {
      if (message.toolCall) {
        void runToolCalls(message.toolCall);
        return;
      }
      const content = message.serverContent;
      if (!content) return;
      const inputText = content.inputTranscription?.text;
      if (inputText) {
        recorderRef.current?.addUserText(inputText);
        liveUserRef.current += inputText;
        setLiveUser(liveUserRef.current);
      }
      const outputText = content.outputTranscription?.text;
      if (outputText) {
        recorderRef.current?.addModelText(outputText);
        liveModelRef.current += outputText;
        setLiveModel(liveModelRef.current);
      }
      if (content.interrupted) {
        // The user talked over the model: drop everything queued and go back to listening.
        suppressPlaybackRef.current = false;
        cutPlayback();
        return;
      }
      if (content.turnComplete) {
        suppressPlaybackRef.current = false;
        const userUtterance = liveUserRef.current;
        commitTurn();
        if (HANGUP_RE.test(userUtterance)) useVoiceStore.getState().requestStopAfterFarewell();
      }
      for (const part of content.modelTurn?.parts ?? []) {
        if (part.inlineData?.data) playChunk(part.inlineData.data);
      }
    },
    [commitTurn, cutPlayback, playChunk, runToolCalls],
  );

  const start = useCallback(async (greetOnStart?: boolean) => {
    const initial = statusRef.current;
    if (initial !== 'idle' && initial !== 'error') return;
    setErrorMessage(null);
    setLines([]);
    setActions([]);
    setLiveUser('');
    setLiveModel('');
    liveUserRef.current = '';
    liveModelRef.current = '';
    suppressPlaybackRef.current = false;
    recorderRef.current = new VoiceTranscriptRecorder((sessionId) =>
      optionsRef.current?.onTranscriptSaved?.(sessionId),
    );
    updateStatus('connecting');

    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      setErrorMessage('Missing NEXT_PUBLIC_GEMINI_API_KEY — add it to apps/web/.env.local.');
      updateStatus('error');
      return;
    }

    let stream: MediaStream;
    try {
      // Echo cancellation is essential: without it the model hears its own replies and the
      // server VAD keeps interrupting the answer mid-sentence.
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      setErrorMessage('Microphone access was denied.');
      updateStatus('error');
      return;
    }
    micStreamRef.current = stream;

    const ai = new GoogleGenAI({ apiKey });
    let session: Session | null = null;
    let lastError: unknown = null;
    for (const model of MODELS) {
      try {
        session = await ai.live.connect({
          model,
          config: {
            responseModalities: [Modality.AUDIO],
            systemInstruction: buildVoiceInstruction(
              useLocaleStore.getState().locale,
              usePageContextStore.getState().context || undefined,
              (() => {
                const { aiName, userNickname, namesConfigured } = usePreferencesStore.getState();
                return { aiName, userNickname, namesConfigured };
              })(),
            ),
            tools: [{ functionDeclarations: VOICE_TOOL_DECLARATIONS }],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: usePreferencesStore.getState().voice } },
            },
          },
          callbacks: {
            onmessage: handleMessage,
            onerror: (event: ErrorEvent) => {
              setErrorMessage(event.message || 'Voice connection error.');
              updateStatus('error');
            },
            onclose: () => {
              if (statusRef.current !== 'idle' && statusRef.current !== 'error') {
                setErrorMessage('Connection closed by server — check your API key or region.');
                updateStatus('error');
                // Clean up resources but keep the widget open so the error is visible.
                if (silenceTimerRef.current !== null) {
                  window.clearInterval(silenceTimerRef.current);
                  silenceTimerRef.current = null;
                }
                micStreamRef.current?.getTracks().forEach((track) => track.stop());
                micStreamRef.current = null;
                sessionRef.current = null;
              }
            },
          },
        });
        break;
      } catch (err) {
        lastError = err;
      }
    }
    if (!session) {
      stream.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
      setErrorMessage(
        lastError instanceof Error ? lastError.message : 'Could not connect to Gemini Live.',
      );
      updateStatus('error');
      return;
    }
    if (statusRef.current !== 'connecting') {
      // User closed the widget while the connection was in flight.
      try {
        session.close();
      } catch {
        // Never opened fully; nothing to release.
      }
      return;
    }
    sessionRef.current = session;

    // Mic capture: 16kHz mono PCM chunks streamed straight into the live session.
    const inputCtx = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
    inputCtxRef.current = inputCtx;
    outputCtxRef.current = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    processor.onaudioprocess = (event) => {
      const data = floatToPcm16Base64(event.inputBuffer.getChannelData(0));
      try {
        sessionRef.current?.sendRealtimeInput({
          audio: { data, mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}` },
        });
      } catch {
        // Session closed between chunks; the onclose callback handles cleanup.
      }
    };
    source.connect(processor);
    processor.connect(inputCtx.destination);

    // Mic watchdog, every 100ms: sustained speech during playback barges in locally; a long
    // stretch of real silence (no speech, no playback, no running tool) hangs up.
    const analyser = inputCtx.createAnalyser();
    analyser.fftSize = 256;
    source.connect(analyser);
    const timeDomain = new Uint8Array(analyser.frequencyBinCount);
    let silenceMs = 0;
    let sessionMs = 0;
    let hasSpoken = false;
    let bargeFrames = 0;
    silenceTimerRef.current = window.setInterval(() => {
      // Absolute session cap — fires regardless of keepalive setting
      sessionMs += SILENCE_CHECK_MS;
      if (sessionMs >= SESSION_MAX_MS) { stop(); return; }

      analyser.getByteTimeDomainData(timeDomain);
      const rms =
        Math.sqrt(timeDomain.reduce((sum, v) => sum + (v - 128) ** 2, 0) / timeDomain.length) /
        128;
      useVoiceStore.getState().setMicVolume(Math.min(1, rms * 8));
      if (statusRef.current === 'speaking' && rms >= BARGE_IN_RMS) {
        bargeFrames += 1;
        if (bargeFrames >= BARGE_IN_FRAMES) {
          bargeFrames = 0;
          suppressPlaybackRef.current = true;
          cutPlayback();
        }
      } else {
        bargeFrames = 0;
      }
      if (rms >= SILENCE_RMS_THRESHOLD) {
        hasSpoken = true;
        silenceMs = 0;
      } else if (statusRef.current === 'speaking' || activeToolRef.current !== null) {
        silenceMs = 0;
      } else {
        silenceMs += SILENCE_CHECK_MS;
      }
      if (silenceMs >= SILENCE_DISCONNECT_MS && hasSpoken) {
        if (usePreferencesStore.getState().keepaliveEnabled) {
          silenceMs = 0; // keepalive: reset instead of disconnect
        } else {
          stop();
        }
      }
    }, SILENCE_CHECK_MS);

    updateStatus('listening');

    // Trigger a proactive greeting — the system instruction handles the wording.
    if (greetOnStart) {
      try {
        session.sendClientContent({
          turns: [{ role: 'user', parts: [{ text: 'START_SESSION_GREET' }] }],
          turnComplete: true,
        });
      } catch { /* ignore if session closed */ }
    }
  }, [cutPlayback, handleMessage, stop, updateStatus]);

  useEffect(() => stop, [stop]);

  return { status, errorMessage, lines, liveUser, liveModel, actions, activeTool, start, stop };
}
