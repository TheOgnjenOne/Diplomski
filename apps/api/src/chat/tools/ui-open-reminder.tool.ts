import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiOpenReminderTool implements AgentTool {
  readonly name = 'ui_open_reminder' as const;
  readonly description = 'Navigates to the reminders page and opens an existing reminder for editing.';
  readonly parameters = 'reminder_id (required): Id of the reminder to open.';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const reminderId = asString(input.reminder_id);
    if (!reminderId) {
      return Promise.resolve({ ok: false, summary: 'Missing reminder_id.', observation: 'Parameter "reminder_id" is required.' });
    }
    return Promise.resolve({
      ok: true,
      summary: 'Opened reminder.',
      observation: `UI: open reminder "${reminderId}" dispatched.`,
      uiAction: { type: 'open_reminder' as const, reminderId },
    });
  }
}
