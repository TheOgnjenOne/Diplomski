import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiStopFocusTool implements AgentTool {
  readonly name: AgentToolName = 'ui_stop_focus';
  readonly description = 'Closes the Focus Timer overlay and ends the current focus session.';
  readonly parameters = '(no parameters)';

  async execute(_ctx: AgentToolContext): Promise<AgentToolResult> {
    return {
      ok: true,
      summary: 'Focus session ended.',
      observation: 'Focus timer overlay closed.',
      uiAction: { type: 'stop_focus' },
    };
  }
}
