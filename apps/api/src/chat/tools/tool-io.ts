import type { AgentToolResult } from './agent-tool.interface';

/** The model's tool input is untrusted JSON — coerce defensively rather than trust shapes. */
export function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

export function asBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

export function asOneOf<T extends string>(value: unknown, allowed: readonly T[]): T | undefined {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : undefined;
}

/** Already ISO-8601 with an explicit zone (Z or ±hh:mm) — the format the tools ask for. */
const ISO_WITH_ZONE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/i;
/** "2026-09-12T14:00", "2026-09-12 14:00:00" — a wall-clock stamp with no zone. */
const LOCAL_STAMP = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/;
/** "2026-09-12" — a bare day. */
const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

export type NormalizedDate = { ok: true; iso: string } | { ok: false; error: string };

/**
 * `new Date(2026, 12, 45)` rolls over into the next year instead of failing, so a nonsense day
 * would quietly become a real (wrong) date. Only accept the parts we asked for.
 */
function matchesParts(date: Date, y: number, m: number, d: number): boolean {
  return (
    !Number.isNaN(date.getTime()) &&
    date.getFullYear() === y &&
    date.getMonth() === m - 1 &&
    date.getDate() === d
  );
}

/**
 * Normalizes a date/time the model supplied into an unambiguous instant.
 *
 * The model does not reliably send the ISO-with-offset format it is asked for. Feeding those
 * values straight to `new Date(...)` is wrong in two ways: a bare day parses as UTC midnight (so
 * "due on the 12th" became 02:00 local in +02:00, and the 11th in a negative offset), and an
 * unparseable value either reached the database or failed with an error the model could not act
 * on. Zone-less stamps and bare days are read as the USER'S local wall clock — what they actually
 * said out loud — and anything else is refused with a message that says how to resend it.
 */
export function normalizeDateInput(raw: string): NormalizedDate {
  const value = raw.trim();
  if (!value) return { ok: false, error: 'Empty date value.' };

  if (ISO_WITH_ZONE.test(value)) {
    const parsed = new Date(value.replace(' ', 'T'));
    // `new Date` rolls "2026-02-30T10:00+01:00" over into March; check the written day exists.
    const [y, m, d] = value.slice(0, 10).split('-').map(Number);
    if (Number.isNaN(parsed.getTime()) || !matchesParts(new Date(y, m - 1, d), y, m, d)) {
      return { ok: false, error: `"${raw}" is not a real date.` };
    }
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
    // Local midnight, never UTC midnight — that shift is what moved items off their day.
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

/** Normalized date argument, or undefined when the parameter was not supplied at all. */
export function asDateArg(value: unknown): NormalizedDate | undefined {
  const text = asString(value);
  return text === undefined ? undefined : normalizeDateInput(text);
}

/** The accepted ISO value, or undefined when the parameter was absent or refused. */
export function dateIso(date: NormalizedDate | undefined): string | undefined {
  return date && date.ok ? date.iso : undefined;
}

/** A rejected-date failure the model can read and correct. */
export function badDate(label: string, param: string, error: string): AgentToolResult {
  return {
    ok: false,
    summary: `${label}: failed.`,
    observation: `Error: ${param} — ${error}`,
  };
}

/** A missing-required-parameter failure the model can read and recover from. */
export function missingParam(label: string, param: string): AgentToolResult {
  return {
    ok: false,
    summary: `${label}: missing parameter.`,
    observation: `Error: parameter "${param}" is required.`,
  };
}

const pad = (n: number): string => String(n).padStart(2, '0');

/** Local "YYYY-MM-DD" for a Date — toISOString would shift local midnight into the previous UTC day. */
export function localDayLabel(day: Date): string {
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

/**
 * ISO 8601 in the user's local wall time WITH the UTC offset (e.g. "2026-07-09T14:00:00+02:00").
 * Every timestamp the model sees uses this form so "at 14:00" means 14:00 on the user's clock,
 * not UTC — and the offset it mirrors back parses to the correct instant.
 */
export function localIso(date: Date): string {
  const offsetMin = -date.getTimezoneOffset();
  const sign = offsetMin >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMin);
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}` +
    `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`
  );
}

/**
 * Strips a virtual-occurrence suffix from a recurring event ID.
 * Phase 5 gives virtual occurrences synthetic IDs like `<masterId>@2026-08-25`;
 * the DB only stores the master row, so mutations must use the master ID.
 */
export function masterEventId(id: string): string {
  const at = id.indexOf('@');
  return at >= 0 ? id.slice(0, at) : id;
}

/** Turns a thrown domain exception (limit reached, not found, invalid time) into a readable observation. */
export function toToolError(label: string, error: unknown): AgentToolResult {
  const message = error instanceof Error ? error.message : String(error);
  return { ok: false, summary: `${label}: failed.`, observation: `Error: ${message}` };
}
