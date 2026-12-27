import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, toToolError } from './tool-io';

@Injectable()
export class UiSetWakeWordEnabledTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_wake_word_enabled';
  readonly description =
    'Turns the hands-free wake word listener on or off (Settings → Voice, Chrome only). When on, saying the wake word starts a voice session.';
  readonly parameters = 'enabled (boolean, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const enabled = asBoolean(input.enabled);
      if (enabled === undefined) {
        return { ok: false, summary: 'Invalid enabled.', observation: 'Error: enabled must be a boolean.' };
      }
      return {
        ok: true,
        summary: `Wake word ${enabled ? 'enabled' : 'disabled'}.`,
        observation: `Wake word listening is now ${enabled ? 'on' : 'off'}.`,
        uiAction: { type: 'set_wake_word_enabled', enabled },
      };
    } catch (error) {
      return toToolError('Set wake word enabled', error);
    }
  }
}
