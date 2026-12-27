import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { CategoriesService } from '../../categories/categories.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class CreateCategoryTool implements AgentTool {
  readonly name: AgentToolName = 'create_category';
  readonly description = 'Creates a new task category with a name and color.';
  readonly parameters =
    'name (required, max 40 chars), color (required, hex color e.g. "#e0a458")';

  constructor(private readonly categories: CategoriesService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const name = asString(input.name);
    const color = asString(input.color);
    if (!name) return missingParam('Create category', 'name');
    if (!color) return missingParam('Create category', 'color');
    try {
      const cat = await this.categories.create(ctx.userId, { name, color });
      return {
        ok: true,
        summary: `Created category '${cat.name}'.`,
        observation: `Success: created category id=${cat.id} name='${cat.name}' color=${cat.color}.`,
        entityKind: 'category',
        entityId: cat.id,
      };
    } catch (error) {
      return toToolError('Create category', error);
    }
  }
}
