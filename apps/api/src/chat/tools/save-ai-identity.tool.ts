import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class SaveAiIdentityTool implements AgentTool {
  readonly name: AgentToolName = 'save_ai_identity';
  readonly description =
    'Saves the AI assistant\'s chosen name and the user\'s preferred nickname so they persist across sessions. Call when the user names the AI or asks it to remember their name.';
  readonly parameters =
    'ai_name (string, required — what the user wants to call the AI), user_nickname (string, required — what the AI should call the user)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const aiName = typeof input.ai_name === 'string' ? input.ai_name.trim() : '';
      const userNickname = typeof input.user_nickname === 'string' ? input.user_nickname.trim() : '';
      if (!aiName || !userNickname) {
        return { ok: false, summary: 'Missing names.', observation: 'Error: both "ai_name" and "user_nickname" are required.' };
      }
      return {
        ok: true,
        summary: `Identity saved — AI: ${aiName}, user: ${userNickname}.`,
        observation: `Names saved. I am "${aiName}" and I will call you "${userNickname}".`,
        uiAction: { type: 'save_ai_identity', aiName, userNickname },
      };
    } catch (error) {
      return toToolError('Save AI identity', error);
    }
  }
}
