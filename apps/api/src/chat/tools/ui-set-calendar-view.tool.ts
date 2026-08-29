import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiSetCalendarViewTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_calendar_view';
  readonly description = 'Switches the calendar between week, day, and month views.';
  readonly parameters = 'view (string, required) — "week", "day", or "month"';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const VIEWS = ['week', 'day', 'month'] as const;
      const view = VIEWS.includes(input.view as typeof VIEWS[number]) ? input.view as typeof VIEWS[number] : null;
      if (!view) return { ok: false, summary: 'view must be "week", "day", or "month".', observation: 'Invalid view.' };
      return {
        ok: true,
        summary: `Calendar switched to ${view} view.`,
        observation: `Calendar view is now ${view}.`,
        uiAction: { type: 'set_calendar_view', view },
      };
    } catch (error) {
      return toToolError('Set calendar view', error);
    }
  }
}
