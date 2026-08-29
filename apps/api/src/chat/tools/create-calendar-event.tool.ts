import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { CreateCalendarEventDto } from '../../calendar/dto/create-calendar-event.dto';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asString, localIso, missingParam, toToolError } from './tool-io';

@Injectable()
export class CreateCalendarEventTool implements AgentTool {
  readonly name: AgentToolName = 'create_calendar_event';
  readonly description = 'Schedules an event in the calendar.';
  readonly parameters =
    'title (required), start_time (ISO 8601, required), end_time (ISO 8601, required), location, description,' +
    ' is_all_day (boolean), is_private (boolean),' +
    ' recurrence_rule (one of: FREQ=DAILY | FREQ=WEEKLY | FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR | FREQ=MONTHLY),' +
    ' recurrence_until (ISO date, the last day of recurrence)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const title = asString(input.title);
    if (!title) return missingParam('Schedule event', 'title');
    const startTime = asString(input.start_time);
    if (!startTime) return missingParam('Schedule event', 'start_time');
    const endTime = asString(input.end_time);
    if (!endTime) return missingParam('Schedule event', 'end_time');
    try {
      const dto: CreateCalendarEventDto = {
        title,
        startTime,
        endTime,
        location: asString(input.location) ?? null,
        description: asString(input.description) ?? null,
        isAllDay: asBoolean(input.is_all_day),
        isPrivate: asBoolean(input.is_private),
        recurrenceRule: asString(input.recurrence_rule) ?? null,
        recurrenceUntil: asString(input.recurrence_until) ?? null,
      };
      const event = await this.events.create(ctx.userId, dto);
      return {
        ok: true,
        summary: `Scheduled event '${event.title}'.`,
        observation: `Success: created event id=${event.id}, '${event.title}', start=${localIso(event.startTime)}.`,
        entityKind: 'event',
        entityId: event.id,
      };
    } catch (error) {
      return toToolError('Schedule event', error);
    }
  }
}
