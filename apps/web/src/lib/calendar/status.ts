/** Temporal state of a timed event relative to "now" — drives the auto-color on the grid. */

export type EventTemporalState = 'upcoming' | 'active' | 'past';

/**
 * `active` while now is inside [start, end) (the event is "in progress"), `past` once it has
 * ended (rendered green/glassy — "done"), `upcoming` before it starts.
 */
export function eventTemporalState(startIso: string, endIso: string, now: Date): EventTemporalState {
  const t = now.getTime();
  if (t >= new Date(endIso).getTime()) return 'past';
  if (t >= new Date(startIso).getTime()) return 'active';
  return 'upcoming';
}
