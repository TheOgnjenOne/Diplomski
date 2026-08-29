import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { RemindersService } from '../../reminders/reminders.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { localIso, toToolError } from './tool-io';

@Injectable()
export class ListRemindersTool implements AgentTool {
  readonly name: AgentToolName = 'list_reminders';
  readonly description =
    'Lists all reminders for the user. Returns upcoming (not yet fired) and already-sent reminders.';
  readonly parameters = 'none';

  constructor(private readonly reminders: RemindersService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const all = await this.reminders.list(ctx.userId);
      const reminders = all.map((r) => ({
        id: r.id,
        reminder_time: localIso(r.reminderTime),
        is_sent: r.isSent,
        message: r.message,
        task: r.task ? { id: r.task.id, title: r.task.title } : null,
        event: r.event ? { id: r.event.id, title: r.event.title } : null,
      }));
      return {
        ok: true,
        summary: `Listed ${reminders.length} reminders.`,
        observation: `Success: ${JSON.stringify({ reminders })}`,
      };
    } catch (error) {
      return toToolError('List reminders', error);
    }
  }
}
