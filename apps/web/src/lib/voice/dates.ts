/**
 * Date/time values coming from the voice model, normalized before they touch a form or the API.
 *
 * The model does not reliably send the ISO-with-offset format it is asked for: it sends bare days
 * ("2026-09-12"), space-separated stamps ("2026-09-12 14:00"), zone-less stamps, and occasionally
 * plain words. Passing those straight to `new Date(...)` produced two silent bugs:
 *   - a bare day parses as UTC midnight, so in +02:00 it filled the form with 02:00 (and in a
 *     negative offset it lands on the previous day);
 *   - anything unparseable became `NaN-NaN-NaNTNaN:NaN` in the input, while the tool result still
 *     told the model the field was filled.
 * Everything unambiguous is converted here to a real instant; everything else is rejected with a
 * message the model can act on, so a bad value surfaces as a failed tool call instead of a form
 * the user has to fix by hand.
 */

/** Already ISO-8601 with an explicit zone (Z or ±hh:mm) — the format the tools ask for. */
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i;
/** "2026-09-12T14:00", "2026-09-12 14:00:00" — a wall-clock stamp with no zone. */
const LOCAL_STAMP = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/;
/** "2026-09-12" — a bare day. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export type NormalizedDate = { ok: true; iso: string } | { ok: false; error: string };

/** Field names whose values are date/times and must go through {@link normalizeDateTime}. */
const DATE_FIELDS = new Set([
  'dueDate',
  'startDate',
  'startTime',
  'endTime',
  'reminderTime',
  'recurrenceUntil',
]);

export const isDateField = (field: string): boolean => DATE_FIELDS.has(field);

/** True when the Date really parsed — guards every path that builds one from model input. */
const isValidDate = (date: Date): boolean => !Number.isNaN(date.getTime());

/**
 * `new Date(2026, 12, 45)` silently rolls over into the next year instead of failing, so a
 * nonsense day would quietly become a real (wrong) date. Only accept a Date whose parts are the
 * ones we asked for.
 */
const matchesParts = (date: Date, y: number, m: number, d: number): boolean =>
  isValidDate(date) &&
  date.getFullYear() === y &&
  date.getMonth() === m - 1 &&
  date.getDate() === d;

/**
 * Turn a model-supplied date/time into an unambiguous ISO instant.
 *
 * Zone-less stamps and bare days are read as the user's LOCAL wall clock, which is what the user
 * said out loud ("Friday at two") and what the form then displays back to them.
 */
export function normalizeDateTime(raw: string): NormalizedDate {
  const value = raw.trim();
  if (!value) return { ok: false, error: 'Empty date value.' };

  if (ISO_WITH_ZONE.test(value)) {
    const parsed = new Date(value.replace(' ', 'T'));
    if (!isValidDate(parsed)) return { ok: false, error: `"${raw}" is not a real date.` };
    return { ok: true, iso: parsed.toISOString() };
  }

  const stamp = LOCAL_STAMP.exec(value);
  if (stamp) {
    const [, y, m, d, hh, mm, ss] = stamp;
    const parsed = new Date(
      Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss ?? 0), 0,
    );
    if (!matchesParts(parsed, Number(y), Number(m), Number(d)) || Number(hh) > 23 || Number(mm) > 59) {
      return { ok: false, error: `"${raw}" is not a real date.` };
    }
    return { ok: true, iso: parsed.toISOString() };
  }

  const dayOnly = DATE_ONLY.exec(value);
  if (dayOnly) {
    const [, y, m, d] = dayOnly;
    // Local midnight, never UTC midnight — that shift is what put events on the wrong day/hour.
    const parsed = new Date(Number(y), Number(m) - 1, Number(d), 0, 0, 0, 0);
    if (!matchesParts(parsed, Number(y), Number(m), Number(d))) {
      return { ok: false, error: `"${raw}" is not a real date.` };
    }
    return { ok: true, iso: parsed.toISOString() };
  }

  return {
    ok: false,
    error:
      `"${raw}" is not a usable date. Send an absolute ISO 8601 value with the UTC offset ` +
      '(for example 2026-09-12T14:00:00+02:00), resolved from the current date and time in your ' +
      'instructions — never a relative phrase, a time on its own, or a bare weekday.',
  };
}
