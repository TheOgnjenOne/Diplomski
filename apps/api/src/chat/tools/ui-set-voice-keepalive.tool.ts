import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, toToolError } from './tool-io';

@Injectable()
export class UiSetVoiceKeepaliveTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_voice_keepalive';
  readonly description =
    'Turns voice-session keepalive on or off (Settings → Voice). When on, activity resets the 60s idle timer instead of disconnecting the voice session.';
  readonly parameters = 'enabled (boolean, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const enabled = asBoolean(input.enabled);
      if (enabled === undefined) {
        return { ok: false, summary: 'Invalid enabled.', observation: 'Error: enabled must be a boolean.' };
      }
      return {
        ok: true,
        summary: `Voice keepalive ${enabled ? 'enabled' : 'disabled'}.`,
        observation: `Voice keepalive is now ${enabled ? 'on' : 'off'}.`,
        uiAction: { type: 'set_voice_keepalive', enabled },
      };
    } catch (error) {
      return toToolError('Set voice keepalive', error);
    }
  }
}
