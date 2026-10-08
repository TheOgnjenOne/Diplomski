import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { localIso, toToolError } from './tool-io';

@Injectable()
export class ListInvitationsTool implements AgentTool {
  readonly name: AgentToolName = 'list_invitations';
  readonly description =
    "Lists the user's CALENDAR EVENT invitations (pending, accepted, or declined) — includes organizer, event title, and time. " +
    'For task-collaboration invitations, use list_task_invitations instead.';
  readonly parameters = '(no parameters)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const invitations = await this.guests.listInvitations(ctx.userId);
      if (!invitations.length) {
        return { ok: true, summary: 'No invitations.', observation: 'The user has no calendar event invitations.' };
      }
      const lines = invitations.map(
        (inv) =>
          `- id=${inv.id} | status=${inv.status}` +
          ` | event="${inv.event.title}"` +
          ` | start=${localIso(inv.event.startTime)}` +
          (inv.event.endTime ? ` | end=${localIso(inv.event.endTime)}` : '') +
          ` | organizer=${inv.event.user.fullName ?? inv.event.user.email}`,
      );
      return {
        ok: true,
        summary: `Invitations loaded: ${invitations.length}.`,
        observation: `Event invitations (${invitations.length}):\n${lines.join('\n')}`,
      };
    } catch (error) {
      return toToolError('List invitations', error);
    }
  }
}
