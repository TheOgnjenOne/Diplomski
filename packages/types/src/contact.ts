/** Contact / friend system contracts shared by the API and the web client. */

export const CONTACT_STATUSES = ['pending', 'accepted', 'declined'] as const;
export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export interface ContactUser {
  id: string;
  email: string;
  fullName: string | null;
}

export interface Contact {
  id: string;
  status: ContactStatus;
  sharedCalendar: boolean;
  createdAt: string;
  /** The other side of the contact relationship (not the current user). */
  user: ContactUser;
  /** True when the current user sent this request; false when they received it. */
  isSender: boolean;
}

/** Result of GET /contacts/search?q= — a user + their relationship to the searcher. */
export interface ContactSearchResult {
  user: ContactUser;
  /** Null = no relationship exists yet. */
  contact: Contact | null;
}
