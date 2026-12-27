import { Injectable } from '@nestjs/common';
import type { AgentToolName } from '@aph/types';
import { NotificationsService } from '../../notifications/notifications.service';
import type { AgentTool, AgentToolContext, AgentToolResult } from './agent-tool.interface';
import { toToolError } from './tool-io';

@Injectable()
export class ListNotificationsTool implements AgentTool {
  readonly name: AgentToolName = 'list_notifications';
  readonly description = 'Lists the 50 most recent notifications for the user, including unread status.';
  readonly parameters = 'none';

  constructor(private readonly notifications: NotificationsService) {}

  async execute(ctx: AgentToolContext): Promise<AgentToolResult> {
    try {
      const items = await this.notifications.list(ctx.userId);
      const notifications = items.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        is_read: n.readAt !== null,
        created_at: n.createdAt.toISOString(),
      }));
      return {
        ok: true,
        summary: `Listed ${notifications.length} notifications.`,
        observation: `Success: ${JSON.stringify({ notifications })}`,
      };
    } catch (error) {
      return toToolError('List notifications', error);
    }
  }
}
