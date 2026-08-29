import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class SearchContactsTool implements AgentTool {
  readonly name: AgentToolName = 'search_contacts';
  readonly description = 'Searches for users by name or email. Returns matching users with their contact status and id if already connected.';
  readonly parameters = 'query (required — at least 2 characters)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const query = asString(input.query);
    if (!query || query.trim().length < 2) return missingParam('Search contacts', 'query (min 2 chars)');
    try {
      const results = await this.contacts.search(query, ctx.userId);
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
        uiAction: { type: 'search_contacts', query },
      };
    } catch (error) {
      return toToolError('Search contacts', error);
    }
  }
}
