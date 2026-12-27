import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { CreateCalendarEventDto } from '../../calendar/dto/create-calendar-event.dto';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asDateArg, asString, badDate, dateIso, localIso, missingParam, toToolError } from './tool-io';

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
    const start = asDateArg(input.start_time);
    if (!start) return missingParam('Schedule event', 'start_time');
    if (!start.ok) return badDate('Schedule event', 'start_time', start.error);
    const end = asDateArg(input.end_time);
    if (!end) return missingParam('Schedule event', 'end_time');
    if (!end.ok) return badDate('Schedule event', 'end_time', end.error);
    const until = asDateArg(input.recurrence_until);
    if (until && !until.ok) return badDate('Schedule event', 'recurrence_until', until.error);
    try {
      const dto: CreateCalendarEventDto = {
        title,
        startTime: start.iso,
        endTime: end.iso,
        location: asString(input.location) ?? null,
        description: asString(input.description) ?? null,
        isAllDay: asBoolean(input.is_all_day),
        isPrivate: asBoolean(input.is_private),
        recurrenceRule: asString(input.recurrence_rule) ?? null,
        recurrenceUntil: dateIso(until) ?? null,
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
