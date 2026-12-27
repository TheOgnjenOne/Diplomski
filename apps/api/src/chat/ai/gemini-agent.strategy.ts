import { Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import type { AgentRequest, AiAgentStrategy } from './agent-strategy.interface';

const TIMEOUT_MS = 60_000;
/** Gemini answers 503 UNAVAILABLE ("high demand") often enough that one attempt is not enough. */
const RETRY_STATUS = [429, 500, 502, 503, 504];
const RETRY_DELAYS_MS = [1_500, 4_000, 9_000];

function transientStatus(error: unknown): number | null {
  const text = error instanceof Error ? error.message : String(error);
  const match = /"code"\s*:\s*(\d{3})/.exec(text);
  const code = match ? Number(match[1]) : null;
  return code !== null && RETRY_STATUS.includes(code) ? code : null;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Drives the Google Gemini HTTP API (@google/genai) with a free-tier API key. Faster than the
 * subscription CLI (no process spawn, hits the §7 1–3s target) and strong at multilingual input,
 * so the assistant handles Serbian and English natively. Emits raw text deltas exactly like the
 * other strategies, so the orchestrator's JSON tool-call protocol works unchanged.
 */
export class GeminiAgentStrategy implements AiAgentStrategy {
  private readonly logger = new Logger('GeminiAgent');
  private readonly client: GoogleGenAI;

  constructor(
    private readonly model: string,
    apiKey: string,
  ) {
    this.client = new GoogleGenAI({ apiKey });
  }

  /**
   * Retries only while nothing has been emitted yet: once a delta reaches the client, a second
   * attempt would repeat the beginning of the answer, so a mid-stream failure ends the turn.
   */
  async *stream(req: AgentRequest): AsyncIterable<string> {
    for (let attempt = 0; ; attempt++) {
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
      let emitted = false;
      try {
        const response = await this.client.models.generateContentStream({
          model: this.model,
          contents: req.prompt,
          config: { abortSignal: abort.signal },
        });
        for await (const chunk of response) {
          const text = chunk.text;
          if (text) {
            emitted = true;
            yield text;
          }
        }
        return;
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        const status = transientStatus(error);
        const retriable = status !== null && !emitted && attempt < RETRY_DELAYS_MS.length;
        if (!retriable) {
          this.logger.error(`Gemini request failed: ${message}`);
          throw new Error(`Gemini API error: ${message}`);
        }
        const delay = RETRY_DELAYS_MS[attempt];
        this.logger.warn(
          `Gemini answered ${status}, retrying in ${delay} ms (attempt ${attempt + 1} of ${RETRY_DELAYS_MS.length}).`,
        );
        await sleep(delay);
      } finally {
        clearTimeout(timer);
      }
    }
  }
}
