import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TasksService } from '../../tasks/tasks.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeleteTaskTool implements AgentTool {
  readonly name: AgentToolName = 'delete_task';
  readonly description = 'Deletes a user task.';
  readonly parameters = 'task_id (required)';

  constructor(private readonly tasks: TasksService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) return missingParam('Delete task', 'task_id');
    try {
      // Confirm ownership before deleting so a foreign/unknown id reports the same 404, not silent success.
      const task = await this.tasks.getById(taskId, ctx.userId);
      await this.tasks.remove(taskId, ctx.userId);
      return {
        ok: true,
        summary: `Deleted task '${task.title}'.`,
        observation: `Success: deleted task id=${taskId}.`,
      };
    } catch (error) {
      return toToolError('Delete task', error);
    }
  }
}
