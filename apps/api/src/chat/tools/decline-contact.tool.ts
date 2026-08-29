import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeclineContactTool implements AgentTool {
  readonly name: AgentToolName = 'decline_contact';
  readonly description = 'Declines an incoming contact request.';
  readonly parameters = 'contact_id (required)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.contact_id);
    if (!id) return missingParam('Decline contact', 'contact_id');
    try {
      const contact = await this.contacts.patch(id, ctx.userId, { status: 'declined' });
      return {
        ok: true,
        summary: `Declined contact request from ${contact.user.fullName ?? contact.user.email}.`,
        observation: `Success: declined contact id=${id}.`,
      };
    } catch (error) {
      return toToolError('Decline contact', error);
    }
  }
}
