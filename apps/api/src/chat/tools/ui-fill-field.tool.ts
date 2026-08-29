import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiFillFieldTool implements AgentTool {
  readonly name: AgentToolName = 'ui_fill_field';
  readonly description =
    'Fills a specific field in the currently-open form dialog (event or task). Call multiple times to fill several fields one by one so the user sees live editing.';
  readonly parameters =
    'field (string) — task: title, description, status (pending|in_progress|done), priority (low|medium|high), dueDate (ISO), categoryId, showOnCalendar ("true"/"false"), isPrivate ("true"/"false"); ' +
    'event: title, startTime (ISO), endTime (ISO), location, description, isAllDay ("true"/"false"), recurrencePreset (none|daily|weekly|weekdays|monthly), recurrenceUntil (ISO date), isPrivate ("true"/"false"), reminder_enabled ("true"/"false"), reminder_offset (minutes: 0|5|10|15|30|60|1440), reminder_channel_in_app ("true"/"false"), reminder_channel_email ("true"/"false"); ' +
    'reminder: reminderTime (ISO), message. value (string)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const field = typeof input.field === 'string' ? input.field : null;
      const value = typeof input.value === 'string' ? input.value : null;
      if (!field || value === null) {
        return { ok: false, summary: 'field and value are required.', observation: 'Error: field and value are required.' };
      }
      return {
        ok: true,
        summary: `Filled "${field}".`,
        // Do NOT let the model claim success from this alone — the tool only DISPATCHES the change
        // to the open form. It must confirm from the CURRENT VIEW before telling the user (BUG-16).
        observation:
          `Dispatched fill of "${field}" = "${value}" to the open form. This does not by itself ` +
          `prove the field is set — verify from the CURRENT VIEW / form state before claiming it was filled.`,
        uiAction: { type: 'fill_field', field, value },
      };
    } catch (error) {
      return toToolError('Fill field', error);
    }
  }
}
