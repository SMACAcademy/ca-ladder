'use client';

import { useId, type ReactNode } from 'react';
import { useOptimisticValue, type SaveResult } from './useOptimisticValue';

export interface Choice<T extends string> {
  value: T;
  label: string;
  description?: ReactNode;
  /** A small picture of the option, shown at the end of its tile (decorative). */
  preview?: ReactNode;
}

export interface ChoiceGroupProps<T extends string> {
  legend: ReactNode;
  options: readonly Choice<T>[];
  value: T;
  /** May return a save promise; the pick shows at once and is dropped if it resolves to false. */
  onChange: (value: T) => SaveResult;
  /** Lay options out in a grid of this many columns from the small breakpoint up. */
  columns?: 1 | 2 | 3 | 4;
  disabled?: boolean;
}

const COLUMNS = { 1: '', 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' } as const;

/** A radio group drawn as large tappable tiles. Arrow keys move between options. */
export function ChoiceGroup<T extends string>({ legend, options, value, onChange, columns = 1, disabled }: ChoiceGroupProps<T>) {
  const name = useId();
  const [shown, pick] = useOptimisticValue(value);
  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className={`grid gap-2 ${COLUMNS[columns]}`}>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-control border border-control bg-surface px-3 py-2.5 transition-colors has-checked:border-accent has-checked:bg-accent-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus`}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={shown === o.value}
              onChange={() => pick(o.value, () => onChange(o.value))}
              className="mt-0.5 size-5 shrink-0 accent-[var(--accent)] focus-visible:outline-none"
            />
            <span className="min-w-0">
              <span className="block font-medium">{o.label}</span>
              {o.description ? <span className="block text-sm text-muted">{o.description}</span> : null}
            </span>
            {o.preview ? (
              <span aria-hidden="true" className="ml-auto shrink-0 self-center">
                {o.preview}
              </span>
            ) : null}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
