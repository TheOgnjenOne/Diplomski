'use client';
import { activeLocaleTag, useT } from '@/lib/i18n';

import { REMINDER_OFFSETS } from '@aph/types';
import { Dropdown, Field, Switch, cn } from '@aph/ui';
import { Bell } from 'lucide-react';
import { useState } from 'react';
import { offsetToLocalInput } from '@/lib/reminders/format';

export interface InlineReminderValue {
  enabled: boolean;
  /** minutes before base time; 0 = at the exact time */
  offsetMinutes: number;
  channelInApp: boolean;
  channelEmail: boolean;
}

export const INLINE_REMINDER_DEFAULT: InlineReminderValue = {
  enabled: false,
  offsetMinutes: 15,
  channelInApp: true,
  channelEmail: false,
};

interface InlineReminderFieldProps {
  /** ISO timestamp that the reminder is relative to (task dueDate / event startTime). */
  baseIso: string | null | undefined;
  value: InlineReminderValue;
  onChange: (v: InlineReminderValue) => void;
}


/**
 * Compact reminder widget embedded in task/event create dialogs.
 * On create only — use the reminders page to manage reminders on existing entities.
 * Returns the resolved reminder ISO string (or null if disabled / base not set / time in past).
 */
export function InlineReminderField({ baseIso, value, onChange }: InlineReminderFieldProps) {
  const t = useT();
  const offsetOptions = REMINDER_OFFSETS.map((o) => ({ value: String(o.minutes), label: t(`reminders.inline.offsets.m${o.minutes}`) }));
  const resolvedTime = baseIso ? offsetToLocalInput(baseIso, value.offsetMinutes) : null;
  const isFuture = resolvedTime
    ? new Date(resolvedTime).getTime() > Date.now()
    : false;

  return (
    <div className={cn(
      'rounded-xl border border-border/60 bg-surface/40 p-3 space-y-3',
    )}>
      <Switch
        checked={value.enabled}
        onChange={(enabled) => onChange({ ...value, enabled })}
        label={t('reminders.inline.label')}
        hint={
          value.enabled && baseIso
            ? isFuture
              ? `${t('reminders.inline.willFire')} ${new Date(resolvedTime!).toLocaleString(activeLocaleTag(), { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`
              : t('reminders.inline.past')
            : value.enabled && !baseIso
            ? t('reminders.inline.noBase')
            : undefined
        }
      />

      {value.enabled && (
        <div className="space-y-2 pl-1">
          <Field label={t('reminders.inline.howFar')}>
            <Dropdown
              aria-label={t('reminders.inline.howFar')}
              value={String(value.offsetMinutes)}
              onChange={(v) => onChange({ ...value, offsetMinutes: Number(v) })}
              options={offsetOptions}
            />
          </Field>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-muted cursor-pointer">
              <input
                type="checkbox"
                className="size-4 accent-signal"
                checked={value.channelInApp}
                onChange={(e) => onChange({ ...value, channelInApp: e.target.checked })}
              />
              <Bell className="size-3.5" />
              {t('reminders.inline.inApp')}
            </label>
            <label className="flex items-center gap-2 text-sm text-muted cursor-pointer">
              <input
                type="checkbox"
                className="size-4 accent-signal"
                checked={value.channelEmail}
                onChange={(e) => onChange({ ...value, channelEmail: e.target.checked })}
              />
              {t('reminders.inline.email')}
            </label>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Resolves an InlineReminderValue + base time to an ISO reminderTime string,
 * or null if the reminder should NOT be created (disabled, no base, past).
 */
export function resolveInlineReminderTime(
  value: InlineReminderValue,
  baseIso: string | null | undefined,
): string | null {
  if (!value.enabled || !baseIso) return null;
  const resolved = offsetToLocalInput(baseIso, value.offsetMinutes);
  if (new Date(resolved).getTime() <= Date.now()) return null;
  return new Date(resolved).toISOString();
}
