import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, localDayLabel, localIso, toToolError } from './tool-io';

@Injectable()
export class GetScheduleTool implements AgentTool {
  readonly name: AgentToolName = 'get_schedule';
  readonly description = 'Gets the schedule of events for a specific day (defaults to today).';
  readonly parameters = 'date (YYYY-MM-DD; if omitted, today is used)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const day = this.startOfDay(asString(input.date));
      const next = new Date(day.getTime() + 24 * 60 * 60 * 1000);
      // Owned events and accepted invitations alike — a meeting someone else organised is still
      // part of the user's day.
      const onDay = await this.events.listInRange(ctx.userId, day, next);
      const label = localDayLabel(day);
      const lines = onDay.map(
        (e) =>
          `- id=${e.id} | ${localIso(e.startTime)}–${localIso(e.endTime)} | ${e.title}` +
          (e.location ? ` | ${e.location}` : '') +
          (e.userId !== ctx.userId ? ' | invited (read-only)' : ''),
      );
      const observation = onDay.length
        ? `Schedule for ${label} (${onDay.length}):\n${lines.join('\n')}`
        : `No events for ${label}.`;
      return { ok: true, summary: `Schedule for ${label}: ${onDay.length} events.`, observation };
    } catch (error) {
      return toToolError('Get schedule', error);
    }
  }

  /** Local-day start, matching the calendar grid's local-time bucketing. */
  private startOfDay(date: string | undefined): Date {
    const base = date ? new Date(date) : new Date();
    if (Number.isNaN(base.getTime())) return this.startOfDay(undefined);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate());
  }
}
