import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class LogoutTool implements AgentTool {
  readonly name: AgentToolName = 'logout';
  readonly description = 'Signs the user out of the application and redirects to the login page.';
  readonly parameters = '(none)';

  async execute(_ctx: AgentToolContext, _input: Record<string, unknown>): Promise<AgentToolResult> {
    return {
      ok: true,
      summary: 'Logged out.',
      observation: 'UI: signed the user out and redirected to login.',
      uiAction: { type: 'logout' },
    };
  }
}
