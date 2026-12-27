import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiCloseModalTool implements AgentTool {
  readonly name: AgentToolName = 'ui_close_modal';
  readonly description = 'Closes any currently open modal dialog (event detail, event form, task form, etc.).';
  readonly parameters = '(no parameters)';

  async execute(_ctx: AgentToolContext, _input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      return {
        ok: true,
        summary: 'Closed modal.',
        observation: 'Modal closed.',
        uiAction: { type: 'close_modal' },
      };
    } catch (error) {
      return toToolError('Close modal', error);
    }
  }
}
