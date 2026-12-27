import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class SendContactRequestTool implements AgentTool {
  readonly name: AgentToolName = 'send_contact_request';
  readonly description = 'Sends a friend / contact request to another user by their email address.';
  readonly parameters = 'email (string, required — the email of the user to add)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const email = asString(input.email);
    if (!email) return missingParam('Send contact request', 'email');
    try {
      const contact = await this.contacts.sendRequest(ctx.userId, email);
      return {
        ok: true,
        summary: `Contact request sent to ${email}.`,
        observation: `Success: contact request sent. contact_id=${contact.id}, status=pending.`,
        entityKind: 'contact',
        entityId: contact.id,
      };
    } catch (error) {
      return toToolError('Send contact request', error);
    }
  }
}
