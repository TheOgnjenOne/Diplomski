import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { UpdateCalendarEventDto } from '../../calendar/dto/update-calendar-event.dto';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asDateArg, asString, badDate, dateIso, localIso, masterEventId, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateCalendarEventTool implements AgentTool {
  readonly name: AgentToolName = 'update_calendar_event';
  readonly description =
    'Reschedules or edits an existing calendar event. Only the provided fields change. For a recurring event, editing applies to the whole series.';
  readonly parameters =
    'event_id (required — use the part before "@" for recurring occurrences), title, start_time (ISO 8601), end_time (ISO 8601),' +
    ' location, description, is_all_day (boolean), is_private (boolean),' +
    ' recurrence_rule (FREQ=DAILY|FREQ=WEEKLY|FREQ=WEEKLY;BYDAY=…|FREQ=MONTHLY), recurrence_until (ISO date)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const rawId = asString(input.event_id);
    if (!rawId) return missingParam('Edit event', 'event_id');
    const eventId = masterEventId(rawId);
    const dto: UpdateCalendarEventDto = {};
    const title = asString(input.title);
    if (title) dto.title = title;
    const startTime = asDateArg(input.start_time);
    if (startTime && !startTime.ok) return badDate('Edit event', 'start_time', startTime.error);
    const startIso = dateIso(startTime);
    if (startIso) dto.startTime = startIso;
    const endTime = asDateArg(input.end_time);
    if (endTime && !endTime.ok) return badDate('Edit event', 'end_time', endTime.error);
    const endIso = dateIso(endTime);
    if (endIso) dto.endTime = endIso;
    const location = asString(input.location);
    if (location) dto.location = location;
    const description = asString(input.description);
    if (description) dto.description = description;
    const recurrenceRule = asString(input.recurrence_rule);
    if (recurrenceRule !== undefined) dto.recurrenceRule = recurrenceRule;
    const recurrenceUntil = asDateArg(input.recurrence_until);
    if (recurrenceUntil && !recurrenceUntil.ok) {
      return badDate('Edit event', 'recurrence_until', recurrenceUntil.error);
    }
    const untilIso = dateIso(recurrenceUntil);
    if (untilIso !== undefined) dto.recurrenceUntil = untilIso;
    const isAllDay = asBoolean(input.is_all_day);
    if (isAllDay !== undefined) dto.isAllDay = isAllDay;
    const isPrivate = asBoolean(input.is_private);
    if (isPrivate !== undefined) dto.isPrivate = isPrivate;
    if (Object.keys(dto).length === 0) {
      return missingParam('Edit event', 'title|start_time|end_time|location|description|is_all_day|is_private|recurrence_rule');
    }
    try {
      const event = await this.events.update(eventId, ctx.userId, dto);
      return {
        ok: true,
        summary: `Updated event '${event.title}'.`,
        observation: `Success: event id=${event.id}, '${event.title}', start=${localIso(event.startTime)}, end=${localIso(event.endTime)}.`,
        entityKind: 'event',
        entityId: event.id,
      };
    } catch (error) {
      return toToolError('Edit event', error);
    }
  }
}
