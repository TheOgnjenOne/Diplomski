'use client';

import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CalendarGrid } from '@/components/calendar/calendar-grid';
import { CalendarHeader } from '@/components/calendar/calendar-header';
import { CalendarLegend } from '@/components/calendar/calendar-legend';
import { ContactEventsPanel } from '@/components/calendar/contact-events-panel';
import { CalendarRail } from '@/components/calendar/calendar-rail';
import { DeleteEventDialog } from '@/components/calendar/delete-event-dialog';
import { EventDetailDialog } from '@/components/calendar/event-detail-dialog';
import { EventFormDialog } from '@/components/calendar/event-form-dialog';
import { InvitationsBanner } from '@/components/calendar/invitations-banner';
import { TimeGrid } from '@/components/calendar/time-grid';
import { TaskFormDialog } from '@/components/tasks/task-form-dialog';
import { ReminderFormDialog } from '@/components/reminders/reminder-form-dialog';
import { useCalendarEvents } from '@/hooks/use-calendar';
import { useCalendarPeople } from '@/hooks/use-calendar-people';
import { useCalendarShortcuts } from '@/hooks/use-calendar-shortcuts';
import { useInvitations } from '@/hooks/use-invitations';
import { useTasks } from '@/hooks/use-tasks';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { buildItemMap, buildTaskMap, type CalendarItem } from '@/lib/calendar/item';
import { activeLocaleTag, useT } from '@/lib/i18n';
import { buildMonthGrid } from '@/lib/calendar/month';
import type { Task } from '@aph/types';
import type { EventFormPrefill } from '@/components/calendar/event-form-dialog';
import { usePreferencesStore, HOUR_PX_MAX, HOUR_PX_MIN, HOUR_PX_STEP } from '@/stores/preferences.store';
import { usePageContextStore } from '@/stores/page-context.store';
import {
  buildSingleDay,
  buildWeekDays,
  shiftCursor,
  viewLabel,
  type CalendarView,
} from '@/lib/calendar/week';

