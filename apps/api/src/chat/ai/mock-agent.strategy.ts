import { Injectable } from '@nestjs/common';
import type { AgentRequest, AiAgentStrategy } from './agent-strategy.interface';
import { TOOL_RESULT_MARKER } from './prompt';

/**
 * Credential-free default so the app, demo, and tests run with no Claude CLI present.
 * It pattern-matches the user's message to emit a believable tool call (first turn) and a
 * plain reply once a tool has run — enough to exercise the loop, streaming, and actions UI.
 */
@Injectable()
export class MockAgentStrategy implements AiAgentStrategy {
  async *stream(req: AgentRequest): AsyncIterable<string> {
    // A tool already ran this turn → produce the final natural-language reply.
    if (req.prompt.includes(TOOL_RESULT_MARKER)) {
      yield 'Done — ';
      yield 'I performed the requested action and updated your data.';
      return;
    }

    const msg = req.lastUserMessage.toLowerCase();
    if (/(schedule|today|tomorrow|agenda)/.test(msg)) {
      yield JSON.stringify({ tool: 'get_schedule', input: {} });
      return;
    }
    if (/(list|tasks|show)/.test(msg)) {
      yield JSON.stringify({ tool: 'list_tasks', input: {} });
      return;
    }
    if (/(create|add|make|new).*task/.test(msg)) {
      const title = this.titleFrom(req.lastUserMessage);
      yield JSON.stringify({ tool: 'create_task', input: { title } });
      return;
    }

    // Default: a streamed plain reply (no tool).
    yield 'Hi! ';
    yield 'I can create tasks, schedule calendar events, and set reminders. ';
    yield "Tell me what you'd like me to do.";
  }

  private titleFrom(message: string): string {
    const quoted = message.match(/["'„]([^"'”]+)["'”]/);
    const after = message.match(/task\s+(.+)/i);
    return (quoted?.[1] ?? after?.[1] ?? 'New task').trim().slice(0, 80);
  }
}
