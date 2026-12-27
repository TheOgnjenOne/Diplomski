import { Injectable } from '@nestjs/common';
import { TASK_STATUSES, type AgentToolName } from '@aph/types';
import { TasksService } from '../../tasks/tasks.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asOneOf, asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateTaskStatusTool implements AgentTool {
  readonly name: AgentToolName = 'update_task_status';
  readonly description = 'Changes the status of an existing task.';
  readonly parameters = 'task_id (required), new_status (pending|in_progress|done, required)';

  constructor(private readonly tasks: TasksService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) return missingParam('Change status', 'task_id');
    const status = asOneOf(input.new_status, TASK_STATUSES);
    if (!status) return missingParam('Change status', 'new_status');
    try {
      const task = await this.tasks.updateStatus(taskId, ctx.userId, status);
      return {
        ok: true,
        summary: `Status of task '${task.title}' → ${task.status}.`,
        observation: `Success: task id=${task.id} has status=${task.status}.`,
        entityKind: 'task',
        entityId: task.id,
        uiAction: { type: 'close_task_modal' },
      };
    } catch (error) {
      return toToolError('Change status', error);
    }
  }
}
