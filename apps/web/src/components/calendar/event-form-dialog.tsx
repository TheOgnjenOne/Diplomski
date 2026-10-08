'use client';

import type { CalendarEvent, CreateCalendarEventRequest, RecurrencePreset } from '@aph/types';
import { Button, Dialog, Dropdown, Field, Input, Switch, Textarea } from '@aph/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useQueryClient } from '@tanstack/react-query';
import { X, UserPlus } from 'lucide-react';
import { apiErrorMessage } from '@/lib/api';
import { inviteGuest } from '@/lib/api/calendar';
import { useCreateEvent, useUpdateEvent } from '@/hooks/use-calendar';
import { useCreateReminder } from '@/hooks/use-reminders';
import { useUiIntent } from '@/hooks/use-ui-intent';
import { useFormDialogGuard } from '@/hooks/use-form-dialog-guard';
import { EVENT_SENT_INVITATIONS_KEY } from '@/hooks/use-invitations';
import {
  INLINE_REMINDER_DEFAULT,
  InlineReminderField,
  type InlineReminderValue,
  resolveInlineReminderTime,
} from '@/components/reminders/inline-reminder-field';
import {
  allDayBoundsToIso,
  defaultEventTimes,
  isoToDateInput,
  isoToLocalInput,
  timedToIso,
} from '@/lib/calendar/input';
import { type EventFormValues, eventSchema } from '@/lib/validation/calendar';
import { useT, useLocaleTag } from '@/lib/i18n';

export interface EventFormPrefill {
  title?: string;
  startTime?: string;
  endTime?: string;
  description?: string;
  location?: string;
}

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;

/** Convert a recurrencePreset + startTime → RRULE string for the API. */
function presetToRule(preset: RecurrencePreset, startIso: string): string | null {
  if (preset === 'none') return null;
  if (preset === 'daily') return 'FREQ=DAILY';
  if (preset === 'weekdays') return 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR';
  if (preset === 'monthly') return 'FREQ=MONTHLY';
  // weekly — use the weekday of startTime
  const day = new Date(startIso).getDay();
  return `FREQ=WEEKLY;BYDAY=${BYDAY[day] ?? 'MO'}`;
}

/** Reverse: map a stored rule string back to a UI preset. */
function ruleToPreset(rule: string | null): RecurrencePreset {
  if (!rule) return 'none';
  if (rule === 'FREQ=DAILY') return 'daily';
  if (rule.includes('MO,TU,WE,TH,FR')) return 'weekdays';
  if (rule === 'FREQ=MONTHLY') return 'monthly';
  if (rule.startsWith('FREQ=WEEKLY')) return 'weekly';
  return 'none';
}

function weeklyLabel(startIso: string, localeTag: string): string {
  const day = new Intl.DateTimeFormat(localeTag, { weekday: 'long' }).format(new Date(startIso));
  return `${day}`;
}

interface EventFormDialogProps {
  open: boolean;
  event: CalendarEvent | null;
  defaultDate: Date | null;
  prefill?: EventFormPrefill;
  onClose: () => void;
}

