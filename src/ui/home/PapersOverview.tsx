'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useId, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { examOf, EXAMS, paperNumber } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { cardsDueFromOutline } from '@/learning/practice';
import type { Progress } from '@/learning/progress';
import type { Learner } from '@/storage';
import { buttonClass } from '@/ui/components/Button';
import { Icon } from '@/ui/components/Icon';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { useToast } from '@/ui/components/Toast';
import { useOptimisticValue } from '@/ui/components/useOptimisticValue';
import { courseById, courseTitle, topicById } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { serialSwitcher } from '@/ui/store/actions';
import { useExamChoice } from '@/ui/store/examChoice';
import { useRefresh, useStore } from '@/ui/store/StoreProvider';
import { paperHue } from '@/ui/theme/hues';
import { continueTarget } from './continueTarget';
import { paperStanding } from './paperStanding';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** What is waiting in a paper: its cards due and open mistakes. */
function waitingIn(progress: Progress, startedTopicIds: readonly string[], now: number): string {
  const cards = cardsDueFromOutline(
    progress,
    startedTopicIds.flatMap((id) => topicById(id) ?? []),
    now,
  );
  const mistakes = progress.openMistakes.length;
  const parts = [cards > 0 ? count(cards, 'card due', 'cards due') : '', mistakes > 0 ? count(mistakes, 'mistake', 'mistakes') : ''];
  return parts.filter(Boolean).join(' · ') || 'Nothing waiting';
}

/** Foundation, Intermediate or Final: a real radio button for each, drawn as a chip. */
function ExamChips() {
  const id = useId();
  const choice = useExamChoice();
  if (!choice) return null;
  return (
    <div role="radiogroup" aria-label="Exam" className="flex flex-wrap gap-2">
      {EXAMS.map((exam) => (
        <label key={exam.id} className="relative inline-flex cursor-pointer">
          <input type="radio" name={id} checked={exam.id === choice.exam.id} onChange={() => void choice.choose(exam)} className="peer sr-only" />
          <span className="fl-chip peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
            {exam.title.replace('CA ', '')}
          </span>
        </label>
      ))}
    </div>
  );
}

/**
 * Every paper of the learner's exam, under its groups. On phones each is a tile that makes it the learner's paper (each paper keeps
 * its own progress); from 1024 px the tile also shows its mastery ring and what is waiting in it, with
 * Continue (which makes it current and opens its next level) and its topics. 2 columns, 4 from 1280 px.
 */
