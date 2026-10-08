import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { SearchService } from '../../search/search.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class SearchAllTool implements AgentTool {
  readonly name: AgentToolName = 'search_all';
  readonly description =
    "Full-text search across the user's tasks, calendar events, and reminders at once by keyword — the same search " +
    "the app's search bar (Cmd+K) uses. Prefer list_tasks/list_events/list_reminders when you already know the kind " +
    "of item; use this when the user names a keyword and you don't know which kind it is.";
  readonly parameters = 'query (string, required — at least 2 characters)';

  constructor(private readonly search: SearchService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const query = asString(input.query);
    if (!query) return missingParam('Search', 'query');
    try {
      const result = await this.search.search(ctx.userId, query);
      const total = result.tasks.length + result.events.length + result.reminders.length;
      if (!total) {
        return { ok: true, summary: `No results for "${query}".`, observation: `No tasks, events, or reminders match "${query}".` };
      }
      const parts: string[] = [];
      if (result.tasks.length) {
        parts.push(`Tasks (${result.tasks.length}):\n${result.tasks.map((t) => `- id=${t.id} | "${t.title}" | status=${t.status}`).join('\n')}`);
      }
      if (result.events.length) {
        parts.push(`Events (${result.events.length}):\n${result.events.map((e) => `- id=${e.id} | "${e.title}" | start=${e.startTime}`).join('\n')}`);
      }
      if (result.reminders.length) {
        parts.push(`Reminders (${result.reminders.length}):\n${result.reminders.map((r) => `- id=${r.id} | "${r.message ?? '(no message)'}"`).join('\n')}`);
      }
      return {
        ok: true,
        summary: `Found ${total} result(s) for "${query}".`,
        observation: parts.join('\n\n'),
      };
    } catch (error) {
      return toToolError('Search', error);
    }
  }
}
