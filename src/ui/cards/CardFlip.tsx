'use client';

import { useId, type Ref } from 'react';
import type { Card } from '@/content/types';
import { InlineText, LinesText } from '@/ui/question/RichTextView';

/**
 * One flashcard. The front is a button that turns the card over (tap, click, Enter or Space); the
 * back opens below it in a polite live region, so a screen reader hears it as it appears. With
 * reduced motion the back simply appears.
 */
export function CardFlip({
  card,
  flipped,
  onFlip,
  reducedMotion,
  frontRef,
}: {
  card: Card;
  flipped: boolean;
  onFlip: () => void;
  reducedMotion: boolean;
  frontRef?: Ref<HTMLButtonElement>;
}) {
  const backId = useId();
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <button
        ref={frontRef}
        type="button"
        aria-expanded={flipped}
        aria-controls={backId}
        onClick={onFlip}
        className="flex min-h-40 w-full min-w-0 flex-col justify-between gap-4 rounded-2xl border-2 border-control bg-surface p-5 text-left"
      >
        <span className="text-sm font-medium text-muted">Front</span>
        <span className="text-xl font-semibold leading-snug">
          <InlineText text={card.front} />
        </span>
        <span className="text-sm font-medium text-accent">{flipped ? 'Tap to hide the answer' : 'Tap to show the answer'}</span>
      </button>

      <div id={backId} aria-live="polite">
        {flipped ? (
          <div
            data-testid="card-back"
            className={`flex min-w-0 flex-col gap-3 rounded-2xl border-2 border-accent bg-accent-soft p-5 ${reducedMotion ? '' : 'fl-flip'}`}
          >
            <p className="text-sm font-medium text-muted">Answer</p>
            <LinesText text={card.back} />
            <div>
              <p className="text-sm font-semibold">Example</p>
              <LinesText text={card.example} className="tabular-nums" />
            </div>
            <p>
              <span className="font-semibold">Usual mistake: </span>
              <InlineText text={card.usualMistake} />
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
