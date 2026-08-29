import { type TextareaHTMLAttributes, forwardRef } from 'react';
import { cn } from '../lib/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { className, invalid = false, ...props },
  ref,
) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'min-h-[88px] w-full resize-y rounded-xl border bg-surface/60 px-3.5 py-2.5 text-sm text-foreground transition-colors',
        'placeholder:text-muted/50 focus:outline-none focus:ring-2 focus:ring-signal/40',
        invalid ? 'border-danger/70 focus:ring-danger/40' : 'border-border focus:border-signal/50',
        className,
      )}
      {...props}
    />
  );
});
