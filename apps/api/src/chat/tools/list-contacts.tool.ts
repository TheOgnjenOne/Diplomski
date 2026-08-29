import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class ListContactsTool implements AgentTool {
  readonly name: AgentToolName = 'list_contacts';
  readonly description = 'Lists all contacts (pending and accepted) with their ids, names, and status.';
  readonly parameters = 'none';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const contacts = await this.contacts.list(ctx.userId);
      return {
        ok: true,
        summary: `Found ${contacts.length} contact(s).`,
        observation: JSON.stringify(
          contacts.map((c) => ({
            id: c.id,
            email: c.user.email,
            full_name: c.user.fullName,
            status: c.status,
            is_sender: c.isSender,
          })),
        ),
      };
    } catch (error) {
      return toToolError('List contacts', error);
    }
  }
}
