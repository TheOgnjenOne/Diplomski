'use client';

import type { BusyInterval } from '@aph/types';
import { useMemo, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import type { PeopleSearchProps } from '@/components/calendar/people-search';
import { localDateKey } from '@/lib/calendar/month';
import { fetchFreeBusy } from '@/lib/api/calendar';

interface CalendarPeople {
  busy: BusyInterval[];
  busyDayKey: string | null;
  personLabel: string;
  peopleProps: PeopleSearchProps;
}

/** Free-busy lookup for multiple searched people, scoped to the currently focused day. */
export function useCalendarPeople(cursor: Date): CalendarPeople {
  const [emails, setEmails] = useState<string[]>([]);

  const busyDay = useMemo(
    () => new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()),
    [cursor],
  );
  const dayIso = busyDay.toISOString();

  const results = useQueries({
    queries: emails.map((email) => ({
      queryKey: ['calendar', 'free-busy', email, dayIso],
      queryFn: () => fetchFreeBusy(email, dayIso),
      enabled: Boolean(email),
      retry: false,
    })),
  });

  const people = emails.map((email, i) => ({
    email,
    fullName: results[i]?.data?.fullName ?? null,
    busyCount: results[i]?.data?.busy.length ?? 0,
    isLoading: (results[i]?.isLoading ?? false) && !(results[i]?.isFetched ?? false),
    isError: results[i]?.isError ?? false,
  }));

  const allBusy = results.flatMap((r) => r.data?.busy ?? []);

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
    busy: allBusy,
    busyDayKey: emails.length > 0 ? localDateKey(busyDay) : null,
    personLabel,
    peopleProps: { people, onAdd: addEmail, onRemove: removeEmail },
  };
}
