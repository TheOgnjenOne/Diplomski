import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../lib/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={cn(
        'h-11 w-full rounded-xl border bg-surface/60 px-3.5 text-sm text-foreground transition-colors',
        'placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-signal/40',
        invalid ? 'border-danger/70 focus:ring-danger/40' : 'border-border focus:border-signal/50',
        className,
      )}
      {...props}
    />
  );
});
