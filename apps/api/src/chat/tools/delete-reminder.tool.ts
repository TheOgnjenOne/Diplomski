import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { RemindersService } from '../../reminders/reminders.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class DeleteReminderTool implements AgentTool {
  readonly name: AgentToolName = 'delete_reminder';
  readonly description = 'Permanently deletes a reminder.';
  readonly parameters = 'reminder_id (required)';

  constructor(private readonly reminders: RemindersService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.reminder_id);
    if (!id) return missingParam('Delete reminder', 'reminder_id');
    try {
      await this.reminders.getById(id, ctx.userId);
      await this.reminders.remove(id, ctx.userId);
      return {
        ok: true,
        summary: 'Deleted reminder.',
        observation: `Success: deleted reminder id=${id}.`,
      };
    } catch (error) {
      return toToolError('Delete reminder', error);
    }
  }
}
