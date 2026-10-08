import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class AcceptTaskInvitationTool implements AgentTool {
  readonly name: AgentToolName = 'accept_task_invitation';
  readonly description =
    'Accepts a task-collaboration invitation the user received. Use list_task_invitations to find the invitation_id first.';
  readonly parameters = 'invitation_id (string, required)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.invitation_id);
    if (!id) return missingParam('Accept task invitation', 'invitation_id');
    try {
      const inv = await this.guests.respond(id, ctx.userId, 'accepted');
      return {
        ok: true,
        summary: `Accepted invitation to collaborate on "${inv.task.title}".`,
        observation: `Task-collaboration invitation accepted for "${inv.task.title}".`,
      };
    } catch (error) {
      return toToolError('Accept task invitation', error);
    }
  }
}
