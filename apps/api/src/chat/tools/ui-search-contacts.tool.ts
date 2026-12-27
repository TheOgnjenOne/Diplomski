import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam } from './tool-io';

@Injectable()
export class UiSearchContactsTool implements AgentTool {
  readonly name: AgentToolName = 'ui_search_contacts';
  readonly description = 'Navigates to the contacts page and types in the search box, showing live results.';
  readonly parameters = 'query (required)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const query = asString(input.query);
    if (!query) return missingParam('UI search contacts', 'query');
    return {
      ok: true,
      summary: `Searching contacts for "${query}".`,
      observation: `Contacts search set to "${query}".`,
      uiAction: { type: 'search_contacts', query },
    };
  }
}
