'use client';

import type { Reminder } from '@aph/types';
import { Button, Input } from '@aph/ui';
import { motion } from 'framer-motion';
import { Loader2, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DeleteReminderDialog } from '@/components/reminders/delete-reminder-dialog';
import { ReminderFormDialog } from '@/components/reminders/reminder-form-dialog';
import { RemindersEmptyState } from '@/components/reminders/reminders-empty-state';
import { RemindersList } from '@/components/reminders/reminders-list';
import { useReminders } from '@/hooks/use-reminders';
import { useT } from '@/lib/i18n';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { usePageContextStore } from '@/stores/page-context.store';

/** Which slice of the list is shown — a fired reminder is never hidden, it moves to "Sent". */
type ReminderFilter = 'all' | 'upcoming' | 'sent';

const SEGMENT_BASE =
  'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/60';
const SEGMENT_ACTIVE = 'bg-signal text-background shadow-sm';
const SEGMENT_IDLE = 'text-muted hover:text-foreground';

/** Matches a reminder against the search box: target title + note. */
function matchesQuery(reminder: Reminder, query: string): boolean {
  if (!query) return true;
  const haystack = [reminder.task?.title, reminder.event?.title, reminder.message]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(query);
}

export default function RemindersPage() {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Reminder | null>(null);
  const [deleting, setDeleting] = useState<Reminder | null>(null);
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReminderFilter>('all');
  const [search, setSearch] = useState('');

  const { data: allReminders, isLoading, isError } = useReminders();
  const t = useT();

  const pendingCount = allReminders?.filter((r) => !r.isSent).length ?? 0;
  const sentCount = (allReminders?.length ?? 0) - pendingCount;

  // Reminders for BOTH targets live here — one attached to a calendar event is listed exactly
  // like a task reminder, and a fired one stays visible under "Sent" instead of vanishing.
  const visible = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (allReminders ?? [])
      .filter((r) => (filter === 'upcoming' ? !r.isSent : filter === 'sent' ? r.isSent : true))
      .filter((r) => matchesQuery(r, query));
  }, [allReminders, filter, search]);

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    const formState = formOpen
      ? editing
        ? `Editing reminder for: ${editing.message ?? 'unnamed'}. `
        : 'Creating new reminder. '
      : '';
    setPageContext(
      'Page: Reminders. This page lists reminders for BOTH tasks and calendar events. ' +
        `Pending (not yet fired): ${pendingCount}. Already fired: ${sentCount}. ` +
        formState,
    );
  }, [pendingCount, sentCount, formOpen, editing, setPageContext]);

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

  const hasAny = (allReminders?.length ?? 0) > 0;
  const isFiltered = filter !== 'all' || search.trim() !== '';

  const segments: { value: ReminderFilter; label: string; count: number }[] = [
    { value: 'all', label: t('reminders.filter.all'), count: allReminders?.length ?? 0 },
    { value: 'upcoming', label: t('reminders.upcoming'), count: pendingCount },
    { value: 'sent', label: t('reminders.sent'), count: sentCount },
  ];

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

      {!isLoading && !isError && hasAny && (
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label={t('reminders.filter.label')}
            className="flex gap-1 rounded-xl border border-border bg-surface/50 p-1"
          >
            {segments.map((segment) => (
              <button
                key={segment.value}
                type="button"
                role="tab"
                aria-selected={filter === segment.value}
                onClick={() => setFilter(segment.value)}
                className={`${SEGMENT_BASE} ${filter === segment.value ? SEGMENT_ACTIVE : SEGMENT_IDLE}`}
              >
                {segment.label}
                <span className="ml-1.5 font-mono opacity-70">{segment.count}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('reminders.search')}
              aria-label={t('reminders.search')}
              className="h-9 pl-9 text-sm"
            />
          </div>
        </div>
      )}

      <div className="mt-6">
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

        {!isLoading && !isError && !hasAny && <RemindersEmptyState onCreate={openCreate} />}

        {!isLoading && !isError && hasAny && visible.length === 0 && (
          <p className="rounded-xl border border-border bg-surface/50 p-6 text-center text-sm text-muted">
            {isFiltered ? t('reminders.emptyFilter') : t('reminders.emptyDesc')}
          </p>
        )}

        {!isLoading && !isError && visible.length > 0 && (
          <RemindersList reminders={visible} onEdit={openEdit} onDelete={setDeleting} />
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
