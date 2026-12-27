'use client';

import { activeLocaleTag } from '@/lib/i18n';
import type { CalendarEvent, Reminder, Task } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, Clock, Loader2, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useSearch } from '@/hooks/use-search';
import { useT } from '@/lib/i18n';
import { useUiIntentStore } from '@/stores/ui-intent.store';

interface Props {
  open: boolean;
  onClose: () => void;
}

function ResultRow({ icon, title, sub, onClick }: { icon: React.ReactNode; title: string; sub: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-elevated focus-visible:bg-elevated focus-visible:outline-none"
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium text-foreground">{title}</p>
        <p className="truncate text-xs text-muted">{sub}</p>
      </div>
    </button>
  );
}

function SectionHeader({ label }: { label: string }) {
  return <p className="mt-4 mb-1 px-3 text-[10px] font-semibold uppercase tracking-widest text-muted/60">{label}</p>;
}

export function SearchModal({ open, onClose }: Props) {
  const [q, setQ] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const { data, isFetching } = useSearch(q);
  const t = useT();
  const dispatch = useUiIntentStore((s) => s.dispatch);

  useEffect(() => {
    if (open) { setQ(''); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  function go(action: Parameters<typeof dispatch>[0]) {
    dispatch(action);
    onClose();
  }

  function taskSub(task: Task): string {
    const parts: string[] = [t(`tasks.status.${task.status}`)];
    if (task.dueDate) parts.push(new Date(task.dueDate).toLocaleDateString(activeLocaleTag(), { month: 'short', day: 'numeric' }));
    if (task.category) parts.push(task.category.name);
    return parts.join(' · ');
  }

  function eventSub(event: CalendarEvent): string {
    const d = new Date(event.startTime);
    return d.toLocaleDateString(activeLocaleTag(), { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }

  function reminderSub(reminder: Reminder): string {
    const target = reminder.task?.title ?? reminder.event?.title ?? '';
    const time = new Date(reminder.reminderTime).toLocaleDateString(activeLocaleTag(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    return target ? `${t('search.reminderFor')} ${target} · ${time}` : time;
  }

  const hasResults = data && (data.tasks.length + data.events.length + data.reminders.length) > 0;
  const showEmpty = q.trim().length >= 2 && !isFetching && !hasResults;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh] px-4"
          onClick={onClose}
        >
          <div className="pointer-events-none absolute inset-0 bg-background/80 backdrop-blur-sm" />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
          >
            {/* Input */}
            <div className="flex items-center gap-3 border-b border-border px-4 py-3">
              {isFetching ? (
                <Loader2 className="size-4 shrink-0 animate-spin text-muted" />
              ) : (
                <Search className="size-4 shrink-0 text-muted" />
              )}
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t('search.placeholder')}
                className="flex-1 bg-transparent text-sm text-foreground placeholder:text-muted/60 focus:outline-none"
              />
              {q && (
                <button type="button" onClick={() => setQ('')} className="text-muted transition-colors hover:text-foreground">
                  <X className="size-4" />
                </button>
              )}
            </div>

            {/* Results */}
            <div className="max-h-[60vh] overflow-y-auto p-2">
              {q.trim().length < 2 && (
                <p className="px-3 py-8 text-center text-sm text-muted">{t('search.empty')}</p>
              )}

              {showEmpty && (
                <p className="px-3 py-8 text-center text-sm text-muted">{t('search.noResults')}</p>
              )}

              {hasResults && (
                <>
                  {data.tasks.length > 0 && (
                    <>
                      <SectionHeader label={t('search.tasks')} />
                      {data.tasks.map((task) => (
                        <ResultRow
                          key={task.id}
                          icon={<span className="text-xs">✓</span>}
                          title={task.title}
                          sub={taskSub(task)}
                          onClick={() => go({ type: 'open_task', taskId: task.id })}
                        />
                      ))}
                    </>
                  )}

                  {data.events.length > 0 && (
                    <>
                      <SectionHeader label={t('search.events')} />
                      {data.events.map((event) => (
                        <ResultRow
                          key={event.id}
                          icon={<Calendar className="size-3.5" />}
                          title={event.title}
                          sub={eventSub(event)}
                          onClick={() => go({ type: 'open_event', eventId: event.id })}
                        />
                      ))}
                    </>
                  )}

                  {data.reminders.length > 0 && (
                    <>
                      <SectionHeader label={t('search.reminders')} />
                      {data.reminders.map((reminder) => (
                        <ResultRow
                          key={reminder.id}
                          icon={<Clock className="size-3.5" />}
                          title={reminder.message ?? (reminder.task?.title ?? reminder.event?.title ?? '—')}
                          sub={reminderSub(reminder)}
                          onClick={() => go({ type: 'open_reminder', reminderId: reminder.id })}
                        />
                      ))}
                    </>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
