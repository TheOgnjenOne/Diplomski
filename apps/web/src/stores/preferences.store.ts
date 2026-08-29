import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type VoiceName = 'Zephyr' | 'Aoede' | 'Kore';
export type VoiceBgMode = 'full' | 'aura';
export type AppTheme = 'dark' | 'light';

/** Pixels per hour in the time-grid. Min 48 (compact), max 128 (very detailed). */
export const HOUR_PX_MIN = 48;
export const HOUR_PX_MAX = 128;
export const HOUR_PX_STEP = 16;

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
  /** Whether the background wake-word listener is active. */
  wakeWordEnabled: boolean;
  setWakeWordEnabled: (v: boolean) => void;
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
      wakeWordEnabled: false,
      setWakeWordEnabled: (wakeWordEnabled) => set({ wakeWordEnabled }),
    }),
    { name: 'aph-preferences' },
  ),
);
