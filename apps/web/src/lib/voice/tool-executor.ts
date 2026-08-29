import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type AgentAction,
  type AgentEntityKind,
  type AgentToolName,
  type CalendarEvent,
  type Category,
  type Task,
  type UpdateCalendarEventRequest,
  type UpdateReminderRequest,
  type UpdateTaskRequest,
} from '@aph/types';
import { createCategory, deleteCategory, fetchCategories, updateCategory } from '@/lib/api/categories';
import { createEvent, deleteEvent, fetchEvents, fetchFreeBusy, fetchGuests, fetchInvitations, inviteGuest, removeGuest, respondInvitation, updateEvent } from '@/lib/api/calendar';
import { apiErrorMessage } from '@/lib/api/errors';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '@/lib/api/notifications';
import { createReminder, deleteReminder, fetchReminders, updateReminder } from '@/lib/api/reminders';
import { createTask, createTaskUpdate, deleteTask, fetchTaskGuests, fetchTaskSentInvitations, fetchTasks, inviteTaskGuest, updateTask, updateTaskStatus } from '@/lib/api/tasks';
import { deleteChatSession } from '@/lib/api/chat';
import { acceptContact, declineContact, deleteContact, fetchContacts, patchContact, searchContacts, sendContactRequest } from '@/lib/api/contacts';
import { useLocaleStore } from '@/stores/locale.store';
import { updateProfileRequest } from '@/lib/api/auth';
import { useAuthStore } from '@/stores/auth.store';
import { usePreferencesStore } from '@/stores/preferences.store';
import { useUiIntentStore } from '@/stores/ui-intent.store';
import { useVoiceStore } from '@/stores/voice.store';

/** What one voice tool call produced: the UI action chip + the structured reply for the model. */
export interface VoiceToolOutcome {
  action: AgentAction;
  response: Record<string, unknown>;
}

const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

const asBoolean = (value: unknown): boolean | undefined =>
  typeof value === 'boolean' ? value : undefined;

const asOneOf = <T extends string>(value: unknown, allowed: readonly T[]): T | undefined =>
  typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;

const ok = (
  tool: AgentToolName,
  summary: string,
  data: Record<string, unknown>,
  entityKind?: AgentEntityKind,
  entityId?: string,
): VoiceToolOutcome => ({
  action: { tool, ok: true, summary, entityKind, entityId },
  response: { status: 'ok', ...data },
});

const fail = (tool: AgentToolName, message: string): VoiceToolOutcome => ({
  action: { tool, ok: false, summary: `${tool}: failed.` },
  response: { status: 'error', message },
});

const masterEventId = (id: string): string => {
  const at = id.indexOf('@');
  return at >= 0 ? id.slice(0, at) : id;
};

const categoryBrief = (c: Category): Record<string, unknown> => ({
  id: c.id,
  name: c.name,
  color: c.color,
});

const taskBrief = (t: Task): Record<string, unknown> => ({
  id: t.id,
  title: t.title,
  status: t.status,
  priority: t.priority,
  due_date: t.dueDate,
});

const eventBrief = (e: CalendarEvent): Record<string, unknown> => ({
  id: e.id,
  title: e.title,
  start_time: e.startTime,
  end_time: e.endTime,
  location: e.location,
});

/** Local YYYY-MM-DD of an ISO timestamp — matches the backend's local-day convention. */
const localDay = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

type Handler = (args: Record<string, unknown>) => Promise<VoiceToolOutcome>;

