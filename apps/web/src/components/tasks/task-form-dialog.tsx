'use client';

import type { CreateTaskRequest, Task, TaskPriority, TaskStatus } from '@aph/types';
import { Button, Dialog, Dropdown, Field, Input, Switch, Textarea, cn } from '@aph/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { apiErrorMessage } from '@/lib/api';
import { inviteTaskGuest } from '@/lib/api/tasks';
import { taskGuestsKey, TASK_SENT_INVITATIONS_KEY } from '@/hooks/use-task-guests';
import { useCreateTask, useUpdateTask } from '@/hooks/use-tasks';
import { useCreateReminder } from '@/hooks/use-reminders';
import { useCategories } from '@/hooks/use-categories';
import { isoToLocalInput, localInputToIso } from '@/lib/tasks/dates';
import { STATUS_DOT, STATUS_ORDER } from '@/lib/tasks/labels';
import { type TaskFormValues, taskSchema } from '@/lib/validation/task';
import {
  INLINE_REMINDER_DEFAULT,
  InlineReminderField,
  type InlineReminderValue,
  resolveInlineReminderTime,
} from '@/components/reminders/inline-reminder-field';
import { useT } from '@/lib/i18n';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useFormDialogGuard } from '@/hooks/use-form-dialog-guard';
import { TaskGuestsPanel } from './task-guests-panel';
import { TaskUpdatesPanel } from './task-updates-panel';

type FormTab = 'details' | 'updates';

interface TaskFormDialogProps {
  open: boolean;
  task: Task | null;
  initialTab?: FormTab;
  onClose: () => void;
}

const EMPTY: TaskFormValues = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  startDate: '',
  dueDate: '',
  categoryId: '',
  showOnCalendar: true,
  isPrivate: false,
};

