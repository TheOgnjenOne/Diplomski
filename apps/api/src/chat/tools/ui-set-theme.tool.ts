import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class UiSetThemeTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_theme';
  readonly description =
    'Switches the app color theme. Call when the user asks to change to dark or light mode.';
  readonly parameters = 'mode (string, required — "dark" or "light")';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const mode = input.mode;
      if (mode !== 'dark' && mode !== 'light') {
        return { ok: false, summary: 'Invalid mode.', observation: 'Error: mode must be "dark" or "light".' };
      }
      return {
        ok: true,
        summary: `Theme switched to ${mode} mode.`,
        observation: `App theme is now ${mode}.`,
        uiAction: { type: 'set_theme', mode },
      };
    } catch (error) {
      return toToolError('Set theme', error);
    }
  }
}
