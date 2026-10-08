import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class ListSentInvitationsTool implements AgentTool {
  readonly name: AgentToolName = 'list_sent_invitations';
  readonly description =
    'Lists task-collaborator invitations the user has SENT (who they invited and whether each accepted). Complements list_task_invitations, which shows RECEIVED task invitations.';
  readonly parameters = '(no parameters)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const sent = await this.guests.listSentInvitations(ctx.userId);
      if (!sent.length) {
        return { ok: true, summary: 'No sent invitations.', observation: 'The user has not sent any task invitations.' };
      }
      const lines = sent.map(
        (s) => `- task="${s.task.title}" | invited=${s.user.fullName ?? s.user.email} (${s.user.email}) | status=${s.status}`,
      );
      return {
        ok: true,
        summary: `Sent invitations: ${sent.length}.`,
        observation: `Sent task invitations (${sent.length}):\n${lines.join('\n')}`,
      };
    } catch (error) {
      return toToolError('List sent invitations', error);
    }
  }
}
