import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CategoriesService } from '../../categories/categories.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class ListCategoriesTool implements AgentTool {
  readonly name: AgentToolName = 'list_categories';
  readonly description = "Lists the user's task categories (id, name, color). Call this before using ui_filter_category or setting category_id on a task.";
  readonly parameters = '(no parameters)';

  constructor(private readonly categories: CategoriesService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const cats = await this.categories.list(ctx.userId);
      const observation = cats.length
        ? `Categories (${cats.length}):\n${cats.map((c) => `- id=${c.id} | ${c.name} | ${c.color}`).join('\n')}`
        : 'The user has no categories yet.';
      return { ok: true, summary: `Categories loaded: ${cats.length}.`, observation };
    } catch (error) {
      return toToolError('List categories', error);
    }
  }
}
