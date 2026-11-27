'use client';

import { useState, type ReactNode } from 'react';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { Player } from '@/ui/play/Player';
import { RunStartError } from '@/ui/play/RunStartError';
import { SwitchCourse } from '@/ui/play/SwitchCourse';
import { useRunStart } from '@/ui/play/useRunStart';
import { paperLine } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { practiceTarget, type PracticeTarget } from './practiceTarget';
import { NothingToPractiseError, startPractice } from './startPractice';

/** A practice set's reading column (about 760 px from 1024 px), under its trail from Practice. */
function PracticeFrame({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={[{ label: 'Practice', href: routes.practice }, { label: title }]} />
      {children}
    </div>
  );
}

function NotAvailable() {
  return (
    <EmptyState title="This practice is not available" action={<ButtonLink href={routes.home}>Go to home</ButtonLink>}>
      <p>The link may be out of date.</p>
    </EmptyState>
  );
}

/** A set that is known but has nothing to practise just now (e.g. no mistakes waiting). */
function NothingToPractise({ target }: { target: PracticeTarget }) {
  if (!target.nothingToPractise) return <NotAvailable />;
  return (
    <EmptyState title={target.nothingToPractise.title} action={<ButtonLink href={target.back.href}>{target.back.label}</ButtonLink>}>
      <p>{target.nothingToPractise.text}</p>
    </EmptyState>
  );
}

/** Starts one run of the practice set, then hands it to the Player. */
function PracticeRun({
  target,
  learner,
  progress,
  onAgain,
}: {
  target: PracticeTarget;
  learner: Learner;
  progress: Progress;
  onAgain: () => void;
}) {
  const store = useStore();
  // Null when the set names something that no longer exists or has nothing to practise (judged by
  // the screen's progress when it loads, or by the stored log when the plan comes out empty).
  const { start, retry } = useRunStart(
    () =>
      target.load(progress).then((loaded) =>
        loaded
          ? startPractice(store, learner, target.levelId, loaded.planner).then(
              (state) => ({ loaded, state }),
              (error: unknown) => {
                if (error instanceof NothingToPractiseError) return null;
                throw error;
              },
            )
          : null,
      ),
    'practice set',
  );

  // The loaded set may name itself more closely than the link did (a concept rather than its topic).
  const title = start.status === 'ready' && start.value ? start.value.loaded.title : target.title;
  usePageTitle(title, paperLine(target.course.id));
  const frame = (content: ReactNode) => <PracticeFrame title={title}>{content}</PracticeFrame>;

  if (start.status === 'loading') return frame(<LoadingState label="Getting the questions ready…" />);
  if (start.status === 'error') {
    return frame(
      <RunStartError title="This practice could not be opened" topicNotLoaded={start.topicNotLoaded} topicId={start.topicId} back={target.back} onRetry={retry} />,
    );
  }
  if (start.value === null) return frame(<NothingToPractise target={target} />);
  const { loaded, state } = start.value;
  return frame(
    <Player
      initial={state}
      templates={loaded.templates}
      levelTitle={loaded.title}
      learner={learner}
      store={store}
      resumed={0}
      mode={{
        kind: 'practice',
        back: target.back,
        practiceHref: target.practiceHref,
        onAgain,
        ...(loaded.endless ? { endless: { nextBatch: (answered) => loaded.endless?.nextBatch(answered, state.plan.seed) ?? [] } } : {}),
        ...(loaded.negative ? { negative: true } : {}),
      }}
    />,
  );
}

/** The play screen for `/practice/play/?mode=<mode>&scope=<scope>` (a marathon's choice is in the rest of the query). */
export function PracticePlayScreen({ mode, scope, params }: { mode: string | null; scope: string | null; params?: URLSearchParams }) {
  const active = useRequiredLearner();
  const [run, setRun] = useState(0);
  // Fixed for the life of the screen (the page keys it by the link): a daily set keeps the day it opened on.
  const [target] = useState(() => practiceTarget(mode, scope, params));

  if (!target) {
    return (
      <PracticeFrame title="Practice not available">
        <NotAvailable />
      </PracticeFrame>
    );
  }
  if (!active) return <LoadingState label="Getting things ready…" />;
  const { learner, progress } = active;
  if (target.course.id !== learner.courseId) {
    return (
      <PracticeFrame title={target.title}>
        <SwitchCourse course={target.course} learner={learner} title={target.title} what="practice set" />
      </PracticeFrame>
    );
  }
  return (
    <PracticeRun
      key={`${target.levelId}:${run}`}
      target={target}
      learner={learner}
      progress={progress}
      onAgain={() => setRun((n) => n + 1)}
    />
  );
}
