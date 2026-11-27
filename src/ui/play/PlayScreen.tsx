'use client';

import { useState, type ReactNode } from 'react';
import { isUnlocked } from '@/learning/ladder';
import { resumableSession } from '@/play/resume';
import type { Learner } from '@/storage';
import { ButtonLink } from '@/ui/components/Button';
import { EmptyState } from '@/ui/components/EmptyState';
import { getOutline, paperLine, topicsOf, type OutlineCourse, type OutlineTopic } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { Breadcrumbs, type Crumb } from '@/ui/shell/Breadcrumbs';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useSnapshot, useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { Player } from './Player';
import { ReadingRun } from './ReadingRun';
import { RunStartError } from './RunStartError';
import { startLevel } from './startLevel';
import { SwitchCourse } from './SwitchCourse';
import { useRunStart } from './useRunStart';

type OutlineLevel = OutlineTopic['levels'][number];

interface FoundLevel {
  course: OutlineCourse;
  topic: OutlineTopic;
  level: OutlineLevel;
}

function findLevel(levelId: string): FoundLevel | null {
  for (const course of getOutline().courses) {
    for (const topic of topicsOf(course)) {
      const level = topic.levels.find((l) => l.id === levelId);
      if (level) return { course, topic, level };
    }
  }
  return null;
}

/** The reading column (about 760 px from 1024 px) under a trail of breadcrumbs. */
function ReadingColumn({ crumbs, children }: { crumbs: Crumb[]; children: ReactNode }) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[760px] flex-col gap-4">
      <Breadcrumbs items={crumbs} />
      {children}
    </div>
  );
}

/** A level's reading column, under its trail of paper, topic and level. */
function LevelFrame({ found, children }: { found: FoundLevel; children: ReactNode }) {
  const { course, topic, level } = found;
  usePageTitle(level.title, paperLine(course.id));
  return (
    <ReadingColumn
      crumbs={[{ label: course.title, href: routes.course(course.id) }, { label: topic.title, href: routes.topic(topic.id) }, { label: level.title }]}
    >
      {children}
    </ReadingColumn>
  );
}

/** Starts (or resumes) the level once, then hands it to the Player. */
function LevelRun({ found, learner, onRetryLevel }: { found: FoundLevel; learner: Learner; onRetryLevel: () => void }) {
  const store = useStore();
  const { settings, events } = useSnapshot();
  const active = useRequiredLearner();
  // Decided once, when the screen opens: a level passed during this run must not lock it again.
  const [locked] = useState(
    () =>
      active !== null &&
      !isUnlocked(found.topic.levels, found.level.id, active.progress, settings.unlockAll) &&
      resumableSession(events.filter((e) => e.courseId === learner.courseId), found.level.id) === null,
  );
  // Later changes to the learner or settings do not restart the run.
  const { start, retry } = useRunStart(
    () => startLevel(store, learner, found.topic.id, found.level.id, settings.challengeTimer),
    'level',
    !locked,
  );
  const back = { href: routes.topic(found.topic.id), label: `Back to ${found.topic.title}` };

  if (locked) {
    return (
      <EmptyState title="This level is locked" action={<ButtonLink href={back.href}>{back.label}</ButtonLink>}>
        <p>Pass the level before it to open this one.</p>
      </EmptyState>
    );
  }
  if (start.status === 'loading') return <LoadingState label="Getting the questions ready…" />;
  if (start.status === 'error') {
    return <RunStartError title="This level could not be opened" topicNotLoaded={start.topicNotLoaded} back={back} onRetry={retry} />;
  }
  const started = start.value;
  return (
    <Player
      initial={started.state}
      templates={started.loaded.templates}
      levelTitle={found.level.title}
      learner={learner}
      store={store}
      resumed={started.resumed}
      mode={{ kind: 'level', topic: found.topic, alreadyPassed: started.alreadyPassed, onRetryLevel }}
    />
  );
}

/** The play screen for `?level=<levelId>`. */
export function PlayScreen({ levelId }: { levelId: string | null }) {
  const active = useRequiredLearner();
  const [run, setRun] = useState(0);
  const found = levelId ? findLevel(levelId) : null;

  if (!found) {
    return (
      <ReadingColumn crumbs={[{ label: 'Home', href: routes.home }, { label: 'Level not available' }]}>
        <EmptyState title="This level is not available" action={<ButtonLink href={routes.home}>Go to home</ButtonLink>}>
          <p>The link may be out of date.</p>
        </EmptyState>
      </ReadingColumn>
    );
  }
  if (!active) return <LoadingState label="Getting things ready…" />;
  const { learner } = active;
  if (found.course.id !== learner.courseId) {
    return (
      <LevelFrame found={found}>
        <SwitchCourse course={found.course} learner={learner} title={found.level.title} what="level" />
      </LevelFrame>
    );
  }

  if (found.level.kind === 'lesson' || found.level.kind === 'cards') {
    return (
      <LevelFrame found={found}>
        <ReadingRun
          key={`${found.level.id}:${run}`}
          topic={found.topic}
          level={{ id: found.level.id, kind: found.level.kind, title: found.level.title }}
          learner={learner}
          onAgain={() => setRun((n) => n + 1)}
        />
      </LevelFrame>
    );
  }

  return (
    <LevelFrame found={found}>
      <LevelRun key={`${found.level.id}:${run}`} found={found} learner={learner} onRetryLevel={() => setRun((n) => n + 1)} />
    </LevelFrame>
  );
}
