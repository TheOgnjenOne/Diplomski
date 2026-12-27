import { activeLocaleTag } from '@/lib/i18n';
/** Display + input helpers for reminder times. */

/**
 * Given a base ISO time (e.g. task dueDate or event startTime) and an offset in minutes,
 * returns a datetime-local string suitable for an <input type="datetime-local">.
 * Returns '' if baseIso is falsy.
 */
export function offsetToLocalInput(baseIso: string | null | undefined, offsetMinutes: number): string {
  if (!baseIso) return defaultReminderInput();
  const d = new Date(new Date(baseIso).getTime() - offsetMinutes * 60_000);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** ISO → "Jun 15, 2026, 8:10 PM". */
export function formatReminderTime(iso: string): string {
  return new Date(iso).toLocaleString(activeLocaleTag(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A datetime-local default one hour from now, e.g. "2026-06-10T21:00". */
export function defaultReminderInput(): string {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
