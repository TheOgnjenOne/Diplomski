import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiNewTaskTool implements AgentTool {
  readonly name = 'ui_new_task' as const;
  readonly description = 'Opens the new-task creation dialog, optionally pre-filling the title.';
  readonly parameters = 'title (optional): Pre-fill the task title field.';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const title = asString(input.title);
    return Promise.resolve({
      ok: true,
      summary: 'Opened new task dialog.',
      observation: 'UI: new task dialog dispatched.',
      uiAction: { type: 'new_task' as const, ...(title ? { title } : {}) },
    });
  }
}
