import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiOpenTaskTool implements AgentTool {
  readonly name = 'ui_open_task' as const;
  readonly description = 'Opens a task in view/edit mode by navigating to the tasks page and opening its form.';
  readonly parameters = 'task_id (required): Id of the task to open (from list_tasks).';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) {
      return Promise.resolve({ ok: false, summary: 'Missing task_id.', observation: 'Parameter "task_id" is required.' });
    }
    return Promise.resolve({
      ok: true,
      summary: `Opened task.`,
      observation: `UI: open task "${taskId}" dispatched.`,
      uiAction: { type: 'open_task' as const, taskId },
    });
  }
}
