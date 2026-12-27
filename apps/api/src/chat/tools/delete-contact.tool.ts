import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeleteContactTool implements AgentTool {
  readonly name: AgentToolName = 'delete_contact';
  readonly description = 'Removes a contact (or cancels a pending contact request).';
  readonly parameters = 'contact_id (required)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.contact_id);
    if (!id) return missingParam('Delete contact', 'contact_id');
    try {
      await this.contacts.remove(id, ctx.userId);
      return {
        ok: true,
        summary: 'Contact removed.',
        observation: `Success: removed contact id=${id}.`,
      };
    } catch (error) {
      return toToolError('Delete contact', error);
    }
  }
}
