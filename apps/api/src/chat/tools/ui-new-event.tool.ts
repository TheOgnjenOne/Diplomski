import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiNewEventTool implements AgentTool {
  readonly name: AgentToolName = 'ui_new_event';
  readonly description =
    'Opens the create-event dialog on the calendar page, optionally pre-filled. Use this to start filling in an event with the user.';
  readonly parameters =
    'title (string), start_time (ISO 8601), end_time (ISO 8601), description (string), location (string) — all optional';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const str = (k: string): string | undefined =>
        typeof input[k] === 'string' ? (input[k] as string) : undefined;
      return {
        ok: true,
        summary: 'Opening new event form.',
        observation: 'Create event dialog opened.',
        uiAction: {
          type: 'new_event',
          title: str('title'),
          startTime: str('start_time'),
          endTime: str('end_time'),
          description: str('description'),
          location: str('location'),
        },
      };
    } catch (error) {
      return toToolError('New event', error);
    }
  }
}
