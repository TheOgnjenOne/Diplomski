import type { Notification as NotificationEntity } from '@prisma/client';
import type { Notification } from '@aph/types';

/** Maps the persistence entity to the public contract (dates → ISO strings). */
export function toNotificationDto(notification: NotificationEntity): Notification {
  return {
    id: notification.id,
    title: notification.title,
    body: notification.body,
    kind: notification.kind,
    entityId: notification.entityId,
    readAt: notification.readAt ? notification.readAt.toISOString() : null,
    createdAt: notification.createdAt.toISOString(),
  };
}
