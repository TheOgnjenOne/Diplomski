import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiDismissAlarmTool implements AgentTool {
  readonly name: AgentToolName = 'ui_dismiss_alarm';
  readonly description = 'Dismisses the currently-ringing reminder alarm (stops the sound and closes the alert).';
  readonly parameters = '(no parameters)';

  async execute(_ctx: AgentToolContext): Promise<AgentToolResult> {
    return {
      ok: true,
      summary: 'Alarm dismissed.',
      observation: 'The ringing reminder alarm was dismissed.',
      uiAction: { type: 'dismiss_alarm' },
    };
  }
}
