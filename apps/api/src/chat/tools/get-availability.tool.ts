import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, localDayLabel, missingParam, toToolError } from './tool-io';

/** Cap the multi-day scan so a huge range can't fan out into hundreds of free/busy lookups. */
const MAX_DAYS = 14;

@Injectable()
export class GetAvailabilityTool implements AgentTool {
  readonly name: AgentToolName = 'get_availability';
  readonly description =
    'Gets a contact\'s free/busy status for one day OR a date range. Returns busy blocks (times only, no titles). ' +
    'The contact must be a registered user — use their email.';
  readonly parameters =
    'email (required), date (YYYY-MM-DD; if omitted, today), end_date (YYYY-MM-DD, optional — scans date..end_date inclusive, up to 14 days)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email);
    if (!email) return missingParam('Get availability', 'email');

    try {
      const start = this.startOfDay(asString(input.date));
      const endInput = asString(input.end_date);
      const end = endInput ? this.startOfDay(endInput) : start;
      const days = this.dayRange(start, end);

      const perDay = await Promise.all(
        days.map(async (day) => {
          const result = await this.events.freeBusy(email, day.toISOString());
          return { day, fullName: result.fullName, busy: result.busy };
        }),
      );
      const name = perDay.find((d) => d.fullName)?.fullName ?? email;

      if (days.length === 1) {
        const only = perDay[0];
        const label = localDayLabel(only.day);
        if (only.busy.length === 0) {
          return {
            ok: true,
            summary: `${name} is free on ${label}.`,
            observation: `${name} (${email}) has no busy blocks on ${label}.`,
          };
        }
        return {
          ok: true,
          summary: `${name}: ${only.busy.length} busy block(s) on ${label}.`,
          observation: `Availability for ${name} (${email}) on ${label}:\nBusy blocks (${only.busy.length}):\n${this.blockLines(only.busy)}`,
        };
      }

      const totalBusy = perDay.reduce((sum, d) => sum + d.busy.length, 0);
      const perDayText = perDay
        .map((d) =>
          d.busy.length === 0
            ? `${localDayLabel(d.day)}: free`
            : `${localDayLabel(d.day)}:\n${this.blockLines(d.busy)}`,
        )
        .join('\n');
      return {
        ok: true,
        summary: `${name}: ${totalBusy} busy block(s) over ${days.length} days.`,
        observation:
          `Availability for ${name} (${email}) from ${localDayLabel(start)} to ${localDayLabel(end)}:\n${perDayText}`,
      };
    } catch (error) {
      return toToolError('Get availability', error);
    }
  }

  private blockLines(busy: { startTime: string | Date; endTime: string | Date }[]): string {
    const fmt = (t: string | Date): string =>
      new Date(t).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    return busy.map((b) => `  ${fmt(b.startTime)}–${fmt(b.endTime)}`).join('\n');
  }

  private dayRange(start: Date, end: Date): Date[] {
    const from = start.getTime() <= end.getTime() ? start : end;
    const to = start.getTime() <= end.getTime() ? end : start;
    const days: Date[] = [];
    for (let d = new Date(from); d <= to && days.length < MAX_DAYS; d.setDate(d.getDate() + 1)) {
      days.push(new Date(d));
    }
    return days;
  }

  private startOfDay(date: string | undefined): Date {
    const base = date ? new Date(date) : new Date();
    if (Number.isNaN(base.getTime())) return this.startOfDay(undefined);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate());
  }
}
