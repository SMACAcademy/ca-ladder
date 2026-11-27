'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { TopicPack } from '@/content/types';
import type { CardProgress } from '@/learning/progress';
import { XP } from '@/learning/xp';
import type { Review } from '@/play/cards';
import { eventsForReadingLevel, eventsForReview } from '@/play/completion';
import type { Learner, Store } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { useToast } from '@/ui/components/Toast';
import type { OutlineTopic } from '@/ui/outline';
import { nextOpenLevel } from '@/ui/play/nextLevel';
import { RunComplete } from '@/ui/play/RunComplete';
import { SaveAlert } from '@/ui/play/SaveAlert';
import { useEventSaver } from '@/ui/play/useEventSaver';
import { routes } from '@/ui/routes';
import { useProgress, useSettings } from '@/ui/store/StoreProvider';
import { useTheme } from '@/ui/theme/useTheme';
import { CardsRunner } from './CardsRunner';

/**
 * The cards level of a topic: every card of the topic in pack order. Each grade is saved as a
 * review; once every card has been graded the level result is written (see eventsForReadingLevel).
 */
export function CardsLevel({
  pack,
  topic,
  levelId,
  levelTitle,
  learner,
  store,
  sessionId,
  alreadyPassed,
  cardsBefore,
  onAgain,
}: {
  pack: TopicPack;
  topic: OutlineTopic;
  levelId: string;
  levelTitle: string;
  learner: Learner;
  store: Store;
  /** Fixed when the level opens. */
  sessionId: string;
  alreadyPassed: boolean;
  /** The schedule of each card before this run. */
  cardsBefore: Record<string, CardProgress | undefined>;
  onAgain: () => void;
}) {
  const toast = useToast();
  const progress = useProgress();
  const { unlockAll } = useSettings();
  const { reducedMotion } = useTheme();
  const saver = useEventSaver({
    store,
    learner,
    onError: (retry) => toast.show('Your progress could not be saved on this device.', 'error', { label: 'Retry', onClick: retry }),
  });
  const [reviews, setReviews] = useState(0);
  const items = useMemo(() => pack.cards.map((card) => ({ card, topicId: topic.id })), [pack.cards, topic.id]);

  function onReview(review: Review) {
    setReviews((n) => n + 1);
    saver.save(eventsForReview(learner, review));
  }

  function onFinish() {
    saver.save(eventsForReadingLevel({ learner, levelId, sessionId, alreadyPassed, at: Date.now() }));
  }

  const next = progress ? nextOpenLevel(topic.levels, levelId, progress, true, unlockAll) : null;
  const done = (
    <RunComplete
      title="Cards complete"
      star
      summary={`You went through all ${items.length} cards.`}
      xpEarned={reviews * XP.card + (alreadyPassed ? 0 : XP.levelPass) + saver.bonusXp}
      saveStatus={saver.status}
      onRetrySave={saver.retry}
    >
      {next && saver.status === 'saved' ? (
        <ButtonLink href={routes.play(next)} block>
          Next level
        </ButtonLink>
      ) : null}
      <Button variant={next ? 'secondary' : 'primary'} block onClick={onAgain} disabled={saver.status !== 'saved'}>
        Go over them again
      </Button>
      <ButtonLink href={routes.topic(topic.id)} variant="ghost" block>
        Back to topic
      </ButtonLink>
    </RunComplete>
  );

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-2">
        <Link
          href={routes.topic(topic.id)}
          className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
        >
          Back to {topic.title}
        </Link>
        <h1 className="text-xl font-bold leading-snug">{levelTitle}</h1>
        <SaveAlert status={saver.status} onRetry={saver.retry} message="Some of your cards are not saved yet. They are kept here until saving works." />
      </header>
      <CardsRunner items={items} prior={cardsBefore} reducedMotion={reducedMotion} onReview={onReview} onFinish={onFinish} finished={done} />
    </div>
  );
}
