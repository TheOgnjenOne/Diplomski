import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, localDayLabel, localIso, toToolError } from './tool-io';

/** Bounds how many events are fed back into the model's context in one observation. */
const MAX_LISTED = 50;
const DEFAULT_RANGE_DAYS = 14;

@Injectable()
export class ListEventsTool implements AgentTool {
  readonly name: AgentToolName = 'list_events';
  readonly description =
    "Gets the user's calendar events in a date range (defaults to the next 14 days).";
  readonly parameters = 'from (YYYY-MM-DD, default today), to (YYYY-MM-DD, default from+14 days)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const from = this.parseDay(asString(input.from)) ?? this.today();
      const to =
        this.parseDay(asString(input.to)) ??
        new Date(from.getTime() + DEFAULT_RANGE_DAYS * 24 * 60 * 60 * 1000);
      const end = new Date(to.getTime() + 24 * 60 * 60 * 1000);
      // Owned events and accepted invitations, recurring series expanded inside the range.
      const inRange = (await this.events.listInRange(ctx.userId, from, end)).filter((e) => e.startTime >= from);
      const shown = inRange.slice(0, MAX_LISTED);
      const lines = shown.map(
        (e) =>
          `- id=${e.id} | ${e.title} | ${localIso(e.startTime)}–${localIso(e.endTime)}` +
          (e.isAllDay ? ' | all-day' : '') +
          (e.location ? ` | ${e.location}` : '') +
          (e.recurrenceParentId ? ` | recurring-series=${e.recurrenceParentId}` : '') +
          (e.userId !== ctx.userId ? ' | invited (read-only)' : ''),
      );
      const label = `${localDayLabel(from)}..${localDayLabel(to)}`;
      const observation = inRange.length
        ? `Events ${label} (${inRange.length}):\n${lines.join('\n')}`
        : `No events between ${label}.`;
      return { ok: true, summary: `Events loaded: ${inRange.length}.`, observation };
    } catch (error) {
      return toToolError('Get events', error);
    }
  }

  private today(): Date {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  /** Local-day start from "YYYY-MM-DD"; null when absent or unparseable. */
  private parseDay(value: string | undefined): Date | null {
    if (!value) return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }
}