export function TaskFormDialog({ open, task, initialTab = 'details', onClose }: TaskFormDialogProps) {
  // Keep the layout from routing this dialog away mid-fill (e.g. a contacts lookup).
  useFormDialogGuard(open);
  const isEdit = Boolean(task);
  const [activeTab, setActiveTab] = useState<FormTab>(initialTab);
  const [serverError, setServerError] = useState<string | null>(null);
  // The task was created but a side-effect (reminder / invites) failed: report it instead of
  // swallowing it, and swap the footer to a plain Close so a retry can't duplicate the task.
  const [savedWithIssues, setSavedWithIssues] = useState(false);
  const t = useT();
  const [inlineReminder, setInlineReminder] = useState<InlineReminderValue>(INLINE_REMINDER_DEFAULT);
  const [pendingGuestEmails, setPendingGuestEmails] = useState<string[]>([]);
  const createMutation = useCreateTask();
  const updateMutation = useUpdateTask();
  const createReminder = useCreateReminder();
  const queryClient = useQueryClient();
  const { data: categories } = useCategories();
  const categoryOptions = [
    { value: '', label: t('tasks.form.noCategory') },
    ...(categories ?? []).map((c) => ({ value: c.id, label: c.name, dotColor: c.color })),
  ];

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TaskFormValues>({ resolver: zodResolver(taskSchema), defaultValues: EMPTY });

  // Reset form values ONLY when the dialog opens or switches to a different task — never on a
  // tab switch. A changing `initialTab` (e.g. the AI calling ui_open_task_updates) must not wipe
  // unsaved edits (BUG-07). Tracked with refs so re-renders that don't change open/task are inert.
  const prevOpenRef = useRef(false);
  const prevTaskIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!open) {
      prevOpenRef.current = false;
      return;
    }
    const taskId = task?.id ?? null;
    const justOpened = !prevOpenRef.current;
    const taskChanged = prevTaskIdRef.current !== taskId;
    prevOpenRef.current = true;
    prevTaskIdRef.current = taskId;
    if (!justOpened && !taskChanged) return;
    setServerError(null);
    setSavedWithIssues(false);
    setInlineReminder(INLINE_REMINDER_DEFAULT);
    setPendingGuestEmails([]);
    reset(
      task
        ? {
            title: task.title,
            description: task.description ?? '',
            status: task.status,
            priority: task.priority,
            startDate: isoToLocalInput(task.startDate),
            dueDate: isoToLocalInput(task.dueDate),
            categoryId: task.category?.id ?? '',
            showOnCalendar: task.showOnCalendar,
            isPrivate: task.isPrivate,
          }
        : EMPTY,
    );
  }, [open, task, reset]);

  // Sync the visible tab to the requested initial tab without touching form values.
  useEffect(() => {
    if (open) setActiveTab(initialTab);
  }, [open, initialTab]);

  // AI live-fill: update a task form field when the AI calls ui_fill_field / ui_fill_fields
  const applyField = useCallback((field: string, value: string) => {
    if (field === 'dueDate' || field === 'startDate') {
      setValue(field, isoToLocalInput(value), { shouldValidate: true });
      return;
    }
    if (field === 'showOnCalendar' || field === 'isPrivate') {
      setValue(field, value === 'true', { shouldValidate: true });
      return;
    }
    // Comma-separated emails to invite once the task is created (new tasks only).
    if (field === 'guests') {
      const emails = value.split(',').map((e) => e.trim()).filter(Boolean);
      setPendingGuestEmails((prev) => Array.from(new Set([...prev, ...emails])));
      return;
    }
    // Inline reminder fields (component state, not the RHF form). Setting these works even before
    // the reminder widget is visible — the widget only shows once a start/due date exists, but the
    // state persists and onSubmit honours it. So the AI can enable a reminder in the same batch as
    // the dueDate, without having to create the task first.
    if (field === 'reminder_enabled') {
      setInlineReminder((prev) => ({ ...prev, enabled: value === 'true' }));
      return;
    }
    if (field === 'reminder_offset') {
      setInlineReminder((prev) => ({ ...prev, offsetMinutes: Number(value) }));
      return;
    }
    if (field === 'reminder_channel_in_app') {
      setInlineReminder((prev) => ({ ...prev, channelInApp: value === 'true' }));
      return;
    }
    if (field === 'reminder_channel_email') {
      setInlineReminder((prev) => ({ ...prev, channelEmail: value === 'true' }));
      return;
    }
    setValue(field as keyof TaskFormValues, value as never, { shouldValidate: true });
  }, [setValue, setInlineReminder]);
  useUiIntent('fill_field', (intent) => applyField(intent.field, intent.value));
  useUiIntent('fill_fields', (intent) => {
    for (const [field, value] of Object.entries(intent.fields)) applyField(field, value);
  });

  // AI submit: ref pattern so subscription doesn't depend on onSubmit (defined below)
  const submitRef = useRef<(() => void) | null>(null);
  useUiIntent('submit_form', useCallback(() => { submitRef.current?.(); }, []));

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const payload: CreateTaskRequest = {
      title: values.title,
      description: values.description?.trim() ? values.description : null,
      status: values.status,
      priority: values.priority,
      startDate: localInputToIso(values.startDate ?? ''),
      dueDate: localInputToIso(values.dueDate ?? ''),
      categoryId: values.categoryId ? values.categoryId : null,
      showOnCalendar: values.showOnCalendar,
      isPrivate: values.isPrivate,
    };
    try {
      if (task) {
        await updateMutation.mutateAsync({ id: task.id, body: payload });
      } else {
        const created = await createMutation.mutateAsync(payload);
        // The task itself is saved; a requested reminder that quietly never lands is the bug
        // users hit later, so any failure here is reported rather than swallowed.
        const problems: string[] = [];
        if (inlineReminder.enabled) {
          const reminderIso = resolveInlineReminderTime(
            inlineReminder,
            created.startDate ?? created.dueDate,
          );
          if (!reminderIso) {
            problems.push(
              created.startDate || created.dueDate
                ? t('tasks.form.reminderPast')
                : t('tasks.form.reminderNoDate'),
            );
          } else {
            try {
              await createReminder.mutateAsync({
                taskId: created.id,
                reminderTime: reminderIso,
                channelInApp: inlineReminder.channelInApp,
                channelEmail: inlineReminder.channelEmail,
              });
            } catch (reminderError) {
              problems.push(apiErrorMessage(reminderError, t('tasks.form.reminderFailed')));
            }
          }
        }
        // Best-effort guest invites staged before the task existed — never fails the task save.
        if (pendingGuestEmails.length > 0) {
          void Promise.allSettled(
            pendingGuestEmails.map((email) => inviteTaskGuest(created.id, { email })),
          ).then(() => {
            void queryClient.invalidateQueries({ queryKey: taskGuestsKey(created.id) });
            void queryClient.invalidateQueries({ queryKey: TASK_SENT_INVITATIONS_KEY });
          });
        }
        if (problems.length > 0) {
          setSavedWithIssues(true);
          setServerError(`${t('tasks.form.taskCreated')} ${problems.join(' ')}`);
          return;
        }
      }
      onClose();
    } catch (error) {
      setServerError(apiErrorMessage(error, 'Failed to save.'));
    }
  });

  submitRef.current = () => { void onSubmit(); };
  const pending = createMutation.isPending || updateMutation.isPending;
  // Reminder counts down from the start date; if there's no start date, it falls back to the due date.
  const reminderBase = watch('startDate') || watch('dueDate') || '';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? t('tasks.form.titleEdit') : t('tasks.form.titleCreate')}
      description={isEdit ? t('tasks.form.descEdit') : t('tasks.form.descCreate')}
    >
      {/* Tab bar — only shown when editing an existing task */}
      {isEdit && (
        <div className="mb-4 flex gap-1 rounded-xl border border-border bg-surface p-1">
          {(['details', 'updates'] as FormTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={cn(
                'flex-1 rounded-[0.6rem] py-1.5 text-xs font-medium capitalize transition-colors',
                activeTab === tab
                  ? 'bg-elevated text-foreground shadow-sm'
                  : 'text-muted hover:text-foreground',
              )}
            >
              {tab === 'updates'
                ? `Updates${task && task.updatesCount > 0 ? ` (${task.updatesCount})` : ''}`
                : 'Details'}
            </button>
          ))}
        </div>
      )}

      {/* Updates tab */}
      {isEdit && activeTab === 'updates' && task && (
        <TaskUpdatesPanel taskId={task.id} />
      )}

      {/* Details tab (always shown for create, toggled for edit) */}
      {(!isEdit || activeTab === 'details') && (
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('tasks.form.fieldTitle')} htmlFor="title" error={errors.title?.message}>
          <Input id="title" placeholder={t('tasks.form.titlePlaceholder')}
            invalid={Boolean(errors.title)} {...register('title')} />
        </Field>

        <Field label={t('tasks.form.fieldDescription')} htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" placeholder={t('tasks.form.descPlaceholder')}
            invalid={Boolean(errors.description)} {...register('description')} />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('tasks.form.fieldStatus')} htmlFor="status">
            <Dropdown
              aria-label={t('tasks.form.fieldStatus')}
              value={watch('status')}
              onChange={(value) => setValue('status', value as TaskStatus)}
              options={STATUS_ORDER.map((v) => ({ value: v, label: t(`tasks.status.${v}` as 'tasks.status.pending'), dotClass: STATUS_DOT[v] }))}
            />
          </Field>
          <Field label={t('tasks.form.fieldPriority')} htmlFor="priority">
            <Dropdown
              aria-label={t('tasks.form.fieldPriority')}
              value={watch('priority')}
              onChange={(value) => setValue('priority', value as TaskPriority)}
              options={(['low', 'medium', 'high'] as TaskPriority[]).map((v) => ({ value: v, label: t(`tasks.priority.${v}` as 'tasks.priority.low') }))}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label={t('tasks.form.fieldStartDate')} htmlFor="startDate" error={errors.startDate?.message} hint={t('common.optional')}>
            <Input id="startDate" type="datetime-local"
              invalid={Boolean(errors.startDate)} {...register('startDate')} />
          </Field>
          <Field label={t('tasks.form.fieldDueDate')} htmlFor="dueDate" error={errors.dueDate?.message} hint={t('common.optional')}>
            <Input id="dueDate" type="datetime-local"
              invalid={Boolean(errors.dueDate)} {...register('dueDate')} />
          </Field>
        </div>

        <Field label={t('tasks.form.fieldCategory')} htmlFor="categoryId" hint={t('common.optional')}>
          <Dropdown
            aria-label={t('tasks.form.fieldCategory')}
            value={watch('categoryId') ?? ''}
            onChange={(value) => setValue('categoryId', value)}
            options={categoryOptions}
            placeholder={t('tasks.form.noCategory')}
          />
        </Field>

        {/* Calendar visibility — only relevant once the task has a due date (that's what places it on the calendar). */}
        <AnimatePresence initial={false}>
          {watch('dueDate') ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="space-y-2 rounded-xl border border-border/60 bg-surface/40 p-3">
                <Switch
                  checked={watch('showOnCalendar')}
                  onChange={(value) => setValue('showOnCalendar', value)}
                  label={t('tasks.form.showOnCalendar')}
                  hint={t('tasks.form.showOnCalendarHint')}
                />
                <Switch
                  checked={watch('isPrivate')}
                  onChange={(value) => setValue('isPrivate', value)}
                  label={t('tasks.form.isPrivate')}
                  hint={t('tasks.form.isPrivateHint')}
                />
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Inline reminder (create only) — counts down from the start date, or the due date when there's no start date. */}
        <AnimatePresence initial={false}>
          {!isEdit && reminderBase ? (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <InlineReminderField
                baseIso={localInputToIso(reminderBase)}
                value={inlineReminder}
                onChange={setInlineReminder}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {isEdit && task ? (
          <TaskGuestsPanel taskId={task.id} />
        ) : (
          <TaskGuestsPanel
            taskId={null}
            pendingEmails={pendingGuestEmails}
            onAddPending={(email) => setPendingGuestEmails((prev) => (prev.includes(email) ? prev : [...prev, email]))}
            onRemovePending={(email) => setPendingGuestEmails((prev) => prev.filter((e) => e !== email))}
          />
        )}

        {serverError && (
          <p
            role="alert"
            className={savedWithIssues
              ? 'rounded-xl border border-amber/40 bg-amber/10 p-3 text-sm text-amber'
              : 'text-sm text-danger'}
          >
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-2 pt-1">
          {savedWithIssues ? (
            <Button type="button" onClick={onClose}>
              {t('common.close')}
            </Button>
          ) : (
            <>
              <Button type="button" variant="ghost" onClick={onClose}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" loading={pending}>
                {isEdit ? t('common.save') : t('common.create')}
              </Button>
            </>
          )}
        </div>
      </form>
      )}
    </Dialog>
  );
}
