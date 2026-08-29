import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiEditTaskTool implements AgentTool {
  readonly name = 'ui_edit_task' as const;
  readonly description = 'Opens the task edit dialog for a specific task.';
  readonly parameters = 'task_id (required): Id of the task to edit (from list_tasks).';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) {
      return Promise.resolve({ ok: false, summary: 'Missing task_id.', observation: 'Parameter "task_id" is required.' });
    }
    return Promise.resolve({
      ok: true,
      summary: `Opened task editor.`,
      observation: `UI: edit task "${taskId}" dispatched.`,
      uiAction: { type: 'edit_task' as const, taskId },
    });
  }
}
