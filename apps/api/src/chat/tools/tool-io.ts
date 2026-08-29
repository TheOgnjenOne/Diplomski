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
