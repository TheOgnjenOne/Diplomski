import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class RemoveFromEventTool implements AgentTool {
  readonly name: AgentToolName = 'remove_from_event';
  readonly description = 'Removes a guest (invitation) from a calendar event. Only the organizer can remove guests.';
  readonly parameters = 'event_id (required), guest_id (required — the invitation/guest record id)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const eventId = asString(input.event_id);
    const guestId = asString(input.guest_id);
    if (!eventId) return missingParam('Remove from event', 'event_id');
    if (!guestId) return missingParam('Remove from event', 'guest_id');
    try {
      await this.guests.removeGuest(eventId, ctx.userId, guestId);
      return {
        ok: true,
        summary: 'Removed guest from event.',
        observation: `Success: removed guest id=${guestId} from event id=${eventId}.`,
      };
    } catch (error) {
      return toToolError('Remove from event', error);
    }
  }
}
