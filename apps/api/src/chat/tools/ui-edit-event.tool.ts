import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiEditEventTool implements AgentTool {
  readonly name: AgentToolName = 'ui_edit_event';
  readonly description = 'Opens the edit form for an existing calendar event so the user can review and save changes interactively.';
  readonly parameters = 'event_id (string, required) — the event to edit';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const eventId = typeof input.event_id === 'string' ? input.event_id : null;
      if (!eventId) return { ok: false, summary: 'event_id is required.', observation: 'Error: event_id is required.' };
      return {
        ok: true,
        summary: 'Opened event editor.',
        observation: 'Event edit form is now open.',
        uiAction: { type: 'edit_event', eventId },
      };
    } catch (error) {
      return toToolError('Edit event', error);
    }
  }
}
