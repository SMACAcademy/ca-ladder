'use client';

import { useId } from 'react';
import type { LongQuestion } from '@/content/types';
import { Button } from '@/ui/components/Button';
import type { DraftOf } from './draft';
import { marksText } from './marks';
import { LinesText } from './RichTextView';

/**
 * A long answer, self-marked: the learner writes the answer on paper, then opens the model answer
 * and ticks each step they wrote. Submit records the ticked marks.
 */
export function LongInput({
  question,
  draft,
  onChange,
}: {
  question: LongQuestion;
  draft: DraftOf<'long'>;
  onChange: (d: DraftOf<'long'>) => void;
}) {
  const id = useId();
  const total = question.steps.reduce((sum, s) => sum + s.marks, 0);
  const ticked = draft.ticked.reduce((sum, i) => sum + (question.steps[i]?.marks ?? 0), 0);

  if (!draft.revealed) {
    return (
      <div className="flex flex-col gap-3">
        <p className="text-muted">Write your answer on paper first. Then open the model answer and tick each step you wrote.</p>
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            onChange({ ...draft, revealed: true });
            requestAnimationFrame(() => document.getElementById(`${id}-model`)?.focus());
          }}
        >
          Show model answer
        </Button>
      </div>
    );
  }

  const toggle = (i: number, on: boolean) =>
    onChange({ ...draft, ticked: on ? [...draft.ticked.filter((t) => t !== i), i] : draft.ticked.filter((t) => t !== i) });

  return (
    <fieldset className="flex min-w-0 flex-col gap-3">
      <legend id={`${id}-model`} tabIndex={-1} className="mb-1 font-semibold focus:outline-none">
        Model answer: tick each step you wrote
      </legend>
      <ol className="flex flex-col gap-2">
        {question.steps.map((step, i) => {
          const checked = draft.ticked.includes(i);
          return (
            <li key={i}>
              <label
                className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 px-3 py-2.5 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus ${
                  checked ? 'border-accent bg-accent-soft' : 'border-control bg-surface'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => toggle(i, e.target.checked)}
                  className="mt-0.5 size-6 shrink-0 accent-[var(--accent)] focus-visible:outline-none"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <LinesText text={step.text} />
                  <span className="text-sm text-muted">
                    I wrote this · {marksText(step.marks)}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ol>
      <p role="status" className="font-semibold">
        Ticked {Math.round(ticked * 100) / 100} of {marksText(total)}
      </p>
    </fieldset>
  );
}
