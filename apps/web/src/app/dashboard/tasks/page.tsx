'use client';

import type { Task, TaskFilters as TaskFiltersType, TaskPriority, TaskStatus } from '@aph/types';
import { Button } from '@aph/ui';
import { motion } from 'framer-motion';
import { ArrowDownUp, LayoutGrid, List, Loader2, Plus, Tags } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CategoryManagerDialog } from '@/components/categories/category-manager-dialog';
import { CategorySidebar } from '@/components/categories/category-sidebar';
import { ReminderFormDialog } from '@/components/reminders/reminder-form-dialog';
import { DeleteTaskDialog } from '@/components/tasks/delete-task-dialog';
import { TaskBoard } from '@/components/tasks/task-board';
import { TaskFilters } from '@/components/tasks/task-filters';
import { TaskFormDialog } from '@/components/tasks/task-form-dialog';
import { TaskListByCategory } from '@/components/tasks/task-list-by-category';
import { TasksEmptyState } from '@/components/tasks/tasks-empty-state';
import { useTasks, useUpdateTaskStatus } from '@/hooks/use-tasks';
import { useT } from '@/lib/i18n';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { usePageContextStore } from '@/stores/page-context.store';

export default function TasksPage() {
  const [priority, setPriority] = useState<TaskPriority | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [sortByDate, setSortByDate] = useState<'asc' | 'desc' | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formTab, setFormTab] = useState<'details' | 'updates'>('details');
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [reminderTask, setReminderTask] = useState<Task | null>(null);
  const [pendingOpenId, setPendingOpenId] = useState<string | null>(null);
  const [pendingUpdatesId, setPendingUpdatesId] = useState<string | null>(null);
  const t = useT();

  const filters: TaskFiltersType = {};
  if (priority) filters.priority = priority;
  // List view filters by category client-side (via the sidebar), so the sidebar can show per-category counts.
  if (categoryId && viewMode === 'kanban') filters.categoryId = categoryId;
  const { data: rawTasks, isLoading, isError } = useTasks(filters);
  const sortedTasks = useMemo(() => {
    if (!rawTasks || !sortByDate) return rawTasks;
    return [...rawTasks].sort((a, b) => {
      // Undated tasks always sink to the bottom, regardless of direction (avoids Infinity/NaN).
      if (!a.dueDate && !b.dueDate) return 0;
      if (!a.dueDate) return 1;
      if (!b.dueDate) return -1;
      const aTime = new Date(a.dueDate).getTime();
      const bTime = new Date(b.dueDate).getTime();
      return sortByDate === 'asc' ? aTime - bTime : bTime - aTime;
    });
  }, [rawTasks, sortByDate]);
  const tasks = useMemo(() => {
    if (viewMode !== 'list' || !categoryId || !sortedTasks) return sortedTasks;
    return sortedTasks.filter((tk) => tk.category?.id === categoryId);
  }, [sortedTasks, viewMode, categoryId]);
  const statusMutation = useUpdateTaskStatus();

  const setPageContext = usePageContextStore((s) => s.setContext);
  useEffect(() => {
    const all = tasks ?? [];
    const open = all.filter((tk) => tk.status !== 'done');
    const overdue = open.filter((tk) => tk.dueDate && new Date(tk.dueDate) < new Date());
    const activeFilters = [
      priority ? `priority=${priority}` : '',
      categoryId ? `category filtered` : '',
    ].filter(Boolean).join(', ') || 'none';
    let formState = '';
    if (formOpen) {
      if (editing) {
        const filled = [
          `title="${editing.title}"`,
          editing.description ? `description="${editing.description}"` : null,
          `status=${editing.status}`,
          `priority=${editing.priority}`,
          editing.dueDate ? `dueDate=${editing.dueDate}` : null,
          editing.category ? `category="${editing.category.name}"` : null,
        ].filter(Boolean).join(', ');
        const emptyFields = [
          !editing.description && 'description',
          !editing.dueDate && 'dueDate',
          !editing.category && 'category',
        ].filter(Boolean).join(', ') || 'none';
        formState = `Task form OPEN (editing "${editing.title}", id=${editing.id}). ` +
          `Filled: ${filled}. Empty fields: ${emptyFields}. ` +
          `This form has 2 tabs: "details" (current) and "updates" (task comments/progress notes — use ui_open_task_updates to switch there). ` +
          `Updates count: ${editing.updatesCount}. `;
        if (formTab === 'updates') {
          formState = formState.replace('2 tabs: "details" (current)', '2 tabs: "details"') + '(currently on Updates tab). ';
        }
      } else {
        formState = 'Task form OPEN (creating new). Required: title. Optional: priority, status, dueDate, description, category. Check conversation history to know which fields have already been filled. ';
      }
    }
    setPageContext(
      `Page: Tasks (${viewMode} view). ` +
      `Total: ${all.length} tasks. Open: ${open.length}. Overdue: ${overdue.length}. ` +
      `Active filters: ${activeFilters}. ` + formState,
    );
  }, [tasks, priority, categoryId, viewMode, formOpen, formTab, editing, setPageContext]);

  const openCreate = (): void => {
    setEditing(null);
    setFormTab('details');
    setFormOpen(true);
  };

  const openEdit = (task: Task): void => {
    setEditing(task);
    setFormTab('details');
    setFormOpen(true);
  };

  const openUpdates = (task: Task): void => {
    setEditing(task);
    setFormTab('updates');
    setFormOpen(true);
  };

  const changeStatus = (task: Task, status: TaskStatus): void => {
    if (status !== task.status) statusMutation.mutate({ id: task.id, status });
  };

  // UI intent handlers — the AI assistant navigates here and fires these
  useUiIntent('new_task', openCreate);
  useUiIntent('open_categories', () => setCategoriesOpen(true));
  useUiIntent('close_modal', () => { setEditing(null); setFormOpen(false); });
  useUiIntent('close_task_modal', () => { setEditing(null); setFormOpen(false); });
  useUiIntent('filter_category', (intent) => setCategoryId(intent.categoryId));
  useUiIntent('filter_priority', (intent) => setPriority((intent.priority as TaskPriority) || ''));
  useUiIntent('set_tasks_view', (intent) => setViewMode(intent.view));
  useUiIntent('sort_tasks', (intent) => setSortByDate(intent.order === 'none' ? null : intent.order));
  useUiIntent('open_task', (intent) => {
    setCategoryId('');
    setPriority('');
    setPendingOpenId(intent.taskId);
  });
  useUiIntent('edit_task', (intent) => {
    setCategoryId('');
    setPriority('');
    setPendingOpenId(intent.taskId);
  });
  useUiIntent('open_task_updates', (intent) => {
    setCategoryId('');
    setPriority('');
    setPendingUpdatesId(intent.taskId);
  });

  // Deferred open: resolves after filter-clear causes task list to reload
  useEffect(() => {
    if (!pendingOpenId || !tasks) return;
    const task = tasks.find((t) => t.id === pendingOpenId);
    if (task) { openEdit(task); setPendingOpenId(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, pendingOpenId]);

  // Deferred open on the Updates tab
  useEffect(() => {
    if (!pendingUpdatesId || !tasks) return;
    const task = tasks.find((t) => t.id === pendingUpdatesId);
    if (task) { openUpdates(task); setPendingUpdatesId(null); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, pendingUpdatesId]);

  const hasTasks = tasks && tasks.length > 0;
  const hasFilter = Boolean(priority || categoryId);
  const showEmptyState = !isLoading && !isError && !hasTasks && !hasFilter;

  return (
    <div className="mx-auto max-w-5xl px-6 py-10 lg:py-12">
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{t('tasks.subtitle')}</p>
          <h1 className="mt-2 font-display text-4xl font-semibold leading-tight">{t('tasks.title')}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <TaskFilters
            priority={priority}
            onPriorityChange={setPriority}
            categoryId={categoryId}
            onCategoryChange={setCategoryId}
            hideCategory={viewMode === 'list'}
          />
          <div className="flex items-center rounded-xl border border-border bg-surface p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              title={t('a11y.kanbanView')}
              className={`flex size-8 items-center justify-center rounded-[0.6rem] transition-colors ${viewMode === 'kanban' ? 'bg-elevated text-signal shadow-sm' : 'text-muted hover:text-foreground'}`}
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              title={t('a11y.listView')}
              className={`flex size-8 items-center justify-center rounded-[0.6rem] transition-colors ${viewMode === 'list' ? 'bg-elevated text-signal shadow-sm' : 'text-muted hover:text-foreground'}`}
            >
              <List className="size-4" />
            </button>
          </div>
          <button
            type="button"
            title={sortByDate === null ? t('a11y.sortByDate') : sortByDate === 'asc' ? t('a11y.sortOldest') : t('a11y.sortNewest')}
            onClick={() => setSortByDate((s) => s === null ? 'asc' : s === 'asc' ? 'desc' : null)}
            className={`flex size-8 items-center justify-center rounded-xl border border-border transition-colors ${sortByDate ? 'bg-signal/15 text-signal border-signal/30' : 'bg-surface text-muted hover:text-foreground'}`}
          >
            <ArrowDownUp className="size-3.5" />
          </button>
          <Button size="sm" variant="ghost" onClick={() => setCategoriesOpen(true)}>
            <Tags className="size-4" />
            {t('tasks.categories')}
          </Button>
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" />
            {t('tasks.new')}
          </Button>
        </div>
      </motion.header>

      <div className="mt-8">
        {isLoading && (
          <div className="flex justify-center py-20 text-muted">
            <Loader2 className="size-6 animate-spin" />
          </div>
        )}

        {isError && (
          <p className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-danger">
            {t('tasks.loadError')}
          </p>
        )}

        {showEmptyState && <TasksEmptyState onCreate={openCreate} />}

        {!isLoading && !isError && !showEmptyState && hasTasks && viewMode === 'kanban' && (
          <TaskBoard
            tasks={tasks}
            onEdit={openEdit}
            onDelete={setDeleting}
            onStatusChange={changeStatus}
            onRemind={setReminderTask}
            onOpenUpdates={openUpdates}
          />
        )}

        {!isLoading && !isError && !showEmptyState && viewMode === 'list' && (
          <div className="flex gap-8">
            <CategorySidebar
              tasks={sortedTasks ?? []}
              categoryId={categoryId}
              onSelect={setCategoryId}
            />
            <div className="min-w-0 flex-1">
              {hasTasks ? (
                <TaskListByCategory
                  tasks={tasks}
                  onEdit={openEdit}
                  onDelete={setDeleting}
                  onStatusChange={changeStatus}
                  onRemind={setReminderTask}
                  onOpenUpdates={openUpdates}
                />
              ) : (
                <p className="py-16 text-center text-sm text-muted">
                  {t('tasks.emptyFilter')}
                </p>
              )}
            </div>
          </div>
        )}

        {!isLoading && !isError && !hasTasks && hasFilter && viewMode === 'kanban' && (
          <p className="py-16 text-center text-sm text-muted">
            {t('tasks.emptyFilter')}
          </p>
        )}
      </div>

      <TaskFormDialog open={formOpen} task={editing} initialTab={formTab} onClose={() => setFormOpen(false)} />
      <CategoryManagerDialog open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
      <DeleteTaskDialog task={deleting} onClose={() => setDeleting(null)} />
      <ReminderFormDialog
        open={Boolean(reminderTask)}
        reminder={null}
        prefill={reminderTask ? { taskId: reminderTask.id } : undefined}
        onClose={() => setReminderTask(null)}
      />
    </div>
  );
}
