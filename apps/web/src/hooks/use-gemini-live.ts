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
import { apiErrorMessage } from '@/lib/api/errors';
import { createVoiceToken } from '@/lib/api/voice';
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

/**
 * Live-capable models, best first. `gemini-2.0-flash-live-001` used to sit in this list but is
 * not served on v1beta for our key — its socket opens and the server then closes it with 1008
 * ("model not found ... for bidiGenerateContent"), which is what surfaced as the permanent
 * "Connection closed by server" error. Verify a replacement with ListModels
 * (supportedGenerationMethods must contain `bidiGenerateContent`) before adding it here.
 */
const MODELS = ['gemini-3.1-flash-live-preview', 'gemini-2.5-flash-native-audio-latest'];
/**
 * Give up on a model and fall through to the next one instead of sitting on "Connecting…".
 * A key without access to the preview model can otherwise stall for tens of seconds before
 * the SDK gives up, which is what made startup feel broken.
 */
const CONNECT_TIMEOUT_MS = 6000;
/**
 * How long to wait for `setupComplete` after the socket opens. The server validates the model,
 * the key and the tool schema only after accepting the connection, so this — not the open event —
 * is what proves a model actually works.
 */
const SETUP_TIMEOUT_MS = 8000;
/** Remembers which model actually worked, so the next start tries that one first. */
const LAST_MODEL_KEY = 'aph-live-model';

function readLastGoodModel(): string | null {
  try {
    const stored = localStorage.getItem(LAST_MODEL_KEY);
    return stored && MODELS.includes(stored) ? stored : null;
  } catch {
    return null; // Storage disabled — just use the default order.
  }
}

/** Preferred model first, then the rest as fallbacks. */
function modelsToTry(): string[] {
  const last = readLastGoodModel();
  return last ? [last, ...MODELS.filter((m) => m !== last)] : MODELS;
}

/**
 * Reject after `ms` instead of waiting on a connect that may never settle. A session that
 * arrives late is closed immediately so it can't leak an open socket.
 */
function withTimeout(promise: Promise<Session>, ms: number): Promise<Session> {
  return new Promise<Session>((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      reject(new Error(`Live connect timed out after ${ms}ms`));
      promise
        .then((late) => {
          try {
            late.close();
          } catch {
            // Already closed.
          }
        })
        .catch(() => undefined);
    }, ms);
    promise.then(
      (value) => {
        if (settled) return;
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        if (settled) return;
        clearTimeout(timer);
        reject(err instanceof Error ? err : new Error(String(err)));
      },
    );
  });
}

function rememberModel(model: string): void {
  try {
    localStorage.setItem(LAST_MODEL_KEY, model);
  } catch {
    // Storage disabled — the fallback loop still works, just without the shortcut.
  }
}

/**
 * Drop a remembered model that just failed. Without this a model that stops working (revoked
 * preview access, a rename) stays pinned as "last good" and every later session fails on it.
 */
function forgetModel(model: string): void {
  try {
    if (localStorage.getItem(LAST_MODEL_KEY) === model) localStorage.removeItem(LAST_MODEL_KEY);
  } catch {
    // Storage disabled — nothing was remembered in the first place.
  }
}

/**
 * The server's own words for why it hung up. The old blanket "check your API key" was wrong far
 * more often than right — an unavailable model, an exhausted quota and a bad key all land here.
 */
function describeClose(model: string, event?: { code?: number; reason?: string }): string {
  const reason = event?.reason?.trim();
  const code = event?.code;
  if (reason) return `Voice session closed (${code ?? 'no code'}) on ${model}: ${reason}`;
  return `Voice session closed by the server (${code ?? 'no code'}) on ${model} — check the server's API key, quota or region.`;
}

/** Resolve `promise`, or resolve with `onTimeout()` after `ms` — whichever happens first. */
function settleWithin<T>(promise: Promise<T>, ms: number, onTimeout: () => T): Promise<T> {
  return new Promise<T>((resolve) => {
    const timer = setTimeout(() => resolve(onTimeout()), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(onTimeout());
      },
    );
  });
}
const INPUT_SAMPLE_RATE = 16000;
const OUTPUT_SAMPLE_RATE = 24000;
/**
 * How much speech to keep from before the socket finished opening. Each chunk is 4096 samples
 * at 16 kHz (~256 ms), so this is roughly six seconds — comfortably more than a connect takes,
 * and bounded so a stalled connect can't grow the buffer without limit.
 */
