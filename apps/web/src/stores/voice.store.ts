import { create } from 'zustand';
import type { VoiceStatus } from '@/hooks/use-gemini-live';
import type { VoiceTone } from '@/lib/voice/tone';

interface VoiceState {
  /** Mirrored from the controller so any button can reflect the live-session state. */
  status: VoiceStatus;
  /** Bumped by any "start voice" button; the always-mounted controller reacts to it. */
  startSignal: number;
  /** When true, the next started session should proactively greet the user. Consumed once. */
  greetNext: boolean;
  /** The chat session voice turns persist into, plus a sequence bump per saved turn. */
  savedSessionId: string | null;
  savedSeq: number;
  /** Set by end_voice_session tool; VoiceController stops the session after a farewell delay. */
  pendingStop: boolean;
  /** Normalised mic RMS (0–1) updated every 100 ms while a session is active. */
  micVolume: number;
  /** Semantic tone of the AI's last spoken reply. */
  lastTone: VoiceTone;
  requestStart: (greet?: boolean) => void;
  setStatus: (status: VoiceStatus) => void;
  noteSaved: (sessionId: string) => void;
  requestStopAfterFarewell: () => void;
  clearPendingStop: () => void;
  setMicVolume: (v: number) => void;
  setLastTone: (tone: VoiceTone) => void;
}

/**
 * Cross-page voice-mode bus: the Gemini Live session lives in one always-mounted controller,
 * while start buttons (assistant panel, chat page) and transcript listeners live elsewhere.
 */
export const useVoiceStore = create<VoiceState>((set) => ({
  status: 'idle',
  startSignal: 0,
  greetNext: false,
  savedSessionId: null,
  savedSeq: 0,
  pendingStop: false,
  micVolume: 0,
  lastTone: 'neutral',
  requestStart: (greet) => set((s) => ({ startSignal: s.startSignal + 1, greetNext: greet ?? false })),
  setStatus: (status) => set({ status }),
  noteSaved: (sessionId) => set((s) => ({ savedSessionId: sessionId, savedSeq: s.savedSeq + 1 })),
  requestStopAfterFarewell: () => set({ pendingStop: true }),
  clearPendingStop: () => set({ pendingStop: false }),
  setMicVolume: (v) => set({ micVolume: v }),
  setLastTone: (tone) => set({ lastTone: tone }),
}));
