'use client';

import type { AgentAction, AgentToolName } from '@aph/types';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useAiActivityStore } from '@/stores/ai-activity.store';
import { EVENTS_KEY, INVITATIONS_KEY } from './use-calendar';
import { EVENT_SENT_INVITATIONS_KEY } from './use-invitations';
import { CHAT_SESSIONS_KEY } from './use-chat';
import { CATEGORIES_KEY } from './use-categories';
import { CONTACTS_KEY } from './use-contacts';
import { NOTIFICATIONS_KEY } from './use-notifications';
import { REMINDERS_KEY } from './use-reminders';
import { TASKS_KEY } from './use-tasks';
import { taskUpdatesKey } from './use-task-updates';
import { TASK_INVITATIONS_KEY, TASK_SENT_INVITATIONS_KEY, taskGuestsKey } from './use-task-guests';

/** Which query caches each mutating agent tool touches — read tools map to nothing. */
const AFFECTED_KEYS: Partial<Record<AgentToolName, readonly (readonly string[])[]>> = {
  create_task: [TASKS_KEY],
  update_task: [TASKS_KEY],
  update_task_status: [TASKS_KEY],
  delete_task: [TASKS_KEY, REMINDERS_KEY],
  create_calendar_event: [EVENTS_KEY],
  update_calendar_event: [EVENTS_KEY],
  delete_calendar_event: [EVENTS_KEY],
  create_reminder: [REMINDERS_KEY],
  update_reminder: [REMINDERS_KEY],
  delete_reminder: [REMINDERS_KEY],
  create_category: [CATEGORIES_KEY],
  update_category: [CATEGORIES_KEY],
  delete_category: [CATEGORIES_KEY],
  accept_invitation: [INVITATIONS_KEY, EVENTS_KEY],
  decline_invitation: [INVITATIONS_KEY, EVENTS_KEY],
  maybe_invitation: [INVITATIONS_KEY, EVENTS_KEY],
  invite_to_event: [EVENTS_KEY, EVENT_SENT_INVITATIONS_KEY],
  send_contact_request: [CONTACTS_KEY],
  accept_contact: [CONTACTS_KEY],
  decline_contact: [CONTACTS_KEY],
  delete_contact: [CONTACTS_KEY],
  mark_notification_read: [NOTIFICATIONS_KEY],
  mark_all_notifications_read: [NOTIFICATIONS_KEY],
  invite_task_guest: [TASKS_KEY, TASK_SENT_INVITATIONS_KEY],
  add_task_note: [TASKS_KEY],
  delete_chat_session: [CHAT_SESSIONS_KEY],
  accept_task_invitation: [TASK_INVITATIONS_KEY],
  decline_task_invitation: [TASK_INVITATIONS_KEY],
  share_calendar: [CONTACTS_KEY],
};

/**
 * Makes AI actions visible everywhere instantly: when the agent mutates data mid-stream,
 * the matching React Query caches are invalidated so every open view re-renders live, and
 * the touched entity is marked so its card glows.
 */
export function useActionInvalidator(): (action: AgentAction) => void {
  const client = useQueryClient();
  const mark = useAiActivityStore((s) => s.mark);
  return useCallback(
    (action: AgentAction) => {
      if (!action.ok) return;
      for (const key of AFFECTED_KEYS[action.tool] ?? []) {
        void client.invalidateQueries({ queryKey: key });
      }
      // Task notes live under a per-task key that needs the entity id, so it can't be a static
      // entry in AFFECTED_KEYS — refresh the open task's updates thread explicitly.
      if (action.tool === 'add_task_note' && action.entityId) {
        void client.invalidateQueries({ queryKey: taskUpdatesKey(action.entityId) });
      }
      // Guest list for a task lives under a per-task key that needs the entity id too.
      if (action.tool === 'invite_task_guest' && action.entityId) {
        void client.invalidateQueries({ queryKey: taskGuestsKey(action.entityId) });
      }
      if (action.entityKind && action.entityId) mark(action.entityKind, action.entityId);
    },
    [client, mark],
  );
}
