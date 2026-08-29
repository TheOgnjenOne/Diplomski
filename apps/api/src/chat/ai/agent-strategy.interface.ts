/**
 * Strategy seam (spec §5 / §2: pluggable AI service) for the text model behind the
 * agent. `MockAgentStrategy` is the default and needs no credentials; `ClaudeCliAgentStrategy`
 * drives the local Claude subscription CLI. Swapping providers means binding a different
 * class to this token — the orchestrator and tool loop never change.
 */
export const AI_AGENT_STRATEGY = Symbol('AI_AGENT_STRATEGY');

export interface AgentRequest {
  /** The fully-composed prompt (persona + tool catalog + context + transcript + protocol). */
  prompt: string;
  /** The latest user utterance, isolated so the mock can pattern-match without parsing the prompt. */
  lastUserMessage: string;
}

export interface AiAgentStrategy {
  /**
   * Streams one model turn as raw text deltas. The orchestrator decides, from the first
   * non-whitespace character, whether the turn is a JSON tool-call (buffered + parsed) or a
   * plain reply (forwarded to the client live) — so a strategy only needs to emit text.
   */
  stream(req: AgentRequest): AsyncIterable<string>;
}
