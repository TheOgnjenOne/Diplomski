'use client';

import type { BusyInterval } from '@aph/types';
import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { PeopleSearchProps, PersonDay } from '@/components/calendar/people-search';
import { localDateKey } from '@/lib/calendar/month';
import { fetchFreeBusy } from '@/lib/api/calendar';

interface CalendarPeople {
  /** Combined busy blocks for every searched person, keyed by the day (localDateKey). */
  busyByDay: Map<string, BusyInterval[]>;
  personLabel: string;
  peopleProps: PeopleSearchProps;
}

/** True when the API refused because that person has not shared their calendar (HTTP 403). */
function isForbidden(error: unknown): boolean {
  const status = (error as { response?: { status?: number } } | null)?.response?.status;
  return status === 403;
}

const startOfDayIso = (date: Date): string =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();

/**
 * Free-busy lookup for multiple searched people, scoped to every day currently on screen — one day
 * in day view, seven in week view, the whole grid in month view — so a week or a month shows busy
 * blocks across the entire visible span rather than a single column.
 *
 * One request per person covers the whole span: the previous version fired one request per person
 * PER DAY, which meant ~42 round trips to look at a month and made long ranges impractical.
 *
 * The per-day breakdown is kept alongside the total: "free" over a week is a different claim from
 * "free" over a day, and the panel has to be able to say which one it means.
 */
export function useCalendarPeople(days: Date[]): CalendarPeople {
  const [emails, setEmails] = useState<string[]>([]);

  const dayKeys = useMemo(() => days.map((d) => localDateKey(d)), [days]);
  const span = useMemo(() => {
    if (days.length === 0) return null;
    const sorted = [...days].sort((a, b) => a.getTime() - b.getTime());
    return { start: startOfDayIso(sorted[0]), end: startOfDayIso(sorted[sorted.length - 1]) };
  }, [days]);

  const results = useQueries({
    queries: emails.map((email) => ({
      queryKey: ['calendar', 'free-busy', email, span?.start, span?.end],
      queryFn: () => fetchFreeBusy(email, span!.start, span!.end),
      enabled: Boolean(email) && span !== null,
      retry: false,
    })),
  });

  /** Blocks that touch `day` — an event may start the evening before and run past midnight. */
  const blocksOn = (busy: BusyInterval[], day: Date): BusyInterval[] => {
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const dayEnd = new Date(dayStart.getTime() + 86_400_000);
    return busy.filter((b) => new Date(b.startTime) < dayEnd && new Date(b.endTime) > dayStart);
  };

  const people = emails.map((email, i) => {
    const result = results[i];
    const busy = result?.data?.busy ?? [];
    const perDay: PersonDay[] = days.map((date, dayIndex) => ({
      key: dayKeys[dayIndex],
      date,
      busyCount: blocksOn(busy, date).length,
      isLoading: Boolean(result?.isLoading && !result?.isFetched),
      isError: Boolean(result?.isError),
    }));

    return {
      email,
      fullName: result?.data?.fullName ?? null,
      busyCount: busy.length,
      isLoading: Boolean(result?.isLoading && !result?.isFetched),
      isError: Boolean(result?.isError),
      isForbidden: Boolean(result?.isError && isForbidden(result.error)),
      days: perDay.sort((a, b) => a.date.getTime() - b.date.getTime()),
    };
  });

  const busyByDay = new Map<string, BusyInterval[]>();
  results.forEach((result) => {
    const busy = result.data?.busy;
    if (!busy?.length) return;
    days.forEach((date, dayIndex) => {
      const onDay = blocksOn(busy, date);
      if (onDay.length === 0) return;
      const key = dayKeys[dayIndex];
      busyByDay.set(key, [...(busyByDay.get(key) ?? []), ...onDay]);
    });
  });

  const personLabel =
    people.length === 1
      ? (people[0].fullName ?? people[0].email)
      : people.length > 1
      ? `${people.length} people`
      : 'Busy';

  const addEmail = (email: string): void => {
    setEmails((prev) => (prev.includes(email) ? prev : [...prev, email]));
  };

  const removeEmail = (email: string): void => {
    setEmails((prev) => prev.filter((e) => e !== email));
  };

  return {
    busyByDay,
    personLabel,
    peopleProps: { people, onAdd: addEmail, onRemove: removeEmail },
  };
}
