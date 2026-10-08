import { Injectable } from '@nestjs/common';
import { TASK_PRIORITIES, type AgentToolName } from '@aph/types';
import { TasksService } from '../../tasks/tasks.service';
import type { UpdateTaskDto } from '../../tasks/dto/update-task.dto';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asDateArg, asOneOf, asString, badDate, dateIso, localIso, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateTaskTool implements AgentTool {
  readonly name: AgentToolName = 'update_task';
  readonly description =
    'Edits an existing task (title, description, due date, priority, category, visibility flags). Only the provided fields change.';
  readonly parameters =
    'task_id (required), title, description, start_date (ISO 8601), due_date (ISO 8601), priority (low|medium|high), category_id (from list_categories), show_on_calendar (boolean), is_private (boolean)';

  constructor(private readonly tasks: TasksService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) return missingParam('Edit task', 'task_id');
    const dto: UpdateTaskDto = {};
    const title = asString(input.title);
    if (title) dto.title = title;
    const description = asString(input.description);
    if (description) dto.description = description;
    const startDate = asDateArg(input.start_date);
    if (startDate && !startDate.ok) return badDate('Edit task', 'start_date', startDate.error);
    const startIso = dateIso(startDate);
    if (startIso) dto.startDate = startIso;
    const dueDate = asDateArg(input.due_date);
    if (dueDate && !dueDate.ok) return badDate('Edit task', 'due_date', dueDate.error);
    const dueIso = dateIso(dueDate);
    if (dueIso) dto.dueDate = dueIso;
    const priority = asOneOf(input.priority, TASK_PRIORITIES);
    if (priority) dto.priority = priority;
    const categoryId = asString(input.category_id);
    if (categoryId !== undefined) dto.categoryId = categoryId;
    const showOnCalendar = asBoolean(input.show_on_calendar);
    if (showOnCalendar !== undefined) dto.showOnCalendar = showOnCalendar;
    const isPrivate = asBoolean(input.is_private);
    if (isPrivate !== undefined) dto.isPrivate = isPrivate;
    if (Object.keys(dto).length === 0) return missingParam('Edit task', 'title|description|start_date|due_date|priority|category_id|show_on_calendar|is_private');
    try {
      const task = await this.tasks.update(taskId, ctx.userId, dto);
      return {
        ok: true,
        summary: `Updated task '${task.title}'.`,
        observation:
          `Success: task id=${task.id}, '${task.title}', priority=${task.priority}` +
          (task.dueDate ? `, due=${localIso(task.dueDate)}.` : '.'),
        entityKind: 'task',
        entityId: task.id,
        uiAction: { type: 'close_task_modal' },
      };
    } catch (error) {
      return toToolError('Edit task', error);
    }
  }
}
