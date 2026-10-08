'use client';

import type { CreateReminderRequest, Reminder } from '@aph/types';
import { Button, Combobox, Dialog, Field, Input, Switch, Textarea } from '@aph/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useFormDialogGuard } from '@/hooks/use-form-dialog-guard';
import { useCreateReminder, useUpdateReminder } from '@/hooks/use-reminders';
import { useCalendarEvents } from '@/hooks/use-calendar';
import { useTasks } from '@/hooks/use-tasks';
import { apiErrorMessage } from '@/lib/api';
import { isoToLocalInput } from '@/lib/tasks/dates';
import { defaultReminderInput } from '@/lib/reminders/format';
import { type ReminderFormValues, reminderSchema } from '@/lib/validation/reminder';
import { useT, useLocaleTag } from '@/lib/i18n';

interface ReminderFormDialogProps {
  open: boolean;
  reminder: Reminder | null;
  onClose: () => void;
  /** Pre-fill the form with a specific task or event target when creating a new reminder. */
  prefill?: { taskId?: string; eventId?: string };
}

const SEGMENT_BASE = 'rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus:outline-none';
const SEGMENT_ACTIVE = 'bg-signal text-background shadow-sm';
const SEGMENT_IDLE = 'text-muted hover:text-foreground';

export function ReminderFormDialog({ open, reminder, onClose, prefill }: ReminderFormDialogProps) {
  // Keep the layout from routing this dialog away mid-fill (e.g. a contacts lookup).
  useFormDialogGuard(open);
  const isEdit = Boolean(reminder);
  const [serverError, setServerError] = useState<string | null>(null);
  const [taskFlash, setTaskFlash] = useState(0);
  const [eventFlash, setEventFlash] = useState(0);
  const { data: tasks } = useTasks({});
  const { data: events } = useCalendarEvents();
  const createMutation = useCreateReminder();
  const updateMutation = useUpdateReminder();
  const t = useT();
  const localeTag = useLocaleTag();

  const taskOptions = (tasks ?? [])
    .filter((task) => task.status !== 'done')
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return 0;
    })
    .map((task) => ({
      value: task.id,
      label: task.title,
      hint: task.dueDate
        ? new Date(task.dueDate).toLocaleString(localeTag, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
        : undefined,
    }));

  const now = Date.now();
  const eventOptions = (events ?? [])
    .filter((e) => !e.isAllDay && new Date(e.startTime).getTime() > now)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .map((e) => ({
      value: e.id,
      label: e.title,
      hint: new Date(e.startTime).toLocaleString(localeTag, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
    }));

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderSchema),
    defaultValues: { targetType: 'task', channelInApp: true, channelEmail: false },
  });

  const targetType = watch('targetType');

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    if (!reminder) {
      const prefillTaskId = prefill?.taskId ?? tasks?.[0]?.id ?? '';
      const prefillEventId = prefill?.eventId ?? '';
      reset({
        targetType: prefill?.eventId ? 'event' : 'task',
        taskId: prefillTaskId,
        eventId: prefillEventId,
        reminderTime: defaultReminderInput(),
        message: '',
        channelInApp: true,
        channelEmail: false,
      });
      return;
    }
    const isPast = new Date(reminder.reminderTime).getTime() <= Date.now();
    reset({
      targetType: reminder.event ? 'event' : 'task',
      taskId: reminder.task?.id ?? '',
      eventId: reminder.event?.id ?? '',
      reminderTime: isPast ? defaultReminderInput() : isoToLocalInput(reminder.reminderTime),
      message: reminder.message ?? '',
      channelInApp: reminder.channelInApp,
      channelEmail: reminder.channelEmail,
    });
  }, [open, reminder, tasks, prefill, reset]);

  // AI live-fill: update a reminder form field when the AI calls ui_fill_field / ui_fill_fields
  const applyField = useCallback((field: string, value: string) => {
    if (field === 'reminderTime') {
      const d = new Date(value);
      if (!isNaN(d.getTime())) {
        setValue('reminderTime', isoToLocalInput(value), { shouldValidate: true });
        return;
      }
    }
    setValue(field as keyof ReminderFormValues, value as never, { shouldValidate: true });
    // Flash the picker open so the user can see the selection the AI made.
    if (field === 'taskId') setTaskFlash((f) => f + 1);
    if (field === 'eventId') setEventFlash((f) => f + 1);
  }, [setValue]);
  useUiIntent('fill_field', (intent) => applyField(intent.field, intent.value));
  useUiIntent('fill_fields', (intent) => {
    for (const [field, value] of Object.entries(intent.fields)) applyField(field, value);
  });

  // AI submit: ref pattern so subscription doesn't depend on onSubmit (defined below)
  const submitRef = useRef<(() => void) | null>(null);
  useUiIntent('submit_form', useCallback(() => { submitRef.current?.(); }, []));

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const body: CreateReminderRequest = {
      ...(values.targetType === 'task' ? { taskId: values.taskId } : { eventId: values.eventId }),
      reminderTime: new Date(values.reminderTime).toISOString(),
      message: values.message?.trim() || null,
      channelInApp: values.channelInApp,
      channelEmail: values.channelEmail,
    };
    try {
      if (reminder) {
        await updateMutation.mutateAsync({ id: reminder.id, body });
      } else {
        await createMutation.mutateAsync(body);
      }
      onClose();
    } catch (error) {
      setServerError(apiErrorMessage(error, t('reminders.form.saveFail')));
    }
  });

  submitRef.current = () => { void onSubmit(); };
  const pending = createMutation.isPending || updateMutation.isPending;
  const noTargets = targetType === 'task' ? taskOptions.length === 0 : eventOptions.length === 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? t('reminders.form.titleEdit') : t('reminders.form.titleCreate')}
      description={isEdit ? t('reminders.form.descEdit') : t('reminders.form.descCreate')}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="flex gap-1 rounded-xl border border-border bg-surface/50 p-1">
          {(['task', 'event'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setValue('targetType', type)}
              className={`${SEGMENT_BASE} flex-1 ${targetType === type ? SEGMENT_ACTIVE : SEGMENT_IDLE}`}
            >
              {type === 'task' ? t('reminders.form.targetTask') : t('reminders.form.targetEvent')}
            </button>
          ))}
        </div>

        {targetType === 'task' ? (
          <Field label={t('reminders.form.fieldTask')} error={errors.taskId?.message}>
            {noTargets ? (
              <p className="text-sm text-muted">{t('reminders.form.noTasks')}</p>
            ) : (
              <Combobox
                value={watch('taskId') ?? ''}
                onChange={(v) => setValue('taskId', v)}
                options={taskOptions}
                placeholder={t('reminders.form.searchTasks')}
                searchPlaceholder={t('reminders.form.filterTasks')}
                emptyLabel={t('search.noResults')}
                invalid={Boolean(errors.taskId)}
                flashSignal={taskFlash}
              />
            )}
          </Field>
        ) : (
          <Field label={t('reminders.form.fieldEvent')} error={errors.eventId?.message}>
            {noTargets ? (
              <p className="text-sm text-muted">{t('reminders.form.noEvents')}</p>
            ) : (
              <Combobox
                value={watch('eventId') ?? ''}
                onChange={(v) => setValue('eventId', v)}
                options={eventOptions}
                placeholder={t('reminders.form.searchEvents')}
                searchPlaceholder={t('reminders.form.filterEvents')}
                emptyLabel={t('search.noResults')}
                invalid={Boolean(errors.eventId)}
                flashSignal={eventFlash}
              />
            )}
          </Field>
        )}

        <Field label={t('reminders.form.reminderTime')} htmlFor="reminderTime" error={errors.reminderTime?.message}>
          <Input
            id="reminderTime"
            type="datetime-local"
            invalid={Boolean(errors.reminderTime)}
            {...register('reminderTime')}
          />
        </Field>

        <Field label={t('reminders.form.note')} htmlFor="message" hint={t('common.optional')}>
          <Textarea
            id="message"
            placeholder={t('reminders.form.notePlaceholder')}
            {...register('message')}
          />
        </Field>

        <div className="space-y-2 rounded-xl border border-border/60 bg-surface/40 p-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">{t('reminders.form.channels')}</p>
          <Switch
            checked={watch('channelInApp')}
            onChange={(v) => setValue('channelInApp', v)}
            label={t('reminders.form.inApp')}
            hint={t('reminders.form.inAppHint')}
          />
          <Switch
            checked={watch('channelEmail')}
            onChange={(v) => setValue('channelEmail', v)}
            label={t('reminders.form.email')}
            hint={t('reminders.form.emailHint')}
          />
          {errors.channelInApp && (
            <p className="text-xs text-danger">{errors.channelInApp.message}</p>
          )}
        </div>

        {serverError && <p className="text-sm text-danger">{serverError}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" loading={pending}>{isEdit ? t('common.save') : t('common.create')}</Button>
        </div>
      </form>
    </Dialog>
  );
}
