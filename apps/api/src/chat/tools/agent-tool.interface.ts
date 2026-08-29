import type { AgentEntityKind, AgentToolName, AgentUiAction } from '@aph/types';

/** Everything a tool needs to act on behalf of — always the session owner, never model-supplied. */
export interface AgentToolContext {
  userId: string;
}

export interface AgentToolResult {
  /** False when the tool threw (limit hit, bad input, not found) — the model explains why to the user. */
  ok: boolean;
  /** Short Latin-script summary shown to the user as an executed-action chip. */
  summary: string;
  /** Fed back into the model's next turn — read tools return data here, write tools confirm the effect. */
  observation: string;
  /** Set by successful create/update tools so the UI can spotlight the affected card. */
  entityKind?: AgentEntityKind;
  entityId?: string;
  /** Set by UI-control tools — passed through to AgentAction so the client can dispatch it. */
  uiAction?: AgentUiAction;
}

/**
 * One agent-callable capability (spec §5.2). Each tool delegates to an existing domain service,
 * so the IDOR scoping and limits proven in earlier slices are reused verbatim.
 */
export interface AgentTool {
  readonly name: AgentToolName;
  readonly description: string;
  /** Parameter spec rendered into the prompt's tool catalog. */
  readonly parameters: string;
  execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult>;
}

/** Multi-injection token: every concrete tool binds to this, the registry collects them. */
export const AGENT_TOOLS = Symbol('AGENT_TOOLS');
