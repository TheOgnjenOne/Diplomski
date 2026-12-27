import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenAI } from '@google/genai';
import type { VoiceToken } from '@aph/types';

/** Slightly longer than the client's 13-minute session cap, so the token never ends a session first. */
const TOKEN_LIFETIME_MS = 15 * 60_000;
/** How long the browser has to open the session once it receives the token. */
const NEW_SESSION_WINDOW_MS = 60_000;
const REQUEST_TIMEOUT_MS = 8_000;

/**
 * Exchanges the server-side Gemini key for a single-use token, so the real key never reaches
 * the browser. Ephemeral tokens are only served on v1alpha.
 */
@Injectable()
export class VoiceTokenService {
  private readonly logger = new Logger(VoiceTokenService.name);

  constructor(private readonly config: ConfigService) {}

  async create(): Promise<VoiceToken> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    if (!apiKey) {
      throw new ServiceUnavailableException(
        'Voice is not configured: set GEMINI_API_KEY in apps/api/.env.',
      );
    }

    const now = Date.now();
    const expiresAt = new Date(now + TOKEN_LIFETIME_MS).toISOString();
    let token: string | undefined;
    try {
      token = await this.requestToken(apiKey, expiresAt, new Date(now + NEW_SESSION_WINDOW_MS).toISOString());
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`Gemini voice token request failed: ${detail.split(apiKey).join('***')}`);
    }
    if (!token) throw new ServiceUnavailableException('Could not start a voice session. Try again.');
    return { token, expiresAt };
  }

  /** The Google call on its own, so tests can replace it. */
  protected async requestToken(
    apiKey: string,
    expireTime: string,
    newSessionExpireTime: string,
  ): Promise<string | undefined> {
    const client = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1alpha', timeout: REQUEST_TIMEOUT_MS },
    });
    const { name } = await client.authTokens.create({
      config: { uses: 1, expireTime, newSessionExpireTime },
    });
    return name;
  }
}
