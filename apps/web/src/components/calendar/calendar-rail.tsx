'use client';

import { motion } from 'framer-motion';
import { MiniMonth } from './mini-month';
import { PeopleSearch, type PeopleSearchProps } from './people-search';

interface CalendarRailProps {
  cursor: Date;
  onPickDay: (date: Date) => void;
  people: PeopleSearchProps;
}

/** The Google-style left rail shown in day/week views: mini-month navigator + availability search. */
export function CalendarRail({ cursor, onPickDay, people }: CalendarRailProps) {
  return (
    <motion.aside
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      className="hidden w-64 shrink-0 space-y-4 lg:block"
    >
      <MiniMonth selected={cursor} onPick={onPickDay} />
      <PeopleSearch {...people} />
    </motion.aside>
  );
}
