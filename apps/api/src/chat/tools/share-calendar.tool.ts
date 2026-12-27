import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { ContactsService } from '../../contacts/contacts.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class ShareCalendarTool implements AgentTool {
  readonly name: AgentToolName = 'share_calendar';
  readonly description =
    'Shares (or stops sharing) your calendar with an accepted contact so they can see your availability. Use list_contacts to find the contact_id.';
  readonly parameters =
    'contact_id (required); share (optional boolean, default true — pass false to stop sharing)';

  constructor(private readonly contacts: ContactsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.contact_id);
    if (!id) return missingParam('Share calendar', 'contact_id');
    const share = asBoolean(input.share) ?? true;
    try {
      const contact = await this.contacts.patch(id, ctx.userId, { sharedCalendar: share });
      const who = contact.user.fullName ?? contact.user.email;
      return {
        ok: true,
        summary: share
          ? `Sharing your calendar with ${who}.`
          : `Stopped sharing your calendar with ${who}.`,
        observation: `Success: sharedCalendar=${contact.sharedCalendar} for contact id=${id}.`,
        entityKind: 'contact',
        entityId: id,
      };
    } catch (error) {
      return toToolError('Share calendar', error);
    }
  }
}
