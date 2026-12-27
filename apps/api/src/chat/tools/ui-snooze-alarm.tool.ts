import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiSnoozeAlarmTool implements AgentTool {
  readonly name: AgentToolName = 'ui_snooze_alarm';
  readonly description = 'Snoozes the currently-ringing reminder alarm; it will ring again after the given minutes (default 10).';
  readonly parameters = 'minutes (number, optional — snooze duration; defaults to 10)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const raw = input.minutes;
    const minutes = typeof raw === 'number' ? raw : typeof raw === 'string' ? parseInt(raw, 10) : NaN;
    const valid = Number.isFinite(minutes) && minutes > 0 ? minutes : undefined;
    return {
      ok: true,
      summary: valid ? `Alarm snoozed ${valid}m.` : 'Alarm snoozed.',
      observation: `The reminder alarm was snoozed for ${valid ?? 10} minutes.`,
      uiAction: { type: 'snooze_alarm', ...(valid ? { minutes: valid } : {}) },
    };
  }
}
