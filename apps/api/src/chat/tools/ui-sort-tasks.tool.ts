import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, toToolError } from './tool-io';

const ORDERS = ['asc', 'desc', 'none'] as const;

@Injectable()
export class UiSortTasksTool implements AgentTool {
  readonly name: AgentToolName = 'ui_sort_tasks';
  readonly description = 'Sorts the tasks list by due date. Call when the user asks to sort/order tasks by date.';
  readonly parameters = 'order (string, required — "asc" (oldest first), "desc" (newest first), or "none" to clear sorting)';

  async execute(_ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const order = asOneOf(input.order, ORDERS);
      if (!order) {
        return { ok: false, summary: 'Invalid order.', observation: 'Error: order must be "asc", "desc", or "none".' };
      }
      return {
        ok: true,
        summary: order === 'none' ? 'Cleared task sort.' : `Tasks sorted by date (${order}).`,
        observation: order === 'none' ? 'Task sort cleared.' : `Tasks are now sorted by due date, ${order === 'asc' ? 'oldest first' : 'newest first'}.`,
        uiAction: { type: 'sort_tasks', order },
      };
    } catch (error) {
      return toToolError('Sort tasks', error);
    }
  }
}
