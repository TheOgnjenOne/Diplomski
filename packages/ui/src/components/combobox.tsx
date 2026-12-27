'use client';

import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { cn } from '../lib/cn';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Optional secondary line (e.g. due date, event date). */
  hint?: string;
  /** Raw color hex for swatch dot. */
  dotColor?: string;
}

export interface ComboboxProps {
  value: string;
  onChange: (value: string) => void;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  className?: string;
  invalid?: boolean;
  disabled?: boolean;
  /**
   * Bump this number to briefly open the picker and show the user the current selection
   * (useful after the AI silently sets a value via ui_fill_field).
   */
  flashSignal?: number;
  /** Message shown when the query matches nothing — pass a translated string. */
  emptyLabel?: string;
  'aria-label'?: string;
}

/**
 * Searchable combobox: typed text filters the option list.
 * The dropdown renders in a portal so it's never clipped by an ancestor's overflow.
 * Keyboard: ↑/↓ move, Enter/Space select, Esc close, Home/End jump.
 */
export function Combobox({
  value,
  onChange,
  options,
  placeholder = 'Select…',
  searchPlaceholder = 'Search…',
  className,
  invalid = false,
  disabled = false,
  flashSignal,
  emptyLabel = 'No results',
  ...aria
}: ComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [triggerRect, setTriggerRect] = useState<DOMRect | null>(null);

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = query.trim()
    ? options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  const computeRect = useCallback(() => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (r) setTriggerRect(new DOMRect(r.x, r.y, r.width, r.height));
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setTriggerRect(null);
      return;
    }
    computeRect();
    setActive(Math.max(0, filtered.findIndex((o) => o.value === value)));
    setTimeout(() => searchRef.current?.focus(), 0);

    const onDown = (e: MouseEvent): void => {
      const target = e.target as Node;
      if (!rootRef.current?.contains(target) && !dropdownRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('resize', computeRect);
    window.addEventListener('scroll', computeRect, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('resize', computeRect);
      window.removeEventListener('scroll', computeRect, true);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setActive((i) => Math.min(i, Math.max(0, filtered.length - 1)));
  }, [query, filtered.length]);

  // flashSignal: bumping this briefly opens the picker so the user can see the AI's selection.
  const flashRef = useRef(flashSignal ?? 0);
  useEffect(() => {
    if (flashSignal === undefined || flashSignal <= flashRef.current) return;
    flashRef.current = flashSignal;
    setOpen(true);
    const t = window.setTimeout(() => setOpen(false), 1800);
    return () => window.clearTimeout(t);
  }, [flashSignal]);

  const commit = (opt: ComboboxOption): void => {
    onChange(opt.value);
    setOpen(false);
  };

  const onTriggerKey = (e: React.KeyboardEvent): void => {
    if (disabled) return;
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      setOpen(true);
    }
  };

  const onSearchKey = (e: React.KeyboardEvent): void => {
    if (e.key === 'Escape') { setOpen(false); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, filtered.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
    else if (e.key === 'End') { e.preventDefault(); setActive(filtered.length - 1); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const opt = filtered[active];
      if (opt) commit(opt);
    }
  };

  const dropdownStyle: React.CSSProperties | undefined = triggerRect
    ? {
        position: 'fixed',
        top: triggerRect.bottom + 6,
        left: triggerRect.left,
        width: triggerRect.width,
        zIndex: 9999,
      }
    : undefined;

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={aria['aria-label']}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={onTriggerKey}
        className={cn(
          'flex h-11 w-full items-center gap-2 rounded-xl border bg-surface/60 pl-3.5 pr-3 text-left text-sm text-foreground transition-colors',
          'focus:outline-none focus:ring-2 focus:ring-signal/40 disabled:cursor-not-allowed disabled:opacity-50',
          invalid ? 'border-danger/70 focus:ring-danger/40' : 'border-border hover:border-signal/40',
          className,
        )}
      >
        {selected?.dotColor && (
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: selected.dotColor }} />
        )}
        <span className={cn('min-w-0 flex-1 truncate', !selected && 'text-muted')}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted transition-transform', open && 'rotate-180')} />
      </button>

      {/*
        The portal MUST wrap AnimatePresence, not the other way round: AnimatePresence filters its
        children through React.isValidElement, which is false for a portal object — a portal nested
        inside it is silently dropped, so the dropdown never rendered at all.
      */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {open && dropdownStyle && (
              <motion.div
                key="combobox-dropdown"
                ref={dropdownRef}
                id={listId}
                initial={{ opacity: 0, y: -4, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                style={dropdownStyle}
                className="rounded-xl border border-border bg-elevated shadow-2xl"
              >
                <div className="flex items-center gap-2 border-b border-border px-3 py-2">
                  <Search className="size-3.5 shrink-0 text-muted" />
                  <input
                    ref={searchRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={onSearchKey}
                    placeholder={searchPlaceholder}
                    className="min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
                  />
                </div>

                <ul role="listbox" className="panel-scroll max-h-56 overflow-auto p-1">
                  {filtered.length === 0 ? (
                    <li className="px-3 py-2 text-sm text-muted">{emptyLabel}</li>
                  ) : (
                    filtered.map((opt, i) => {
                      const isSelected = opt.value === value;
                      return (
                        <li key={opt.value} role="option" aria-selected={isSelected}>
                          <button
                            type="button"
                            onClick={() => commit(opt)}
                            onMouseEnter={() => setActive(i)}
                            className={cn(
                              'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors',
                              i === active ? 'bg-surface text-foreground' : 'text-foreground/80',
                            )}
                          >
                            {opt.dotColor && (
                              <span
                                className="size-2.5 shrink-0 rounded-full"
                                style={{ backgroundColor: opt.dotColor }}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate">{opt.label}</div>
                              {opt.hint && (
                                <div className="truncate font-mono text-xs text-muted">{opt.hint}</div>
                              )}
                            </div>
                            {isSelected && <Check className="size-4 shrink-0 text-signal" />}
                          </button>
                        </li>
                      );
                    })
                  )}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
}
