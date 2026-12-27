import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam } from './tool-io';

@Injectable()
export class UiNavigateCalendarTool implements AgentTool {
  readonly name: AgentToolName = 'ui_navigate_calendar';
  readonly description =
    'Navigates the calendar view to a specific date (moves the cursor). Use after ui_navigate(calendar) to jump to a date.';
  readonly parameters = 'date (required, YYYY-MM-DD format)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const date = asString(input.date);
    if (!date) return missingParam('Navigate calendar', 'date');
    return {
      ok: true,
      summary: `Calendar navigated to ${date}.`,
      observation: `Success: navigated calendar to ${date}.`,
      uiAction: { type: 'navigate_calendar_to', date },
    };
  }
}
