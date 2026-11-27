'use client';

import { useState } from 'react';
import type { CardProgress } from '@/learning/progress';
import { XP } from '@/learning/xp';
import type { Review, RunCard } from '@/play/cards';
import { eventsForReview } from '@/play/completion';
import type { Learner, Store } from '@/storage';
import { CardsRunner } from '@/ui/cards/CardsRunner';
import { useToast } from '@/ui/components/Toast';
import { SaveAlert } from '@/ui/play/SaveAlert';
import { useEventSaver } from '@/ui/play/useEventSaver';
import { useTheme } from '@/ui/theme/useTheme';

/**
 * The mission's first step: goes through `items` as the cards review does and saves each grade the
 * same way. `prior` is each card's schedule before the step.
 */
export function MissionCards({
  learner,
  store,
  items,
  prior,
}: {
  learner: Learner;
  store: Store;
  items: RunCard[];
  prior: Record<string, CardProgress | undefined>;
}) {
  const toast = useToast();
  const { reducedMotion } = useTheme();
  const saver = useEventSaver({
    store,
    learner,
    onError: (retry) => toast.show('Your progress could not be saved on this device.', 'error', { label: 'Retry', onClick: retry }),
  });
  const [reviews, setReviews] = useState(0);

  function onReview(review: Review) {
    setReviews((n) => n + 1);
    saver.save(eventsForReview(learner, review));
  }

  const finished = (
    <p role="status" className="font-semibold">
      You revised {reviews} {reviews === 1 ? 'card' : 'cards'}. +{reviews * XP.card + saver.bonusXp} XP
    </p>
  );
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <SaveAlert status={saver.status} onRetry={saver.retry} message="Some of your cards are not saved yet. They are kept here until saving works." />
      <CardsRunner items={items} prior={prior} reducedMotion={reducedMotion} onReview={onReview} onFinish={() => {}} finished={finished} />
    </div>
  );
}
