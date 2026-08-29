import { Injectable } from '@nestjs/common';
import { TASK_PRIORITIES, TASK_STATUSES, type AgentToolName } from '@aph/types';
import { TasksService } from '../../tasks/tasks.service';
import type { CreateTaskDto } from '../../tasks/dto/create-task.dto';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asOneOf, asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class CreateTaskTool implements AgentTool {
  readonly name: AgentToolName = 'create_task';
  readonly description = 'Creates a new task for the user.';
  readonly parameters =
    'title (required), description, start_date (ISO 8601), due_date (ISO 8601), priority (low|medium|high),' +
    ' status (pending|in_progress|done — default pending), category_id (from list_categories),' +
    ' show_on_calendar (boolean), is_private (boolean)';

  constructor(private readonly tasks: TasksService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const title = asString(input.title);
    if (!title) return missingParam('Create task', 'title');
    const rawDate = asString(input.due_date);
    if (rawDate !== undefined && isNaN(new Date(rawDate).getTime())) {
      return {
        ok: false,
        summary: 'Create task: failed.',
        observation: `Error: due_date "${rawDate}" is not a valid ISO 8601 date. Omit it or use the format YYYY-MM-DDTHH:mm:ss±HH:mm.`,
      };
    }
    const rawStart = asString(input.start_date);
    if (rawStart !== undefined && isNaN(new Date(rawStart).getTime())) {
      return {
        ok: false,
        summary: 'Create task: failed.',
        observation: `Error: start_date "${rawStart}" is not a valid ISO 8601 date. Omit it or use the format YYYY-MM-DDTHH:mm:ss±HH:mm.`,
      };
    }
    try {
      const dto: CreateTaskDto = {
        title,
        description: asString(input.description),
        priority: asOneOf(input.priority, TASK_PRIORITIES),
        status: asOneOf(input.status, TASK_STATUSES),
        startDate: rawStart,
        dueDate: rawDate,
        categoryId: asString(input.category_id) ?? null,
        showOnCalendar: asBoolean(input.show_on_calendar),
        isPrivate: asBoolean(input.is_private),
      };
      const task = await this.tasks.create(ctx.userId, dto);
      return {
        ok: true,
        summary: `Created task '${task.title}'.`,
        observation: `Success: created task id=${task.id}, title='${task.title}', priority=${task.priority}, status=${task.status}.`,
        entityKind: 'task',
        entityId: task.id,
        uiAction: { type: 'close_task_modal' },
      };
    } catch (error) {
      return toToolError('Create task', error);
    }
  }
}
