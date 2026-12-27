import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiOpenTaskUpdatesTool implements AgentTool {
  readonly name: AgentToolName = 'ui_open_task_updates';
  readonly description =
    'Navigates to the Tasks page and opens the specified task\'s detail dialog on the Updates tab, showing the team comment thread.';
  readonly parameters = 'task_id (string, required — the id of the task whose updates to open)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const taskId = typeof input.task_id === 'string' ? input.task_id.trim() : '';
      if (!taskId) {
        return { ok: false, summary: 'Missing task_id.', observation: 'Error: task_id is required.' };
      }
      return {
        ok: true,
        summary: `Opened updates for task ${taskId}.`,
        observation: `Navigating to the task updates thread.`,
        uiAction: { type: 'open_task_updates', taskId },
      };
    } catch (error) {
      return toToolError('Open task updates', error);
    }
  }
}
