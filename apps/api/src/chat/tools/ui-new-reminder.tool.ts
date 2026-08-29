import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiNewReminderTool implements AgentTool {
  readonly name = 'ui_new_reminder' as const;
  readonly description = 'Navigates to the reminders page and opens the new-reminder creation dialog.';
  readonly parameters = '(no parameters)';

  execute(_ctx: AgentToolContext, _input: Record<string, unknown>): Promise<AgentToolResult> {
    return Promise.resolve({
      ok: true,
      summary: 'Opened new reminder dialog.',
      observation: 'UI: new reminder dialog dispatched.',
      uiAction: { type: 'new_reminder' as const },
    });
  }
}
