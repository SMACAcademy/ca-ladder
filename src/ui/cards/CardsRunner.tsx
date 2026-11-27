'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CardProgress } from '@/learning/progress';
import { currentCard, flip, grade, isFinished, runPosition, startRun, type Review, type RunCard } from '@/play/cards';
import type { CardGrade } from '@/learning/srs';
import { Button } from '@/ui/components/Button';
import { CardFlip } from './CardFlip';

const GRADES: { grade: CardGrade; label: string; variant: 'secondary' | 'primary' }[] = [
  { grade: 'again', label: 'Again', variant: 'secondary' },
  { grade: 'good', label: 'Good', variant: 'primary' },
  { grade: 'easy', label: 'Easy', variant: 'secondary' },
];

/**
 * Goes through a set of cards one at a time: flip, then grade Again, Good or Easy. Each grade is
 * reported to `onReview`; a card graded Again comes back at the end. When every card has been
 * graded `onFinish` is called and `finished` is shown in place of the cards.
 */
export function CardsRunner({
  items,
  prior,
  reducedMotion,
  onReview,
  onFinish,
  finished,
}: {
  items: RunCard[];
  /** Each card's schedule before this run. */
  prior: Record<string, CardProgress | undefined>;
  reducedMotion: boolean;
  onReview: (review: Review) => void;
  onFinish: () => void;
  finished: ReactNode;
}) {
  const [run, setRun] = useState(() => startRun(items, prior));
  /** Counts grades, so focus returns to the front of the next card even when it is the same card. */
  const [turn, setTurn] = useState(0);
  const front = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (turn > 0) front.current?.focus();
  }, [turn]);

  const onGrade = useCallback(
    (how: CardGrade) => {
      const { state, review } = grade(run, how, Date.now());
      if (!review) return;
      setRun(state);
      setTurn((n) => n + 1);
      onReview(review);
      if (isFinished(state)) onFinish();
    },
    [run, onReview, onFinish],
  );

  const item = currentCard(run);
  if (isFinished(run) || !item) return <>{finished}</>;

  const { position, total, again, left } = runPosition(run);

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex items-center gap-3">
        <div
          role="progressbar"
          aria-label="Cards graded"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={run.graded.length}
          className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2"
        >
          <div className="h-full rounded-full bg-accent" style={{ width: `${total ? (run.graded.length / total) * 100 : 0}%` }} />
        </div>
        <span className="text-sm text-muted">
          Card {position} of {total}
        </span>
      </div>
      {again ? <p className="text-sm text-muted">Going over the cards you marked Again. {left} left.</p> : null}

      <CardFlip
        key={`${item.card.id}:${turn}`}
        card={item.card}
        flipped={run.flipped}
        onFlip={() => setRun((s) => flip(s))}
        reducedMotion={reducedMotion}
        frontRef={front}
      />

      {run.flipped ? (
        <div className="flex flex-col gap-2">
          <p className="font-medium">How well did you know it?</p>
          <div role="group" aria-label="Grade this card" className="grid grid-cols-3 gap-2">
            {GRADES.map((g) => (
              <Button key={g.grade} variant={g.variant} onClick={() => onGrade(g.grade)}>
                {g.label}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted">Again puts the card back at the end of this run.</p>
        </div>
      ) : null}
    </div>
  );
}
