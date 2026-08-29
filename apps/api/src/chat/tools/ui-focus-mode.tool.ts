import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiFocusModeTool implements AgentTool {
  readonly name: AgentToolName = 'ui_focus_mode';
  readonly description =
    'Activates the Focus Timer overlay — shows a full-screen countdown for a deep-work session. Call AFTER create_calendar_event if you want to also block the time slot.';
  readonly parameters =
    'task_name (string, required — what the user is focusing on), duration_minutes (number, required — session length in minutes)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const taskName =
        typeof input.task_name === 'string' && input.task_name.trim()
          ? input.task_name.trim()
          : null;
      const rawDuration = input.duration_minutes;
      const durationMinutes =
        typeof rawDuration === 'number'
          ? rawDuration
          : typeof rawDuration === 'string'
          ? parseInt(rawDuration, 10)
          : NaN;

      if (!taskName) {
        return {
          ok: false,
          summary: 'Missing task name.',
          observation: 'Error: task_name is required.',
        };
      }
      if (isNaN(durationMinutes) || durationMinutes <= 0) {
        return {
          ok: false,
          summary: 'Invalid duration.',
          observation: 'Error: duration_minutes must be a positive number.',
        };
      }

      return {
        ok: true,
        summary: `Focus timer started: ${durationMinutes}m on "${taskName}".`,
        observation: `Focus timer overlay activated for ${durationMinutes} minutes on "${taskName}".`,
        uiAction: { type: 'start_focus', taskName, durationMinutes },
      };
    } catch (error) {
      return toToolError('Focus mode', error);
    }
  }
}
