import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class SearchContactsTool implements AgentTool {
  readonly name: AgentToolName = 'search_contacts';
  readonly description =
    'Looks up users by name or email and returns the matches (contact status + id if already connected).' +
    ' Read-only: it does NOT navigate anywhere, so it is safe to call while a form is open.';
  readonly parameters = 'query (required — at least 2 characters)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const query = asString(input.query);
    if (!query || query.trim().length < 2) return missingParam('Search contacts', 'query (min 2 chars)');
    try {
      const results = await this.contacts.search(query, ctx.userId);
      if (results.length === 0) {
        return {
          ok: true,
          summary: `No user matches "${query}".`,
          observation:
            `No user found for "${query}". Do NOT open the contacts page, do NOT call ui_search_contacts,` +
            ' and NEVER invent an email address. Stay exactly where you are: ask the user for that' +
            " person's email address, or offer to save without them.",
        };
      }
      return {
        ok: true,
        summary: `Found ${results.length} result(s) for "${query}".`,
        observation: JSON.stringify(
          results.map((r) => ({
            user_id: r.user.id,
            email: r.user.email,
            full_name: r.user.fullName,
            contact_id: r.contact?.id ?? null,
            contact_status: r.contact?.status ?? null,
          })),
        ),
      };
    } catch (error) {
      return toToolError('Search contacts', error);
    }
  }
}
