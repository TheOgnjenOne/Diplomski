import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiFilterPriorityTool implements AgentTool {
  readonly name = 'ui_filter_priority' as const;
  readonly description = 'Filters the tasks board/list to show only tasks with a specific priority.';
  readonly parameters = 'priority (required): One of "low", "medium", "high", or "" to show all.';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const priority = typeof input.priority === 'string' ? input.priority : null;
    if (priority === null) {
      return Promise.resolve({ ok: false, summary: 'Missing priority.', observation: 'Parameter "priority" is required.' });
    }
    return Promise.resolve({
      ok: true,
      summary: priority ? `Filtered by priority "${priority}".` : 'Cleared priority filter.',
      observation: `UI: filter by priority "${priority}" dispatched.`,
      uiAction: { type: 'filter_priority' as const, priority },
    });
  }
}
