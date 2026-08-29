import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, masterEventId, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeleteCalendarEventTool implements AgentTool {
  readonly name: AgentToolName = 'delete_calendar_event';
  readonly description = 'Deletes (cancels) a calendar event the user owns. For recurring events, deletes the whole series.';
  readonly parameters = 'event_id (required — use the part before "@" for recurring occurrences)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const rawId = asString(input.event_id);
    if (!rawId) return missingParam('Delete event', 'event_id');
    const eventId = masterEventId(rawId);
    try {
      const event = await this.events.ownedOrThrow(eventId, ctx.userId);
      await this.events.remove(eventId, ctx.userId);
      return {
        ok: true,
        summary: `Deleted event '${event.title}'.`,
        observation: `Success: event id=${eventId} ('${event.title}') has been deleted.`,
      };
    } catch (error) {
      return toToolError('Delete event', error);
    }
  }
}
