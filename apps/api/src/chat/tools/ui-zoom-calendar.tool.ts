import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, toToolError } from './tool-io';

@Injectable()
export class UiZoomCalendarTool implements AgentTool {
  readonly name: AgentToolName = 'ui_zoom_calendar';
  readonly description = 'Zooms the calendar in or out (changes the row height so more or fewer hours are visible at once).';
  readonly parameters = 'direction (required) — "in" (taller rows, fewer hours visible) or "out" (shorter rows, more hours visible)';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const direction = asOneOf(input.direction, ['in', 'out'] as const);
      if (!direction) {
        return Promise.resolve({ ok: false, summary: 'Invalid direction.', observation: 'direction must be "in" or "out".' });
      }
      return Promise.resolve({
        ok: true,
        summary: `Calendar zoomed ${direction}.`,
        observation: `Calendar zoom ${direction} applied.`,
        uiAction: { type: 'calendar_zoom', direction },
      });
    } catch (error) {
      return Promise.resolve({ ok: false, summary: 'Zoom failed.', observation: String(error) });
    }
  }
}
