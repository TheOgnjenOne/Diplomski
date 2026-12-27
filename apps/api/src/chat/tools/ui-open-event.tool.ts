import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiOpenEventTool implements AgentTool {
  readonly name: AgentToolName = 'ui_open_event';
  readonly description = 'Opens the detail view for a specific calendar event on the calendar page.';
  readonly parameters = 'event_id (string, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const eventId = typeof input.event_id === 'string' ? input.event_id : null;
      if (!eventId) return { ok: false, summary: 'event_id is required.', observation: 'Error: event_id is required.' };
      return {
        ok: true,
        summary: 'Opening event.',
        observation: 'Event detail opened.',
        uiAction: { type: 'open_event', eventId },
      };
    } catch (error) {
      return toToolError('Open event', error);
    }
  }
}
