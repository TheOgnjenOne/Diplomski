/** Calendar event + guest contracts shared by the API and the web client. */

export const GUEST_STATUSES = ['pending', 'accepted', 'declined', 'maybe'] as const;
export type GuestStatus = (typeof GUEST_STATUSES)[number];

/** A response a guest may give to an invitation (cannot revert to "pending"). */
export const GUEST_RESPONSES = ['accepted', 'declined', 'maybe'] as const;
export type GuestResponse = (typeof GUEST_RESPONSES)[number];

/** Recurrence preset values as shown in the UI. */
export const RECURRENCE_PRESETS = ['none', 'daily', 'weekly', 'weekdays', 'monthly'] as const;
export type RecurrencePreset = (typeof RECURRENCE_PRESETS)[number];

/** Weekday codes used in RRULE BYDAY param, indexed Sun=0 … Sat=6. */
export const WEEKDAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

export interface CalendarEvent {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  location: string | null;
  description: string | null;
  isAllDay: boolean;
  /** True when the current user owns the event; false when they only attend as a guest. */
  isOwner: boolean;
  /** Mini-RRULE string, e.g. "FREQ=WEEKLY;BYDAY=TU". Null = non-recurring. */
  recurrenceRule: string | null;
  /** ISO string of the inclusive series end date. Null = indefinite (service caps at 1 year). */
  recurrenceUntil: string | null;
  /** Set on virtual occurrences; the real master event id. Null on non-recurring or master rows. */
  recurrenceParentId: string | null;
  /** When true, hidden from contacts' availability views. */
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A guest invited to an event (the invitee is always a registered system user). */
export interface EventGuest {
  id: string;
  eventId: string;
  email: string;
  fullName: string | null;
  status: GuestStatus;
  createdAt: string;
}

/** An event the current user was invited to, plus their response and the organizer. */
export interface Invitation {
  id: string;
  status: GuestStatus;
  event: CalendarEvent;
  organizer: { email: string; fullName: string | null };
  createdAt: string;
}

/** An event invitation from the organizer's perspective (sent invitation). */
export interface EventSentInvitation {
  id: string;
  status: GuestStatus;
  event: { id: string; title: string; startTime: string; endTime: string; isAllDay: boolean };
  invitee: { email: string; fullName: string | null };
  createdAt: string;
}

export interface CreateCalendarEventRequest {
  title: string;
  startTime: string;
  endTime: string;
  location?: string | null;
  description?: string | null;
  isAllDay?: boolean;
  recurrenceRule?: string | null;
  recurrenceUntil?: string | null;
  isPrivate?: boolean;
}

export interface UpdateCalendarEventRequest {
  title?: string;
  startTime?: string;
  endTime?: string;
  location?: string | null;
  description?: string | null;
  isAllDay?: boolean;
  recurrenceRule?: string | null;
  recurrenceUntil?: string | null;
  isPrivate?: boolean;
}

/** A busy time block for a person, exposed without title/details (free-busy privacy). */
export interface BusyInterval {
  startTime: string;
  endTime: string;
  /**
   * Title of the blocking event, but ONLY when that event is public. Private events stay
   * anonymous (null) so free/busy never leaks more than the contact chose to share — the same
   * public/private split `listContactEvents` already applies.
   */
  title: string | null;
}

/**
 * A registered person's busy blocks over the requested window — one day by default, or the whole
 * range when the caller asks for one (a week, a month). Powers the "search people" overlay.
 */
export interface FreeBusyResponse {
  email: string;
  fullName: string | null;
  busy: BusyInterval[];
  /** Inclusive start / exclusive end of the window actually scanned, ISO. */
  rangeStart: string;
  rangeEnd: string;
}

export interface InviteGuestRequest {
  email: string;
}

export interface RespondInvitationRequest {
  status: GuestResponse;
}
