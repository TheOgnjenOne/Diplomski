import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiSetTasksViewTool implements AgentTool {
  readonly name = 'ui_set_tasks_view' as const;
  readonly description = 'Switches the tasks page between kanban (column) and list (grouped by category) view.';
  readonly parameters = 'view (required): "kanban" or "list".';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const view = input.view === 'kanban' || input.view === 'list' ? input.view : null;
    if (!view) {
      return Promise.resolve({ ok: false, summary: 'Invalid view.', observation: 'Parameter "view" must be "kanban" or "list".' });
    }
    return Promise.resolve({
      ok: true,
      summary: `Tasks view set to ${view}.`,
      observation: `UI: set tasks view to "${view}" dispatched.`,
      uiAction: { type: 'set_tasks_view' as const, view },
    });
  }
}
