import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_PUSH_TO_TALK_KEY } from '@/lib/voice/hotkey';

export type VoiceName = 'Zephyr' | 'Aoede' | 'Kore';
export type VoiceBgMode = 'full' | 'aura';
export type AppTheme = 'dark' | 'light';

/** Pixels per hour in the time-grid. Min 48 (compact), max 128 (very detailed). */
export const HOUR_PX_MIN = 48;
export const HOUR_PX_MAX = 128;
export const HOUR_PX_STEP = 16;

/** Bump whenever a persisted default changes in a way existing users should pick up. */
const PREFERENCES_VERSION = 3;

/**
 * How a voice session gets started hands-free.
 * - `wake-word`: always listening for the keyword.
 * - `push-to-talk`: only while a hotkey is held, so nearby conversation can't trigger it.
 * - `off`: the mic button only.
 */
export type VoiceActivation = 'wake-word' | 'push-to-talk' | 'off';

interface PreferencesState {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  /** Name the user chose for the AI assistant. */
  aiName: string;
  /** Name the AI should use when addressing the user. */
  userNickname: string;
  /** True once the user has completed the first-session identity setup. */
  namesConfigured: boolean;
  saveAiIdentity: (aiName: string, userNickname: string) => void;
  voice: VoiceName;
  setVoice: (voice: VoiceName) => void;
  voiceBgMode: VoiceBgMode;
  setVoiceBgMode: (mode: VoiceBgMode) => void;
  calendarHourPx: number;
  setCalendarHourPx: (px: number) => void;
  /** Keep voice session alive during silence instead of auto-disconnecting at 60 s. */
  keepaliveEnabled: boolean;
  setKeepaliveEnabled: (v: boolean) => void;
  /** Show the morning briefing overlay on first app open each day. */
  autoBriefingEnabled: boolean;
  setAutoBriefingEnabled: (v: boolean) => void;
  /** Auto-start a voice session after the morning briefing is dismissed. */
  autoBriefingVoice: boolean;
  setAutoBriefingVoice: (v: boolean) => void;
  /** Keyword that triggers voice start (Web Speech Recognition, Chrome only). */
  wakeWord: string;
  setWakeWord: (v: string) => void;
  /** How voice starts hands-free: wake word, push-to-talk, or not at all. */
  voiceActivation: VoiceActivation;
  setVoiceActivation: (v: VoiceActivation) => void;
  /**
   * Kept as its own action so the existing `set_wake_word_enabled` voice intent still works:
   * it flips between the wake word and no hands-free start at all.
   */
  setWakeWordEnabled: (v: boolean) => void;
  /** Hotkey held down to talk, in the canonical form from `lib/voice/hotkey`. */
  pushToTalkKey: string;
  setPushToTalkKey: (v: string) => void;
  /** Open a voice session automatically the first time the dashboard loads after signing in. */
  voiceOnLogin: boolean;
  setVoiceOnLogin: (v: boolean) => void;
  /** Show the small on-screen badge confirming the wake-word listener is armed. */
  wakeWordBadge: boolean;
  setWakeWordBadge: (v: boolean) => void;
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: 'dark' as AppTheme,
      setTheme: (theme) => set({ theme }),
      aiName: 'Nova',
      userNickname: '',
      namesConfigured: false,
      saveAiIdentity: (aiName, userNickname) => set({ aiName, userNickname, namesConfigured: true }),
      voice: 'Zephyr',
      setVoice: (voice) => set({ voice }),
      voiceBgMode: 'full',
      setVoiceBgMode: (voiceBgMode) => set({ voiceBgMode }),
      calendarHourPx: 64,
      setCalendarHourPx: (calendarHourPx) => set({ calendarHourPx }),
      keepaliveEnabled: true,
      setKeepaliveEnabled: (keepaliveEnabled) => set({ keepaliveEnabled }),
      autoBriefingEnabled: true,
      setAutoBriefingEnabled: (autoBriefingEnabled) => set({ autoBriefingEnabled }),
      autoBriefingVoice: false,
      setAutoBriefingVoice: (autoBriefingVoice) => set({ autoBriefingVoice }),
      wakeWord: 'hey nova',
      setWakeWord: (wakeWord) => set({ wakeWord }),
      voiceActivation: 'wake-word' as VoiceActivation,
      setVoiceActivation: (voiceActivation) => set({ voiceActivation }),
      setWakeWordEnabled: (enabled) => set({ voiceActivation: enabled ? 'wake-word' : 'off' }),
      pushToTalkKey: DEFAULT_PUSH_TO_TALK_KEY,
      setPushToTalkKey: (pushToTalkKey) => set({ pushToTalkKey }),
      voiceOnLogin: false,
      setVoiceOnLogin: (voiceOnLogin) => set({ voiceOnLogin }),
      wakeWordBadge: true,
      setWakeWordBadge: (wakeWordBadge) => set({ wakeWordBadge }),
    }),
    {
      name: 'aph-preferences',
      version: PREFERENCES_VERSION,
      /**
       * v0 shipped with the wake word off by default, so anyone who used the app before then
       * still had it disabled in localStorage even after the default flipped.
       * v2 replaced that boolean with the three-way activation mode.
       * v3 moved push-to-talk off Ctrl+Space, which some IMEs and Windows shortcuts swallow.
       */
      migrate: (persisted, version) => {
        const state = { ...((persisted ?? {}) as Partial<PreferencesState>) } as Partial<
          PreferencesState
        > & { wakeWordEnabled?: boolean };
        const wasEnabled = version < 1 ? true : state.wakeWordEnabled !== false;
        if (version < 2) {
          state.voiceActivation = wasEnabled ? 'wake-word' : 'off';
          delete state.wakeWordEnabled;
        }
        // Only the old default is moved. A key the user picked themselves is left alone.
        if (version < 3 && state.pushToTalkKey === 'Ctrl+Space') {
          state.pushToTalkKey = DEFAULT_PUSH_TO_TALK_KEY;
        }
        return state as Partial<PreferencesState>;
      },
    },
  ),
);
