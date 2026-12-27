import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, toToolError } from './tool-io';

@Injectable()
export class UiSetMorningBriefingTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_morning_briefing';
  readonly description =
    'Turns the morning briefing overlay on or off (Settings → Voice). When on, a stats overlay shows the first time the app opens each day.';
  readonly parameters = 'enabled (boolean, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const enabled = asBoolean(input.enabled);
      if (enabled === undefined) {
        return { ok: false, summary: 'Invalid enabled.', observation: 'Error: enabled must be a boolean.' };
      }
      return {
        ok: true,
        summary: `Morning briefing ${enabled ? 'enabled' : 'disabled'}.`,
        observation: `Morning briefing is now ${enabled ? 'on' : 'off'}.`,
        uiAction: { type: 'set_morning_briefing', enabled },
      };
    } catch (error) {
      return toToolError('Set morning briefing', error);
    }
  }
}