export default function CalendarPage() {
  const [view, setView] = useState<CalendarView>('week');
  const [cursor, setCursor] = useState(() => new Date());
  const [detail, setDetail] = useState<CalendarItem | null>(null);
  const [form, setForm] = useState<{ event: CalendarItem['event'] | null; date: Date | null; prefill?: EventFormPrefill } | null>(null);
  const [deleting, setDeleting] = useState<CalendarItem['event'] | null>(null);
  const [taskForm, setTaskForm] = useState<Task | null>(null);
  const [reminderItem, setReminderItem] = useState<CalendarItem | null>(null);
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);
  const [pendingEditId, setPendingEditId] = useState<string | null>(null);

  const events = useCalendarEvents();
  const invitations = useInvitations();
  const tasks = useTasks({});

  const weeks = useMemo(
    () => (view === 'month' ? buildMonthGrid(cursor.getFullYear(), cursor.getMonth()) : []),
    [view, cursor],
  );
  const days = useMemo(
    () => (view === 'week' ? buildWeekDays(cursor) : view === 'day' ? buildSingleDay(cursor) : []),
    [view, cursor],
  );
  const dayDates = useMemo(() => days.map((d) => d.date), [days]);
  const people = useCalendarPeople(dayDates);
  const itemMap = useMemo(
    () => buildItemMap(events.data ?? [], invitations.data ?? []),
    [events.data, invitations.data],
  );
  const taskMap = useMemo(() => buildTaskMap(tasks.data ?? []), [tasks.data]);
  const pending = useMemo(
    () => (invitations.data ?? []).filter((i) => i.status === 'pending'),
    [invitations.data],
  );

  const isLoading = events.isLoading || invitations.isLoading;
  const isError = events.isError || invitations.isError;
  const t = useT();
  const dialogOpen = Boolean(detail || form || deleting || taskForm);

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    const allEvents = events.data ?? [];
    const dateLabel = view === 'week'
      ? `week of ${days[0]?.date.toLocaleDateString(activeLocaleTag(), { month: 'short', day: 'numeric' }) ?? ''}`
      : view === 'day'
      ? cursor.toLocaleDateString(activeLocaleTag(), { weekday: 'long', month: 'short', day: 'numeric' })
      : `${cursor.toLocaleDateString(activeLocaleTag(), { month: 'long', year: 'numeric' })}`;
    const visibleCount = view === 'month'
      ? allEvents.length
      : allEvents.filter((e) => {
          const d = new Date(e.startTime);
          return days.some((day) => d.toDateString() === day.date.toDateString());
        }).length;
    const openDetail = detail ? `Open event: "${detail.event.title}". ` : '';
    const openForm = form
      ? `Form open: ${form.event
          ? `editing "${form.event.title}". Fields already set from original event. Ask what to change.`
          : 'creating new event. Required: title, startTime, endTime. Optional: location, description, isAllDay, recurrencePreset, isPrivate. Check conversation history for filled fields.'
        }. `
      : '';
    setPageContext(
      `Page: Calendar (${view} view), ${dateLabel}. ` +
      `Visible events: ${visibleCount}. Total events in DB: ${allEvents.length}. ` +
      openDetail + openForm,
    );
  }, [events.data, view, cursor, days, detail, form, setPageContext]);

  const go = (delta: number): void => setCursor((c) => shiftCursor(view, c, delta));
  const goToday = (): void => setCursor(new Date());
  const openDay = (date: Date): void => {
    setCursor(date);
    setView('day');
  };

  const openCreate = (date: Date | null): void => {
    setDetail(null);
    setForm({ event: null, date });
  };
  const openEdit = (item: CalendarItem): void => {
    setDetail(null);
    setForm({ event: item.event, date: null });
  };

  // AI intents: open existing event or open create form (optionally pre-filled).
  // If events haven't loaded yet, store the id and resolve once data arrives.
  useUiIntent('open_event', (intent) => {
    const found = (events.data ?? []).find((e) => e.id === intent.eventId || e.id.startsWith(intent.eventId));
    if (found) { setDetail({ event: found }); return; }
    setPendingOpenId(intent.eventId);
  });
  useUiIntent('edit_event', (intent) => {
    const found = (events.data ?? []).find((e) => e.id === intent.eventId || e.id.startsWith(intent.eventId));
    if (found) { setDetail(null); setForm({ event: found, date: null }); return; }
    setPendingEditId(intent.eventId);
  });

  useEffect(() => {
    if (!events.data) return;
    if (pendingOpenId) {
      const found = events.data.find((e) => e.id === pendingOpenId || e.id.startsWith(pendingOpenId));
      if (found) { setDetail({ event: found }); setPendingOpenId(null); }
    }
    if (pendingEditId) {
      const found = events.data.find((e) => e.id === pendingEditId || e.id.startsWith(pendingEditId));
      if (found) { setDetail(null); setForm({ event: found, date: null }); setPendingEditId(null); }
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events.data, pendingOpenId, pendingEditId]);
  useUiIntent('close_modal', () => {
    setDetail(null);
    setForm(null);
    setDeleting(null);
  });
  useUiIntent('set_calendar_view', (intent) => {
    setView(intent.view);
  });

  const { calendarHourPx, setCalendarHourPx } = usePreferencesStore();
  useUiIntent('calendar_zoom', (intent) => {
    const next = intent.direction === 'in'
      ? Math.min(HOUR_PX_MAX, calendarHourPx + HOUR_PX_STEP)
      : Math.max(HOUR_PX_MIN, calendarHourPx - HOUR_PX_STEP);
    setCalendarHourPx(next);
  });
  useUiIntent('calendar_zoom_set', (intent) => {
    setCalendarHourPx(Math.max(HOUR_PX_MIN, Math.min(HOUR_PX_MAX, intent.px)));
  });
  useUiIntent('new_event', (intent) => {
    setDetail(null);
    setForm({ event: null, date: null, prefill: intent });
  });
  useUiIntent('navigate_calendar_to', (intent) => {
    const d = new Date(intent.date);
    if (!isNaN(d.getTime())) setCursor(d);
  });
  // Visualise a contact's availability: jump to the day (or week, for a multi-day range) and
  // overlay their busy blocks across every visible day (BUG-12).
  useUiIntent('show_availability', (intent) => {
    const d = new Date(intent.date);
    if (!isNaN(d.getTime())) setCursor(d);
    setView(intent.endDate && intent.endDate !== intent.date ? 'week' : 'day');
    people.peopleProps.onAdd(intent.email);
  });
  const openDelete = (item: CalendarItem): void => {
    setDetail(null);
    setDeleting(item.event);
  };

  useCalendarShortcuts({ view, enabled: !dialogOpen, setView, setCursor });

  return (
    <div className="mx-auto max-w-6xl px-6 py-10 lg:py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <CalendarHeader
          label={viewLabel(view, cursor)}
          view={view}
          onViewChange={setView}
          onPrev={() => go(-1)}
          onNext={() => go(1)}
          onToday={goToday}
          onCreate={() => openCreate(view === 'month' ? new Date() : cursor)}
        />
      </motion.div>

      <div className="mt-6 space-y-5">
        {!isLoading && !isError && <InvitationsBanner invitations={pending} />}

        {isError && (
          <div className="flex items-center justify-between rounded-xl border border-danger/30 bg-danger/10 p-4">
            <p className="text-sm text-danger">{t('calendar.loadError')}</p>
            <button
              type="button"
              onClick={() => { void events.refetch(); void invitations.refetch(); }}
              className="ml-4 shrink-0 rounded-lg border border-danger/30 px-3 py-1 text-xs text-danger transition-colors hover:bg-danger/10"
            >
              {t('calendar.retry')}
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex justify-center py-24 text-muted">
            <Loader2 className="size-6 animate-spin" />
          </div>
        ) : (
          !isError && (
            <>
              {view === 'month' ? (
                <CalendarGrid
                  weeks={weeks}
                  itemMap={itemMap}
                  taskMap={taskMap}
                  onSelectDay={openCreate}
                  onSelectItem={setDetail}
                  onSelectTask={setTaskForm}
                  onOpenDay={openDay}
                />
              ) : (
                <div className="flex gap-4">
                  <CalendarRail cursor={cursor} onPickDay={setCursor} people={people.peopleProps} />
                  <div className="min-w-0 flex-1">
                    <TimeGrid
                      days={days}
                      itemMap={itemMap}
                      taskMap={taskMap}
                      busyByDay={people.busyByDay}
                      personLabel={people.personLabel}
                      onSelectItem={setDetail}
                      onSelectTask={setTaskForm}
                      onCreateAt={openCreate}
                      onSelectDay={view === 'week' ? openDay : undefined}
                    />
                  </div>
                </div>
              )}
              <CalendarLegend
                showPeople={people.peopleProps.people.length > 0}
                showTimeStates={view !== 'month'}
              />
            </>
          )
        )}
      </div>

      <div className="mt-6">
        <ContactEventsPanel
          onCopy={(prefill) => setForm({ event: null, date: null, prefill })}
          onEdit={(event) => setForm({ event, date: null })}
        />
      </div>

      <EventDetailDialog
        item={detail}
        onClose={() => setDetail(null)}
        onEdit={openEdit}
        onDelete={openDelete}
        onRemind={(item) => { setDetail(null); setReminderItem(item); }}
      />
      <EventFormDialog
        open={Boolean(form)}
        event={form?.event ?? null}
        defaultDate={form?.date ?? null}
        prefill={form?.prefill}
        onClose={() => setForm(null)}
      />
      <DeleteEventDialog
        event={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
      <TaskFormDialog open={Boolean(taskForm)} task={taskForm} onClose={() => setTaskForm(null)} />
      <ReminderFormDialog
        open={Boolean(reminderItem)}
        reminder={null}
        prefill={reminderItem ? { eventId: reminderItem.event.id } : undefined}
        onClose={() => setReminderItem(null)}
      />
    </div>
  );
}
