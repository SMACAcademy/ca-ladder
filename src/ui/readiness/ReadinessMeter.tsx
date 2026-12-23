'use client';

import { useId, useMemo, useState } from 'react';
import { examOf, paperNumber, type Exam } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import type { Progress } from '@/learning/progress';
import { readiness, type Readiness, type ReadinessStatus } from '@/learning/readiness';
import { Icon, type IconName } from '@/ui/components/Icon';
import { courseById, courseTitle, topicsOf } from '@/ui/outline';
import { useSnapshot } from '@/ui/store/StoreProvider';

/** Each status in words, its icon and its colour (icon, then band): the words always carry the meaning, never the colour alone. */
const STATUS: Record<ReadinessStatus, { words: string; icon: IconName; text: string; fill: string }> = {
  below: { words: 'Below the pass line', icon: 'alert', text: 'text-wrong', fill: 'bg-wrong' },
  borderline: { words: 'Close to the pass line', icon: 'target', text: 'text-warning-fg', fill: 'bg-warning-fg' },
  'on-track': { words: 'On track', icon: 'check', text: 'text-correct', fill: 'bg-correct' },
};

const { passMark, aggregateShare, mockDays } = CONFIG.readiness;

const shortDate = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/**
 * One paper's readiness: its status in words and a bar with the band drawn as a range (never a
 * point) over 0 to 100, with the pass line marked. With `detail`, also the share of the paper's
 * marks whose topics are ready, and the mock paper that moved the band.
 */
export function ReadinessMeter({ readiness: r, detail = false }: { readiness: Readiness; detail?: boolean }) {
  const status = STATUS[r.status];
  const title = courseTitle(r.courseId);
  return (
    <li className="flex min-w-0 flex-col gap-1.5 rounded-control border border-divider bg-surface p-3">
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Paper {paperNumber(r.courseId)}</p>
      <p className="text-sm font-semibold leading-snug break-words">{title}</p>
      <p className="flex items-center gap-1.5 text-sm font-semibold">
        <span className={`shrink-0 ${status.text}`}>
          <Icon name={status.icon} size={18} strokeWidth={2.5} />
        </span>
        {status.words}
      </p>
      <p className="text-sm tabular-nums">
        Band {r.low}–{r.high} <span className="text-muted">of 100</span>
      </p>
      {/* The band as a range on 0 to 100; the tick is the pass line. The text above says the same. */}
      <div aria-hidden="true" className="relative mt-1 h-2.5 rounded-full bg-surface-2">
        <div
          className={`absolute inset-y-0 rounded-full ${status.fill}`}
          style={{ left: `${r.low}%`, width: `${Math.max(1, r.high - r.low)}%` }}
        />
        <div className="absolute -inset-y-1 w-0.5 rounded-full bg-fg" style={{ left: `calc(${passMark}% - 1px)` }} />
      </div>
      {detail ? (
        <>
          <p className="text-sm text-muted">Topics ready: {Math.round(r.coverage * 100)}% of the paper’s marks</p>
          {r.lastMock ? <p className="text-sm text-muted">Takes in your mock paper of {shortDate(r.lastMock.at)}</p> : null}
        </>
      ) : null}
    </li>
  );
}

/** Every paper's readiness at `now`, from its live topics in the outline and the log (no topic code is loaded). */
function usePapersReadiness(exam: Exam, progressByCourse: Record<CourseId, Progress>): Readiness[] {
  const { events } = useSnapshot();
  // Counted as of opening the screen.
  const [now] = useState(() => Date.now());
  return useMemo(
    () =>
      exam.papers.map((courseId) => {
        const course = courseById(courseId);
        return readiness(courseId, progressByCourse[courseId], course ? topicsOf(course) : [], events, now);
      }),
    [exam, progressByCourse, events, now],
  );
}

/**
 * Exam readiness for every paper, each as a band of marks with its status in words, and the line
 * that it is an indicator, not a prediction. With `detail` (the progress page), each paper also shows
 * its coverage and the section explains the band and the aggregate pass rule.
 */
export function ReadinessRow({ progressByCourse, detail = false }: { progressByCourse: Record<CourseId, Progress>; detail?: boolean }) {
  const id = useId();
  const { learner } = useSnapshot();
  const exam = examOf(learner?.courseId ?? 'A');
  const papers = usePapersReadiness(exam, progressByCourse);
  return (
    <section aria-labelledby={id}>
      <h2
        id={id}
        className={detail ? 'text-lg font-semibold' : 'text-sm font-medium text-muted lg:text-lg lg:font-semibold lg:text-fg'}
      >
        Exam readiness
      </h2>
      <p className="mt-1 text-sm text-muted">An indicator, not a prediction. The bar shows a band of likely marks out of 100; the tick is the pass line of {passMark}.</p>
      <ul className="mt-2 grid grid-cols-2 gap-2 lg:gap-3 xl:grid-cols-4">
        {papers.map((r) => (
          <ReadinessMeter key={r.courseId} readiness={r} detail={detail} />
        ))}
      </ul>
      {detail ? (
        <p className="mt-2 text-sm text-muted">
          The band comes from your mastery of the topics ready so far; a topic not ready yet counts nothing.{' '}
          {exam.groups.length === 1 ? (
            <>
              A full or practice mock paper from the last {mockDays} days counts for most of it. To pass you need {passMark} in every paper and{' '}
              {Math.round(aggregateShare * 100)}% of all the marks together, in one sitting.
            </>
          ) : (
            <>
              To pass a group you need {passMark}% in every paper of the group and {Math.round(aggregateShare * 100)}% of the group’s marks together.
              {exam.id === 'intermediate' ? ' Papers 3A and 3B are one paper of 100 marks, and so are 6A and 6B: the two halves are added up.' : null}
            </>
          )}
        </p>
      ) : null}
    </section>
  );
}
