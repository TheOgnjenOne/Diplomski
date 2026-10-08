/** Helpers bridging ISO strings (contract) and the form's <input> value formats. */

const pad = (n: number): string => String(n).padStart(2, '0');

/** Date → "yyyy-MM-ddThh:mm" (local, for <input type="datetime-local">). */
export function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Date → "yyyy-MM-dd" (local, for <input type="date">). */
export function toDateInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * An unparseable value must not reach an <input> as "NaN-NaN-NaN…": that reads as filled to the
 * AI and as broken to the user. '' keeps the field honestly empty.
 */
const orEmpty = (iso: string, format: (date: Date) => string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : format(date);
};

export const isoToLocalInput = (iso: string): string => orEmpty(iso, toLocalInput);
export const isoToDateInput = (iso: string): string => orEmpty(iso, toDateInput);

/** A timed datetime-local value → ISO string. */
export const timedToIso = (value: string): string => new Date(value).toISOString();

/** An all-day date value → the full-day ISO bounds (00:00 → 23:59 local). */
export function allDayBoundsToIso(dateValue: string): { start: string; end: string } {
  return {
    start: new Date(`${dateValue}T00:00:00`).toISOString(),
    end: new Date(`${dateValue}T23:59:59`).toISOString(),
  };
}

function roundToNextHour(date: Date): Date {
  const next = new Date(date);
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}

/**
 * Sensible default start/end (datetime-local) for a new event: `day`'s own time when it carries
 * one (a time-grid slot click), 09:00 for a bare date (a month cell), or "next hour" today.
 */
export function defaultEventTimes(day: Date | null): { startTime: string; endTime: string } {
  let start: Date;
  if (!day) start = roundToNextHour(new Date());
  else if (day.getHours() !== 0 || day.getMinutes() !== 0) start = day;
  else start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  return { startTime: toLocalInput(start), endTime: toLocalInput(end) };
}
