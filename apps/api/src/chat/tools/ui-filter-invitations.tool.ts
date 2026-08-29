import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, missingParam } from './tool-io';

const STATUSES = ['all', 'pending', 'accepted', 'declined', 'maybe'] as const;

@Injectable()
export class UiFilterInvitationsTool implements AgentTool {
  readonly name: AgentToolName = 'ui_filter_invitations';
  readonly description = 'Filters the invitations list by status on the notifications page.';
  readonly parameters = 'status (string, required — one of: all, pending, accepted, declined, maybe)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const status = asOneOf(input.status, STATUSES);
    if (!status) return missingParam('Filter invitations', 'status (all|pending|accepted|declined|maybe)');
    return {
      ok: true,
      summary: status === 'all' ? 'Showing all invitations.' : `Filtered invitations to "${status}".`,
      observation: `UI: invitation filter set to "${status}".`,
      uiAction: { type: 'filter_invitations', status },
    };
  }
}
