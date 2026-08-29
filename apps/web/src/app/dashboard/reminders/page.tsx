'use client';

import type { Reminder } from '@aph/types';
import { Button } from '@aph/ui';
import { motion } from 'framer-motion';
import { Loader2, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DeleteReminderDialog } from '@/components/reminders/delete-reminder-dialog';
import { ReminderFormDialog } from '@/components/reminders/reminder-form-dialog';
import { RemindersEmptyState } from '@/components/reminders/reminders-empty-state';
import { RemindersList } from '@/components/reminders/reminders-list';
import { useReminders } from '@/hooks/use-reminders';
import { useT } from '@/lib/i18n';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { usePageContextStore } from '@/stores/page-context.store';

export default function RemindersPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [deleting, setDeleting] = useState<Reminder | null>(null);
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);

  const { data: allReminders, isLoading, isError } = useReminders();
  const reminders = allReminders?.filter((r) => !r.isSent);
  const t = useT();

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    const pending = reminders?.length ?? 0;
    const fired = (allReminders?.length ?? 0) - pending;
    const formState = formOpen
      ? editing ? `Editing reminder for: ${editing.message ?? 'unnamed'}. ` : 'Creating new reminder. '
      : '';
    setPageContext(
      `Page: Reminders. Pending (not yet fired): ${pending}. Already fired: ${fired}. ` + formState,
    );
  }, [allReminders, reminders, formOpen, editing, setPageContext]);

  const openCreate = (): void => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (reminder: Reminder): void => {
    setEditing(reminder);
    setFormOpen(true);
  };

  useUiIntent('new_reminder', openCreate);
  useUiIntent('close_modal', () => { setEditing(null); setFormOpen(false); });
  useUiIntent('open_reminder', (intent) => { setPendingOpenId(intent.reminderId); });

  // Deferred open: resolves after reminders load (mirrors the tasks-page pattern)
  useEffect(() => {
    if (!pendingOpenId || !allReminders) return;
    const reminder = allReminders.find((r) => r.id === pendingOpenId);
    if (reminder) { openEdit(reminder); setPendingOpenId(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allReminders, pendingOpenId]);

  const hasReminders = reminders && reminders.length > 0;

  return (
    <div className="mx-auto max-w-3xl px-6 py-10 lg:py-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('reminders.subtitle')}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{t('reminders.title')}</h1>
        </div>
        <Button size="sm" onClick={openCreate}>
          <Plus className="size-4" />
          {t('reminders.new')}
        </Button>
      </motion.header>

      <div className="mt-8">
        {isLoading && (
          <div className="flex justify-center py-20 text-muted">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {isError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            {t('reminders.loadError')}
          </p>
        )}

        {!isLoading && !isError && !hasReminders && <RemindersEmptyState onCreate={openCreate} />}

        {!isLoading && !isError && hasReminders && (
          <RemindersList reminders={reminders} onEdit={openEdit} onDelete={setDeleting} />
        )}
      </div>

      <ReminderFormDialog
        open={formOpen}
        reminder={editing}
        onClose={() => setFormOpen(false)}
      />
      <DeleteReminderDialog reminder={deleting} onClose={() => setDeleting(null)} />
    </div>
  );
}
