/** AI chat contracts shared by the API and the web client (spec §3.6, §4.4, §5.2). */

export const CHAT_ROLES = ['user', 'assistant'] as const;
export type ChatRole = (typeof CHAT_ROLES)[number];

/** Spec §7: a single chat message may not exceed 2000 characters. */
export const CHAT_MESSAGE_MAX_LENGTH = 2000;

/** The tools the agent may invoke to manipulate the user's data (spec §5.2 + extensions). */
export const AGENT_TOOL_NAMES = [
  'create_task',
  'update_task',
  'update_task_status',
  'delete_task',
  'create_calendar_event',
  'update_calendar_event',
  'delete_calendar_event',
  'invite_to_event',
  'list_event_guests',
  'remove_from_event',
  'accept_invitation',
  'decline_invitation',
  'create_reminder',
  'update_reminder',
  'delete_reminder',
  'list_reminders',
  'list_tasks',
  'list_events',
  'get_schedule',
  'list_categories',
  'create_category',
  'update_category',
  'delete_category',
  'list_invitations',
  'get_availability',
  'list_notifications',
  'mark_notification_read',
  'mark_all_notifications_read',
  'list_contacts',
  'search_contacts',
  'accept_contact',
  'decline_contact',
  'delete_contact',
  'share_calendar',
  'update_profile',
  'send_contact_request',
  'maybe_invitation',
  // UI-control tools — navigate the client without modifying data.
  'ui_navigate',
  'ui_open_task',
  'ui_edit_task',
  'ui_new_task',
  'ui_filter_category',
  'ui_filter_priority',
  'ui_set_tasks_view',
  'ui_open_reminder',
  'ui_new_reminder',
  'ui_open_event',
  'ui_edit_event',
  'ui_close_modal',
  'ui_zoom_calendar',
  'ui_set_calendar_zoom',
  'ui_set_calendar_view',
  'ui_new_event',
  'ui_fill_field',
  'ui_fill_fields',
  'ui_submit_form',
  'ui_switch_settings_tab',
  'ui_navigate_calendar',
  'ui_search_contacts',
  'ui_switch_locale',
  'logout',
  'ui_switch_notifications_tab',
  'ui_filter_invitations',
  'ui_set_voice',
  'ui_set_voice_bg',
  'end_voice_session',
  'ui_focus_mode',
  'ui_set_theme',
  'save_ai_identity',
  'ui_open_task_updates',
  'add_task_note',
  'delete_chat_session',
  'ui_stop_focus',
  'ui_open_categories',
  'invite_task_guest',
  'list_task_guests',
  'ui_dismiss_alarm',
  'ui_snooze_alarm',
  'ui_show_availability',
  // Drives the "Compare calendars" panel under the calendar grid.
  'ui_compare_calendar',
  'list_sent_invitations',
  // Received task-collaboration invitations (distinct from list_invitations, which is calendar-only).
  'list_task_invitations',
  'accept_task_invitation',
  'decline_task_invitation',
  'list_contact_events',
  'search_all',
  'ui_sort_tasks',
  'ui_set_voice_keepalive',
  'ui_set_morning_briefing',
  'ui_set_briefing_auto_voice',
  'ui_set_wake_word_enabled',
  'ui_set_wake_word',
] as const;
export type AgentToolName = (typeof AGENT_TOOL_NAMES)[number];

/** The kind of entity an agent action touched — used by the UI to spotlight the affected card. */
export type AgentEntityKind = 'task' | 'event' | 'reminder' | 'notification' | 'contact' | 'category';