const PRE_ROLL_MAX_CHUNKS = 24;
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
  /**
   * Push-to-talk releases the key long before the model has answered. Muting stops the upload
   * without tearing the session down, so the reply still arrives — closing the socket there
   * would cut the assistant off mid-sentence.
   */
  const micMutedRef = useRef(false);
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

  /** Stop/resume uploading mic audio without ending the session (push-to-talk). */
  const setMicMuted = useCallback((muted: boolean) => {
    micMutedRef.current = muted;
    if (muted) useVoiceStore.getState().setMicVolume(0);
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
    micMutedRef.current = false;
    recorderRef.current = new VoiceTranscriptRecorder((sessionId) =>
      optionsRef.current?.onTranscriptSaved?.(sessionId),
    );
    updateStatus('connecting');

    // Ask for the mic and open the socket at the same time. Awaiting the mic first added its
    // whole permission/among-devices delay on top of the connect handshake for no reason.
    // Echo cancellation is essential: without it the model hears its own replies and the
    // server VAD keeps interrupting the answer mid-sentence.
    const micPromise = navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    // Nothing is awaiting it yet; without this the rejection surfaces as "unhandled".
    micPromise.catch(() => undefined);

    /**
     * Started, not awaited: the mic is set up while this runs, so speech from the first moment
     * of the session is captured instead of being dropped on the floor during the handshake.
     */
    const connectPromise = (async () => {
      let session: Session | null = null;
      let connectedModel: string | null = null;
      let lastError: unknown = null;
      for (const model of modelsToTry()) {
        // Tokens are single-use, so every attempt needs its own. A failure here is not the
        // model's fault: stop instead of trying (and forgetting) the other models.
        let ai: GoogleGenAI;
        try {
          const { token } = await createVoiceToken();
          // Ephemeral tokens are only accepted on v1alpha.
          ai = new GoogleGenAI({ apiKey: token, httpOptions: { apiVersion: 'v1alpha' } });
        } catch (err) {
          console.warn('[voice] could not get a voice token:', err);
          lastError = new Error(apiErrorMessage(err, 'the server could not be reached.'));
          break;
        }
        // `connect` resolves on the WebSocket "open" event — before the server has validated the
        // model, the key or the tool schema. A model this key cannot serve therefore looked like a
        // success, got remembered as "last good", and every session after it died with a close
        // frame the UI blamed on the API key. Only setupComplete proves the model really works.
        let ready = false;
        let settleSetup: ((error: Error | null) => void) | null = null;
        const setupResult = new Promise<Error | null>((resolve) => {
          settleSetup = resolve;
        });
        const failSetup = (error: Error): void => {
          if (!ready) settleSetup?.(error);
        };
        try {
          const pending = ai.live.connect({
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
              onmessage: (message: LiveServerMessage) => {
                if (!ready && message.setupComplete) {
                  ready = true;
                  settleSetup?.(null);
                }
                handleMessage(message);
              },
              onerror: (event: ErrorEvent) => {
                if (!ready) {
                  failSetup(new Error(event.message || `${model}: voice connection error.`));
                  return;
                }
                setErrorMessage(event.message || 'Voice connection error.');
                updateStatus('error');
              },
              onclose: (event: CloseEvent) => {
                if (!ready) {
                  // Rejected during setup — report it to the fallback loop, not to the user.
                  failSetup(new Error(describeClose(model, event)));
                  return;
                }
                if (statusRef.current !== 'idle' && statusRef.current !== 'error') {
                  setErrorMessage(describeClose(model, event));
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
          const opened = await withTimeout(pending, CONNECT_TIMEOUT_MS);
          const setupError = await settleWithin(
            setupResult,
            SETUP_TIMEOUT_MS,
            () => new Error(`${model}: no setup response within ${SETUP_TIMEOUT_MS}ms.`),
          );
          if (setupError) {
            try {
              opened.close();
            } catch {
              // Server already closed it — that is usually why we are here.
            }
            throw setupError;
          }
          session = opened;
          connectedModel = model;
          break;
        } catch (err) {
          lastError = err;
          // Never leave a failing model pinned as the preferred one for the next session.
          forgetModel(model);
          console.warn('[voice] live model unavailable:', model, err);
        }
      }
      return { session, connectedModel, lastError };
    })();

    let stream: MediaStream;
    try {
      stream = await micPromise;
    } catch {
      // Report now rather than after the connect settles — the mic is the blocker, and sitting
      // on "Connecting…" for the full timeout hides the one thing the user has to fix.
      setErrorMessage('Microphone access was denied.');
      updateStatus('error');
      void connectPromise.then(({ session: late }) => {
        try {
          late?.close();
        } catch {
          // Never opened fully; nothing to release.
        }
      });
      return;
    }
    micStreamRef.current = stream;

    // Mic capture: 16kHz mono PCM chunks streamed into the live session. Set up before the
    // socket is ready — anything spoken in the meantime goes into `preRoll` and is sent the
    // moment the session opens, which is what stops the first sentence from vanishing.
    const inputCtx = new AudioContext({ sampleRate: INPUT_SAMPLE_RATE });
    inputCtxRef.current = inputCtx;
    outputCtxRef.current = new AudioContext({ sampleRate: OUTPUT_SAMPLE_RATE });
    // Chrome starts an AudioContext suspended when the page has had no user gesture (a
    // wake-word start is exactly that case) — without this the processor never fires and the
    // session sits there hearing nothing at all.
    void inputCtx.resume().catch(() => undefined);
    void outputCtxRef.current.resume().catch(() => undefined);
    const source = inputCtx.createMediaStreamSource(stream);
    const processor = inputCtx.createScriptProcessor(4096, 1, 1);
    const preRoll: string[] = [];
    processor.onaudioprocess = (event) => {
      if (micMutedRef.current) return;
      const data = floatToPcm16Base64(event.inputBuffer.getChannelData(0));
      const live = sessionRef.current;
      if (!live) {
        // Still connecting. Keep the most recent few seconds and drop the oldest.
        preRoll.push(data);
        if (preRoll.length > PRE_ROLL_MAX_CHUNKS) preRoll.shift();
        return;
      }
      try {
        live.sendRealtimeInput({
          audio: { data, mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}` },
        });
      } catch {
        // Session closed between chunks; the onclose callback handles cleanup.
      }
    };
    source.connect(processor);
    processor.connect(inputCtx.destination);

    /** Release the capture graph — used on every path that gives up before listening starts. */
    const teardownCapture = (): void => {
      processor.onaudioprocess = null;
      try {
        source.disconnect();
        processor.disconnect();
      } catch {
        // Already disconnected.
      }
      void inputCtx.close().catch(() => undefined);
      void outputCtxRef.current?.close().catch(() => undefined);
      inputCtxRef.current = null;
      outputCtxRef.current = null;
      stream.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    };

    const { session, connectedModel, lastError } = await connectPromise;

    if (!session) {
      teardownCapture();
      setErrorMessage(
        lastError instanceof Error
          ? `Could not start voice — ${lastError.message}`
          : 'Could not connect to Gemini Live.',
      );
      updateStatus('error');
      return;
    }
    if (connectedModel) rememberModel(connectedModel);
    if (statusRef.current !== 'connecting') {
      // User closed the widget while the connection was in flight.
      try {
        session.close();
      } catch {
        // Never opened fully; nothing to release.
      }
      teardownCapture();
      return;
    }
    sessionRef.current = session;

    // Hand over whatever was said during the handshake, oldest first.
    for (const data of preRoll.splice(0)) {
      try {
        session.sendRealtimeInput({
          audio: { data, mimeType: `audio/pcm;rate=${INPUT_SAMPLE_RATE}` },
        });
      } catch {
        break; // Session died immediately; onclose reports it.
      }
    }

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
      // A muted mic uploads nothing, so it must not look like it does. The analyser is wired
      // straight to the capture graph and kept reporting the room while push-to-talk was
      // released: the waves danced along to speech the assistant could not hear, which is
      // exactly the wrong thing to show. Report zero, and let nothing downstream react.
      const rms = micMutedRef.current
        ? 0
        : Math.sqrt(timeDomain.reduce((sum, v) => sum + (v - 128) ** 2, 0) / timeDomain.length) /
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

  return {
    status, errorMessage, lines, liveUser, liveModel, actions, activeTool,
    start, stop, setMicMuted,
  };
}
