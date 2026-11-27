'use client';

import Link from 'next/link';
import { useId, useState } from 'react';
import { CONFIG } from '@/learning/config';
import { matchesFilter, mistakeTopicIds, type MistakeFilter } from '@/learning/mistakes';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { paperLine, topicById } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { MistakeItem } from './MistakeItem';
import { byTopicNewestFirst, mistakeViews, type MistakeView } from './mistakeViews';
import { useMistakeTopics } from './useMistakeTopics';

/** "2 questions have changed since and are left out of the review." */
function leftOut(n: number, why: [one: string, many: string]): string {
  return n === 1 ? `1 question ${why[0]} and is left out of the review.` : `${n} questions ${why[1]} and are left out of the review.`;
}

function TopicGroup({ topicId, views }: { topicId: string; views: MistakeView[] }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <h2 id={id} className="text-lg font-semibold">
        {topicById(topicId)?.title ?? 'Other questions'}
      </h2>
      <ul className="flex flex-col gap-3">
        {views.map((view) => (
          <MistakeItem key={view.mistake.questionId} view={view} />
        ))}
      </ul>
    </section>
  );
}

const FILTERS: { value: MistakeFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'concept', label: 'Did not know' },
  { value: 'slips', label: 'Slips' },
  { value: 'rule', label: 'Rule' },
];

function Mistakes({ learner, progress }: { learner: Learner; progress: Progress }) {
  const open = progress.openMistakes;
  const [filter, setFilter] = useState<MistakeFilter>('all');
  const { load, retry } = useMistakeTopics(mistakeTopicIds(open));
  usePageTitle('Mistakes', paperLine(learner.courseId));

  const header = (
    <>
      <Breadcrumbs items={[{ label: 'Practice', href: routes.practice }, { label: 'Mistakes' }]} />
      <Link
        href={routes.practice}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium text-accent underline underline-offset-4 lg:hidden"
      >
        Back to practice
      </Link>
      <header>
        <h1 className="text-2xl font-bold">Mistakes</h1>
        <p className="mt-1 text-muted">A mistake clears when you answer it right in a later session, not straight after.</p>
        <p className="mt-2 font-semibold">Corrected so far: {progress.mistakesCorrected}</p>
      </header>
    </>
  );

  if (open.length === 0) {
    const fixedSome = progress.mistakesCorrected > 0;
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {header}
        <EmptyState
          title={fixedSome ? 'No mistakes waiting' : 'No mistakes yet'}
          action={<ButtonLink href={routes.practice}>Back to practice</ButtonLink>}
        >
          <p>
            {fixedSome
              ? 'Nicely done. Every mistake so far has been put right.'
              : 'Wrong answers appear here so you can come back to them.'}
          </p>
        </EmptyState>
      </div>
    );
  }
  if (load.status === 'loading') {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {header}
        <LoadingState label="Getting your mistakes ready…" />
      </div>
    );
  }

  const views = mistakeViews(open, load.topics, load.failed);
  const count = (state: MistakeView['state']) => views.filter((v) => v.state === state).length;
  const reviewable = count('ready');
  const changed = count('changed');
  const unavailable = count('unavailable');
  const notOnDevice = count('not_on_device');
  const shown = views.filter((v) => matchesFilter(v.mistake.tag, filter));

  return (
    <div className="flex min-w-0 flex-col gap-5">
      {header}
      {/* From 1024 px the review and the filters stay beside the list, which keeps a readable width. */}
      <div className="flex min-w-0 flex-col gap-5 lg:grid lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-[calc(var(--topbar-h)+2.5rem)]">
          <section aria-label="Review" className="fl-card fl-card-hued fl-hue-review flex flex-col gap-2 p-4 pt-5">
            <p className="font-semibold">
              {open.length} {open.length === 1 ? 'mistake' : 'mistakes'} waiting
            </p>
            {reviewable > 0 ? (
              <>
                <ButtonLink href={routes.practicePlay('mistakes', learner.courseId)} block>
                  Review mistakes
                </ButtonLink>
                <p className="text-sm text-muted">
                  Up to {CONFIG.practice.mistakesMax} at a time, the oldest first, each asked again as it was. This reviews every open mistake, whichever
                  filter is chosen below.
                </p>
              </>
            ) : null}
            {changed > 0 ? <p className="text-sm">{leftOut(changed, ['has changed since', 'have changed since'])}</p> : null}
            {unavailable > 0 ? <p className="text-sm">{leftOut(unavailable, ['is no longer available', 'are no longer available'])}</p> : null}
            {notOnDevice > 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="min-w-0 flex-1 text-sm">{leftOut(notOnDevice, ['is not on this device yet', 'are not on this device yet'])}</p>
                <Button variant="secondary" onClick={retry}>
                  Try again
                </Button>
              </div>
            ) : null}
          </section>
          <div role="group" aria-label="Show mistakes" className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className="fl-chip"
              >
                {f.label} ({views.filter((v) => matchesFilter(v.mistake.tag, f.value)).length})
              </button>
            ))}
          </div>
          <p className="sr-only" role="status" aria-live="polite">
            {filter === 'all' ? '' : `Showing ${shown.length} of ${views.length} ${views.length === 1 ? 'mistake' : 'mistakes'}`}
          </p>
        </div>
        <div className="flex min-w-0 flex-col gap-5">
          {shown.length === 0 ? (
            <p className="text-muted">None of your mistakes are tagged this way yet. After a miss, choose what went wrong to sort them here.</p>
          ) : null}
          {byTopicNewestFirst(shown).map((group) => (
            <TopicGroup key={group.topicId} topicId={group.topicId} views={group.views} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** The Mistakes screen: what is still waiting to be put right, how many already have been, and a review. */
export function MistakesScreen() {
  const active = useRequiredLearner();
  if (!active) return <LoadingState label="Getting things ready…" />;
  return <Mistakes key={active.learner.courseId} learner={active.learner} progress={active.progress} />;
}
