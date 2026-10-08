/**
 * Every user-facing string the server writes on its own — in-app notifications and the emails
 * that go with them.
 *
 * They live in one file because they are the only texts the client cannot translate: a
 * notification is stored as plain text at the moment it is created, so whatever language it is
 * written in is the language it keeps. The deployment (and the seeded demo data) is Serbian, so
 * these follow suit; the UI strings stay in the web app's own i18n catalogue.
 *
 * Wording is deliberately gender-neutral (`prihvata`, not `prihvatio/prihvatila`) — the user
 * record holds a name, not a gender, so anything else would be wrong half of the time.
 *
 * When `User` grows a language column, this file becomes a map keyed by that column and the call
 * sites stay as they are.
 */

const TIME_ZONE = 'Europe/Belgrade';
const LOCALE = 'sr-Latn-RS';

/** Date and time as the Serbian interface shows it: 24-hour clock, day before month. */
export function formatDateTime(value: Date | string): string {
  return new Date(value).toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: TIME_ZONE,
  });
}

export const notificationTexts = {
  /**
   * A fired reminder carries only the name of what it points at. The word "reminder" itself is
   * not stored: both the bell list and the ringing alarm already label the kind, in the reader's
   * own language, so putting it in the row as well printed it twice.
   */
  reminder: (target: string) => target,

  eventInvite: (eventTitle: string) => `Pozvani ste na događaj „${eventTitle}”`,

  taskInvite: (taskTitle: string) => `Pozvani ste na obavezu „${taskTitle}”`,

  rsvp: (guestName: string, status: 'accepted' | 'maybe' | 'declined', eventTitle: string) => {
    const odgovor =
      status === 'accepted' ? 'prihvata' : status === 'maybe' ? 'uslovno prihvata' : 'odbija';
    return `${guestName} ${odgovor} poziv za „${eventTitle}”`;
  },

  contactRequest: (requesterName: string) => `Novi zahtev za kontakt: ${requesterName}`,
};

export const emailTexts = {
  reminderSubject: (target: string) => `Podsetnik: ${target}`,

  reminderBody: (message: string | null, scheduled: Date | string) =>
    message
      ? `${message}\n\nZakazano za ${formatDateTime(scheduled)}.`
      : `Ovo je tvoj podsetnik, zakazan za ${formatDateTime(scheduled)}.`,

  eventInviteSubject: (eventTitle: string) => `Poziv na događaj „${eventTitle}”`,

  eventInviteBody: (inviteeName: string | null, eventTitle: string, startsAt: Date | string) =>
    `Zdravo${inviteeName ? ` ${inviteeName}` : ''},\n\n` +
    `Pozvani ste na događaj „${eventTitle}”, ${formatDateTime(startsAt)}.\n\n` +
    'Otvorite aplikaciju da prihvatite ili odbijete poziv.\n\n— AI Productivity Hub',
};
