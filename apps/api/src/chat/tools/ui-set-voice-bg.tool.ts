import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiSetVoiceBgTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_voice_bg';
  readonly description =
    'Changes the voice session background visual: "aura" shows a subtle pulsing glow, "full" shows an immersive full-screen wave animation.';
  readonly parameters = 'mode (string, required — "aura" or "full")';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const mode = input.mode;
      if (mode !== 'aura' && mode !== 'full') {
        return { ok: false, summary: 'Invalid mode.', observation: 'Error: mode must be "aura" or "full".' };
      }
      return {
        ok: true,
        summary: `Voice background set to ${mode}.`,
        observation: `Voice session background is now "${mode}".`,
        uiAction: { type: 'set_voice_bg', mode },
      };
    } catch (error) {
      return toToolError('Set voice background', error);
    }
  }
}
