import { Injectable } from '@nestjs/common';
import type { AgentToolName, BusyInterval } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, localDayLabel, missingParam, toToolError } from './tool-io';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Matches the service's own cap — two months, enough for "the whole month". */
const MAX_DAYS = 62;

@Injectable()
export class GetAvailabilityTool implements AgentTool {
  readonly name: AgentToolName = 'get_availability';
  readonly description =
    "Gets a contact's free/busy status for one day OR a date range (a week, a month). Each busy " +
    'block comes back with its time AND the event title when that event is public ("private" when ' +
    'the contact marked it private). The contact must be a registered user — use their email. ' +
    'When the user asks about anything longer than a single day, ALWAYS pass end_date.';
  readonly parameters =
    'email (required), date (YYYY-MM-DD; if omitted, today), end_date (YYYY-MM-DD, optional — scans date..end_date inclusive, up to 62 days)';

  constructor(private readonly events: CalendarEventsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email);
    if (!email) return missingParam('Get availability', 'email');

    try {
      const start = this.startOfDay(asString(input.date));
      const endInput = asString(input.end_date);
      const requestedEnd = endInput ? this.startOfDay(endInput) : start;
      const end = requestedEnd >= start ? requestedEnd : start;
      const days = Math.min(Math.floor((end.getTime() - start.getTime()) / DAY_MS) + 1, MAX_DAYS);
      const lastDay = new Date(start.getTime() + (days - 1) * DAY_MS);

      // One scan for the whole window — the old per-day fan-out is why long ranges were avoided.
      const result = await this.events.freeBusy(
        ctx.userId,
        email,
        start.toISOString(),
        lastDay.toISOString(),
      );
      const name = result.fullName ?? email;

      if (days === 1) {
        const label = localDayLabel(start);
        if (result.busy.length === 0) {
          return {
            ok: true,
            summary: `${name} is free on ${label}.`,
            observation: `${name} (${email}) has no busy blocks on ${label}.`,
          };
        }
        return {
          ok: true,
          summary: `${name}: ${result.busy.length} busy block(s) on ${label}.`,
          observation: `Availability for ${name} (${email}) on ${label}:\nBusy blocks (${result.busy.length}):\n${this.blockLines(result.busy)}`,
        };
      }

      const perDayText = this.groupByDay(result.busy, start, days)
        .map(({ day, busy }) =>
          busy.length === 0 ? `${localDayLabel(day)}: free` : `${localDayLabel(day)}:\n${this.blockLines(busy)}`,
        )
        .join('\n');
      return {
        ok: true,
        summary: `${name}: ${result.busy.length} busy block(s) over ${days} days.`,
        observation:
          `Availability for ${name} (${email}) from ${localDayLabel(start)} to ${localDayLabel(lastDay)}:\n${perDayText}`,
      };
    } catch (error) {
      return toToolError('Get availability', error);
    }
  }

  /** Split one range of busy blocks back into per-day buckets for a readable answer. */
  private groupByDay(
    busy: BusyInterval[],
    start: Date,
    days: number,
  ): { day: Date; busy: BusyInterval[] }[] {
    const buckets: { day: Date; busy: BusyInterval[] }[] = [];
    for (let i = 0; i < days; i += 1) {
      const day = new Date(start.getTime() + i * DAY_MS);
      const next = new Date(day.getTime() + DAY_MS);
      buckets.push({
        day,
        busy: busy.filter((b) => new Date(b.startTime) < next && new Date(b.endTime) > day),
      });
    }
    return buckets;
  }

  /**
   * One line per block, WITH what the block is. Reporting a bare time range made the assistant
   * answer "he is busy" and nothing else, which is useless when the user is trying to pick a slot.
   * A private event has no title to show, so it is labelled as such rather than left blank.
   */
  private blockLines(busy: BusyInterval[]): string {
    const fmt = (t: string): string =>
      new Date(t).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
    return busy
      .map((b) => `  ${fmt(b.startTime)}–${fmt(b.endTime)} — ${b.title ?? '(private — title not shared)'}`)
      .join('\n');
  }

  private startOfDay(date: string | undefined): Date {
    const base = date ? new Date(date) : new Date();
    if (Number.isNaN(base.getTime())) return this.startOfDay(undefined);
    return new Date(base.getFullYear(), base.getMonth(), base.getDate());
  }
}
