import { activeLocaleTag } from '@/lib/i18n';
/** Helpers bridging ISO strings (API/contract) and the <input type="datetime-local"> value format. */

/** ISO string → "yyyy-MM-ddThh:mm" in local time, or '' when absent or unparseable. */
export function isoToLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  // An unparseable value used to become "NaN-NaN-NaNTNaN:NaN" in the input — the field then looked
  // filled to the AI and broken to the user. Empty is honest: the form shows it as still missing.
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local value → ISO string, or null when empty or unparseable. */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  // Never throw out of a submit handler: a garbage value is sent as "no date" rather than as a
  // RangeError that would abort the save with no message at all.
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Human-friendly due date, e.g. "Jun 15, 8:10 PM". */
export function formatDueDate(iso: string, locale = activeLocaleTag()): string {
  return new Date(iso).toLocaleString(locale, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** A due date is overdue when it is in the past (the caller excludes done tasks). */
export function isOverdue(iso: string, now: number = Date.now()): boolean {
  return new Date(iso).getTime() < now;
}
