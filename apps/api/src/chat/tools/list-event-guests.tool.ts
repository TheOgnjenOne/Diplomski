import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { EventGuestsService } from '../../calendar/event-guests.service';
import { toEventGuestDto } from '../../calendar/mappers/event-guest.mapper';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class ListEventGuestsTool implements AgentTool {
  readonly name: AgentToolName = 'list_event_guests';
  readonly description = 'Lists all guests (attendees) for a calendar event, including their email, name, and RSVP status.';
  readonly parameters = 'event_id (required)';

  constructor(private readonly guests: EventGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const eventId = asString(input.event_id);
    if (!eventId) return missingParam('List event guests', 'event_id');
    try {
      const rows = await this.guests.listGuests(eventId, ctx.userId);
      const guests = rows.map(toEventGuestDto);
      return {
        ok: true,
        summary: `Found ${guests.length} guest(s) for event.`,
        observation: JSON.stringify(guests),
      };
    } catch (error) {
      return toToolError('List event guests', error);
    }
  }
}
