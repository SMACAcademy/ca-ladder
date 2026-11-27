'use client';

import { useEffect, useState } from 'react';
import type { LevelKind } from '@/content/types';
import type { Learner } from '@/storage';
import { CardsLevel } from '@/ui/cards/CardsLevel';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { LessonView } from '@/ui/lesson/LessonView';
import type { OutlineTopic } from '@/ui/outline';
import { NOT_ON_DEVICE_MESSAGE } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';
import { routes } from '@/ui/routes';
import { LoadingState } from '@/ui/store/StoreGate';
import { useStore } from '@/ui/store/StoreProvider';
import { startReadingRun, type ReadingStart } from './startLevel';
import { useLoadedTopic } from './useLoadedTopic';

/** Opens a lesson or cards level: loads the topic, fixes this run's id, and hands over to the screen. */
export function ReadingRun({
  topic,
  level,
  learner,
  onAgain,
}: {
  topic: OutlineTopic;
  level: { id: string; kind: Extract<LevelKind, 'lesson' | 'cards'>; title: string };
  learner: Learner;
  onAgain: () => void;
}) {
  const store = useStore();
  const { load, retry: retryLoad } = useLoadedTopic(topic.id);
  const online = useOnline();
  // Decided once, when the screen opens, from the stored log (the snapshot can lag behind a run
  // that has just finished): passing the level during this run must not change them.
  const [run, setRun] = useState<ReadingStart | null>(null);
  const [runFailed, setRunFailed] = useState(false);
  const [runAttempt, setRunAttempt] = useState(0);
  const learnerId = learner.id;
  const courseId = learner.courseId;

  useEffect(() => {
    let live = true;
    startReadingRun(store, { id: learnerId, courseId }, level.id).then(
      (started) => live && setRun((current) => current ?? started),
      (error: unknown) => {
        console.error('Could not read progress for this level.', error);
        if (live) setRunFailed(true);
      },
    );
    return () => {
      live = false;
    };
    // Only the learner's id and course matter, so a refreshed learner object does not restart the run.
  }, [store, learnerId, courseId, level.id, runAttempt]);

  const retry = () => {
    if (load.status === 'error') retryLoad();
    if (runFailed) {
      setRunFailed(false);
      setRunAttempt((n) => n + 1);
    }
  };

  if (load.status === 'error' || runFailed) {
    return (
      <EmptyState
        title="This level could not be opened"
        action={
          <div className="flex flex-col items-center gap-2">
            <Button onClick={retry}>Try again</Button>
            <ButtonLink href={routes.topic(topic.id)} variant="ghost">
              Back to {topic.title}
            </ButtonLink>
          </div>
        }
      >
        <p>
          {load.status === 'error' && !online
            ? NOT_ON_DEVICE_MESSAGE
            : 'Nothing was lost. Check your connection if this is the first time you open this topic.'}
        </p>
      </EmptyState>
    );
  }

  if (load.status === 'loading' || run === null) return <LoadingState label="Getting things ready…" />;

  const { pack } = load.loaded;
  return level.kind === 'lesson' ? (
    <LessonView
      pack={pack}
      topic={topic}
      levelId={level.id}
      levelTitle={level.title}
      learner={learner}
      store={store}
      sessionId={run.sessionId}
      alreadyPassed={run.alreadyPassed}
      onAgain={onAgain}
    />
  ) : (
    <CardsLevel
      pack={pack}
      topic={topic}
      levelId={level.id}
      levelTitle={level.title}
      learner={learner}
      store={store}
      sessionId={run.sessionId}
      alreadyPassed={run.alreadyPassed}
      cardsBefore={run.cardsBefore}
      onAgain={onAgain}
    />
  );
}
