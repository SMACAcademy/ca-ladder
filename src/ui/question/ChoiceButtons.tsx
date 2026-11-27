'use client';

import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface ChoiceOption<V> {
  value: V;
  /** Short key shown on the button, e.g. "A". */
  badge: string;
  label: ReactNode;
  /** Test mode only: marks the right answer. */
  correct?: boolean;
}

interface ChoiceButtonsProps<V> {
  /** Accessible name of the group. */
  label: string;
  options: ChoiceOption<V>[];
  value: V | null;
  onChange: (value: V) => void;
  /** Keys that pick each option in order (lower case), besides the arrow keys. */
  keys?: string[][];
  layout?: 'stack' | 'row';
  /**
   * What the arrow keys do: `all` (the default) moves and selects with all four; `focus` moves focus
   * with up and down only, without selecting (an option is chosen by click, Space, Enter or its key),
   * and leaves left and right to the screen.
   */
  arrows?: 'all' | 'focus';
}

/**
 * Large tappable answer buttons with radio semantics. Tapping only selects (Submit is separate, so a
 * slip of the finger costs nothing). Arrow keys move and select; the given keys pick an option.
 */
export function ChoiceButtons<V>({ label, options, value, onChange, keys = [], layout = 'stack', arrows = 'all' }: ChoiceButtonsProps<V>) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = options.findIndex((o) => o.value === value);

  function pick(i: number) {
    const option = options[i];
    if (!option) return;
    onChange(option.value);
    refs.current[i]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const current = Math.max(0, refs.current.findIndex((el) => el === document.activeElement));
    const key = e.key.toLowerCase();
    if (arrows === 'focus') {
      if (key === 'arrowleft' || key === 'arrowright') return;
      if (key === 'arrowdown' || key === 'arrowup') {
        const step = key === 'arrowdown' ? 1 : -1;
        refs.current[(current + step + options.length) % options.length]?.focus();
        e.preventDefault();
        return;
      }
    }
    if (key === 'arrowdown' || key === 'arrowright') pick((current + 1) % options.length);
    else if (key === 'arrowup' || key === 'arrowleft') pick((current - 1 + options.length) % options.length);
    else {
      const i = keys.findIndex((group) => group.includes(key));
      if (i < 0) return;
      pick(i);
    }
    e.preventDefault();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={layout === 'row' ? 'grid grid-cols-2 gap-2' : 'flex flex-col gap-2'}
    >
      {options.map((o, i) => {
        const checked = i === selected;
        return (
          <button
            key={String(o.value)}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            // One tab stop for the group: the selected option, else the first.
            tabIndex={checked || (selected < 0 && i === 0) ? 0 : -1}
            onClick={() => pick(i)}
            data-testid={o.correct ? 'correct' : undefined}
            className={`flex min-h-12 w-full items-start gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-colors ${
              checked ? 'border-accent bg-accent-soft' : 'border-control bg-surface'
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold ${
                checked ? 'border-accent bg-accent text-accent-fg' : 'border-control'
              }`}
            >
              {o.badge}
            </span>
            <span className="min-w-0 flex-1 self-center">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
