import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { NotificationsService } from '../../notifications/notifications.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { asString, missingParam, toToolError } from './tool-io';

@Injectable()
export class MarkNotificationReadTool implements AgentTool {
  readonly name: AgentToolName = 'mark_notification_read';
  readonly description = 'Marks a single notification as read.';
  readonly parameters = 'notification_id (required)';

  constructor(private readonly notifications: NotificationsService) {}

  async execute(ctx: AgentToolContext, input: Record<string, unknown>): Promise<AgentToolResult> {
    const id = asString(input.notification_id);
    if (!id) return missingParam('Mark notification read', 'notification_id');
    try {
      await this.notifications.markRead(id, ctx.userId);
      return {
        ok: true,
        summary: 'Notification marked as read.',
        observation: `Success: marked notification id=${id} as read.`,
        entityKind: 'notification',
        entityId: id,
      };
    } catch (error) {
      return toToolError('Mark notification read', error);
    }
  }
}
