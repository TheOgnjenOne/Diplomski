/** Short-lived, single-use credential the browser uses to open one Gemini Live session. */
export interface VoiceToken {
  token: string;
  /** ISO timestamp after which the session using this token is closed. */
  expiresAt: string;
}
