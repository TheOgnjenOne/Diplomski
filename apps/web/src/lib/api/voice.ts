import type { VoiceToken } from '@aph/types';
import { apiClient } from './client';

/** Requests a single-use token for one Gemini Live connection. The real key stays on the API. */
export async function createVoiceToken(): Promise<VoiceToken> {
  const { data } = await apiClient.post<VoiceToken>('/voice/token', undefined, { timeout: 10_000 });
  return data;
}
