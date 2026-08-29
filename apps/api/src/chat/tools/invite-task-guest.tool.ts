import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class InviteTaskGuestTool implements AgentTool {
  readonly name: AgentToolName = 'invite_task_guest';
  readonly description =
    'Invites a registered user (by email) to collaborate on a task the current user owns. The task must already exist — create it first, then invite.';
  readonly parameters = 'task_id (string, required), email (string, required)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    const email = asString(input.email);
    if (!taskId) return missingParam('Invite task guest', 'task_id');
    if (!email) return missingParam('Invite task guest', 'email');
    try {
      const guest = await this.guests.invite(taskId, ctx.userId, email.trim());
      return {
        ok: true,
        summary: `Invited ${email} to task.`,
        observation: `Success: invited ${guest.user.fullName ?? guest.user.email} (${guest.user.email}) to task id=${taskId}.`,
        entityKind: 'task',
        entityId: taskId,
      };
    } catch (error) {
      return toToolError('Invite task guest', error);
    }
  }
}
