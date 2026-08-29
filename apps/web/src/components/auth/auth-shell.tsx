'use client';

import { Logo } from '@aph/ui';
import { motion } from 'framer-motion';
import { CalendarClock, ListChecks, Sparkles } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';

const HIGHLIGHTS = [
  { icon: ListChecks, label: 'Tasks', note: 'Priorities and due dates at your fingertips' },
  { icon: CalendarClock, label: 'Calendar', note: 'Events, guests, and reminders' },
  { icon: Sparkles, label: 'AI agent', note: 'Plan your day through chat' },
];

interface AuthShellProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}

export function AuthShell({ eyebrow, title, subtitle, children, footer }: AuthShellProps) {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <BrandPanel />
      <section className="relative flex items-center justify-center px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-sm"
        >
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">{eyebrow}</p>
          <h1 className="mt-3 font-display text-4xl font-semibold leading-tight">{title}</h1>
          <p className="mt-2 text-sm text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-sm text-muted">{footer}</div>
        </motion.div>
      </section>
    </main>
  );
}

function BrandPanel() {
  return (
    <aside className="relative hidden overflow-hidden border-r border-border bg-surface/40 lg:block">
      <div className="absolute inset-0 bg-grid" />
      <div
        className="absolute -left-24 top-1/3 size-[28rem] rounded-full opacity-25 blur-3xl"
        style={{ background: 'radial-gradient(circle, hsl(var(--signal)) 0%, transparent 70%)' }}
      />
      <div className="relative flex h-full flex-col justify-between p-12">
        <Logo />
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-signal">
            May 2026 · Thesis
          </p>
          <h2 className="mt-4 max-w-md text-balance font-display text-5xl font-semibold leading-[1.05]">
            Your day, <span className="text-signal">orchestrated</span>.
          </h2>
          <p className="mt-4 max-w-sm text-sm text-muted">
            One place for tasks, calendar, and an AI assistant that understands natural language.
          </p>
          <ul className="mt-10 space-y-4">
            {HIGHLIGHTS.map((item, i) => (
              <motion.li
                key={item.label}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.12, duration: 0.5 }}
                className="flex items-center gap-4"
              >
                <span className="flex size-10 items-center justify-center rounded-xl border border-border bg-elevated/60">
                  <item.icon className="size-4 text-signal" />
                </span>
                <span>
                  <span className="block text-sm font-medium">{item.label}</span>
                  <span className="block text-xs text-muted">{item.note}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-xs text-muted/70">
          <Link href="/" className="transition-colors hover:text-foreground">
            ← Back to home
          </Link>
        </p>
      </div>
    </aside>
  );
}