export function PapersOverview({
  learner,
  progressByCourse,
  unlockAll,
  aside,
}: {
  learner: Learner;
  progressByCourse: Record<CourseId, Progress>;
  unlockAll: boolean;
  /** Shown beside the heading (the exam countdown). */
  aside?: ReactNode;
}) {
  const store = useStore();
  const refresh = useRefresh();
  const router = useRouter();
  const toast = useToast();
  const id = useId();
  const [current, pick] = useOptimisticValue(learner.courseId);
  // One queue for this screen: a quick second tap waits for the first switch and starts from its course.
  const switchTo = useMemo(() => serialSwitcher(store), [store]);
  // What is due is counted as of opening the screen.
  const [now] = useState(() => Date.now());
  const { groups } = examOf(current);

  /** Switches the paper; only a failed switch says so. */
  const switchPaper = async (courseId: CourseId): Promise<boolean> => {
    try {
      await switchTo(learner, courseId);
      return true;
    } catch (err) {
      console.error(err);
      toast.show('The paper could not be switched. Try again.', 'error');
      return false;
    }
  };

  const choose = (courseId: CourseId, title: string) => {
    pick(courseId, async () => {
      const switched = await switchPaper(courseId);
      if (switched) toast.show(`Switched to ${title}.`);
      return switched;
    });
  };

  /**
   * The Continue runs under way: how many switches are still running, the paper last asked for, and
   * the level to open when they are done. Only the last target asked for is opened, once.
   */
  const continuing = useRef<{ running: number; courseId: CourseId; target: string } | null>(null);

  /** Continue on another paper switches to it first, then opens its next level. */
  const continueIn = (event: MouseEvent<HTMLAnchorElement>, courseId: CourseId, href: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const run = continuing.current;
    // Nothing under way and this is the saved paper: the link opens the level as it is.
    if (!run && courseId === learner.courseId) return;
    event.preventDefault();
    if (run) {
      run.target = href;
      // A second click on the paper already asked for only keeps its target.
      if (run.courseId === courseId) return;
      run.courseId = courseId;
    }
    const state = run ?? { running: 0, courseId, target: href };
    continuing.current = state;
    state.running += 1;
    pick(courseId, async () => {
      const switched = await switchPaper(courseId);
      state.running -= 1;
      // A later click is still switching: it opens the last target when it is done.
      if (state.running > 0) return switched;
      continuing.current = null;
      if (!switched) return false;
      try {
        await refresh();
        router.push(state.target);
      } catch (err) {
        // The paper is switched; only opening the level failed.
        console.error(err);
      }
      return true;
    });
  };

  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id={`${id}-title`} className="text-sm font-medium text-muted lg:text-lg lg:font-semibold lg:text-fg">
          Your papers
        </h2>
        {aside}
      </div>
      <div className="mt-2">
        <ExamChips />
      </div>
      {groups.map((group) => (
        <div key={group.title}>
          {groups.length > 1 ? <h3 className="mt-3 text-sm font-semibold text-muted">{group.title}</h3> : null}
          <div className={`mt-2 grid grid-cols-2 gap-2 lg:gap-3 ${group.papers.length === 3 ? 'xl:grid-cols-3' : 'xl:grid-cols-4'}`}>
        {group.papers.map((courseId) => {
          const course = { id: courseId, title: courseTitle(courseId) };
          const progress = progressByCourse[course.id];
          const standing = paperStanding(course.id, progress);
          const outlined = courseById(course.id);
          const target = outlined ? continueTarget(outlined, progress, unlockAll) : null;
          const active = course.id === current;
          const name = `Paper ${paperNumber(course.id)} · ${course.title}`;
          return (
            <article key={course.id} aria-label={name} className="relative flex min-w-0">
              <button
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (!active) choose(course.id, course.title);
                }}
                // Each paper in its own hue: a stripe along the top, and its border and fill when chosen.
                // From 1024 px room is left at the bottom for the paper's links.
                className={`fl-card fl-card-interactive ${paperHue(course.id)} ${
                  active ? 'fl-card-chosen' : 'fl-card-hued'
                } flex min-h-11 w-full min-w-0 flex-col items-start gap-1 p-3 pt-4 text-left lg:flex-row lg:items-start lg:gap-3 lg:p-4 lg:pb-18`}
              >
                <span aria-hidden="true" className="hidden lg:block">
                  <ProgressRing value={standing.mastery} max={100} label={`${standing.mastery}% mastery`} size={56} stroke={6} color="var(--hue)">
                    <span className="text-xs font-bold">{standing.mastery}%</span>
                  </ProgressRing>
                </span>
                <span className="flex min-w-0 flex-col items-start gap-1">
                  {/* The title leads the button's name; "Paper N" is drawn above it. */}
                  <span className="break-words font-semibold leading-snug">{course.title}</span>
                  <span className="order-first text-xs font-semibold tracking-wide text-muted uppercase">Paper {paperNumber(course.id)}</span>
                  {active ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold">
                      <span className="text-[var(--hue)]">
                        <Icon name="check" size={16} strokeWidth={3} />
                      </span>
                      Current paper
                    </span>
                  ) : null}
                  <span className="text-sm text-muted">
                    {standing.startedMastery.length} of {standing.total} topics started
                  </span>
                  <span className="text-sm text-muted lg:sr-only">{standing.mastery}% mastery</span>
                  <span className="hidden text-sm font-medium lg:block">
                    {target ? waitingIn(progress, standing.startedIds, now) : 'Topics coming soon'}
                  </span>
                </span>
              </button>
              <div className="absolute inset-x-4 bottom-4 hidden flex-wrap gap-2 lg:flex">
                {target ? (
                  <Link
                    href={routes.play(target.levelId)}
                    onClick={(event) => continueIn(event, course.id, routes.play(target.levelId))}
                    className={buttonClass('soft', false, 'px-3 text-sm')}
                  >
                    Continue<span className="sr-only"> in {course.title}</span>
                  </Link>
                ) : null}
                <Link href={routes.course(course.id)} className={buttonClass('secondary', false, 'px-3 text-sm')}>
                  Topics<span className="sr-only"> of {course.title}</span>
                </Link>
              </div>
            </article>
          );
        })}
          </div>
        </div>
      ))}
    </section>
  );
}
