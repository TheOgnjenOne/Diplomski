import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeclineTaskInvitationTool implements AgentTool {
  readonly name: AgentToolName = 'decline_task_invitation';
  readonly description =
    'Declines a task-collaboration invitation the user received. Use list_task_invitations to find the invitation_id first.';
  readonly parameters = 'invitation_id (string, required)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.invitation_id);
    if (!id) return missingParam('Decline task invitation', 'invitation_id');
    try {
      const inv = await this.guests.respond(id, ctx.userId, 'declined');
      return {
        ok: true,
        summary: `Declined invitation to collaborate on "${inv.task.title}".`,
        observation: `Task-collaboration invitation declined for "${inv.task.title}".`,
      };
    } catch (error) {
      return toToolError('Decline task invitation', error);
    }
  }
}
