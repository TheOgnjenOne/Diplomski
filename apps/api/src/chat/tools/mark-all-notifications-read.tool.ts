import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { NotificationsService } from '../../notifications/notifications.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class MarkAllNotificationsReadTool implements AgentTool {
  readonly name: AgentToolName = 'mark_all_notifications_read';
  readonly description = 'Marks all notifications as read at once.';
  readonly parameters = 'none';

  constructor(private readonly notifications: NotificationsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const count = await this.notifications.markAllRead(ctx.userId);
      return {
        ok: true,
        summary: `Marked ${count} notification(s) as read.`,
        observation: `Success: marked ${count} notifications as read.`,
      };
    } catch (error) {
      return toToolError('Mark all notifications read', error);
    }
  }
}
