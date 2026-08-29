import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

const VALID_TABS = ['profile', 'security', 'voice'] as const;
type SettingsTab = (typeof VALID_TABS)[number];

@Injectable()
export class UiSwitchSettingsTabTool implements AgentTool {
  readonly name: AgentToolName = 'ui_switch_settings_tab';
  readonly description =
    'Navigates to the Settings page and switches to a specific tab. Use "security" for password change, "profile" for name, "voice" for AI voice selector.';
  readonly parameters = 'tab (profile | security | voice, required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const tab = typeof input.tab === 'string' && VALID_TABS.includes(input.tab as SettingsTab)
        ? (input.tab as SettingsTab)
        : null;
      if (!tab) {
        return { ok: false, summary: 'Invalid tab.', observation: `Error: tab must be one of: ${VALID_TABS.join(', ')}.` };
      }
      return {
        ok: true,
        summary: `Opened ${tab} settings.`,
        observation: `Navigated to settings tab: ${tab}.`,
        uiAction: { type: 'switch_settings_tab', tab },
      };
    } catch (error) {
      return toToolError('Switch settings tab', error);
    }
  }
}
