import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CalendarEventsService } from '../../calendar/calendar-events.service';
import { UsersService } from '../../users/users.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, localIso, missingParam, toToolError } from './tool-io';

@Injectable()
export class ListContactEventsTool implements AgentTool {
  readonly name: AgentToolName = 'list_contact_events';
  readonly description =
    "Lists a connected contact's public (non-private) calendar events with full details (title, time, location) — " +
    'the contact must be an accepted connection. Combine with create_calendar_event to copy one of their events onto ' +
    "the user's own calendar. For busy/free times only (no titles), use get_availability instead.";
  readonly parameters = "email (string, required) — the contact's email address";

  constructor(
    private readonly events: CalendarEventsService,
    private readonly users: UsersService,
  ) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email);
    if (!email) return missingParam('List contact events', 'email');
    try {
      const person = await this.users.findByEmail(email);
      if (!person) {
        return { ok: false, summary: 'Contact not found.', observation: `Error: no registered user with email "${email}".` };
      }
      const events = await this.events.listContactEvents(ctx.userId, person.id);
      const name = person.fullName ?? person.email;
      if (!events.length) {
        return { ok: true, summary: `${name} has no public events.`, observation: `${name} (${email}) has no public calendar events.` };
      }
      const lines = events.map(
        (e) =>
          `- id=${e.id} | title="${e.title}" | start=${localIso(e.startTime)} | end=${localIso(e.endTime)}` +
          (e.location ? ` | location=${e.location}` : ''),
      );
      return {
        ok: true,
        summary: `${name}: ${events.length} public event(s).`,
        observation: `Public events for ${name} (${email}) (${events.length}):\n${lines.join('\n')}`,
      };
    } catch (error) {
      return toToolError('List contact events', error);
    }
  }
}
