import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class AcceptContactTool implements AgentTool {
  readonly name: AgentToolName = 'accept_contact';
  readonly description = 'Accepts an incoming contact request. Use list_contacts (via contacts page) to find the contact_id.';
  readonly parameters = 'contact_id (required)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.contact_id);
    if (!id) return missingParam('Accept contact', 'contact_id');
    try {
      const contact = await this.contacts.patch(id, ctx.userId, { status: 'accepted' });
      return {
        ok: true,
        summary: `Accepted contact request from ${contact.user.fullName ?? contact.user.email}.`,
        observation: `Success: accepted contact id=${id}.`,
        entityKind: 'contact',
        entityId: id,
      };
    } catch (error) {
      return toToolError('Accept contact', error);
    }
  }
}
