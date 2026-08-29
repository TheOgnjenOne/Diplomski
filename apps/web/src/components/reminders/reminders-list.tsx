'use client';

import type { Reminder } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { useT } from '@/lib/i18n';
import { ReminderCard } from './reminder-card';

interface RemindersListProps {
  reminders: Reminder[];
  onEdit: (reminder: Reminder) => void;
  onDelete: (reminder: Reminder) => void;
}

interface SectionProps extends RemindersListProps {
  title: string;
}

function Section({ title, reminders, onEdit, onDelete }: SectionProps) {
  if (reminders.length === 0) return null;
  return (
    <section className="space-y-3">
      <div className="flex items-baseline gap-2">
        <h2 className="font-mono text-xs uppercase tracking-[0.2em] text-muted">{title}</h2>
        <span className="font-mono text-xs text-muted/60">{reminders.length}</span>
      </div>
      <div className="space-y-2.5">
        <AnimatePresence initial={false}>
          {reminders.map((reminder) => (
            <ReminderCard
              key={reminder.id}
              reminder={reminder}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}

export function RemindersList({ reminders, onEdit, onDelete }: RemindersListProps) {
  const upcoming = reminders.filter((r) => !r.isSent);
  const sent = reminders.filter((r) => r.isSent);
  const t = useT();

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >
      <Section title={t('reminders.upcoming')} reminders={upcoming} onEdit={onEdit} onDelete={onDelete} />
      <Section title={t('reminders.sent')} reminders={sent} onEdit={onEdit} onDelete={onDelete} />
    </motion.div>
  );
}
