import { Injectable } from '@nestjs/common';
import type { AgentToolResult } from './agent-tool.interface';
import type { AgentToolContext } from './agent-tool.interface';
import type { AgentTool } from './agent-tool.interface';
import { asOneOf } from './tool-io';

const VIEWS = ['overview', 'tasks', 'calendar', 'reminders', 'contacts', 'chat', 'settings', 'notifications'] as const;

@Injectable()
export class UiNavigateTool implements AgentTool {
  readonly name = 'ui_navigate' as const;
  readonly description = 'Navigates the app to a specific page.';
  readonly parameters = `view (required): The destination — one of: ${VIEWS.join(', ')}.`;

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const view = asOneOf(input.view, VIEWS);
    if (!view) {
      return Promise.resolve({ ok: false, summary: 'Invalid view.', observation: `Provide view as one of: ${VIEWS.join(', ')}.  Use "overview" for the dashboard home.` });
    }
    return Promise.resolve({
      ok: true,
      summary: `Navigated to ${view}.`,
      observation: `UI navigation to "${view}" dispatched.`,
      uiAction: { type: 'navigate' as const, view },
    });
  }
}
