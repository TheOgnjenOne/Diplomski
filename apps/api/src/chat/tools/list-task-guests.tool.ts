import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { TaskGuestsService } from '../../tasks/task-guests.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class ListTaskGuestsTool implements AgentTool {
  readonly name: AgentToolName = 'list_task_guests';
  readonly description = 'Lists the collaborators invited to a task, with their acceptance status.';
  readonly parameters = 'task_id (string, required)';

  constructor(private readonly guests: TaskGuestsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    if (!taskId) return missingParam('List task guests', 'task_id');
    try {
      const guests = await this.guests.listGuests(taskId, ctx.userId);
      if (!guests.length) {
        return { ok: true, summary: 'No collaborators.', observation: `Task id=${taskId} has no collaborators.` };
      }
      const lines = guests.map(
        (g) => `- guest_id=${g.id} | ${g.user.fullName ?? g.user.email} (${g.user.email}) | status=${g.status}`,
      );
      return {
        ok: true,
        summary: `${guests.length} collaborator(s).`,
        observation: `Collaborators on task id=${taskId} (${guests.length}):\n${lines.join('\n')}`,
      };
    } catch (error) {
      return toToolError('List task guests', error);
    }
  }
}
