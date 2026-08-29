/** Helpers bridging ISO strings (API/contract) and the <input type="datetime-local"> value format. */

/** ISO string → "yyyy-MM-ddThh:mm" in local time, or '' when absent. */
export function isoToLocalInput(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local value → ISO string, or null when empty. */
export function localInputToIso(value: string): string | null {
  if (!value) return null;
  return new Date(value).toISOString();
}

/** Human-friendly due date, e.g. "Jun 15, 8:10 PM". */
export function formatDueDate(iso: string, locale = 'en-US'): string {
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
