'use client';

import { useId, useRef, type KeyboardEvent } from 'react';
import { MISS_TAG_LABELS } from '@/learning/mistakes';
import type { MissTag } from '@/storage';

const TAGS = Object.keys(MISS_TAG_LABELS) as MissTag[];

/**
 * The optional "What went wrong?" choice after a miss: a radio group of one reason. One tap picks,
 * a tap on another changes it. Arrow keys move between the chips and Space or Enter picks one.
 * Nothing here blocks Next.
 */
export function MissTagChips({ value, onChoose }: { value: MissTag | undefined; onChoose: (tag: MissTag) => void }) {
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent, i: number) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (step === 0) return;
    e.preventDefault();
    refs.current[(i + step + TAGS.length) % TAGS.length]?.focus();
  }

  return (
    <div className="flex flex-col gap-2">
      <p id={id} className="font-semibold">
        What went wrong? <span className="font-normal text-muted">(optional)</span>
      </p>
      <div role="radiogroup" aria-labelledby={id} className="flex flex-wrap gap-2">
        {TAGS.map((tag, i) => (
          <button
            key={tag}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={value === tag}
            tabIndex={value === tag || (value === undefined && i === 0) ? 0 : -1}
            onClick={() => onChoose(tag)}
            onKeyDown={(e) => onKeyDown(e, i)}
            className="fl-chip"
          >
            {MISS_TAG_LABELS[tag]}
          </button>
        ))}
      </div>
    </div>
  );
}
