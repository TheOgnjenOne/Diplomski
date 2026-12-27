import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class DeclineInvitationTool implements AgentTool {
  readonly name: AgentToolName = 'decline_invitation';
  readonly description = 'Declines a calendar event invitation (RSVP no). Use list_invitations to find the invitation_id first.';
  readonly parameters = 'invitation_id (string, required)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const id = typeof input.invitation_id === 'string' ? input.invitation_id : null;
      if (!id) return { ok: false, summary: 'invitation_id is required.', observation: 'Error: missing invitation_id.' };
      const inv = await this.guests.respond(id, ctx.userId, 'declined');
      return {
        ok: true,
        summary: `Declined invitation to "${inv.event.title}".`,
        observation: `RSVP declined for "${inv.event.title}".`,
      };
    } catch (error) {
      return toToolError('Decline invitation', error);
    }
  }
}
