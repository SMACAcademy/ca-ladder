'use client';

import { useEffect, useRef } from 'react';
import type { QuestionLabel } from './paperLabels';
import { inFilter, paletteName, PALETTE_LABELS, PALETTE_ORDER, type PaletteFilter, type PaletteState } from './paletteState';

const FILTERS: { value: PaletteFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'marked', label: 'Marked' },
  { value: 'unanswered', label: 'Unanswered' },
];

/** Each state's look; the shape (dashed, filled, a flag) tells them apart as well as the colour. */
const LOOK: Record<PaletteState, string> = {
  'not-visited': 'border-dashed border-control bg-surface text-fg',
  seen: 'border-control bg-surface-2 text-fg',
  answered: 'border-accent bg-accent text-accent-fg',
  marked: 'border-review bg-review-soft text-fg',
  'answered-marked': 'border-review bg-accent text-accent-fg',
};

/** A small flag in the corner of a question marked for review. */
function Flag({ state }: { state: PaletteState }) {
  if (state !== 'marked' && state !== 'answered-marked') return null;
  return (
    <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" className="absolute -top-1.5 -right-1.5 rounded-full bg-surface text-review" fill="currentColor">
      <path d="M5 21V4h11l-1.5 4L16 12H7v9z" />
    </svg>
  );
}

/**
 * Every question of the paper as a button with its number and its state (in its full name, its look,
 * and the key below), with filters for the marked and unanswered ones. Choosing one opens it.
 */
export function QuestionPalette({
  states,
  labels,
  current,
  onChoose,
  filter,
  onFilter,
  focusRequest = 0,
}: {
  /** Each question's state, in paper order. */
  states: readonly PaletteState[];
  /** Each question's name, in paper order; the questions are listed under their sections when there are several. */
  labels: readonly QuestionLabel[];
  /** The index of the question on screen. */
  current: number;
  onChoose: (index: number) => void;
  /** Which questions are shown; kept by the paper, so the P key can clear a filter that hides the question on screen. */
  filter: PaletteFilter;
  onFilter: (filter: PaletteFilter) => void;
  /** Each change moves focus to the button of the question on screen (the P key). */
  focusRequest?: number;
}) {
  const currentRef = useRef<HTMLButtonElement>(null);
  const firstRequest = useRef(focusRequest);

  useEffect(() => {
    if (focusRequest === firstRequest.current) return;
    firstRequest.current = focusRequest;
    currentRef.current?.focus();
  }, [focusRequest]);
  const shown = states.flatMap((state, index) => {
    const label = labels[index];
    return label && inFilter(state, filter) ? [{ state, index, label }] : [];
  });
  const sections = [...new Set(shown.map((q) => q.label.section))];

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            aria-pressed={filter === f.value}
            onClick={() => onFilter(f.value)}
            className={`inline-flex min-h-11 items-center rounded-control border px-3 text-sm font-medium ${
              filter === f.value ? 'border-accent bg-accent-soft text-fg' : 'border-control bg-surface text-fg hover:bg-surface-2'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      {shown.length > 0 ? (
        sections.map((section) => (
          <div key={section} className="flex flex-col gap-2">
            {section ? <p className="text-sm font-semibold text-muted">{section}</p> : null}
            <ul aria-label={section || undefined} className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
              {shown
                .filter((q) => q.label.section === section)
                .map(({ state, index, label }) => (
                  <li key={index}>
                    <button
                      type="button"
                      ref={index === current ? currentRef : undefined}
                      aria-label={paletteName(label.name, state)}
                      aria-current={index === current ? 'step' : undefined}
                      onClick={() => onChoose(index)}
                      className={`relative inline-flex min-h-11 w-full items-center justify-center rounded-control border-2 text-sm font-semibold tabular-nums ${LOOK[state]} ${
                        index === current ? 'outline-2 outline-offset-2 outline-fg' : ''
                      }`}
                    >
                      {label.short}
                      <Flag state={state} />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))
      ) : (
        <p className="text-sm text-muted">{filter === 'marked' ? 'No question is marked for review.' : 'Every question is answered.'}</p>
      )}
      <ul aria-label="Key" className="flex flex-col gap-1 text-sm">
        {PALETTE_ORDER.map((state) => (
          <li key={state} className="flex items-center gap-2">
            <span aria-hidden="true" className={`relative inline-block size-5 shrink-0 rounded border-2 ${LOOK[state]}`}>
              <Flag state={state} />
            </span>
            <span className="min-w-0 flex-1">{PALETTE_LABELS[state]}</span>
            <span className="tabular-nums text-muted">{states.filter((s) => s === state).length}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
