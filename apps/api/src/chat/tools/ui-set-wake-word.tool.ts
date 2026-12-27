import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class UiSetWakeWordTool implements AgentTool {
  readonly name: AgentToolName = 'ui_set_wake_word';
  readonly description = 'Sets the hands-free wake word keyword (Settings → Voice, Chrome only).';
  readonly parameters = 'word (string, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const word = asString(input.word);
    if (!word) return missingParam('Set wake word', 'word');
    try {
      return {
        ok: true,
        summary: `Wake word set to "${word}".`,
        observation: `Wake word is now "${word}".`,
        uiAction: { type: 'set_wake_word', word },
      };
    } catch (error) {
      return toToolError('Set wake word', error);
    }
  }
}
