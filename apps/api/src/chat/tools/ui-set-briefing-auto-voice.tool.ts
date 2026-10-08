import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, toToolError } from './tool-io';

@Injectable()
export class UiSetBriefingAutoVoiceTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_briefing_auto_voice';
  readonly description =
    'Turns "auto-start voice after briefing" on or off (Settings → Voice). Only takes effect while the morning briefing itself is enabled.';
  readonly parameters = 'enabled (boolean, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const enabled = asBoolean(input.enabled);
      if (enabled === undefined) {
        return { ok: false, summary: 'Invalid enabled.', observation: 'Error: enabled must be a boolean.' };
      }
      return {
        ok: true,
        summary: `Auto-start voice after briefing ${enabled ? 'enabled' : 'disabled'}.`,
        observation: `Auto-start voice after briefing is now ${enabled ? 'on' : 'off'}.`,
        uiAction: { type: 'set_briefing_auto_voice', enabled },
      };
    } catch (error) {
      return toToolError('Set briefing auto-voice', error);
    }
  }
}
