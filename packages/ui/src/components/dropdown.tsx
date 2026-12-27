'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../lib/cn';

export interface DropdownOption {
  value: string;
  label: string;
  /** Tailwind background class for the leading swatch dot (e.g. status colors). */
  dotClass?: string;
  /** Raw color (hex/hsl) for the leading swatch dot (e.g. user category colors). */
  dotColor?: string;
}

export interface DropdownProps {
  value: string;
  onChange: (value: string) => void;
  options: DropdownOption[];
  placeholder?: string;
  className?: string;
  invalid?: boolean;
  disabled?: boolean;
  'aria-label'?: string;
}

/** Fixed-position coordinates for the portaled menu, measured from the trigger. */
interface MenuPosition {
  left: number;
  width: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
}

/**
 * Custom animated select: a styled trigger + a framer-motion popover of colored options.
 * The menu is rendered in a portal with fixed positioning so it can never be clipped by an
 * ancestor's `overflow` (e.g. a scrollable dialog or a collapsing reveal panel).
 * Keyboard: ↑/↓ move, Enter/Space select, Esc/blur close, Home/End jump. Closes on outside click.
 */
export function Dropdown({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  className,
  invalid = false,
  disabled = false,
  ...aria
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<MenuPosition | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value) ?? null;

  // Measure the trigger and decide whether the menu opens downward or (if cramped) upward.
  const updatePosition = useCallback((): void => {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - r.bottom;
    const spaceAbove = r.top;
    const openUp = spaceBelow < 220 && spaceAbove > spaceBelow;
    setPos({
      left: r.left,
      width: r.width,
      ...(openUp
        ? { bottom: window.innerHeight - r.top + 6, maxHeight: Math.min(256, spaceAbove - 12) }
        : { top: r.bottom + 6, maxHeight: Math.min(256, spaceBelow - 12) }),
    });
  }, []);

  const openMenu = useCallback((): void => {
    updatePosition();
    setActive(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }, [options, updatePosition, value]);

  // While open: keep the menu glued to the trigger on scroll/resize and close on outside click.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent): void => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    const onReflow = (): void => updatePosition();
    document.addEventListener('mousedown', onDown);
    window.addEventListener('scroll', onReflow, true);
    window.addEventListener('resize', onReflow);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('scroll', onReflow, true);
      window.removeEventListener('resize', onReflow);
    };
  }, [open, updatePosition]);

  const commit = (index: number): void => {
    const option = options[index];
    if (option) onChange(option.value);
    setOpen(false);
  };

  const onKeyDown = (e: React.KeyboardEvent): void => {
    if (disabled) return;
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openMenu();
      return;
    }
    if (!open) return;
    if (e.key === 'Escape') setOpen(false);
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(options.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); commit(active); }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={aria['aria-label']}
        onClick={() => !disabled && (open ? setOpen(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={cn(
          'flex h-11 w-full items-center gap-2 rounded-xl border bg-surface/60 pl-3.5 pr-3 text-left text-sm text-foreground transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-50',
          invalid ? 'border-danger/70 focus:ring-danger/40' : 'border-border hover:border-signal/40',
          className,
        )}
      >
        {selected && <Swatch option={selected} />}
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-muted')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn('size-4 shrink-0 text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && pos && (
              <motion.ul
                ref={menuRef}
                id={listId}
                role="listbox"
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  position: 'fixed',
                  left: pos.left,
                  width: pos.width,
                  top: pos.top,
                  bottom: pos.bottom,
                  maxHeight: pos.maxHeight,
                }}
                className="z-[60] overflow-auto rounded-xl border border-border bg-elevated p-1 shadow-2xl"
              >
                {options.map((option, i) => {
                  const isSelected = option.value === value;
                  return (
                    <li key={option.value} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => commit(i)}
                        onMouseEnter={() => setActive(i)}
                        className={cn(
                          'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                          i === active ? 'bg-surface text-foreground' : 'text-foreground/80',
                        )}
                      >
                        <Swatch option={option} />
                        <span className="min-w-0 flex-1 truncate">{option.label}</span>
                        {isSelected && <Check className="size-4 shrink-0 text-signal" />}
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}

function Swatch({ option }: { option: DropdownOption }) {
  if (!option.dotClass && !option.dotColor) return null;
  return (
    <span
      className={cn('size-2.5 shrink-0 rounded-full', option.dotClass)}
      style={option.dotColor ? { backgroundColor: option.dotColor } : undefined}
    />
  );
}
