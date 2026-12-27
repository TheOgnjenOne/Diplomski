'use client';

import { useT } from '@/lib/i18n';

import { AnimatePresence, motion } from 'framer-motion';
import { Focus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useFocusStore } from '@/stores/focus.store';
import { useUiIntent } from '@/hooks/use-ui-intent';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatCountdown(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  return `${pad2(m)}:${pad2(s)}`;
}

const RADIUS = 90;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function FocusTimerOverlay() {
  const t = useT();
  const { taskName, durationMinutes, startedAt, deactivate } = useFocusStore();
  const totalSeconds = durationMinutes * 60;
  const [remaining, setRemaining] = useState(totalSeconds);
  const [expired, setExpired] = useState(false);

  // Recompute whenever a new focus session starts
  useEffect(() => {
    setRemaining(totalSeconds);
    setExpired(false);
  }, [totalSeconds, startedAt]);

  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const rem = Math.max(0, totalSeconds - elapsed);
      setRemaining(rem);
      if (rem === 0) {
        setExpired(true);
        clearInterval(id);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [startedAt, totalSeconds]);

  const progress = totalSeconds > 0 ? (totalSeconds - remaining) / totalSeconds : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/97 backdrop-blur-sm"
    >
      {/* Cancel */}
      <button
        type="button"
        onClick={deactivate}
        aria-label={t('ui.focus.exit')}
        className="absolute right-6 top-6 flex size-9 items-center justify-center rounded-xl border border-border bg-elevated text-muted transition-colors hover:border-signal/40 hover:text-foreground"
      >
        <X className="size-4" />
      </button>

      {/* Label */}
      <div className="mb-10 flex items-center gap-2 text-signal">
        <Focus className="size-5" />
        <span className="font-mono text-sm uppercase tracking-[0.25em]">{t('ui.focus.title')}</span>
      </div>

      {/* Task name */}
      <p className="mb-8 max-w-xs truncate text-center font-mono text-xs uppercase tracking-[0.2em] text-muted">
        {taskName}
      </p>

      {/* Circular progress + countdown */}
      <div className="relative flex items-center justify-center">
        <svg width={220} height={220} className="-rotate-90" aria-hidden>
          {/* Track */}
          <circle cx={110} cy={110} r={RADIUS} fill="none" stroke="hsl(var(--border))" strokeWidth={4} />
          {/* Progress arc */}
          <circle
            cx={110}
            cy={110}
            r={RADIUS}
            fill="none"
            stroke={expired ? 'hsl(var(--mint))' : 'hsl(var(--signal))'}
            strokeWidth={4}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.6s ease' }}
          />
        </svg>

        <div className="absolute flex flex-col items-center">
          <span className="font-display text-5xl font-semibold tracking-tight text-foreground">
            {formatCountdown(remaining)}
          </span>
          {expired && (
            <motion.span
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-2 font-mono text-xs uppercase tracking-[0.2em] text-mint"
            >
              Session complete
            </motion.span>
          )}
        </div>
      </div>

      {/* Done button on expiry */}
      <AnimatePresence>
        {expired && (
          <motion.button
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ delay: 0.3 }}
            type="button"
            onClick={deactivate}
            className="mt-10 rounded-xl bg-signal px-6 py-2.5 text-sm font-semibold text-background transition-opacity hover:opacity-90"
          >
            Done
          </motion.button>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/** Mounts in DashboardLayout — subscribes to focus intents and shows/hides the timer overlay. */
export function FocusTimer() {
  const active = useFocusStore((s) => s.active);
  const activate = useFocusStore((s) => s.activate);
  const deactivate = useFocusStore((s) => s.deactivate);

  useUiIntent('start_focus', (intent) => activate(intent.taskName, intent.durationMinutes));
  useUiIntent('stop_focus', () => deactivate());

  return (
    <AnimatePresence>
      {active && <FocusTimerOverlay key="focus-timer" />}
    </AnimatePresence>
  );
}
