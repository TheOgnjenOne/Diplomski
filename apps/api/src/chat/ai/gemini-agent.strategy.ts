import { Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';
import type { AgentRequest, AiAgentStrategy } from './agent-strategy.interface';

const TIMEOUT_MS = 60_000;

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

  async *stream(req: AgentRequest): AsyncIterable<string> {
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), TIMEOUT_MS);
    try {
      const response = await this.client.models.generateContentStream({
        model: this.model,
        contents: req.prompt,
        config: { abortSignal: abort.signal },
      });
      for await (const chunk of response) {
        const text = chunk.text;
        if (text) yield text;
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Gemini request failed: ${message}`);
      throw new Error(`Gemini API error: ${message}`);
    } finally {
      clearTimeout(timer);
    }
  }
}
