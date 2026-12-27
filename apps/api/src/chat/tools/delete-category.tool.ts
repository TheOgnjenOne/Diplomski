import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CategoriesService } from '../../categories/categories.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeleteCategoryTool implements AgentTool {
  readonly name: AgentToolName = 'delete_category';
  readonly description = 'Permanently deletes a task category. Tasks in this category become uncategorized.';
  readonly parameters = 'category_id (required)';

  constructor(private readonly categories: CategoriesService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.category_id);
    if (!id) return missingParam('Delete category', 'category_id');
    try {
      const cat = await this.categories.assertOwned(id, ctx.userId);
      await this.categories.remove(id, ctx.userId);
      return {
        ok: true,
        summary: `Deleted category '${cat.name}'.`,
        observation: `Success: deleted category id=${id}.`,
      };
    } catch (error) {
      return toToolError('Delete category', error);
    }
  }
}
