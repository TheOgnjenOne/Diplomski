import { Type, type FunctionDeclaration, type Schema } from '@google/genai';

/** Shorthand for a string parameter with a description. */
const str = (description: string): Schema => ({ type: Type.STRING, description });

const obj = (properties: Record<string, Schema>, required: string[] = []): Schema => ({
  type: Type.OBJECT,
  properties,
  required,
});

/**
 * The voice agent's tool surface — mirrors the backend text-agent tools (spec §5.2) one-to-one,
 * but executes in the browser against the REST API so spoken commands act on real data.
 */
export const VOICE_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'create_task',
    description: 'Creates a new task for the user.',
    parameters: obj(
      {
        title: str('Task title.'),
        description: str('Optional longer description.'),
        due_date: str('Due date, ISO 8601 with UTC offset.'),
        priority: str('One of: low, medium, high.'),
        status: str('Initial status: pending (default), in_progress, or done.'),
        category_id: str('Category id (from list_categories).'),
        show_on_calendar: { type: Type.BOOLEAN, description: 'Show the task on the calendar.' },
        is_private: { type: Type.BOOLEAN, description: 'Mark the task as private.' },
      },
      ['title'],
    ),
  },
  {
    name: 'update_task',
    description: 'Edits an existing task. Only the provided fields change.',
    parameters: obj(
      {
        task_id: str('Id of the task to edit (from list_tasks).'),
        title: str('New title.'),
        description: str('New description.'),
        due_date: str('New due date, ISO 8601 with UTC offset.'),
        priority: str('One of: low, medium, high.'),
        category_id: str('Category id (from list_categories).'),
      },
      ['task_id'],
    ),
  },
  {
    name: 'update_task_status',
    description: 'Changes the status of an existing task.',
    parameters: obj(
      {
        task_id: str('Id of the task (from list_tasks).'),
        new_status: str('One of: pending, in_progress, done.'),
      },
      ['task_id', 'new_status'],
    ),
  },
  {
    name: 'delete_task',
    description: 'Deletes a task permanently (its reminders are removed too).',
    parameters: obj({ task_id: str('Id of the task to delete (from list_tasks).') }, ['task_id']),
  },
  {
    name: 'create_calendar_event',
    description: 'Schedules an event in the calendar.',
    parameters: obj(
      {
        title: str('Event title.'),
        start_time: str('Start, ISO 8601 with UTC offset.'),
        end_time: str('End, ISO 8601 with UTC offset.'),
        location: str('Optional location.'),
        description: str('Optional description.'),
        is_all_day: { type: Type.BOOLEAN, description: 'True for an all-day event (no time).' },
        is_private: { type: Type.BOOLEAN, description: 'Mark event as private.' },
        recurrence_rule: str(
          'Recurrence — exactly one of: FREQ=DAILY, FREQ=WEEKLY, FREQ=WEEKLY;BYDAY=MO (two-letter day codes), FREQ=MONTHLY.',
        ),
        recurrence_until: str('Last recurrence date, YYYY-MM-DD.'),
      },
      ['title', 'start_time', 'end_time'],
    ),
  },
  {
    name: 'update_calendar_event',
    description:
      'Reschedules or edits an existing calendar event. For recurring events use the master id (part before "@"). Only the provided fields change.',
    parameters: obj(
      {
        event_id: str('Id of the event (from list_events — for recurring use part before "@").'),
        title: str('New title.'),
        start_time: str('New start, ISO 8601 with UTC offset.'),
        end_time: str('New end, ISO 8601 with UTC offset.'),
        location: str('New location.'),
        description: str('New description.'),
        is_all_day: { type: Type.BOOLEAN, description: 'Toggle all-day status.' },
        is_private: { type: Type.BOOLEAN, description: 'Toggle private status.' },
        recurrence_rule: str(
          'New recurrence — FREQ=DAILY, FREQ=WEEKLY, FREQ=WEEKLY;BYDAY=MO, or FREQ=MONTHLY.',
        ),
        recurrence_until: str('New last recurrence date, YYYY-MM-DD.'),
      },
      ['event_id'],
    ),
  },
  {
    name: 'delete_calendar_event',
    description: 'Deletes a calendar event permanently.',
    parameters: obj({ event_id: str('Id of the event to delete (from list_events).') }, ['event_id']),
  },
  {
    name: 'create_reminder',
    description:
      'Sets a reminder for a task or calendar event. Exactly one of task_id / event_id required. The reminder_time must be in the future.',
    parameters: obj(
      {
        task_id: str('Id of the task to remind about (from list_tasks). Provide this OR event_id.'),
        event_id: str('Id of the calendar event (from list_events). Provide this OR task_id.'),
        reminder_time: str('When to fire, ISO 8601 with UTC offset, in the future.'),
        message: str('Optional note to include with the reminder.'),
        channel_in_app: { type: Type.BOOLEAN, description: 'Show in notification center (default true).' },
        channel_email: { type: Type.BOOLEAN, description: 'Send via email (default false).' },
      },
      ['reminder_time'],
    ),
  },
  {
    name: 'list_categories',
    description:
      "Lists the user's task categories (id, name, color). Call before using ui_filter_category or setting category_id.",
    parameters: obj({}),
  },
  {
    name: 'list_tasks',
    description: "Lists the user's tasks with their ids, statuses, priorities and due dates.",
    parameters: obj({ status: str('Optional filter: pending, in_progress or done.') }),
  },
  {
    name: 'list_events',
    description: "Lists the user's calendar events with their ids and times.",
    parameters: obj({}),
  },
  {
    name: 'get_schedule',
    description: 'Returns the events and due tasks for one day.',
    parameters: obj({ date: str('Day as YYYY-MM-DD; defaults to today.') }),
  },
  // UI-control tools — navigate the app without modifying data
  {
    name: 'ui_navigate',
    description: 'Navigates the app to a page.',
    parameters: obj({ view: str('One of: overview, tasks, calendar, reminders, contacts, chat, settings, notifications.') }, ['view']),
  },
  {
    name: 'ui_open_task',
    description: 'Navigates to the tasks page and opens the specified task for viewing/editing.',
    parameters: obj({ task_id: str('Id of the task to open (from list_tasks).') }, ['task_id']),
  },
  {
    name: 'ui_edit_task',
    description: 'Navigates to the tasks page and opens the specified task in edit mode.',
    parameters: obj({ task_id: str('Id of the task to edit (from list_tasks).') }, ['task_id']),
  },
  {
    name: 'ui_new_task',
    description: 'Opens the new-task creation dialog, optionally pre-filling the title.',
    parameters: obj({ title: str('Optional title to pre-fill.') }),
  },
  {
    name: 'ui_filter_category',
    description: 'Filters the task board to show only tasks in a specific category.',
    parameters: obj({ category_id: str('Id of the category to filter by.') }, ['category_id']),
  },
  {
    name: 'ui_filter_priority',
    description: 'Filters the task board/list by priority. Pass "" to clear the filter.',
    parameters: obj({ priority: str('"low", "medium", "high", or "" to clear.') }, ['priority']),
  },
  {
    name: 'ui_set_tasks_view',
    description: 'Switches the tasks page between kanban column view and list view grouped by category.',
    parameters: obj({ view: str('"kanban" or "list".') }, ['view']),
  },
  {
    name: 'ui_sort_tasks',
    description: 'Sorts the tasks list by due date.',
    parameters: obj({ order: str('"asc" (oldest first), "desc" (newest first), or "none" to clear.') }, ['order']),
  },
  {
    name: 'ui_open_reminder',
    description: 'Navigates to the reminders page and opens a reminder for editing.',
    parameters: obj({ reminder_id: str('Id of the reminder to open.') }, ['reminder_id']),
  },
  {
    name: 'ui_new_reminder',
    description: 'Navigates to the reminders page and opens the new-reminder creation dialog.',
    parameters: obj({}),
  },
  // Reminder management
  {
    name: 'update_reminder',
    description: 'Updates an existing reminder (time, message, or channels).',
    parameters: obj(
      {
        reminder_id: str('Id of the reminder to update (from list_reminders).'),
        reminder_time: str('New reminder time, ISO 8601 with UTC offset.'),
        message: str('New optional message.'),
        channel_in_app: { type: Type.BOOLEAN, description: 'Show in notification center.' },
        channel_email: { type: Type.BOOLEAN, description: 'Send via email.' },
      },
      ['reminder_id'],
    ),
  },
  {
    name: 'delete_reminder',
    description: 'Deletes a reminder permanently.',
    parameters: obj({ reminder_id: str('Id of the reminder to delete (from list_reminders).') }, ['reminder_id']),
  },
  {
    name: 'list_reminders',
    description: 'Lists all reminders with their ids, times, linked task/event, and whether they have already fired.',
    parameters: obj({}),
  },
  // Category management
  {
    name: 'create_category',
    description: 'Creates a new task category with a name and hex color.',
    parameters: obj(
      {
        name: str('Category name.'),
        color: str('Hex color code, e.g. #4F46E5.'),
      },
      ['name', 'color'],
    ),
  },
  {
    name: 'update_category',
    description: 'Edits an existing category name or color.',
    parameters: obj(
      {
        category_id: str('Id of the category to update (from list_categories).'),
        name: str('New name.'),
        color: str('New hex color code.'),
      },
      ['category_id'],
    ),
  },
  {
    name: 'delete_category',
    description: 'Deletes a category permanently.',
    parameters: obj({ category_id: str('Id of the category to delete (from list_categories).') }, ['category_id']),
  },
  // Notification management
  {
    name: 'list_notifications',
    description: 'Lists recent notifications (up to 50) with their ids, kinds, messages, and read status.',
    parameters: obj({}),
  },
  {
    name: 'mark_notification_read',
    description: 'Marks a specific notification as read.',
    parameters: obj(
      { notification_id: str('Id of the notification to mark read (from list_notifications).') },
      ['notification_id'],
    ),
  },
  {
    name: 'mark_all_notifications_read',
    description: 'Marks all notifications as read at once.',
    parameters: obj({}),
  },
  // Contact listing and search
  {
    name: 'list_contacts',
    description: 'Lists all contacts (pending and accepted) with their ids, names, emails, and status.',
    parameters: obj({}),
  },
  {
    name: 'search_contacts',
    description: 'Looks up users by name or email and returns the matches. Read-only — it does NOT navigate, so it is safe to call while a form is open.',
    parameters: obj({ query: str('Search term — at least 2 characters.') }, ['query']),
  },
  {
    name: 'ui_search_contacts',
    description: 'Navigates to the contacts page and types a query into the search box.',
    parameters: obj({ query: str('Search text to type into the contacts search box.') }, ['query']),
  },
  {
    name: 'ui_compare_calendar',
    description:
      'Opens the "Compare calendars" panel under the calendar grid and selects a contact in it, showing their upcoming events next to the events of the current user. Only works for accepted contacts who share their calendar. Call ui_navigate(calendar) first.',
    parameters: obj({ email: str('Email of the contact to compare calendars with.') }, ['email']),
  },
  // Contact management
  {
    name: 'accept_contact',
    description: 'Accepts a pending contact request.',
    parameters: obj({ contact_id: str('Id of the pending contact request.') }, ['contact_id']),
  },
  {
    name: 'decline_contact',
    description: 'Declines a pending contact request.',
    parameters: obj({ contact_id: str('Id of the pending contact request.') }, ['contact_id']),
  },
  {
    name: 'delete_contact',
    description: 'Removes an accepted contact.',
    parameters: obj({ contact_id: str('Id of the contact to remove.') }, ['contact_id']),
  },
  {
    name: 'share_calendar',
    description:
      'Shares (or stops sharing) your calendar with an accepted contact so they can see your availability. Use list_contacts to find the contact_id.',
    parameters: obj(
      {
        contact_id: str('Id of the accepted contact (from list_contacts).'),
        share: { type: Type.BOOLEAN, description: 'True to share (default), false to stop sharing.' },
      },
      ['contact_id'],
    ),
  },
  // Calendar guest management
  {
    name: 'list_event_guests',
    description: 'Lists all guests for a calendar event, including their id, email, name, and RSVP status.',
    parameters: obj({ event_id: str('Id of the event (from list_events).') }, ['event_id']),
  },
  {
    name: 'remove_from_event',
    description: 'Removes a guest from a calendar event.',
    parameters: obj(
      {
        event_id: str('Id of the event (from list_events).'),
        guest_id: str('Id of the guest to remove (visible in the event guest list).'),
      },
      ['event_id', 'guest_id'],
    ),
  },
  // Profile
  {
    name: 'update_profile',
    description: "Updates the user's display name.",
    parameters: obj({ full_name: str('New display name.') }, ['full_name']),
  },
  // Locale switch
  {
    name: 'ui_switch_locale',
    description: 'Switches the app language. "en" for English, "sr" for Serbian.',
    parameters: obj({ locale: str('"en" or "sr".') }, ['locale']),
  },
  // Calendar event UI
  {
    name: 'ui_open_event',
    description: 'Opens an existing calendar event in the detail view.',
    parameters: obj({ event_id: str('Id of the event to open (from list_events).') }, ['event_id']),
  },
  {
    name: 'ui_edit_event',
    description: 'Opens an existing calendar event directly in the edit form.',
    parameters: obj({ event_id: str('Id of the event to edit (from list_events).') }, ['event_id']),
  },
  {
    name: 'ui_new_event',
    description: 'Opens the new calendar event creation form, optionally pre-filling fields.',
    parameters: obj({
      title: str('Optional title to pre-fill.'),
      start_time: str('Optional start time to pre-fill, ISO 8601 with UTC offset.'),
      end_time: str('Optional end time to pre-fill, ISO 8601 with UTC offset.'),
      description: str('Optional description to pre-fill.'),
      location: str('Optional location to pre-fill.'),
    }),
  },
  // Form interaction
  {
    name: 'ui_fill_field',
    description: 'Fills a field in the currently open form (task, event, or reminder). Call once per field.',
    parameters: obj(
      {
        field: str('Task fields: title, description, status (pending|in_progress|done), priority (low|medium|high), dueDate (ISO), categoryId, showOnCalendar ("true"/"false"), isPrivate ("true"/"false"), guests (comma-separated emails — new tasks only, applied on create). Event fields: title, startTime (ISO), endTime (ISO), location, description, isAllDay ("true"/"false"), recurrencePreset (none|daily|weekly|weekdays|monthly), recurrenceUntil (ISO date), isPrivate ("true"/"false"), reminder_enabled ("true"/"false"), reminder_offset (minutes), reminder_channel_in_app ("true"/"false"), reminder_channel_email ("true"/"false"), guests (comma-separated emails — new events only, applied on create). Reminder fields: reminderTime (ISO), message.'),
        value: str('Value to set.'),
      },
      ['field', 'value'],
    ),
  },
  {
    name: 'ui_fill_fields',
    description: 'Fills several fields in the currently open form at once — prefer this over repeated ui_fill_field calls when you already know multiple values.',
    parameters: obj(
      {
        fields: {
          type: Type.OBJECT,
          description: 'Map of field name to value, same field names as ui_fill_field.',
        },
      },
      ['fields'],
    ),
  },
  {
    name: 'ui_submit_form',
    description: 'Submits (saves) the currently open form after all fields are filled.',
    parameters: obj({}),
  },
  {
    name: 'ui_close_modal',
    description: 'Closes any currently open modal or dialog.',
    parameters: obj({}),
  },
  // Calendar view and zoom
  {
    name: 'ui_set_calendar_view',
    description: 'Changes the calendar view mode.',
    parameters: obj({ view: str('One of: week, day, month.') }, ['view']),
  },
  {
    name: 'ui_zoom_calendar',
    description: 'Zooms the calendar time-grid in or out one step.',
    parameters: obj({ direction: str('"in" to zoom in, "out" to zoom out.') }, ['direction']),
  },
  // Settings
  {
    name: 'ui_switch_settings_tab',
    description: 'Switches the active tab on the Settings page.',
    parameters: obj({ tab: str('One of: profile, security, voice.') }, ['tab']),
  },
  // Invitations
  {
    name: 'list_invitations',
    description: 'Lists pending (and recent) event invitations sent to the user.',
    parameters: obj({}),
  },
  {
    name: 'accept_invitation',
    description: 'Accepts an event invitation.',
    parameters: obj({ invitation_id: str('Id of the invitation to accept (from list_invitations).') }, ['invitation_id']),
  },
  {
    name: 'decline_invitation',
    description: 'Declines an event invitation.',
    parameters: obj({ invitation_id: str('Id of the invitation to decline (from list_invitations).') }, ['invitation_id']),
  },
  {
    name: 'invite_to_event',
    description: 'Invites another user (by email) to one of your calendar events.',
    parameters: obj(
      {
        event_id: str('Id of the event (from list_events).'),
        email: str("Email address of the person to invite."),
      },
      ['event_id', 'email'],
    ),
  },
  // Availability
  {
    name: 'get_availability',
    description: "Gets another user's free/busy blocks for a day OR a date range (up to 62 days, one call). Pass end_date whenever the user asks about anything longer than a single day — a week, a month, 'the next 10 days'.",
    parameters: obj(
      {
        email: str("The person's email address."),
        date: str('Start day, YYYY-MM-DD; defaults to today.'),
        end_date: str("Optional end day, YYYY-MM-DD — scans date..end_date inclusive. REQUIRED whenever the question covers more than one day ('this week' → the coming Sunday, 'this month' → the last day of the month)."),
      },
      ['email'],
    ),
  },
  {
    name: 'ui_show_availability',
    description: "Visually shows a contact's availability on the calendar (busy-block overlay), switching to day, week or month view to fit the range. Chain after ui_navigate(calendar).",
    parameters: obj(
      {
        email: str("The contact's email address."),
        date: str('First day to show, YYYY-MM-DD.'),
        end_date: str('Last day of the range, YYYY-MM-DD — pass it whenever the user asked about more than one day, so the whole week or month is shown instead of a single day.'),
      },
      ['email', 'date'],
    ),
  },
  {
    name: 'list_contact_events',
    description: "Lists a connected contact's public calendar events with full details (title, time, location). Combine with create_calendar_event to copy one of their events onto the user's own calendar.",
    parameters: obj({ email: str("The contact's email address.") }, ['email']),
  },
  {
    name: 'search_all',
    description: "Full-text search across the user's tasks, events, and reminders at once by keyword — same as the app's Cmd+K search. Use when you don't know which kind of item the user means.",
    parameters: obj({ query: str('Search keyword(s).') }, ['query']),
  },
  // Calendar navigation and zoom
  {
    name: 'ui_navigate_calendar',
    description: 'Jumps the calendar view to a specific date without changing the view mode.',
    parameters: obj({ date: str('Target date in YYYY-MM-DD format.') }, ['date']),
  },
  {
    name: 'ui_set_calendar_zoom',
    description: 'Sets the calendar time-grid to an exact zoom level (48–128 px per hour). Use instead of repeated zoom calls.',
    parameters: obj({ px: { type: Type.NUMBER, description: 'Pixels per hour — 48 (compact) to 128 (very detailed).' } }, ['px']),
  },
  // Contact requests
  {
    name: 'send_contact_request',
    description: 'Sends a friend / contact request to another user by their email address.',
    parameters: obj({ email: str('Email address of the user to add as a contact.') }, ['email']),
  },
  // RSVP maybe
  {
    name: 'maybe_invitation',
    description: 'RSVPs "maybe" to a calendar event invitation.',
    parameters: obj({ invitation_id: str('Id of the invitation (from list_invitations).') }, ['invitation_id']),
  },
  // Logout
  {
    name: 'logout',
    description: 'Signs the user out of the application.',
    parameters: obj({}),
  },
  // Notifications UI
  {
    name: 'ui_switch_notifications_tab',
    description: 'Navigates to the notifications page and switches tab. The "sent" tab shows task invitations you have sent.',
    parameters: obj({ tab: str('"notifications", "invitations", or "sent".') }, ['tab']),
  },
  {
    name: 'ui_filter_invitations',
    description: 'Filters the invitations list by status.',
    parameters: obj({ status: str('One of: all, pending, accepted, declined, maybe.') }, ['status']),
  },
  {
    name: 'ui_set_voice',
    description: 'Changes the AI voice assistant voice. Takes effect from the next session.',
    parameters: obj({ name: str('One of: Zephyr (gentle & airy), Aoede (breathy & expressive), Kore (clear & precise).') }, ['name']),
  },
  {
    name: 'ui_set_voice_bg',
    description: 'Changes the voice session background effect shown while voice is active.',
    parameters: obj({ mode: str('"aura" for subtle glow, "full" for full-page wave animation.') }, ['mode']),
  },
  {
    name: 'ui_set_voice_keepalive',
    description: 'Turns voice-session keepalive on/off — when on, activity resets the 60s idle timer instead of disconnecting.',
    parameters: obj({ enabled: { type: Type.BOOLEAN, description: 'true to enable, false to disable.' } }, ['enabled']),
  },
  {
    name: 'ui_set_morning_briefing',
    description: 'Turns the morning briefing stats overlay on/off (shown on first app open each day).',
    parameters: obj({ enabled: { type: Type.BOOLEAN, description: 'true to enable, false to disable.' } }, ['enabled']),
  },
  {
    name: 'ui_set_briefing_auto_voice',
    description: 'Turns "auto-start voice after briefing" on/off — only matters while morning briefing is enabled.',
    parameters: obj({ enabled: { type: Type.BOOLEAN, description: 'true to enable, false to disable.' } }, ['enabled']),
  },
  {
    name: 'ui_set_wake_word_enabled',
    description: 'Turns the hands-free wake-word listener on/off (Chrome only).',
    parameters: obj({ enabled: { type: Type.BOOLEAN, description: 'true to enable, false to disable.' } }, ['enabled']),
  },
  {
    name: 'ui_set_wake_word',
    description: 'Sets the hands-free wake-word keyword.',
    parameters: obj({ word: str('The wake-word phrase.') }, ['word']),
  },
  // Appearance
  {
    name: 'ui_set_theme',
    description: 'Switches the app between dark and light mode.',
    parameters: obj({ mode: str('"dark" or "light".') }, ['mode']),
  },
  // AI identity
  {
    name: 'save_ai_identity',
    description: 'Saves the AI\'s chosen name and the user\'s preferred nickname. Call after the user provides both values during first-session setup.',
    parameters: obj(
      {
        ai_name: str("The name the user chose for the AI assistant."),
        user_nickname: str("The name the AI should use when addressing the user."),
      },
      ['ai_name', 'user_nickname'],
    ),
  },
  // Task updates tab
  {
    name: 'ui_open_task_updates',
    description: 'Opens the edit form for a task and switches directly to the Updates tab so the user can see or add task comments/progress notes.',
    parameters: obj({ task_id: str('Id of the task (from list_tasks).') }, ['task_id']),
  },
  {
    name: 'add_task_note',
    description: 'Appends a note/comment to a task\'s update thread. Never changes the task description. Use for "add a note", "post an update", "add a comment" on a task.',
    parameters: obj(
      {
        task_id: str('Id of the task (from list_tasks).'),
        content: str('The note text.'),
      },
      ['task_id', 'content'],
    ),
  },
  // Session control
  {
    name: 'end_voice_session',
    description: 'Ends the voice session. Call this AFTER saying a warm farewell when the user says goodbye, hang up, end session, bye, or similar. The session will close ~3 seconds after this tool fires.',
    parameters: obj({}),
  },
  // Focus Mode
  {
    name: 'ui_focus_mode',
    description:
      'Activates the Focus Timer overlay — shows a full-screen countdown for a deep-work session. Call AFTER create_calendar_event if you also want to block the time slot on the calendar.',
    parameters: obj(
      {
        task_name: str('What the user is focusing on (e.g. "thesis writing", "code review").'),
        duration_minutes: { type: Type.NUMBER, description: 'Session length in minutes (e.g. 25, 60, 120).' },
      },
      ['task_name', 'duration_minutes'],
    ),
  },
  {
    name: 'ui_stop_focus',
    description: 'Ends the active focus session and closes the Focus Timer overlay.',
    parameters: obj({}),
  },
  {
    name: 'ui_open_categories',
    description: 'Opens the category manager dialog on the Tasks page. Chain after ui_navigate(tasks).',
    parameters: obj({}),
  },
  {
    name: 'ui_dismiss_alarm',
    description: 'Dismisses the currently-ringing reminder alarm.',
    parameters: obj({}),
  },
  {
    name: 'ui_snooze_alarm',
    description: 'Snoozes the currently-ringing reminder alarm; it rings again after the given minutes (default 10).',
    parameters: obj({ minutes: { type: Type.NUMBER, description: 'Snooze duration in minutes (default 10).' } }),
  },
  {
    name: 'invite_task_guest',
    description: 'Invites a registered user (by email) to collaborate on a task. The task must already exist.',
    parameters: obj(
      {
        task_id: str('Id of the task (from list_tasks).'),
        email: str('Email of the user to invite.'),
      },
      ['task_id', 'email'],
    ),
  },
  {
    name: 'list_task_guests',
    description: 'Lists the collaborators invited to a task and their acceptance status.',
    parameters: obj({ task_id: str('Id of the task (from list_tasks).') }, ['task_id']),
  },
  {
    name: 'list_sent_invitations',
    description: 'Lists task-collaborator invitations the user has SENT (who they invited and whether each accepted).',
    parameters: obj({}),
  },
  {
    name: 'list_task_invitations',
    description: 'Lists task-collaboration invitations the user has RECEIVED — separate from list_invitations, which is calendar events only.',
    parameters: obj({}),
  },
  {
    name: 'accept_task_invitation',
    description: 'Accepts a received task-collaboration invitation. Use list_task_invitations to find the invitation_id first.',
    parameters: obj({ invitation_id: str('Id of the invitation.') }, ['invitation_id']),
  },
  {
    name: 'decline_task_invitation',
    description: 'Declines a received task-collaboration invitation. Use list_task_invitations to find the invitation_id first.',
    parameters: obj({ invitation_id: str('Id of the invitation.') }, ['invitation_id']),
  },
  {
    name: 'delete_chat_session',
    description: 'Permanently deletes a chat/voice conversation from history. Confirm with the user first.',
    parameters: obj({ session_id: str('Id of the chat session to delete.') }, ['session_id']),
  },
];
