import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { UsersService } from '../../users/users.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateProfileTool implements AgentTool {
  readonly name: AgentToolName = 'update_profile';
  readonly description = "Updates the user's display name (full name).";
  readonly parameters = 'full_name (required, new display name)';

  constructor(private readonly users: UsersService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const fullName = asString(input.full_name);
    if (!fullName) return missingParam('Update profile', 'full_name');
    try {
      const user = await this.users.updateProfile(ctx.userId, fullName);
      return {
        ok: true,
        summary: `Profile updated to '${user.fullName}'.`,
        observation: `Success: updated full name to '${user.fullName}'.`,
      };
    } catch (error) {
      return toToolError('Update profile', error);
    }
  }
}