export function EventFormDialog({ open, event, defaultDate, prefill, onClose }: EventFormDialogProps) {
  // Keep the layout from routing this dialog away mid-fill (e.g. a contacts lookup).
  useFormDialogGuard(open);
  const isEdit = Boolean(event);
  const [serverError, setServerError] = useState<string | null>(null);
  // The event was created but a side-effect (reminder / invites) failed: the form stays open to
  // report it, but must not offer "Create" again — that would duplicate the event.
  const [savedWithIssues, setSavedWithIssues] = useState(false);
  const [inlineReminder, setInlineReminder] = useState<InlineReminderValue>(INLINE_REMINDER_DEFAULT);
  const [pendingGuests, setPendingGuests] = useState<string[]>([]);
  const [guestEmail, setGuestEmail] = useState('');
  const createMutation = useCreateEvent();
  const updateMutation = useUpdateEvent();
  const createReminder = useCreateReminder();
  const queryClient = useQueryClient();
  const t = useT();
  const localeTag = useLocaleTag();

  const { register, handleSubmit, reset, watch, setValue, formState } = useForm<EventFormValues>({
    resolver: zodResolver(eventSchema),
  });
  const allDay = watch('isAllDay');
  const startTime = watch('startTime');
  const recurrencePreset = watch('recurrencePreset') ?? 'none';

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    setSavedWithIssues(false);
    setInlineReminder(INLINE_REMINDER_DEFAULT);
    setPendingGuests([]);
    setGuestEmail('');
    if (event) {
      reset({
        title: event.title,
        startTime: event.isAllDay ? isoToDateInput(event.startTime) : isoToLocalInput(event.startTime),
        endTime: event.isAllDay ? '' : isoToLocalInput(event.endTime),
        location: event.location ?? '',
        description: event.description ?? '',
        isAllDay: event.isAllDay,
        recurrencePreset: ruleToPreset(event.recurrenceRule),
        recurrenceUntil: event.recurrenceUntil ? isoToDateInput(event.recurrenceUntil) : '',
        isPrivate: event.isPrivate,
      });
    } else {
      const times = defaultEventTimes(defaultDate);
      reset({
        title: prefill?.title ?? '',
        startTime: prefill?.startTime ? isoToLocalInput(prefill.startTime) : times.startTime,
        endTime: prefill?.endTime ? isoToLocalInput(prefill.endTime) : times.endTime,
        location: prefill?.location ?? '',
        description: prefill?.description ?? '',
        isAllDay: false,
        recurrencePreset: 'none',
        recurrenceUntil: '',
        isPrivate: false,
      });
    }
  }, [open, event, defaultDate, prefill, reset]);

  const onToggleAllDay = (checked: boolean): void => {
    setValue('isAllDay', checked);
    if (checked) {
      setValue('startTime', (startTime || '').slice(0, 10) || isoToDateInput(new Date().toISOString()));
      setValue('endTime', '');
    } else {
      const day = (startTime || '').slice(0, 10);
      setValue('startTime', `${day}T09:00`);
      setValue('endTime', `${day}T10:00`);
    }
  };

  // AI live-fill: update a single form field when the AI calls ui_fill_field / ui_fill_fields
  const applyField = useCallback((field: string, value: string) => {
    if (field === 'isAllDay') {
      onToggleAllDay(value === 'true');
      return;
    }
    if (field === 'isPrivate') {
      setValue('isPrivate', value === 'true', { shouldValidate: true });
      return;
    }
    if (field === 'recurrencePreset') {
      setValue('recurrencePreset', value as RecurrencePreset, { shouldValidate: true });
      return;
    }
    if (field === 'recurrenceUntil') {
      setValue('recurrenceUntil', isoToDateInput(value), { shouldValidate: true });
      return;
    }
    // Comma-separated emails to invite once the event is created (new events only).
    if (field === 'guests') {
      const emails = value.split(',').map((e) => e.trim()).filter(Boolean);
      setPendingGuests((prev) => Array.from(new Set([...prev, ...emails])));
      return;
    }
    // Inline reminder fields (state, not form)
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
    // Time fields: must use date-only format when all-day is active
    if (field === 'startTime') {
      const currentAllDay = watch('isAllDay');
      const val = currentAllDay ? isoToDateInput(value) : isoToLocalInput(value);
      setValue('startTime', val, { shouldValidate: true });
      return;
    }
    if (field === 'endTime') {
      const currentAllDay = watch('isAllDay');
      const val = currentAllDay ? isoToDateInput(value) : isoToLocalInput(value);
      setValue('endTime', val, { shouldValidate: true });
      return;
    }
    setValue(field as keyof EventFormValues, value as never, { shouldValidate: true });
  }, [setValue, watch, onToggleAllDay, setInlineReminder, setPendingGuests]);
  useUiIntent('fill_field', (intent) => applyField(intent.field, intent.value));
  useUiIntent('fill_fields', (intent) => {
    for (const [field, value] of Object.entries(intent.fields)) applyField(field, value);
  });

  // AI submit: use a ref so the subscription doesn't depend on onSubmit (defined later)
  const submitRef = useRef<(() => void) | null>(null);
  useUiIntent('submit_form', useCallback(() => { submitRef.current?.(); }, []));

  const recurrenceOptions = [
    { value: 'none', label: t('calendar.form.noRepeat') },
    { value: 'daily', label: t('calendar.form.daily') },
    { value: 'weekly', label: weeklyLabel(startTime || new Date().toISOString(), localeTag) },
    { value: 'weekdays', label: t('calendar.form.weekdays') },
    { value: 'monthly', label: t('calendar.form.monthly') },
  ];

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    const times = values.isAllDay
      ? allDayBoundsToIso(values.startTime)
      : { start: timedToIso(values.startTime), end: timedToIso(values.endTime as string) };
    const recurrenceRule = presetToRule(values.recurrencePreset, times.start);
    const payload: CreateCalendarEventRequest = {
      title: values.title,
      startTime: times.start,
      endTime: times.end,
      location: values.location?.trim() ? values.location : null,
      description: values.description?.trim() ? values.description : null,
      isAllDay: values.isAllDay,
      recurrenceRule,
      recurrenceUntil:
        recurrenceRule && values.recurrenceUntil
          ? new Date(values.recurrenceUntil).toISOString()
          : null,
      isPrivate: values.isPrivate,
    };

    // For occurrences, target the master event id.
    const targetId = event?.recurrenceParentId ?? event?.id;

    try {
      if (event) {
        await updateMutation.mutateAsync({ id: targetId!, body: payload });
      } else {
        const created = await createMutation.mutateAsync(payload);
        // Side-effects below can't undo the event, so their failures are reported, never swallowed:
        // a requested reminder silently going missing is exactly what users notice later.
        const problems: string[] = [];

        if (inlineReminder.enabled) {
          const reminderIso = created.isAllDay
            ? null
            : resolveInlineReminderTime(inlineReminder, created.startTime);
          if (!reminderIso) {
            problems.push(
              created.isAllDay
                ? t('calendar.form.reminderAllDay')
                : t('calendar.form.reminderPast'),
            );
          } else {
            try {
              await createReminder.mutateAsync({
                eventId: created.id,
                reminderTime: reminderIso,
                channelInApp: inlineReminder.channelInApp,
                channelEmail: inlineReminder.channelEmail,
              });
            } catch (reminderError) {
              problems.push(apiErrorMessage(reminderError, t('calendar.form.reminderFailed')));
            }
          }
        }

        // Best-effort guest invites — failures don't block event creation.
        if (pendingGuests.length > 0) {
          const results = await Promise.allSettled(
            pendingGuests.map((email) => inviteGuest(created.id, email)),
          );
          const failed = results
            .map((r, i) => (r.status === 'rejected' ? pendingGuests[i] : null))
            .filter(Boolean) as string[];
          void queryClient.invalidateQueries({ queryKey: EVENT_SENT_INVITATIONS_KEY });
          if (failed.length > 0) {
            problems.push(`${t('calendar.form.inviteFailed')} ${failed.join(', ')}`);
          }
        }

        if (problems.length > 0) {
          setSavedWithIssues(true);
          setServerError(`${t('calendar.form.eventCreated')} ${problems.join(' ')}`);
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
  const errors = formState.errors;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={isEdit ? t('calendar.form.titleEdit') : t('calendar.form.titleCreate')}
      description={isEdit ? t('calendar.form.descEdit') : t('calendar.form.descCreate')}
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Field label={t('calendar.form.fieldTitle')} htmlFor="title" error={errors.title?.message}>
          <Input id="title" placeholder={t('calendar.form.titlePlaceholder')}
            invalid={Boolean(errors.title)} {...register('title')} />
        </Field>

        <label className="flex items-center gap-2.5 text-sm text-foreground">
          <input
            type="checkbox"
            checked={allDay ?? false}
            onChange={(e) => onToggleAllDay(e.target.checked)}
            className="size-4 accent-signal"
          />
          {t('calendar.form.fieldAllDay')}
        </label>

        {allDay ? (
          <Field label={t('calendar.form.fieldStart')} htmlFor="startTime" error={errors.startTime?.message}>
            <Input id="startTime" type="date" invalid={Boolean(errors.startTime)} {...register('startTime')} />
          </Field>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <Field label={t('calendar.form.fieldStart')} htmlFor="startTime" error={errors.startTime?.message}>
              <Input id="startTime" type="datetime-local"
                invalid={Boolean(errors.startTime)} {...register('startTime')} />
            </Field>
            <Field label={t('calendar.form.fieldEnd')} htmlFor="endTime" error={errors.endTime?.message}>
              <Input id="endTime" type="datetime-local"
                invalid={Boolean(errors.endTime)} {...register('endTime')} />
            </Field>
          </div>
        )}

        <Field label={t('calendar.form.fieldRecurrence')} htmlFor="recurrencePreset">
          <Dropdown
            value={recurrencePreset}
            onChange={(v) => setValue('recurrencePreset', v as RecurrencePreset)}
            options={recurrenceOptions}
            aria-label={t('calendar.form.fieldRecurrence')}
          />
        </Field>

        {recurrencePreset !== 'none' && (
          <Field label={t('calendar.form.fieldRecurrenceUntil')} htmlFor="recurrenceUntil" hint={t('common.optional')}>
            <Input id="recurrenceUntil" type="date" {...register('recurrenceUntil')} />
          </Field>
        )}

        <Field label={t('calendar.form.fieldLocation')} htmlFor="location" error={errors.location?.message} hint={t('common.optional')}>
          <Input id="location" placeholder={t('calendar.form.locationPlaceholder')} {...register('location')} />
        </Field>

        <Field label={t('calendar.form.fieldDescription')} htmlFor="description" error={errors.description?.message} hint={t('common.optional')}>
          <Textarea id="description" placeholder={t('calendar.form.descriptionPlaceholder')} {...register('description')} />
        </Field>

        <div className="rounded-xl border border-border/60 bg-surface/40 p-3">
          <Switch
            checked={watch('isPrivate') ?? false}
            onChange={(value) => setValue('isPrivate', value)}
            label={t('calendar.form.isPrivate')}
            hint={t('calendar.form.isPrivateHint')}
          />
        </div>

        {!isEdit && !allDay && (
          <InlineReminderField
            baseIso={startTime ? new Date(startTime).toISOString() : null}
            value={inlineReminder}
            onChange={setInlineReminder}
          />
        )}

        {!isEdit && (
          <div className="space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.15em] text-muted">
              {t('calendar.guests.title')}
            </p>
            <div className="flex items-center gap-2">
              <Input
                type="email"
                placeholder={t('calendar.guests.addPlaceholder')}
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const email = guestEmail.trim();
                    if (email && !pendingGuests.includes(email)) {
                      setPendingGuests((prev) => [...prev, email]);
                      setGuestEmail('');
                    }
                  }
                }}
              />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  const email = guestEmail.trim();
                  if (email && !pendingGuests.includes(email)) {
                    setPendingGuests((prev) => [...prev, email]);
                    setGuestEmail('');
                  }
                }}
              >
                <UserPlus className="size-4" />
                {t('calendar.guests.add')}
              </Button>
            </div>
            {pendingGuests.length > 0 && (
              <ul className="flex flex-wrap gap-1.5">
                {pendingGuests.map((email) => (
                  <li
                    key={email}
                    className="flex items-center gap-1 rounded-full border border-border bg-surface/60 px-2.5 py-1 text-xs text-foreground"
                  >
                    {email}
                    <button
                      type="button"
                      onClick={() => setPendingGuests((prev) => prev.filter((e) => e !== email))}
                      className="ml-0.5 text-muted hover:text-danger"
                      aria-label={`Remove ${email}`}
                    >
                      <X className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {isEdit && event?.recurrenceParentId && (
          <p className="rounded-lg border border-signal/20 bg-signal/5 px-3 py-2 text-xs text-muted">
            {t('calendar.form.editSeries')}
          </p>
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
            <Button type="button" onClick={onClose}>{t('common.close')}</Button>
          ) : (
            <>
              <Button type="button" variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
              <Button type="submit" loading={pending}>{isEdit ? t('common.save') : t('common.create')}</Button>
            </>
          )}
        </div>
      </form>
    </Dialog>
  );
}
