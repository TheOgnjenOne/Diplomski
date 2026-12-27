import { cn } from '../lib/cn';

interface LogoProps {
  className?: string;
  withText?: boolean;
}

/** Custom wordmark — an aperture/sun mark in marigold + editorial wordmark. */
export function Logo({ className, withText = true }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none" aria-hidden="true">
        <rect
          x="1.25"
          y="1.25"
          width="23.5"
          height="23.5"
          rx="7"
          stroke="hsl(var(--signal))"
          strokeWidth="1.5"
        />
        <circle cx="13" cy="13" r="4.25" fill="hsl(var(--signal))" />
        <path
          d="M13 2.5v3.5M13 20v3.5M2.5 13h3.5M20 13h3.5"
          stroke="hsl(var(--signal))"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      {withText && (
        <span className="font-display text-lg font-semibold tracking-tight">
          Productivity<span className="text-signal">.</span>Hub
        </span>
      )}
    </span>
  );
}
