import { Inject, Injectable } from '@nestjs/common';
import type { AgentAction, AgentToolName, ChatRole } from '@aph/types';
import { AI_AGENT_STRATEGY, type AiAgentStrategy } from './ai/agent-strategy.interface';
import { buildAgentPrompt, extractToolCall, stripFences, TOOL_RESULT_MARKER } from './ai/prompt';
import { AgentToolRegistry } from './tools/agent-tool.registry';
import { localIso } from './tools/tool-io';

/** Hard cap on tool turns so a confused model can never loop forever (spec §7 latency). */
const MAX_TOOL_TURNS = 4;
const DEFAULT_REPLY = 'Done.';

export interface AgentHistoryMessage {
  role: ChatRole;
  content: string;
}

export type AgentStreamChunk =
  | { type: 'text'; delta: string }
  | { type: 'action'; action: AgentAction };

export interface AgentResult {
  content: string;
  actions: AgentAction[];
}

/**
 * The bounded agent loop. Each turn the model emits either a JSON tool call (buffered, executed
 * via the registry, result fed back) or a plain reply (streamed to the client live). Read tools
 * resolve before the model answers, so reads and post-action explanations are correct — a single
 * `{reply, actions}` envelope can't do that. Context is pre-loaded to keep most turns single-pass.
 */
@Injectable()
export class AgentOrchestratorService {
  constructor(
    @Inject(AI_AGENT_STRATEGY) private readonly ai: AiAgentStrategy,
    private readonly registry: AgentToolRegistry,
  ) {}

  async *run(
    userId: string,
    history: AgentHistoryMessage[],
    userText: string,
    locale?: string,
    pageContext?: string,
  ): AsyncGenerator<AgentStreamChunk, AgentResult> {
    // Local wall time with offset — "at 14:00" must mean the user's clock, never UTC.
    const nowIso = localIso(new Date());
    const contextBlock = await this.buildContext(userId);
    const toolCatalog = this.registry.catalog();
    const baseTranscript = this.renderHistory(history, userText);

    const actions: AgentAction[] = [];
    const turnLog: string[] = [];
    let replyText = '';

    for (let turn = 0; turn <= MAX_TOOL_TURNS; turn++) {
      const forceFinal = turn === MAX_TOOL_TURNS;
      const prompt = buildAgentPrompt({
        nowIso,
        contextBlock,
        toolCatalog,
        transcript: [baseTranscript, ...turnLog].join('\n'),
        forceFinal,
        locale,
        pageContext,
      });

      // Classify the turn from its first real character: '{' or '`' → tool call (buffer silently);
      // anything else → plain reply (forward deltas live for genuine streaming).
      let buffer = '';
      let mode: 'undecided' | 'tool' | 'reply' = forceFinal ? 'reply' : 'undecided';
      for await (const delta of this.ai.stream({ prompt, lastUserMessage: userText })) {
        buffer += delta;
        if (mode === 'undecided') {
          const lead = stripFences(buffer).trimStart();
          if (lead === '') continue;
          mode = lead[0] === '{' || lead[0] === '`' ? 'tool' : 'reply';
          if (mode === 'reply') yield { type: 'text', delta: buffer.replace(/^\s+/, '') };
          continue;
        }
        if (mode === 'reply') yield { type: 'text', delta };
      }

      if (mode === 'reply') {
        replyText = buffer.trim();
        break;
      }

      const call = extractToolCall(buffer);
      if (!call) {
        // Buffered turn wasn't a valid tool call — treat it as the reply rather than erroring.
        replyText = stripFences(buffer).trim();
        if (replyText) yield { type: 'text', delta: replyText };
        break;
      }

      const { action, observation } = await this.execute(userId, call);
      actions.push(action);
      yield { type: 'action', action };
      turnLog.push(`Assistant (tool call): ${JSON.stringify(call)}`);
      turnLog.push(`${TOOL_RESULT_MARKER} ${call.tool}: ${observation}`);
    }

    return { content: replyText || DEFAULT_REPLY, actions };
  }

  private async execute(
    userId: string,
    call: { tool: string; input: Record<string, unknown> },
  ): Promise<{ action: AgentAction; observation: string }> {
    const tool = this.registry.get(call.tool);
    if (!tool) {
      return {
        action: { tool: call.tool as AgentToolName, ok: false, summary: `Unknown tool: ${call.tool}.` },
        observation: `Error: tool "${call.tool}" does not exist.`,
      };
    }
    const result = await tool.execute({ userId }, call.input);
    return {
      action: {
        tool: tool.name,
        ok: result.ok,
        summary: result.summary,
        entityKind: result.entityKind,
        entityId: result.entityId,
        uiAction: result.uiAction,
      },
      observation: result.observation,
    };
  }

  private renderHistory(history: AgentHistoryMessage[], userText: string): string {
    const lines = history.map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`);
    lines.push(`User: ${userText}`);
    return lines.join('\n');
  }

  /**
   * Pre-loads tasks, today's schedule, categories, invitations and contacts so the model rarely
   * needs read tools. Contacts matter most: resolving a guest name like "Marko" to an email used
   * to cost a whole tool turn mid-form, which derailed the create flow.
   */
  private async buildContext(userId: string): Promise<string> {
    const parts: string[] = [];
    const tasks = this.registry.get('list_tasks');
    if (tasks) parts.push((await tasks.execute({ userId }, { open_only: true })).observation);
    const schedule = this.registry.get('get_schedule');
    if (schedule) parts.push((await schedule.execute({ userId }, {})).observation);
    const categories = this.registry.get('list_categories');
    if (categories) parts.push((await categories.execute({ userId }, {})).observation);
    const invitations = this.registry.get('list_invitations');
    if (invitations) parts.push((await invitations.execute({ userId }, {})).observation);
    const contacts = this.registry.get('list_contacts');
    if (contacts) parts.push(`CONTACTS (name -> email, use these for guests/invites): ${(await contacts.execute({ userId }, {})).observation}`);
    return parts.join('\n\n') || 'No context available.';
  }
}
