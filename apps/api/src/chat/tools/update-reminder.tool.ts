import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { RemindersService } from '../../reminders/reminders.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asDateArg, asString, badDate, dateIso, localIso, missingParam, toToolError } from './tool-io';

@Injectable()
export class UpdateReminderTool implements AgentTool {
  readonly name: AgentToolName = 'update_reminder';
  readonly description =
    'Updates an existing reminder. Can change the time, message, channels, or re-target to a different task or event.';
  readonly parameters =
    'reminder_id (required), reminder_time (ISO 8601, future, optional), ' +
    'task_id (optional, re-target to task), event_id (optional, re-target to event), ' +
    'message (optional), channel_in_app (boolean, optional), channel_email (boolean, optional)';

  constructor(private readonly reminders: RemindersService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.reminder_id);
    if (!id) return missingParam('Update reminder', 'reminder_id');
    const when = asDateArg(input.reminder_time);
    if (when && !when.ok) return badDate('Update reminder', 'reminder_time', when.error);
    try {
      const reminder = await this.reminders.update(id, ctx.userId, {
        reminderTime: dateIso(when),
        taskId: asString(input.task_id),
        eventId: asString(input.event_id),
        message: asString(input.message) ?? undefined,
        channelInApp: asBoolean(input.channel_in_app),
        channelEmail: asBoolean(input.channel_email),
      });
      const target = reminder.task?.title ?? reminder.event?.title ?? 'target';
      return {
        ok: true,
        summary: `Updated reminder for '${target}'.`,
        observation: `Success: updated reminder id=${id} at ${localIso(reminder.reminderTime)} for '${target}'.`,
        entityKind: 'reminder',
        entityId: id,
      };
    } catch (error) {
      return toToolError('Update reminder', error);
    }
  }
}
