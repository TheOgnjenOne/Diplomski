/** In-app notification contracts shared by the API and the web client. */

/** What produced a notification — drives its icon and (later) its deep-link target. */
export const NOTIFICATION_KINDS = ['reminder', 'event_invite', 'rsvp_response'] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export interface Notification {
  id: string;
  title: string;
  body: string | null;
  kind: NotificationKind;
  /** The task/event this notification refers to (for future deep-linking); null if none. */
  entityId: string | null;
  /** ISO timestamp when the user read it; null while unread. */
  readAt: string | null;
  createdAt: string;
}

/** Response of GET /notifications/unread-count — drives the bell badge. */
export interface UnreadCountResponse {
  unread: number;
}
