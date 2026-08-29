'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlarmClock, BellOff, Clock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useAlarmStore } from '@/stores/alarm.store';
import { useUiIntent } from '@/hooks/use-ui-intent';

function useAlarmAudio(active: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!active) {
      stopRef.current?.();
      stopRef.current = null;
      return;
    }

    const ctx = new AudioContext();
    ctxRef.current = ctx;
    let alive = true;

    const beep = () => {
      if (!alive) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.45);
      const t = setTimeout(beep, 900);
      stopRef.current = () => { alive = false; clearTimeout(t); };
    };
    beep();

    return () => {
      alive = false;
      void ctx.close().catch(() => undefined);
    };
  }, [active]);
}

export function ReminderAlarm() {
  const { active, snooze, dismiss } = useAlarmStore();
  useAlarmAudio(Boolean(active));

  // AI can dismiss/snooze the ringing alarm by voice or chat (BUG-10).
  useUiIntent('dismiss_alarm', () => dismiss());
  useUiIntent('snooze_alarm', (intent) => snooze(intent.minutes ? intent.minutes * 60_000 : undefined));

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          key="alarm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[9999] flex items-center justify-center"
        >
          {/* Pulsing background */}
          <motion.div
            className="absolute inset-0 bg-signal/20"
            animate={{ opacity: [0.2, 0.5, 0.2] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Card */}
          <motion.div
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            className="relative z-10 mx-4 w-full max-w-sm rounded-3xl border border-signal/40 bg-surface p-8 shadow-2xl shadow-signal/20"
          >
            <motion.div
              animate={{ rotate: [-8, 8, -8] }}
              transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 0.4 }}
              className="mx-auto mb-5 flex size-16 items-center justify-center rounded-2xl bg-signal/15"
            >
              <AlarmClock className="size-8 text-signal" />
            </motion.div>

            <p className="text-center font-mono text-xs uppercase tracking-[0.2em] text-signal">
              Reminder
            </p>
            <h2 className="mt-2 text-center text-xl font-semibold text-foreground">
              {active.title}
            </h2>
            {active.body && (
              <p className="mt-2 text-center text-sm text-muted">{active.body}</p>
            )}

            <div className="mt-8 flex gap-3">
              <button
                type="button"
                onClick={() => snooze()}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-elevated px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-elevated/80 hover:text-foreground"
              >
                <Clock className="size-4" />
                Snooze 10 min
              </button>
              <button
                type="button"
                onClick={dismiss}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-signal px-4 py-2.5 text-sm font-medium text-background transition-opacity hover:opacity-90"
              >
                <BellOff className="size-4" />
                Dismiss
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
