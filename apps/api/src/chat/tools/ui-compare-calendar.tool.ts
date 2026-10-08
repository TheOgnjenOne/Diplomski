import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam } from './tool-io';

@Injectable()
export class UiCompareCalendarTool implements AgentTool {
  readonly name: AgentToolName = 'ui_compare_calendar';
  readonly description =
    'Opens the "Compare calendars" panel under the calendar grid and picks a contact in it, showing' +
    ' their upcoming events side by side with the user\'s own. The contact must be an accepted' +
    ' contact who shares their calendar. Chain after ui_navigate(calendar).';
  readonly parameters = 'email (required — the contact whose calendar to compare against)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email)?.trim();
    if (!email) return missingParam('Compare calendars', 'email');
    return {
      ok: true,
      summary: `Comparing calendars with ${email}.`,
      observation:
        `Opened the compare-calendars panel for ${email}. If that person is not an accepted contact` +
        ' who shares their calendar, the panel cannot select them — say so instead of claiming it worked.',
      uiAction: { type: 'compare_calendar', email },
    };
  }
}
