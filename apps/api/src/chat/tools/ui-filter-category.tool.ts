import { Injectable } from '@nestjs/common';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString } from './tool-io';

@Injectable()
export class UiFilterCategoryTool implements AgentTool {
  readonly name = 'ui_filter_category' as const;
  readonly description =
    'Filters the tasks board by category. Pass an empty category_id ("") to CLEAR the filter and show all categories.';
  readonly parameters = 'category_id: Id of the category to filter by, or "" to show all categories.';

  execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    // Empty/absent id is valid — it means "clear the filter" (BUG-05).
    const categoryId = asString(input.category_id) ?? '';
    return Promise.resolve({
      ok: true,
      summary: categoryId ? 'Filtered by category.' : 'Cleared category filter.',
      observation: categoryId
        ? `UI: filter by category "${categoryId}" dispatched.`
        : 'UI: category filter cleared (showing all categories).',
      uiAction: { type: 'filter_category' as const, categoryId },
    });
  }
}
