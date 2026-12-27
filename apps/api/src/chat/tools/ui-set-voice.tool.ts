import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

const VOICES = ['Zephyr', 'Aoede', 'Kore'] as const;
type VoiceName = (typeof VOICES)[number];

@Injectable()
export class UiSetVoiceTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_voice';
  readonly description =
    'Changes the AI voice used during live voice sessions. Available voices: Zephyr (gentle), Aoede (expressive), Kore (precise).';
  readonly parameters = 'name (string, required — "Zephyr", "Aoede", or "Kore")';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const name = input.name as string;
      if (!VOICES.includes(name as VoiceName)) {
        return { ok: false, summary: 'Invalid voice.', observation: 'Error: name must be "Zephyr", "Aoede", or "Kore".' };
      }
      return {
        ok: true,
        summary: `Voice changed to ${name}.`,
        observation: `AI voice is now set to ${name}.`,
        uiAction: { type: 'set_voice', name: name as VoiceName },
      };
    } catch (error) {
      return toToolError('Set voice', error);
    }
  }
}
