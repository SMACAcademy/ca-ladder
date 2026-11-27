'use client';

import { useId, type ReactNode } from 'react';
import { useOptimisticValue, type SaveResult } from './useOptimisticValue';

export interface ToggleProps {
  label: string;
  description?: ReactNode;
  checked: boolean;
  /** May return a save promise; the switch moves at once and moves back if it resolves to false. */
  onChange: (checked: boolean) => SaveResult;
  disabled?: boolean;
}

/** An on/off switch; the whole row is the tap target. */
export function Toggle({ label, description, checked, onChange, disabled }: ToggleProps) {
  const id = useId();
  const [shown, pick] = useOptimisticValue(checked);
  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center justify-between gap-4 py-2 has-disabled:cursor-not-allowed has-disabled:opacity-50"
    >
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {description ? (
          <span id={`${id}-desc`} className="block text-sm text-muted">
            {description}
          </span>
        ) : null}
      </span>
      <input
        id={id}
        type="checkbox"
        role="switch"
        checked={shown}
        disabled={disabled}
        aria-describedby={description ? `${id}-desc` : undefined}
        onChange={(e) => {
          const next = e.target.checked;
          pick(next, () => onChange(next));
        }}
        className="relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full border-2 border-control bg-surface-2 transition-colors before:absolute before:top-0.5 before:left-0.5 before:size-5 before:rounded-full before:bg-muted before:shadow-sm before:transition-transform before:duration-200 before:ease-[cubic-bezier(0.34,1.56,0.64,1)] before:content-[''] checked:border-accent checked:bg-accent checked:before:translate-x-5 checked:before:bg-accent-fg"
      />
    </label>
  );
}
