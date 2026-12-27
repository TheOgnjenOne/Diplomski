import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, missingParam } from './tool-io';

const TABS = ['notifications', 'invitations', 'sent'] as const;

@Injectable()
export class UiSwitchNotificationsTabTool implements AgentTool {
  readonly name: AgentToolName = 'ui_switch_notifications_tab';
  readonly description =
    'Navigates to the notifications page and switches to a specific tab. The "sent" tab lists the task invitations you have sent to others.';
  readonly parameters = 'tab (string, required — "notifications", "invitations", or "sent")';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const tab = asOneOf(input.tab, TABS);
    if (!tab) return missingParam('Switch notifications tab', 'tab (notifications|invitations|sent)');
    return {
      ok: true,
      summary: `Switched to ${tab} tab.`,
      observation: `UI: switched notifications tab to "${tab}".`,
      uiAction: { type: 'switch_notifications_tab', tab },
    };
  }
}
