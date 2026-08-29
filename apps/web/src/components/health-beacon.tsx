'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Database, Loader2, ServerCrash } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HealthStatus } from '@aph/types';
import { fetchHealth } from '@/lib/api';
import { cn } from '@/lib/utils';

type BeaconState =
  | { phase: 'loading' }
  | { phase: 'ok'; data: HealthStatus }
  | { phase: 'error'; message: string };

const POLL_MS = 5000;

export function HealthBeacon() {
  const [state, setState] = useState<BeaconState>({ phase: 'loading' });

  useEffect(() => {
    let active = true;
    const load = (): void => {
      fetchHealth()
        .then((data) => active && setState({ phase: 'ok', data }))
        .catch((err: Error) => active && setState({ phase: 'error', message: err.message }));
    };
    load();
    const id = setInterval(load, POLL_MS);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, []);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="w-full max-w-md rounded-2xl border border-border bg-surface/70 p-6 backdrop-blur"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-muted">
          system status
        </span>
        <StatusPip phase={state.phase} />
      </div>

      <AnimatePresence mode="wait">
        {state.phase === 'loading' && (
          <Row key="loading" icon={<Loader2 className="size-4 animate-spin" />} label="Connecting to the API…" />
        )}
        {state.phase === 'error' && (
          <Row
            key="error"
            tone="danger"
            icon={<ServerCrash className="size-4" />}
            label="API unavailable"
            value={state.message}
          />
        )}
        {state.phase === 'ok' && (
          <motion.div
            key="ok"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mt-5 space-y-3"
          >
            <Row icon={<Activity className="size-4 text-signal" />} label="Service" value={state.data.service} />
            <Row
              icon={<Database className="size-4 text-signal" />}
              label="Database"
              value={state.data.database === 'up' ? 'connected' : 'unavailable'}
              tone={state.data.database === 'up' ? 'ok' : 'danger'}
            />
            <Row label="Uptime" value={`${state.data.uptimeSeconds}s`} />
            <Row label="Version" value={`v${state.data.version}`} />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

function StatusPip({ phase }: { phase: BeaconState['phase'] }) {
  const color = phase === 'ok' ? 'bg-success' : phase === 'error' ? 'bg-danger' : 'bg-amber';
  return (
    <span className="relative flex size-2.5">
      {phase === 'ok' && (
        <span className={cn('absolute inline-flex size-full rounded-full opacity-75 animate-pulse-ring', color)} />
      )}
      <span className={cn('relative inline-flex size-2.5 rounded-full', color)} />
    </span>
  );
}

function Row({
  icon,
  label,
  value,
  tone = 'default',
}: {
  icon?: React.ReactNode;
  label: string;
  value?: string;
  tone?: 'default' | 'ok' | 'danger';
}) {
  return (
    <div className="mt-5 flex items-center justify-between gap-4 first:mt-5">
      <span className="flex items-center gap-2 text-sm text-muted">
        {icon}
        {label}
      </span>
      {value && (
        <span
          className={cn(
            'truncate font-mono text-sm',
            tone === 'danger' && 'text-danger',
            tone === 'ok' && 'text-success',
            tone === 'default' && 'text-foreground',
          )}
        >
          {value}
        </span>
      )}
    </div>
  );
}
