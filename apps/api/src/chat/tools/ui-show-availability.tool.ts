import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam } from './tool-io';

@Injectable()
export class UiShowAvailabilityTool implements AgentTool {
  readonly name: AgentToolName = 'ui_show_availability';
  readonly description =
    'Visually shows a contact\'s availability: navigates the calendar to the given day and overlays that contact\'s busy blocks. Chain after ui_navigate(calendar). Use get_availability for the raw times.';
  readonly parameters =
    'email (required), date (YYYY-MM-DD, required), end_date (YYYY-MM-DD, optional)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email);
    const date = asString(input.date);
    if (!email) return missingParam('Show availability', 'email');
    if (!date) return missingParam('Show availability', 'date');
    const endDate = asString(input.end_date);
    return {
      ok: true,
      summary: `Showing ${email}'s availability.`,
      observation: `Calendar now shows ${email}'s busy blocks on ${date}${endDate ? `–${endDate}` : ''}.`,
      uiAction: { type: 'show_availability', email, date, ...(endDate ? { endDate } : {}) },
    };
  }
}
