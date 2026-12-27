import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class ListTaskInvitationsTool implements AgentTool {
  readonly name: AgentToolName = 'list_task_invitations';
  readonly description =
    'Lists task-collaboration invitations the user has RECEIVED (pending, accepted, or declined) — who assigned the task and its title. ' +
    'Separate from list_invitations, which covers calendar event invitations only, and from list_sent_invitations, which covers task invitations the user SENT.';
  readonly parameters = '(no parameters)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const invitations = await this.guests.listInvitations(ctx.userId);
      if (!invitations.length) {
        return { ok: true, summary: 'No task invitations.', observation: 'The user has no received task-collaboration invitations.' };
      }
      const lines = invitations.map(
        (inv) =>
          `- id=${inv.id} | status=${inv.status} | task="${inv.task.title}" | assigned_by=${inv.task.user.fullName ?? inv.task.user.email}`,
      );
      return {
        ok: true,
        summary: `Task invitations loaded: ${invitations.length}.`,
        observation: `Received task-collaboration invitations (${invitations.length}):\n${lines.join('\n')}`,
      };
    } catch (error) {
      return toToolError('List task invitations', error);
    }
  }
}
