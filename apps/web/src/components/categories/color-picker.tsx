'use client';

import { cn } from '@aph/ui';
import { Check } from 'lucide-react';
import { CATEGORY_COLORS } from '@aph/types';

interface ColorPickerProps {
  value: string;
  onChange: (color: string) => void;
}

/** A compact row of curated color swatches — the category palette. */
export function ColorPicker({ value, onChange }: ColorPickerProps) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {CATEGORY_COLORS.map((color) => {
        const selected = color.toLowerCase() === value.toLowerCase();
        return (
          <button
            key={color}
            type="button"
            aria-label={`Color ${color}`}
            onClick={() => onChange(color)}
            style={{ backgroundColor: color }}
            className={cn(
              'flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110',
              selected && 'ring-2 ring-foreground/80 ring-offset-2 ring-offset-surface',
            )}
          >
            {selected && <Check className="size-3.5 text-background" />}
          </button>
        );
      })}
    </div>
  );
}
