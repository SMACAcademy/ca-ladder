'use client';

import { useCallback, useEffect, useState } from 'react';
import type { CardProgress } from '@/learning/progress';
import { XP } from '@/learning/xp';
import { reviewQueue, type Review } from '@/play/cards';
import { eventsForReview } from '@/play/completion';
import type { Learner, Store } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { useToast } from '@/ui/components/Toast';
import { courseTitle, paperLine } from '@/ui/outline';
import { RunComplete } from '@/ui/play/RunComplete';
import { SaveAlert } from '@/ui/play/SaveAlert';
import { useEventSaver } from '@/ui/play/useEventSaver';
import { NOT_ON_DEVICE_MESSAGE } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';
import { routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { useTheme } from '@/ui/theme/useTheme';
import { CardsRunner } from './CardsRunner';
import { loadReviewCards, startedTopicIds, type ReviewCardsLoad, type TopicCards } from './startedCards';

type Load = { status: 'loading' } | ReviewCardsLoad;

/** One review session: the queue is fixed when it opens, so grading cards does not reshuffle it. */
function ReviewSession({
  learner,
  store,
  topics,
  cardsBefore,
  progress,
}: {
  learner: Learner;
  store: Store;
  topics: TopicCards[];
  cardsBefore: Record<string, CardProgress | undefined>;
  progress: Parameters<typeof reviewQueue>[1];
}) {
  const toast = useToast();
  const { reducedMotion } = useTheme();
  const saver = useEventSaver({
    store,
    learner,
    onError: (retry) => toast.show('Your progress could not be saved on this device.', 'error', { label: 'Retry', onClick: retry }),
  });
  const [items] = useState(() => reviewQueue(topics, progress, Date.now()));
  const [prior] = useState(() => ({ ...cardsBefore }));
  const [reviews, setReviews] = useState(0);
  const course = courseTitle(learner.courseId);

  if (items.length === 0) {
    return (
      <EmptyState title="Nothing due — come back tomorrow" action={<ButtonLink href={routes.course(learner.courseId)}>Go to {course}</ButtonLink>}>
        <p>Cards you have met come back here when they are due.</p>
      </EmptyState>
    );
  }

  function onReview(review: Review) {
    setReviews((n) => n + 1);
    saver.save(eventsForReview(learner, review));
  }

  const done = (
    <RunComplete
      title="All caught up"
      summary={`You reviewed ${reviews} ${reviews === 1 ? 'card' : 'cards'}.`}
      xpEarned={reviews * XP.card + saver.bonusXp}
      saveStatus={saver.status}
      onRetrySave={saver.retry}
    >
      <ButtonLink href={routes.course(learner.courseId)} block>
        Go to {course}
      </ButtonLink>
      <ButtonLink href={routes.home} variant="ghost" block>
        Back to home
      </ButtonLink>
    </RunComplete>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SaveAlert status={saver.status} onRetry={saver.retry} message="Some of your cards are not saved yet. They are kept here until saving works." />
      <p className="text-muted">
        {items.length} {items.length === 1 ? 'card' : 'cards'} to go through today.
      </p>
      <CardsRunner items={items} prior={prior} reducedMotion={reducedMotion} onReview={onReview} onFinish={() => {}} finished={done} />
    </div>
  );
}

/** The cards review page: due cards across the topics started in the learner's course, with an empty state. */
export function CardsReview() {
  const active = useRequiredLearner();
  const store = useStore();
  const courseId = active?.learner.courseId;
  // Joined into a string so the effect reruns only when the set of started topics changes.
  const started = courseId && active ? startedTopicIds(courseId, active.progress).join(' ') : null;
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const online = useOnline();
  usePageTitle('Cards', courseId ? paperLine(courseId) : undefined);

  useEffect(() => {
    if (started === null) return;
    let live = true;
    loadReviewCards(started ? started.split(' ') : []).then(
      (result) => live && setLoad(result),
      (error: unknown) => {
        console.error('Could not load the cards.', error);
        if (live) setLoad({ status: 'error', topicNotLoaded: false });
      },
    );
    return () => {
      live = false;
    };
  }, [started, attempt]);

  const retry = useCallback(() => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  return (
    // One card at a time, so it keeps a reading width from 1024 px.
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <h1 className="text-2xl font-bold">Cards</h1>
      {!active || load.status === 'loading' ? (
        <LoadingState label="Getting your cards ready…" />
      ) : load.status === 'error' ? (
        <EmptyState title="Your cards could not be opened" action={<Button onClick={retry}>Try again</Button>}>
          <p>
            {load.topicNotLoaded && !online
              ? NOT_ON_DEVICE_MESSAGE
              : 'Nothing was lost. Check your connection if this is the first time you open them.'}
          </p>
        </EmptyState>
      ) : (
        <ReviewSession
          key={active.learner.courseId}
          learner={active.learner}
          store={store}
          topics={load.topics}
          cardsBefore={active.progress.cards}
          progress={active.progress}
        />
      )}
    </div>
  );
}
