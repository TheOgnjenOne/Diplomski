import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

const masterEventId = (id: string): string => {
  const at = id.indexOf('@');
  return at >= 0 ? id.slice(0, at) : id;
};

@Injectable()
export class InviteToEventTool implements AgentTool {
  readonly name: AgentToolName = 'invite_to_event';
  readonly description = 'Invites a registered user (by email) to a calendar event that the current user owns.';
  readonly parameters = 'event_id (string, required), email (string, required)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const rawId = typeof input.event_id === 'string' ? input.event_id : null;
      const email = typeof input.email === 'string' ? input.email.trim() : null;
      if (!rawId || !email) {
        return { ok: false, summary: 'event_id and email are required.', observation: 'Error: missing parameters.' };
      }
      const eventId = masterEventId(rawId);
      await this.guests.invite(eventId, ctx.userId, email);
      return {
        ok: true,
        summary: `Invited ${email}.`,
        observation: `${email} was invited to the event.`,
        entityKind: 'event',
        entityId: eventId,
      };
    } catch (error) {
      return toToolError('Invite to event', error);
    }
  }
}
