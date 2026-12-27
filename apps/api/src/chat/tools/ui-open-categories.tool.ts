import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';

@Injectable()
export class UiOpenCategoriesTool implements AgentTool {
  readonly name: AgentToolName = 'ui_open_categories';
  readonly description =
    'Opens the category manager dialog on the Tasks page so the user can see and edit their categories live. Chain after ui_navigate(tasks).';
  readonly parameters = '(no parameters)';

  async execute(_ctx: AgentToolContext): Promise<AgentToolResult> {
    return {
      ok: true,
      summary: 'Opened category manager.',
      observation: 'Category manager dialog opened on the Tasks page.',
      uiAction: { type: 'open_categories' },
    };
  }
}