const HANDLERS: Record<AgentToolName, Handler> = {
  create_task: async (args) => {
    const title = asString(args.title);
    if (!title) return fail('create_task', 'Parameter "title" is required.');
    const task = await createTask({
      title,
      description: asString(args.description) ?? null,
      priority: asOneOf(args.priority, TASK_PRIORITIES),
      status: asOneOf(args.status, TASK_STATUSES),
      dueDate: asString(args.due_date) ?? null,
      categoryId: asString(args.category_id) ?? null,
      showOnCalendar: asBoolean(args.show_on_calendar),
      isPrivate: asBoolean(args.is_private),
    });
    useUiIntentStore.getState().dispatch({ type: 'close_task_modal' });
    return ok('create_task', `Created task '${task.title}'.`, taskBrief(task), 'task', task.id);
  },
  update_task: async (args) => {
    const id = asString(args.task_id);
    if (!id) return fail('update_task', 'Parameter "task_id" is required.');
    const body: UpdateTaskRequest = {};
    const title = asString(args.title);
    if (title) body.title = title;
    const description = asString(args.description);
    if (description) body.description = description;
    const dueDate = asString(args.due_date);
    if (dueDate) body.dueDate = dueDate;
    const priority = asOneOf(args.priority, TASK_PRIORITIES);
    if (priority) body.priority = priority;
    const categoryId = asString(args.category_id);
    if (categoryId !== undefined) body.categoryId = categoryId;
    const showOnCalendar = asBoolean(args.show_on_calendar);
    if (showOnCalendar !== undefined) body.showOnCalendar = showOnCalendar;
    const isPrivate = asBoolean(args.is_private);
    if (isPrivate !== undefined) body.isPrivate = isPrivate;
    if (Object.keys(body).length === 0) return fail('update_task', 'Provide at least one field to change.');
    const task = await updateTask(id, body);
    useUiIntentStore.getState().dispatch({ type: 'close_task_modal' });
    return ok('update_task', `Updated task '${task.title}'.`, taskBrief(task), 'task', task.id);
  },
  update_task_status: async (args) => {
    const id = asString(args.task_id);
    const status = asOneOf(args.new_status, TASK_STATUSES);
    if (!id || !status) return fail('update_task_status', 'Parameters "task_id" and "new_status" are required.');
    const task = await updateTaskStatus(id, status);
    useUiIntentStore.getState().dispatch({ type: 'close_task_modal' });
    return ok('update_task_status', `Status of task '${task.title}' → ${task.status}.`, taskBrief(task), 'task', task.id);
  },
  delete_task: async (args) => {
    const id = asString(args.task_id);
    if (!id) return fail('delete_task', 'Parameter "task_id" is required.');
    await deleteTask(id);
    return ok('delete_task', 'Deleted task.', { deleted_id: id });
  },
  create_calendar_event: async (args) => {
    const title = asString(args.title);
    const startTime = asString(args.start_time);
    const endTime = asString(args.end_time);
    if (!title || !startTime || !endTime) {
      return fail('create_calendar_event', 'Parameters "title", "start_time" and "end_time" are required.');
    }
    const event = await createEvent({
      title,
      startTime,
      endTime,
      location: asString(args.location) ?? null,
      description: asString(args.description) ?? null,
      isAllDay: asBoolean(args.is_all_day),
      isPrivate: asBoolean(args.is_private),
      recurrenceRule: asString(args.recurrence_rule) ?? null,
      recurrenceUntil: asString(args.recurrence_until) ?? null,
    });
    return ok('create_calendar_event', `Scheduled event '${event.title}'.`, eventBrief(event), 'event', event.id);
  },
  update_calendar_event: async (args) => {
    const rawId = asString(args.event_id);
    if (!rawId) return fail('update_calendar_event', 'Parameter "event_id" is required.');
    const id = masterEventId(rawId);
    const body: UpdateCalendarEventRequest = {};
    const title = asString(args.title);
    if (title) body.title = title;
    const startTime = asString(args.start_time);
    if (startTime) body.startTime = startTime;
    const endTime = asString(args.end_time);
    if (endTime) body.endTime = endTime;
    const location = asString(args.location);
    if (location) body.location = location;
    const description = asString(args.description);
    if (description) body.description = description;
    const recurrenceRule = asString(args.recurrence_rule);
    if (recurrenceRule !== undefined) body.recurrenceRule = recurrenceRule;
    const recurrenceUntil = asString(args.recurrence_until);
    if (recurrenceUntil !== undefined) body.recurrenceUntil = recurrenceUntil;
    const isAllDay = asBoolean(args.is_all_day);
    if (isAllDay !== undefined) body.isAllDay = isAllDay;
    const isPrivate = asBoolean(args.is_private);
    if (isPrivate !== undefined) body.isPrivate = isPrivate;
    if (Object.keys(body).length === 0) return fail('update_calendar_event', 'Provide at least one field to change.');
    const event = await updateEvent(id, body);
    return ok('update_calendar_event', `Updated event '${event.title}'.`, eventBrief(event), 'event', event.id);
  },
  delete_calendar_event: async (args) => {
    const rawId = asString(args.event_id);
    if (!rawId) return fail('delete_calendar_event', 'Parameter "event_id" is required.');
    const id = masterEventId(rawId);
    await deleteEvent(id);
    return ok('delete_calendar_event', 'Deleted event.', { deleted_id: id });
  },
  list_event_guests: async (args) => {
    const rawId = asString(args.event_id);
    if (!rawId) return fail('list_event_guests', 'Parameter "event_id" is required.');
    const guests = await fetchGuests(masterEventId(rawId));
    return ok('list_event_guests', `Found ${guests.length} guest(s).`, {
      guests: guests.map((g) => ({
        id: g.id,
        email: g.email,
        full_name: g.fullName,
        status: g.status,
      })),
    });
  },
  remove_from_event: async (args) => {
    const rawId = asString(args.event_id);
    const guestId = asString(args.guest_id);
    if (!rawId || !guestId) return fail('remove_from_event', 'Parameters "event_id" and "guest_id" are required.');
    await removeGuest(masterEventId(rawId), guestId);
    return ok('remove_from_event', 'Removed guest from event.', { event_id: rawId, guest_id: guestId });
  },
  invite_to_event: async (args) => {
    const rawId = asString(args.event_id);
    const email = asString(args.email);
    if (!rawId || !email) return fail('invite_to_event', 'Parameters "event_id" and "email" are required.');
    const id = masterEventId(rawId);
    const guest = await inviteGuest(id, email);
    return ok('invite_to_event', `Invited ${email} to event.`, { guest_id: guest.id, email });
  },
  accept_invitation: async (args) => {
    const id = asString(args.invitation_id);
    if (!id) return fail('accept_invitation', 'Parameter "invitation_id" is required.');
    const inv = await respondInvitation(id, 'accepted');
    return ok('accept_invitation', `Accepted invitation to "${inv.event.title}".`, { invitation_id: id });
  },
  decline_invitation: async (args) => {
    const id = asString(args.invitation_id);
    if (!id) return fail('decline_invitation', 'Parameter "invitation_id" is required.');
    const inv = await respondInvitation(id, 'declined');
    return ok('decline_invitation', `Declined invitation to "${inv.event.title}".`, { invitation_id: id });
  },
  update_reminder: async (args) => {
    const id = asString(args.reminder_id);
    if (!id) return fail('update_reminder', 'Parameter "reminder_id" is required.');
    const body: UpdateReminderRequest = {};
    const reminderTime = asString(args.reminder_time);
    if (reminderTime) body.reminderTime = reminderTime;
    const taskId = asString(args.task_id);
    if (taskId) body.taskId = taskId;
    const eventId = asString(args.event_id);
    if (eventId) body.eventId = eventId;
    const message = asString(args.message);
    if (message !== undefined) body.message = message;
    const channelInApp = asBoolean(args.channel_in_app);
    if (channelInApp !== undefined) body.channelInApp = channelInApp;
    const channelEmail = asBoolean(args.channel_email);
    if (channelEmail !== undefined) body.channelEmail = channelEmail;
    const reminder = await updateReminder(id, body);
    const target = reminder.task?.title ?? reminder.event?.title ?? 'target';
    return ok('update_reminder', `Updated reminder for '${target}'.`, { id: reminder.id, reminder_time: reminder.reminderTime }, 'reminder', reminder.id);
  },
  delete_reminder: async (args) => {
    const id = asString(args.reminder_id);
    if (!id) return fail('delete_reminder', 'Parameter "reminder_id" is required.');
    await deleteReminder(id);
    return ok('delete_reminder', 'Deleted reminder.', { deleted_id: id });
  },
  list_reminders: async () => {
    const reminders = await fetchReminders();
    return ok('list_reminders', `Listed ${reminders.length} reminders.`, {
      reminders: reminders.map((r) => ({
        id: r.id,
        reminder_time: r.reminderTime,
        is_sent: r.isSent,
        message: r.message,
        task: r.task,
        event: r.event,
      })),
    });
  },
  create_reminder: async (args) => {
    const taskId = asString(args.task_id);
    const eventId = asString(args.event_id);
    const reminderTime = asString(args.reminder_time);
    if (!reminderTime) return fail('create_reminder', 'Parameter "reminder_time" is required.');
    if (!taskId && !eventId) return fail('create_reminder', 'Provide "task_id" or "event_id".');
    if (taskId && eventId) return fail('create_reminder', 'Provide only one of "task_id" or "event_id".');
    const reminder = await createReminder({
      taskId,
      eventId,
      reminderTime,
      message: asString(args.message) ?? null,
      channelInApp: asBoolean(args.channel_in_app),
      channelEmail: asBoolean(args.channel_email),
    });
    const targetTitle = reminder.task?.title ?? reminder.event?.title ?? 'target';
    return ok(
      'create_reminder',
      `Set reminder for '${targetTitle}'.`,
      { id: reminder.id, target: targetTitle, reminder_time: reminder.reminderTime },
      'reminder',
      reminder.id,
    );
  },
  create_category: async (args) => {
    const name = asString(args.name);
    const color = asString(args.color);
    if (!name || !color) return fail('create_category', 'Parameters "name" and "color" are required.');
    const cat = await createCategory({ name, color });
    return ok('create_category', `Created category '${cat.name}'.`, categoryBrief(cat), 'category', cat.id);
  },
  update_category: async (args) => {
    const id = asString(args.category_id);
    if (!id) return fail('update_category', 'Parameter "category_id" is required.');
    const body: { name?: string; color?: string } = {};
    const name = asString(args.name);
    if (name) body.name = name;
    const color = asString(args.color);
    if (color) body.color = color;
    if (Object.keys(body).length === 0) return fail('update_category', 'Provide at least "name" or "color".');
    const cat = await updateCategory(id, body);
    return ok('update_category', `Updated category '${cat.name}'.`, categoryBrief(cat), 'category', cat.id);
  },
  delete_category: async (args) => {
    const id = asString(args.category_id);
    if (!id) return fail('delete_category', 'Parameter "category_id" is required.');
    await deleteCategory(id);
    return ok('delete_category', 'Deleted category.', { deleted_id: id });
  },
  list_notifications: async () => {
    const notifications = await fetchNotifications();
    return ok('list_notifications', `Listed ${notifications.length} notifications.`, {
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        kind: n.kind,
        is_read: n.readAt !== null,
        created_at: n.createdAt,
      })),
    });
  },
  mark_notification_read: async (args) => {
    const id = asString(args.notification_id);
    if (!id) return fail('mark_notification_read', 'Parameter "notification_id" is required.');
    await markNotificationRead(id);
    return ok('mark_notification_read', 'Notification marked as read.', { id }, 'notification', id);
  },
  mark_all_notifications_read: async () => {
    await markAllNotificationsRead();
    return ok('mark_all_notifications_read', 'All notifications marked as read.', {});
  },
  list_contacts: async () => {
    const contacts = await fetchContacts();
    return ok('list_contacts', `Found ${contacts.length} contact(s).`, {
      contacts: contacts.map((c) => ({
        id: c.id,
        email: c.user.email,
        full_name: c.user.fullName,
        status: c.status,
      })),
    });
  },
  search_contacts: async (args) => {
    const query = asString(args.query);
    if (!query || query.trim().length < 2) return fail('search_contacts', 'Parameter "query" must be at least 2 characters.');
    const results = await searchContacts(query);
    useUiIntentStore.getState().dispatch({ type: 'search_contacts', query });
    return ok('search_contacts', `Found ${results.length} result(s) for "${query}".`, {
      results: results.map((r) => ({
        user_id: r.user.id,
        email: r.user.email,
        full_name: r.user.fullName,
        contact_id: r.contact?.id ?? null,
        contact_status: r.contact?.status ?? null,
      })),
    });
  },
  accept_contact: async (args) => {
    const id = asString(args.contact_id);
    if (!id) return fail('accept_contact', 'Parameter "contact_id" is required.');
    const contact = await acceptContact(id);
    return ok('accept_contact', `Accepted contact request from ${contact.user.fullName ?? contact.user.email}.`, { id }, 'contact', id);
  },
  decline_contact: async (args) => {
    const id = asString(args.contact_id);
    if (!id) return fail('decline_contact', 'Parameter "contact_id" is required.');
    const contact = await declineContact(id);
    return ok('decline_contact', `Declined contact request from ${contact.user.fullName ?? contact.user.email}.`, { id });
  },
  delete_contact: async (args) => {
    const id = asString(args.contact_id);
    if (!id) return fail('delete_contact', 'Parameter "contact_id" is required.');
    await deleteContact(id);
    return ok('delete_contact', 'Contact removed.', { deleted_id: id });
  },
  share_calendar: async (args) => {
    const id = asString(args.contact_id);
    if (!id) return fail('share_calendar', 'Parameter "contact_id" is required.');
    const share = asBoolean(args.share) ?? true;
    const contact = await patchContact(id, { sharedCalendar: share });
    const who = contact.user.fullName ?? contact.user.email;
    return ok(
      'share_calendar',
      share ? `Sharing your calendar with ${who}.` : `Stopped sharing your calendar with ${who}.`,
      { contact_id: id, shared: contact.sharedCalendar },
      'contact',
      id,
    );
  },
  update_profile: async (args) => {
    const fullName = asString(args.full_name);
    if (!fullName) return fail('update_profile', 'Parameter "full_name" is required.');
    const profile = await updateProfileRequest({ fullName });
    return ok('update_profile', `Profile updated to '${profile.fullName}'.`, { full_name: profile.fullName });
  },
  list_tasks: async (args) => {
    const status = asOneOf(args.status, TASK_STATUSES);
    const tasks = await fetchTasks(status ? { status } : {});
    return ok('list_tasks', `Listed ${tasks.length} tasks.`, { tasks: tasks.map(taskBrief) });
  },
  list_events: async () => {
    const events = await fetchEvents();
    return ok('list_events', `Listed ${events.length} events.`, { events: events.map(eventBrief) });
  },
  get_schedule: async (args) => {
    const day = asString(args.date) ?? localDay(new Date().toISOString());
    const [events, tasks] = await Promise.all([fetchEvents(), fetchTasks()]);
    return ok('get_schedule', `Fetched schedule for ${day}.`, {
      date: day,
      events: events.filter((e) => localDay(e.startTime) === day).map(eventBrief),
      due_tasks: tasks.filter((t) => t.dueDate && localDay(t.dueDate) === day).map(taskBrief),
    });
  },

  list_categories: async () => {
    const cats = await fetchCategories();
    return ok('list_categories', `Listed ${cats.length} categories.`, {
      categories: cats.map(categoryBrief),
    });
  },

  list_invitations: async () => {
    const invitations = await fetchInvitations();
    return ok('list_invitations', `Listed ${invitations.length} invitations.`, {
      invitations: invitations.map((inv) => ({
        id: inv.id,
        status: inv.status,
        event_title: inv.event.title,
        start_time: inv.event.startTime,
        end_time: inv.event.endTime,
        organizer: inv.organizer.fullName ?? inv.organizer.email,
      })),
    });
  },

  get_availability: async (args) => {
    const email = asString(args.email);
    if (!email) return fail('get_availability', 'Parameter "email" is required.');
    const startStr = asString(args.date) ?? localDay(new Date().toISOString());
    const endStr = asString(args.end_date) ?? startStr;
    const startD = new Date(startStr);
    const endD = new Date(endStr);
    if (isNaN(startD.getTime()) || isNaN(endD.getTime())) return fail('get_availability', 'Invalid date.');
    const from = startD <= endD ? startD : endD;
    const to = startD <= endD ? endD : startD;
    const days: string[] = [];
    for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to && days.length < 14; d.setDate(d.getDate() + 1)) {
      days.push(localDay(d.toISOString()));
    }
    const perDay = await Promise.all(
      days.map(async (day) => {
        const r = await fetchFreeBusy(email, new Date(day).toISOString());
        return { date: day, fullName: r.fullName, busy: r.busy };
      }),
    );
    const name = perDay.find((d) => d.fullName)?.fullName ?? email;
    const totalBusy = perDay.reduce((s, d) => s + d.busy.length, 0);
    if (days.length === 1) {
      return ok('get_availability', totalBusy === 0 ? `${name} is free on ${days[0]}.` : `${totalBusy} busy block(s) for ${name}.`, {
        email, date: days[0], busy: perDay[0].busy,
      });
    }
    return ok('get_availability', `${name}: ${totalBusy} busy block(s) over ${days.length} days.`, {
      email, start_date: days[0], end_date: days[days.length - 1], by_day: perDay,
    });
  },

  // UI-control handlers — dispatch an intent and return a summary action
  ui_navigate: async (args) => {
    const VIEWS = ['overview', 'tasks', 'calendar', 'reminders', 'contacts', 'chat', 'settings', 'notifications'] as const;
    const view = asOneOf(args.view, VIEWS);
    if (!view) return fail('ui_navigate', `Parameter "view" must be one of: ${VIEWS.join(', ')}.`);
    useUiIntentStore.getState().dispatch({ type: 'navigate', view });
    return ok('ui_navigate', `Navigated to ${view}.`, { view });
  },
  ui_open_task: async (args) => {
    const taskId = asString(args.task_id);
    if (!taskId) return fail('ui_open_task', 'Parameter "task_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'open_task', taskId });
    return ok('ui_open_task', 'Opened task.', { task_id: taskId });
  },
  ui_edit_task: async (args) => {
    const taskId = asString(args.task_id);
    if (!taskId) return fail('ui_edit_task', 'Parameter "task_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'edit_task', taskId });
    return ok('ui_edit_task', 'Opened task editor.', { task_id: taskId });
  },
  ui_new_task: async (args) => {
    const title = asString(args.title);
    useUiIntentStore.getState().dispatch({ type: 'new_task', ...(title ? { title } : {}) });
    return ok('ui_new_task', 'Opened new task dialog.', {});
  },
  ui_filter_category: async (args) => {
    // Empty id clears the filter — "show all categories" (BUG-05).
    const categoryId = asString(args.category_id) ?? '';
    useUiIntentStore.getState().dispatch({ type: 'filter_category', categoryId });
    return ok('ui_filter_category', categoryId ? 'Filtered by category.' : 'Cleared category filter.', { category_id: categoryId });
  },
  ui_filter_priority: async (args) => {
    const priority = typeof args.priority === 'string' ? args.priority : '';
    useUiIntentStore.getState().dispatch({ type: 'filter_priority', priority });
    return ok('ui_filter_priority', priority ? `Filtered by priority "${priority}".` : 'Cleared priority filter.', { priority });
  },
  ui_set_tasks_view: async (args) => {
    const view = args.view === 'kanban' || args.view === 'list' ? args.view : null;
    if (!view) return fail('ui_set_tasks_view', 'Parameter "view" must be "kanban" or "list".');
    useUiIntentStore.getState().dispatch({ type: 'set_tasks_view', view });
    return ok('ui_set_tasks_view', `Tasks view set to ${view}.`, { view });
  },
  ui_open_reminder: async (args) => {
    const reminderId = asString(args.reminder_id);
    if (!reminderId) return fail('ui_open_reminder', 'Parameter "reminder_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'open_reminder', reminderId });
    return ok('ui_open_reminder', 'Opened reminder.', { reminder_id: reminderId });
  },
  ui_new_reminder: async () => {
    useUiIntentStore.getState().dispatch({ type: 'new_reminder' });
    return ok('ui_new_reminder', 'Opened new reminder dialog.', {});
  },

  ui_open_event: async (args) => {
    const eventId = asString(args.event_id);
    if (!eventId) return fail('ui_open_event', 'Parameter "event_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'open_event', eventId });
    return ok('ui_open_event', 'Opened event details.', { event_id: eventId });
  },
  ui_edit_event: async (args) => {
    const eventId = asString(args.event_id);
    if (!eventId) return fail('ui_edit_event', 'Parameter "event_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'edit_event', eventId });
    return ok('ui_edit_event', 'Opened event editor.', { event_id: eventId });
  },
  ui_close_modal: async () => {
    useUiIntentStore.getState().dispatch({ type: 'close_modal' });
    return ok('ui_close_modal', 'Closed modal.', {});
  },
  ui_zoom_calendar: async (args) => {
    const direction = asOneOf(args.direction, ['in', 'out'] as const);
    if (!direction) return fail('ui_zoom_calendar', 'Parameter "direction" must be "in" or "out".');
    const { calendarHourPx, setCalendarHourPx } = usePreferencesStore.getState();
    const next = direction === 'in' ? Math.min(128, calendarHourPx + 16) : Math.max(48, calendarHourPx - 16);
    setCalendarHourPx(next);
    return ok('ui_zoom_calendar', `Calendar zoomed ${direction}.`, { hour_px: next });
  },
  ui_set_calendar_zoom: async (args) => {
    const raw = args.px;
    const px = typeof raw === 'number' ? raw : typeof raw === 'string' ? parseInt(raw, 10) : NaN;
    if (isNaN(px)) return fail('ui_set_calendar_zoom', 'Parameter "px" must be a number.');
    const clamped = Math.max(48, Math.min(128, px));
    usePreferencesStore.getState().setCalendarHourPx(clamped);
    return ok('ui_set_calendar_zoom', `Calendar zoom set to ${clamped}px/hr.`, { hour_px: clamped });
  },
  ui_set_calendar_view: async (args) => {
    const view = asOneOf(args.view, ['week', 'day', 'month'] as const);
    if (!view) return fail('ui_set_calendar_view', 'Parameter "view" must be "week", "day", or "month".');
    useUiIntentStore.getState().dispatch({ type: 'set_calendar_view', view });
    return ok('ui_set_calendar_view', `Calendar view set to ${view}.`, { view });
  },
  ui_new_event: async (args) => {
    useUiIntentStore.getState().dispatch({
      type: 'new_event',
      title: asString(args.title),
      startTime: asString(args.start_time),
      endTime: asString(args.end_time),
      description: asString(args.description),
      location: asString(args.location),
    });
    return ok('ui_new_event', 'Opened new event form.', {});
  },
  ui_fill_field: async (args) => {
    const field = asString(args.field);
    const value = asString(args.value) ?? '';
    if (!field) return fail('ui_fill_field', 'Parameter "field" is required.');
    useUiIntentStore.getState().dispatch({ type: 'fill_field', field, value });
    return ok('ui_fill_field', `Filled "${field}".`, { field, value });
  },
  ui_fill_fields: async (args) => {
    const raw = args.fields;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return fail('ui_fill_fields', 'Parameter "fields" must be an object mapping field name to value.');
    }
    const fields: Record<string, string> = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === 'string') fields[key] = value;
      else if (typeof value === 'number' || typeof value === 'boolean') fields[key] = String(value);
    }
    if (Object.keys(fields).length === 0) return fail('ui_fill_fields', 'Provide at least one field with a value.');
    useUiIntentStore.getState().dispatch({ type: 'fill_fields', fields });
    return ok('ui_fill_fields', `Filled ${Object.keys(fields).length} field(s).`, { fields });
  },
  ui_submit_form: async () => {
    useUiIntentStore.getState().dispatch({ type: 'submit_form' });
    return ok('ui_submit_form', 'Form submitted.', {});
  },
  ui_switch_settings_tab: async (args) => {
    const TABS = ['profile', 'security', 'voice'] as const;
    const tab = asOneOf(args.tab, TABS);
    if (!tab) return fail('ui_switch_settings_tab', 'Parameter "tab" must be one of: profile, security, voice.');
    useUiIntentStore.getState().dispatch({ type: 'switch_settings_tab', tab });
    return ok('ui_switch_settings_tab', `Opened ${tab} settings.`, { tab });
  },
  ui_search_contacts: async (args) => {
    const query = asString(args.query) ?? '';
    useUiIntentStore.getState().dispatch({ type: 'search_contacts', query });
    return ok('ui_search_contacts', `Contacts search set to "${query}".`, { query });
  },
  ui_switch_locale: async (args) => {
    const locale = asString(args.locale);
    if (locale !== 'en' && locale !== 'sr') return fail('ui_switch_locale', 'Parameter "locale" must be "en" or "sr".');
    useLocaleStore.getState().setLocale(locale);
    return ok('ui_switch_locale', `Language switched to ${locale === 'sr' ? 'Serbian' : 'English'}.`, { locale });
  },
  ui_navigate_calendar: async (args) => {
    const date = asString(args.date);
    if (!date) return fail('ui_navigate_calendar', 'Parameter "date" is required (YYYY-MM-DD).');
    useUiIntentStore.getState().dispatch({ type: 'navigate_calendar_to', date });
    return ok('ui_navigate_calendar', `Calendar navigated to ${date}.`, { date });
  },
  send_contact_request: async (args) => {
    const email = asString(args.email);
    if (!email) return fail('send_contact_request', 'Parameter "email" is required.');
    const contact = await sendContactRequest(email);
    return ok('send_contact_request', `Contact request sent to ${email}.`, { id: contact.id, email }, 'contact', contact.id);
  },
  maybe_invitation: async (args) => {
    const id = asString(args.invitation_id);
    if (!id) return fail('maybe_invitation', 'Parameter "invitation_id" is required.');
    const inv = await respondInvitation(id, 'maybe');
    return ok('maybe_invitation', `Responded "maybe" to invitation for "${inv.event.title}".`, { invitation_id: id });
  },
  logout: async () => {
    useAuthStore.getState().clear();
    useVoiceStore.getState().requestStopAfterFarewell();
    useUiIntentStore.getState().dispatch({ type: 'logout' });
    return ok('logout', 'Logged out.', {});
  },
  ui_switch_notifications_tab: async (args) => {
    const TABS = ['notifications', 'invitations', 'sent'] as const;
    const tab = asOneOf(args.tab, TABS);
    if (!tab) return fail('ui_switch_notifications_tab', 'Parameter "tab" must be "notifications", "invitations", or "sent".');
    useUiIntentStore.getState().dispatch({ type: 'switch_notifications_tab', tab });
    return ok('ui_switch_notifications_tab', `Switched to ${tab} tab.`, { tab });
  },
  ui_filter_invitations: async (args) => {
    const STATUSES = ['all', 'pending', 'accepted', 'declined', 'maybe'] as const;
    const status = asOneOf(args.status, STATUSES);
    if (!status) return fail('ui_filter_invitations', 'Parameter "status" must be one of: all, pending, accepted, declined, maybe.');
    useUiIntentStore.getState().dispatch({ type: 'filter_invitations', status });
    return ok('ui_filter_invitations', status === 'all' ? 'Showing all invitations.' : `Filtered invitations to "${status}".`, { status });
  },
  ui_set_voice: async (args) => {
    const VOICES = ['Zephyr', 'Aoede', 'Kore'] as const;
    const name = asOneOf(args.name, VOICES);
    if (!name) return fail('ui_set_voice', 'Parameter "name" must be one of: Zephyr, Aoede, Kore.');
    usePreferencesStore.getState().setVoice(name);
    return ok('ui_set_voice', `Voice changed to ${name}.`, { name });
  },
  ui_set_voice_bg: async (args) => {
    const MODES = ['aura', 'full'] as const;
    const mode = asOneOf(args.mode, MODES);
    if (!mode) return fail('ui_set_voice_bg', 'Parameter "mode" must be "aura" or "full".');
    usePreferencesStore.getState().setVoiceBgMode(mode);
    return ok('ui_set_voice_bg', `Voice background set to ${mode}.`, { mode });
  },
  end_voice_session: async () => {
    useVoiceStore.getState().requestStopAfterFarewell();
    return ok('end_voice_session', 'Voice session ending.', { message: 'Session will close shortly.' });
  },
  ui_set_theme: async (args) => {
    const mode = asOneOf(args.mode, ['dark', 'light'] as const);
    if (!mode) return fail('ui_set_theme', 'Parameter "mode" must be "dark" or "light".');
    usePreferencesStore.getState().setTheme(mode);
    return ok('ui_set_theme', `Theme switched to ${mode} mode.`, { mode });
  },
  save_ai_identity: async (args) => {
    const aiName = asString(args.ai_name);
    const userNickname = asString(args.user_nickname);
    if (!aiName || !userNickname) return fail('save_ai_identity', 'Both "ai_name" and "user_nickname" are required.');
    usePreferencesStore.getState().saveAiIdentity(aiName, userNickname);
    return ok('save_ai_identity', `Identity saved — I\'m ${aiName}, you\'re ${userNickname}.`, { ai_name: aiName, user_nickname: userNickname });
  },
  ui_open_task_updates: async (args) => {
    const taskId = asString(args.task_id);
    if (!taskId) return fail('ui_open_task_updates', 'Parameter "task_id" is required.');
    useUiIntentStore.getState().dispatch({ type: 'open_task_updates', taskId });
    return ok('ui_open_task_updates', 'Opened task updates tab.', { task_id: taskId });
  },
  add_task_note: async (args) => {
    const taskId = asString(args.task_id);
    const content = asString(args.content);
    if (!taskId) return fail('add_task_note', 'Parameter "task_id" is required.');
    if (!content) return fail('add_task_note', 'Parameter "content" is required.');
    const note = await createTaskUpdate(taskId, { content });
    return ok('add_task_note', 'Note added to task.', { note_id: note.id, task_id: taskId }, 'task', taskId);
  },
  ui_focus_mode: async (args) => {
    const taskName = asString(args.task_name);
    const rawDuration = args.duration_minutes;
    const durationMinutes =
      typeof rawDuration === 'number'
        ? rawDuration
        : typeof rawDuration === 'string'
        ? parseInt(rawDuration, 10)
        : NaN;
    if (!taskName) return fail('ui_focus_mode', 'Parameter "task_name" is required.');
    if (isNaN(durationMinutes) || durationMinutes <= 0)
      return fail('ui_focus_mode', 'Parameter "duration_minutes" must be a positive number.');
    useUiIntentStore.getState().dispatch({ type: 'start_focus', taskName, durationMinutes });
    return ok('ui_focus_mode', `Focus timer started: ${durationMinutes}m on "${taskName}".`, {
      task_name: taskName,
      duration_minutes: durationMinutes,
    });
  },
  ui_stop_focus: async () => {
    useUiIntentStore.getState().dispatch({ type: 'stop_focus' });
    return ok('ui_stop_focus', 'Focus session ended.', {});
  },
  ui_open_categories: async () => {
    useUiIntentStore.getState().dispatch({ type: 'open_categories' });
    return ok('ui_open_categories', 'Opened category manager.', {});
  },
  ui_dismiss_alarm: async () => {
    useUiIntentStore.getState().dispatch({ type: 'dismiss_alarm' });
    return ok('ui_dismiss_alarm', 'Alarm dismissed.', {});
  },
  ui_snooze_alarm: async (args) => {
    const raw = args.minutes;
    const minutes = typeof raw === 'number' ? raw : typeof raw === 'string' ? parseInt(raw, 10) : NaN;
    const valid = Number.isFinite(minutes) && minutes > 0 ? minutes : undefined;
    useUiIntentStore.getState().dispatch({ type: 'snooze_alarm', ...(valid ? { minutes: valid } : {}) });
    return ok('ui_snooze_alarm', valid ? `Alarm snoozed ${valid}m.` : 'Alarm snoozed.', { minutes: valid ?? 10 });
  },
  ui_show_availability: async (args) => {
    const email = asString(args.email);
    const date = asString(args.date);
    if (!email) return fail('ui_show_availability', 'Parameter "email" is required.');
    if (!date) return fail('ui_show_availability', 'Parameter "date" is required (YYYY-MM-DD).');
    const endDate = asString(args.end_date);
    useUiIntentStore.getState().dispatch({ type: 'show_availability', email, date, ...(endDate ? { endDate } : {}) });
    return ok('ui_show_availability', `Showing ${email}'s availability.`, { email, date, end_date: endDate });
  },
  invite_task_guest: async (args) => {
    const taskId = asString(args.task_id);
    const email = asString(args.email);
    if (!taskId) return fail('invite_task_guest', 'Parameter "task_id" is required.');
    if (!email) return fail('invite_task_guest', 'Parameter "email" is required.');
    const guest = await inviteTaskGuest(taskId, { email });
    return ok('invite_task_guest', `Invited ${email} to task.`, {
      guest_id: guest.id, email: guest.email, status: guest.status,
    }, 'task', taskId);
  },
  list_task_guests: async (args) => {
    const taskId = asString(args.task_id);
    if (!taskId) return fail('list_task_guests', 'Parameter "task_id" is required.');
    const guests = await fetchTaskGuests(taskId);
    return ok('list_task_guests', `${guests.length} collaborator(s).`, {
      guests: guests.map((g) => ({ guest_id: g.id, email: g.email, full_name: g.fullName, status: g.status })),
    });
  },
  list_sent_invitations: async () => {
    const sent = await fetchTaskSentInvitations();
    return ok('list_sent_invitations', `Sent invitations: ${sent.length}.`, {
      invitations: sent.map((s) => ({
        id: s.id, task_title: s.task.title,
        invited: s.invitee.fullName ?? s.invitee.email, email: s.invitee.email, status: s.status,
      })),
    });
  },
  delete_chat_session: async (args) => {
    const id = asString(args.session_id);
    if (!id) return fail('delete_chat_session', 'Parameter "session_id" is required.');
    await deleteChatSession(id);
    return ok('delete_chat_session', 'Deleted chat session.', { deleted_id: id });
  },
};

/** Executes one function call from the live session; failures come back as readable model input. */
export async function executeVoiceTool(
  name: string,
  args: Record<string, unknown>,
): Promise<VoiceToolOutcome> {
  const handler = HANDLERS[name as AgentToolName];
  if (!handler) return fail(name as AgentToolName, `Unknown tool "${name}".`);
  try {
    return await handler(args);
  } catch (error) {
    return fail(name as AgentToolName, apiErrorMessage(error, 'The operation failed.'));
  }
}
