import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskUpdatesService } from '../../tasks/task-updates.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class AddTaskNoteTool implements AgentTool {
  readonly name: AgentToolName = 'add_task_note';
  readonly description =
    'Appends a note (comment/update) to the thread of an existing task. Does NOT change the task description — use update_task for that.';
  readonly parameters = 'task_id (required), content (required — the note text to append)';

  constructor(private readonly taskUpdates: TaskUpdatesService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) return missingParam('Add task note', 'task_id');
    const content = asString(input.content);
    if (!content) return missingParam('Add task note', 'content');
    try {
      const note = await this.taskUpdates.create(taskId, ctx.userId, content);
      return {
        ok: true,
        summary: `Added note to task.`,
        observation: `Note id=${note.id} added to task ${taskId}.`,
        entityKind: 'task',
        entityId: taskId,
      };
    } catch (error) {
      return toToolError('Add task note', error);
    }
  }
}