/** A client-side UI intent dispatched by a UI-control agent tool. */
export type AgentUiAction =
  | { type: 'navigate'; view: 'overview' | 'tasks' | 'calendar' | 'reminders' | 'contacts' | 'chat' | 'settings' | 'notifications' }
  | { type: 'open_task'; taskId: string }
  | { type: 'edit_task'; taskId: string }
  | { type: 'new_task'; title?: string }
  | { type: 'filter_category'; categoryId: string }
  | { type: 'filter_priority'; priority: string }
  | { type: 'set_tasks_view'; view: 'kanban' | 'list' }
  | { type: 'open_reminder'; reminderId: string }
  | { type: 'new_reminder' }
  | { type: 'close_task_modal' }
  | { type: 'open_event'; eventId: string }
  | { type: 'edit_event'; eventId: string }
  | { type: 'close_modal' }
  | { type: 'new_event'; title?: string; startTime?: string; endTime?: string; description?: string; location?: string }
  | { type: 'fill_field'; field: string; value: string }
  | { type: 'fill_fields'; fields: Record<string, string> }
  | { type: 'submit_form' }
  | { type: 'calendar_zoom'; direction: 'in' | 'out' }
  | { type: 'calendar_zoom_set'; px: number }
  | { type: 'set_calendar_view'; view: 'week' | 'day' | 'month' }
  | { type: 'switch_settings_tab'; tab: 'profile' | 'security' | 'voice' }
  | { type: 'navigate_calendar_to'; date: string }
  | { type: 'search_contacts'; query: string }
  | { type: 'switch_locale'; locale: 'en' | 'sr' }
  | { type: 'switch_notifications_tab'; tab: 'notifications' | 'invitations' | 'sent' }
  | { type: 'filter_invitations'; status: 'all' | 'pending' | 'accepted' | 'declined' | 'maybe' }
  | { type: 'logout' }
  | { type: 'start_focus'; taskName: string; durationMinutes: number }
  | { type: 'open_task_updates'; taskId: string }
  | { type: 'set_theme'; mode: 'dark' | 'light' }
  | { type: 'set_voice'; name: 'Zephyr' | 'Aoede' | 'Kore' }
  | { type: 'set_voice_bg'; mode: 'aura' | 'full' }
  | { type: 'save_ai_identity'; aiName: string; userNickname: string }
  | { type: 'stop_focus' }
  | { type: 'open_categories' }
  | { type: 'dismiss_alarm' }
  | { type: 'snooze_alarm'; minutes?: number }
  | { type: 'show_availability'; email: string; date: string; endDate?: string }
  | { type: 'compare_calendar'; email: string }
  | { type: 'sort_tasks'; order: 'asc' | 'desc' | 'none' }
  | { type: 'set_voice_keepalive'; enabled: boolean }
  | { type: 'set_morning_briefing'; enabled: boolean }
  | { type: 'set_briefing_auto_voice'; enabled: boolean }
  | { type: 'set_wake_word_enabled'; enabled: boolean }
  | { type: 'set_wake_word'; word: string };

/**
 * One tool the assistant actually executed during a turn — persisted in the
 * message's `tool_calls` JSONB (spec §3.6) and surfaced to the UI as an
 * "executed action" chip (spec §6.3 / the `actions_taken` of §4.5).
 */
export interface AgentAction {
  tool: AgentToolName;
  /** False when the tool threw (e.g. task limit reached) — the reply explains why. */
  ok: boolean;
  /** Human-readable, Latin-script summary, e.g. "Kreiran zadatak 'Analiza rešenja'". */
  summary: string;
  /** Set on successful create/update so the UI can glow the affected card. */
  entityKind?: AgentEntityKind;
  entityId?: string;
  /** Set by UI-control tools — client dispatches this intent to drive navigation/dialogs. */
  uiAction?: AgentUiAction;
}

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
  /** Executed actions on an assistant turn; null on user turns. */
  actions: AgentAction[] | null;
  createdAt: string;
}

export interface ChatSession {
  id: string;
  title: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChatSessionDetail extends ChatSession {
  messages: ChatMessage[];
}

export interface CreateChatSessionRequest {
  title?: string | null;
}

export interface SendMessageRequest {
  content: string;
}

/** One finished voice-mode turn side, pushed into the session history verbatim. */
export interface TranscriptMessage {
  role: ChatRole;
  content: string;
  /** Actions the voice agent executed during the turn; only on assistant entries. */
  actions?: AgentAction[];
}

/**
 * Persists a live voice exchange into a chat session (`POST /chat/sessions/:id/transcript`)
 * so spoken conversations show up in history exactly like written ones.
 */
export interface AppendTranscriptRequest {
  messages: TranscriptMessage[];
}

/**
 * The streaming protocol the API writes (NDJSON) over `POST /chat/sessions/:id/messages`.
 * The final turn's text arrives as `text` deltas; executed actions arrive as `action`
 * events; `done` carries the fully-persisted assistant message.
 */
export type ChatStreamEvent =
  | { type: 'user_message'; message: ChatMessage }
  | { type: 'text'; delta: string }
  | { type: 'action'; action: AgentAction }
  | { type: 'done'; message: ChatMessage }
  | { type: 'error'; message: string };
