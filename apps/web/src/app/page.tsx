import { Logo } from '@aph/ui';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { HealthBeacon } from '@/components/health-beacon';

export default function HomePage() {
  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-grid" />

      <nav className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Logo />
        <div className="flex items-center gap-2">
          <Link
            href="/login"
            className="rounded-xl px-4 py-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-1.5 rounded-xl bg-signal px-4 py-2 text-sm font-medium text-background shadow-[0_10px_30px_-12px_hsl(var(--signal)/0.8)] transition-transform active:scale-[0.98]"
          >
            Sign up
            <ArrowRight className="size-4" />
          </Link>
        </div>
      </nav>

      <div className="relative mx-auto grid max-w-6xl items-center gap-16 px-6 py-16 lg:grid-cols-[1.2fr_1fr] lg:py-28">
        <header>
          <p className="font-mono text-xs uppercase tracking-[0.4em] text-signal">
            AI Productivity Hub
          </p>
          <h1 className="mt-5 text-balance font-display text-6xl font-semibold leading-[1.02] sm:text-7xl">
            Your day, <span className="text-signal">orchestrated</span>.
          </h1>
          <p className="mt-6 max-w-md text-balance text-lg text-muted">
            Tasks, calendar, and an AI assistant that understands natural language — all in one place.
            Talk to your day instead of arranging it by hand.
          </p>
          <div className="mt-9 flex items-center gap-3">
            <Link
              href="/register"
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-signal px-6 font-medium text-background shadow-[0_12px_36px_-14px_hsl(var(--signal)/0.85)] transition-transform active:scale-[0.98]"
            >
              Start for free
              <ArrowRight className="size-4" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 items-center rounded-xl border border-border px-6 font-medium text-foreground transition-colors hover:bg-elevated/50"
            >
              Sign in
            </Link>
          </div>
        </header>

        <HealthBeacon />
      </div>
    </main>
  );
}
