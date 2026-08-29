import type { TaskPriority, TaskStatus } from '@aph/types';

type BadgeTone = 'neutral' | 'signal' | 'success' | 'danger';

export const STATUS_LABEL: Record<TaskStatus, string> = {
  pending: 'Pending',
  in_progress: 'In progress',
  done: 'Done',
};

export const STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  pending: 'neutral',
  in_progress: 'signal',
  done: 'success',
};

/** Card surface tint per status: pending neutral, in-progress amber, done glassy green. */
export const STATUS_CARD: Record<TaskStatus, string> = {
  pending: 'border-border bg-surface/70',
  in_progress: 'border-amber/45 bg-amber/[0.14]',
  done: 'border-success/35 bg-success/[0.11]',
};

/** Dropdown trigger tint per status (appended to className, overrides defaults via tw-merge). */
export const STATUS_DROPDOWN: Record<TaskStatus, string> = {
  pending: '',
  in_progress: 'border-amber/50 bg-amber/[0.12]',
  done: 'border-success/40 bg-success/[0.10]',
};

/** Swatch dot color per status, for the custom Dropdown and legends. */
export const STATUS_DOT: Record<TaskStatus, string> = {
  pending: 'bg-muted',
  in_progress: 'bg-amber',
  done: 'bg-success',
};

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

export const PRIORITY_TONE: Record<TaskPriority, BadgeTone> = {
  low: 'neutral',
  medium: 'signal',
  high: 'danger',
};

/** Order columns flow in: backlog → active → done. */
export const STATUS_ORDER: TaskStatus[] = ['pending', 'in_progress', 'done'];

/** Priority options ready for the custom <Dropdown />. */
export const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = (
  ['low', 'medium', 'high'] as TaskPriority[]
).map((value) => ({ value, label: PRIORITY_LABEL[value] }));

/** Status options ready for the custom <Dropdown /> (colored swatches). */
export const STATUS_OPTIONS: { value: TaskStatus; label: string; dotClass: string }[] =
  STATUS_ORDER.map((value) => ({ value, label: STATUS_LABEL[value], dotClass: STATUS_DOT[value] }));
