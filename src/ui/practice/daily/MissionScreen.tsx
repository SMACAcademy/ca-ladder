'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { CONFIG } from '@/learning/config';
import type { CardProgress, Progress } from '@/learning/progress';
import { reviewQueue } from '@/play/cards';
import type { Learner, Store } from '@/storage';
import { loadReviewCards, startedTopicIds, type ReviewCardsLoad } from '@/ui/cards/startedCards';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { courseTitle, paperLine, topicById } from '@/ui/outline';
import { notOnDeviceMessage } from '@/ui/pwa/offlinePacks';
import { useOnline } from '@/ui/pwa/OnlineBadge';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { MissionCards } from './MissionCards';
import { useDailyState } from './useDailyState';

type Load = { status: 'loading' } | ReviewCardsLoad;

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** A step of the mission: a number, a heading and what to do. */
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <li className="fl-card fl-card-hued fl-hue-correct flex min-w-0 flex-col gap-3 p-4 pt-5">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-[var(--hue)] bg-[var(--hue-soft)] font-bold text-fg">
          {n}
        </span>
        <h2 className="min-w-0 text-lg font-semibold break-words">{title}</h2>
      </div>
      {children}
    </li>
  );
}

/** The two steps, once the started topics' cards have loaded. The cards are fixed when the steps open. */
function Steps({ learner, store, progress, topics }: { learner: Learner; store: Store; progress: Progress; topics: Extract<Load, { status: 'ready' }>['topics'] }) {
  const [items] = useState(() => reviewQueue(topics, progress, Date.now()).slice(0, CONFIG.daily.mission.cards));
  const [prior] = useState((): Record<string, CardProgress | undefined> => ({ ...progress.cards }));
  const { questions, hard } = CONFIG.daily.mission;
  return (
    <ol className="flex flex-col gap-3">
      <Step n={1} title={items.length > 0 ? `Revise ${plural(items.length, 'card', 'cards')}` : 'Revise cards'}>
        {items.length > 0 ? (
          <MissionCards learner={learner} store={store} items={items} prior={prior} />
        ) : (
          <p className="text-muted">No cards are due today, so this step is done.</p>
        )}
      </Step>
      <Step n={2} title={plural(questions + hard, 'question', 'questions')}>
        <p className="text-muted">Questions on the ideas that need you most, then {hard} of the hardest.</p>
        <ButtonLink href={routes.practicePlay('mission', learner.courseId)} block>
          Start the questions
        </ButtonLink>
      </Step>
    </ol>
  );
}

function Mission({ learner, store, progress }: { learner: Learner; store: Store; progress: Progress }) {
  const courseId = learner.courseId;
  const started = startedTopicIds(courseId, progress);
  // Joined into a string so the cards load again only when the set of started topics changes.
  const startedKey = started.join(' ');
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const online = useOnline();
  const daily = useDailyState(store, learner, progress);

  useEffect(() => {
    if (!startedKey) return;
    let live = true;
    loadReviewCards(startedKey.split(' ')).then(
      (result) => live && setLoad(result),
      (error: unknown) => {
        console.error('Could not load the cards.', error);
        if (live) setLoad({ status: 'error', topicNotLoaded: false });
      },
    );
    return () => {
      live = false;
    };
  }, [startedKey, attempt]);

  const retry = useCallback(() => {
    setLoad({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);

  if (started.length === 0) {
    return (
      <EmptyState title="Start a topic first" action={<ButtonLink href={routes.course(courseId)}>Go to {courseTitle(courseId)}</ButtonLink>}>
        <p>Your daily mission draws on the topics you have started.</p>
      </EmptyState>
    );
  }
  const { questions, hard } = CONFIG.daily.mission;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <p className="text-muted">
        {daily?.mission === 'done'
          ? 'Done today. You can go through it again, but the bonus is paid once a day.'
          : `Revise some cards, then answer ${questions + hard} questions. Finish the questions with at least half the marks to earn ${CONFIG.daily.bonus.mission} bonus XP.`}
      </p>
      {load.status === 'loading' ? (
        <LoadingState label="Getting your mission ready…" />
      ) : load.status === 'error' ? (
        <EmptyState title="Your mission could not be opened" action={<Button onClick={retry}>Try again</Button>}>
          <p>
            {load.topicNotLoaded && !online
              ? notOnDeviceMessage(load.topicId === undefined ? undefined : topicById(load.topicId)?.title)
              : 'Nothing was lost. Check your connection if this is the first time you open it.'}
          </p>
        </EmptyState>
      ) : (
        <Steps key={startedKey} learner={learner} store={store} progress={progress} topics={load.topics} />
      )}
    </div>
  );
}

/** The daily mission: revise a few cards, then answer the day's questions for a bonus. */
export function MissionScreen() {
  const active = useRequiredLearner();
  const store = useStore();
  usePageTitle('Daily mission', active ? paperLine(active.learner.courseId) : undefined);
  return (
    // Cards and questions one at a time, so it keeps a reading width from 1024 px.
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Practice', href: routes.practice }, { label: 'Daily mission' }]} />
      <header>
        <h1 className="text-2xl font-bold">Daily mission</h1>
        <ButtonLink href={routes.practice} variant="ghost" className="-ml-4 lg:hidden">
          Back to practice
        </ButtonLink>
      </header>
      {active ? (
        <Mission key={active.learner.courseId} learner={active.learner} store={store} progress={active.progress} />
      ) : (
        <LoadingState label="Getting things ready…" />
      )}
    </div>
  );
}
