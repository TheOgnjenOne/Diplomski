'use client';

import { motion } from 'framer-motion';
import { useId } from 'react';
import { cn } from '../lib/cn';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  /** Optional label rendered to the right of the track (click toggles too). */
  label?: string;
  /** Optional helper text under the label. */
  hint?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
}

/** Animated on/off toggle: a spring-sliding knob on a signal-tinted track, keyboard + a11y aware. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled = false,
  className,
  ...aria
}: SwitchProps) {
  const hintId = useId();

  const toggle = (): void => {
    if (!disabled) onChange(!checked);
  };

  const control = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={aria['aria-label']}
      aria-describedby={hint ? hintId : undefined}
      disabled={disabled}
      onClick={toggle}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-50',
        checked ? 'border-signal/60 bg-signal/30' : 'border-border bg-surface/60',
        !label && className,
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        className={cn('size-4 rounded-full shadow-sm', checked ? 'bg-signal' : 'bg-muted')}
        style={{ marginLeft: checked ? 24 : 3 }}
      />
    </button>
  );

  if (!label) return control;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {control}
      <div className="min-w-0">
        <button
          type="button"
          onClick={toggle}
          disabled={disabled}
          className="text-left text-sm font-medium text-foreground disabled:opacity-50"
        >
          {label}
        </button>
        {hint && (
          <p id={hintId} className="text-xs text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
