import { Injectable } from '@nestjs/common';
import { TASK_PRIORITIES, TASK_STATUSES, type AgentToolName } from '@aph/types';
import { TasksService } from '../../tasks/tasks.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, localIso, toToolError } from './tool-io';

/** Bounds how many tasks are fed back into the model's context in one observation. */
const MAX_LISTED = 50;

@Injectable()
export class ListTasksTool implements AgentTool {
  readonly name: AgentToolName = 'list_tasks';
  readonly description = "Gets the user's list of tasks (with optional filters).";
  readonly parameters =
    'status_filter (pending|in_progress|done), priority_filter (low|medium|high)';

  constructor(private readonly tasks: TasksService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    try {
      const all = await this.tasks.list(ctx.userId, {
        status: asOneOf(input.status_filter, TASK_STATUSES),
        priority: asOneOf(input.priority_filter, TASK_PRIORITIES),
      });
      // The pre-loaded context asks for open tasks only: the list is ordered by earliest due date,
      // so finished tasks with old deadlines would otherwise fill the 50 slots after a few months.
      const openOnly = input.open_only === true;
      const tasks = openOnly ? all.filter((t) => t.status !== 'done') : all;
      const shown = tasks.slice(0, MAX_LISTED);
      const lines = shown.map(
        (t) =>
          `- id=${t.id} | ${t.title} | status=${t.status} | priority=${t.priority}` +
          (t.dueDate ? ` | due=${localIso(t.dueDate)}` : '') +
          (t.category ? ` | category=${t.category.name} (id=${t.category.id})` : ''),
      );
      const observation = tasks.length
        ? `${openOnly ? 'Unfinished tasks' : 'Tasks'} (${tasks.length}):\n${lines.join('\n')}`
        : openOnly
          ? 'The user has no unfinished tasks.'
          : 'The user has no tasks.';
      return { ok: true, summary: `Tasks loaded: ${tasks.length}.`, observation };
    } catch (error) {
      return toToolError('Get tasks', error);
    }
  }
}
