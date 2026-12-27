import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class MaybeInvitationTool implements AgentTool {
  readonly name: AgentToolName = 'maybe_invitation';
  readonly description = 'RSVPs "maybe" to a calendar event invitation. Use list_invitations to find the invitation_id first.';
  readonly parameters = 'invitation_id (string, required)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const id = typeof input.invitation_id === 'string' ? input.invitation_id : null;
      if (!id) return { ok: false, summary: 'invitation_id is required.', observation: 'Error: missing invitation_id.' };
      const inv = await this.guests.respond(id, ctx.userId, 'maybe');
      return {
        ok: true,
        summary: `Responded "maybe" to invitation for "${inv.event.title}".`,
        observation: `RSVP set to maybe for "${inv.event.title}".`,
      };
    } catch (error) {
      return toToolError('Maybe invitation', error);
    }
  }
}
