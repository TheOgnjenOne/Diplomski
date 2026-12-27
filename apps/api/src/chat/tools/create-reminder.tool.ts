import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { RemindersService } from '../../reminders/reminders.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asBoolean, asDateArg, asString, badDate, dateIso, localIso, toToolError } from './tool-io';

@Injectable()
export class CreateReminderTool implements AgentTool {
  readonly name: AgentToolName = 'create_reminder';
  readonly description =
    'Sets a reminder for a task or calendar event (exactly one of task_id / event_id required). The reminder_time must be in the future.';
  readonly parameters =
    'task_id (required when targeting a task), event_id (required when targeting an event), ' +
    'reminder_time (ISO 8601, in the future, required), message (optional note), ' +
    'channel_in_app (boolean, default true), channel_email (boolean, default false)';

  constructor(private readonly reminders: RemindersService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const taskId = asString(input.task_id);
    const eventId = asString(input.event_id);
    const when = asDateArg(input.reminder_time);

    if (!taskId && !eventId) {
      return {
        ok: false,
        summary: 'Set reminder: missing target.',
        observation: 'Error: provide exactly one of "task_id" or "event_id".',
      };
    }
    if (taskId && eventId) {
      return {
        ok: false,
        summary: 'Set reminder: ambiguous target.',
        observation: 'Error: provide only one of "task_id" or "event_id", not both.',
      };
    }
    if (!when) {
      return {
        ok: false,
        summary: 'Set reminder: missing parameter.',
        observation: 'Error: parameter "reminder_time" is required.',
      };
    }
    if (!when.ok) return badDate('Set reminder', 'reminder_time', when.error);

    try {
      const reminder = await this.reminders.create(ctx.userId, {
        taskId,
        eventId,
        reminderTime: when.iso,
        message: asString(input.message) ?? null,
        channelInApp: asBoolean(input.channel_in_app),
        channelEmail: asBoolean(input.channel_email),
      });
      const target = reminder.task?.title ?? reminder.event?.title ?? 'target';
      return {
        ok: true,
        summary: `Set reminder for '${target}'.`,
        observation: `Success: created reminder id=${reminder.id} at ${localIso(reminder.reminderTime)} for '${target}'.`,
        entityKind: 'reminder',
        entityId: reminder.id,
      };
    } catch (error) {
      return toToolError('Set reminder', error);
    }
  }
}
