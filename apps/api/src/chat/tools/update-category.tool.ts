import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CategoriesService } from '../../categories/categories.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateCategoryTool implements AgentTool {
  readonly name: AgentToolName = 'update_category';
  readonly description = 'Renames or recolors an existing task category.';
  readonly parameters =
    'category_id (required), name (optional, new name), color (optional, hex color e.g. "#5bbf9b")';

  constructor(private readonly categories: CategoriesService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.category_id);
    if (!id) return missingParam('Update category', 'category_id');
    const name = asString(input.name);
    const color = asString(input.color);
    if (!name && !color) {
      return {
        ok: false,
        summary: 'Update category: no fields provided.',
        observation: 'Error: provide at least one of "name" or "color".',
      };
    }
    try {
      const cat = await this.categories.update(id, ctx.userId, {
        ...(name ? { name } : {}),
        ...(color ? { color } : {}),
      });
      return {
        ok: true,
        summary: `Updated category '${cat.name}'.`,
        observation: `Success: updated category id=${cat.id} name='${cat.name}' color=${cat.color}.`,
        entityKind: 'category',
        entityId: cat.id,
      };
    } catch (error) {
      return toToolError('Update category', error);
    }
  }
}
