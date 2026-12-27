'use client';

import { activeLocaleTag, useT } from '@/lib/i18n';
import type { Task } from '@aph/types';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Copy, Loader2, Search, UserRound, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useContacts } from '@/hooks/use-contacts';
import { useContactTasks, useCreateTask } from '@/hooks/use-tasks';

const PRIORITY_DOT: Record<Task['priority'], string> = {
  low: 'bg-mint',
  medium: 'bg-amber',
  high: 'bg-danger',
};

const STATUS_KEY: Record<Task['status'], string> = {
  pending: 'tasks.status.pending',
  in_progress: 'tasks.status.in_progress',
  done: 'tasks.status.done',
};

interface ContactOption {
  userId: string;
  email: string;
  fullName: string | null;
}

interface ContactTaskCardProps {
  task: Task;
  onCopy: (task: Task) => void;
  copying: boolean;
}

function ContactTaskCard({ task, onCopy, copying }: ContactTaskCardProps) {
  const t = useT();
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className="group relative rounded-xl border border-border bg-elevated p-3"
    >
      <div className="flex items-start gap-2">
        <span className={`mt-1.5 size-2 shrink-0 rounded-full ${PRIORITY_DOT[task.priority]}`} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{task.title}</p>
          {task.description && (
            <p className="mt-0.5 line-clamp-2 text-xs text-muted">{task.description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
            <span>{t(STATUS_KEY[task.status])}</span>
            {task.dueDate && (
              <span>
                Due{' '}
                {new Date(task.dueDate).toLocaleDateString(activeLocaleTag(), {
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            )}
            {task.category && (
              <span className="flex items-center gap-1">
                <span
                  className="size-2 rounded-full"
                  style={{ background: task.category.color }}
                />
                {task.category.name}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onCopy(task)}
          disabled={copying}
          title={t('ui.contactTasks.copy')}
          className="shrink-0 rounded-lg border border-border p-1.5 text-muted opacity-0 transition-all group-hover:opacity-100 hover:border-signal/40 hover:bg-signal/10 hover:text-signal disabled:opacity-40"
        >
          {copying ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <Copy className="size-3.5" />
          )}
        </button>
      </div>
    </motion.div>
  );
}

export function ContactTasksPanel() {
  const t = useT();
  const { data: contacts } = useContacts();
  const [selected, setSelected] = useState<ContactOption | null>(null);
  const [dropOpen, setDropOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [copyingId, setCopyingId] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);
  const createTask = useCreateTask();

  const { data: contactTasks, isLoading } = useContactTasks(selected?.userId ?? null);

  const acceptedContacts: ContactOption[] = (contacts ?? [])
    .filter((c) => c.status === 'accepted')
    .map((c) => ({ userId: c.user.id, email: c.user.email, fullName: c.user.fullName }));

  const filtered = acceptedContacts.filter((c) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return c.email.toLowerCase().includes(q) || (c.fullName ?? '').toLowerCase().includes(q);
  });

  // Close dropdown on outside click
  useEffect(() => {
    function onPointer(e: PointerEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropOpen(false);
    }
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, []);

  async function handleCopy(task: Task) {
    setCopyingId(task.id);
    try {
      await createTask.mutateAsync({
        title: task.title,
        description: task.description ?? undefined,
        priority: task.priority,
        status: 'pending',
        dueDate: task.dueDate ?? undefined,
      });
    } finally {
      setCopyingId(null);
    }
  }

  if (acceptedContacts.length === 0) return null;

  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <div className="mb-3 flex items-center gap-2">
        <UserRound className="size-4 text-signal" />
        <span className="text-sm font-medium text-foreground">{t('ui.contactTasks.title')}</span>
      </div>

      {/* Contact picker */}
      <div ref={dropRef} className="relative">
        <button
          type="button"
          onClick={() => setDropOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-elevated px-3 py-2 text-sm transition-colors hover:border-signal/40"
        >
          <span className={selected ? 'text-foreground' : 'text-muted'}>
            {selected ? (selected.fullName ?? selected.email) : t('ui.contactTasks.select')}
          </span>
          <div className="flex items-center gap-1.5 text-muted">
            {selected && (
              <span
                role="button"
                tabIndex={0}
                onPointerDown={(e) => { e.stopPropagation(); setSelected(null); setQuery(''); }}
                onKeyDown={(e) => { if (e.key === 'Enter') { setSelected(null); setQuery(''); } }}
                className="rounded p-0.5 hover:text-foreground"
              >
                <X className="size-3.5" />
              </span>
            )}
            <ChevronDown className={`size-4 transition-transform ${dropOpen ? 'rotate-180' : ''}`} />
          </div>
        </button>

        <AnimatePresence>
          {dropOpen && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.12 }}
              className="absolute left-0 top-full z-50 mt-1 w-full overflow-hidden rounded-xl border border-border bg-elevated shadow-lg"
            >
              {/* Search inside dropdown */}
              <div className="relative border-b border-border px-2 py-1.5">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('ui.contactTasks.search')}
                  className="w-full rounded-lg bg-surface py-1 pl-7 pr-2 text-sm text-foreground placeholder:text-muted focus:outline-none"
                />
              </div>
              {filtered.length === 0 ? (
                <p className="px-3 py-3 text-center text-xs text-muted">{t('ui.contactTasks.none')}</p>
              ) : (
                filtered.map((c) => (
                  <button
                    key={c.userId}
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      setSelected(c);
                      setDropOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-signal/10"
                  >
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-signal/20 text-xs font-semibold text-signal">
                      {(c.fullName ?? c.email)[0].toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      {c.fullName && <p className="truncate font-medium text-foreground">{c.fullName}</p>}
                      <p className="truncate text-xs text-muted">{c.email}</p>
                    </span>
                  </button>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tasks list */}
      {selected && (
        <div className="mt-3">
          {isLoading ? (
            <div className="flex justify-center py-6 text-muted">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : (contactTasks ?? []).length === 0 ? (
            <p className="py-4 text-center text-xs text-muted">
              {selected.fullName ?? selected.email} has no public tasks.
            </p>
          ) : (
            <div className="space-y-2">
              {(contactTasks ?? []).map((task) => (
                <ContactTaskCard
                  key={task.id}
                  task={task}
                  onCopy={handleCopy}
                  copying={copyingId === task.id}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
