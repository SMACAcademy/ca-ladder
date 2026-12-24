'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { lazy, Suspense, useEffect, useId, useMemo, useState } from 'react';
import { examOf, isHigher, paperNumber } from '@/content/exams';
import { COURSE_IDS, type CourseId } from '@/content/types';
import { conceptKey } from '@/learning/conceptKey';
import { weakConcepts } from '@/learning/mastery';
import type { Progress } from '@/learning/progress';
import type { LearnerStats, PaperStats } from '@/learning/stats';
import type { Learner } from '@/storage';
import { catalogueTopics } from '@/ui/catalogue/catalogueData';
import { Card } from '@/ui/components/Card';
import { meanMastery, paperStanding } from '@/ui/home/paperStanding';
import { RecentActivity } from '@/ui/home/RecentActivity';
import { StatTiles } from '@/ui/home/StatTiles';
import { courseById, courseTitle, topicById, topicsOf } from '@/ui/outline';
import { useLocalDay } from '@/ui/practice/daily/useDailyState';
import { ReadinessRow } from '@/ui/readiness/ReadinessMeter';
import { routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useLearner, useProgressByCourse } from '@/ui/store/StoreProvider';
import { paperHue } from '@/ui/theme/hues';
import { ActivityCalendar } from './ActivityCalendar';
import { useLearnerStats } from './useLearnerStats';

/** The mock papers' history and trend: loaded apart, after the page. */
const MockHistory = lazy(() => import('@/ui/mock/histories').then((m) => ({ default: m.MockHistory })));
const WrittenHistory = lazy(() => import('@/ui/mock/histories').then((m) => ({ default: m.WrittenHistory })));
/** The papers of Foundation with mock papers. */
const MOCK_PAPERS = ['Q', 'E'] as const;

/** How many of the weakest ideas are listed. */
const WEAKEST_COUNT = 5;
/** How many finished runs the activity list shows at first, and how many more each "Show more" adds. */
const ACTIVITY_PAGE = 20;

export function ProgressScreen() {
  const learner = useLearner();
  const progressByCourse = useProgressByCourse();
  const router = useRouter();

  useEffect(() => {
    if (!learner) router.replace(routes.learners);
  }, [learner, router]);

  if (!learner || !progressByCourse) return <LoadingState label="Getting things ready…" />;
  return <ProgressPage learner={learner} progressByCourse={progressByCourse} />;
}

const percent = (share: number | null) => (share === null ? '—' : `${Math.round(share * 100)}%`);

function ProgressPage({ learner, progressByCourse }: { learner: Learner; progressByCourse: Record<CourseId, Progress> }) {
  usePageTitle('Your progress');
  const stats = useLearnerStats(learner.id);
  const today = useLocalDay();
  const progress = progressByCourse[learner.courseId];
  const { papers } = examOf(learner.courseId);
  const [chosen, setPaper] = useState<CourseId>(learner.courseId);
  // A paper chosen before the exam was switched gives way to the learner's own.
  const paper = papers.includes(chosen) ? chosen : learner.courseId;

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <h1 className="text-2xl font-bold">Your progress</h1>
      <Totals stats={stats} progressByCourse={progressByCourse} xp={progress.xpTotal} />
      <PaperCards stats={stats} progressByCourse={progressByCourse} papers={papers} />
      <ReadinessRow progressByCourse={progressByCourse} detail />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <Units paper={paper} onPaper={setPaper} progress={progressByCourse[paper]} papers={papers} />
        <WeakestIdeas paper={paper} progress={progressByCourse[paper]} answered={stats.byPaper[paper].answered} />
      </div>
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
        <Card title="Last 12 weeks">
          <ActivityCalendar xpByDay={stats.xpByDay} frozen={progress.streakState.usedFreezeDays} today={today} goal={learner.dailyGoalXp} />
        </Card>
        <RecentActivity activity={stats.activity} limit={ACTIVITY_PAGE} more />
      </div>
      <MockPapers courseId={learner.courseId} />
    </div>
  );
}

/** The exam's handed-in mock papers (at Foundation, of Papers 3 and 4 with their trends), and the way to the mock hub. */
function MockPapers({ courseId }: { courseId: CourseId }) {
  const id = useId();
  const higher = useMemo(() => examOf(courseId).papers.filter(isHigher), [courseId]);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id={id} className="text-lg font-semibold">
          Mock papers
        </h2>
        <Link href={routes.mocks} className="inline-flex min-h-11 items-center font-semibold text-accent underline-offset-4 hover:underline">
          Go to mock papers
        </Link>
      </div>
      <Suspense fallback={<LoadingState label="Getting your papers ready…" />}>
        {higher.length > 0 ? <WrittenHistory courseIds={higher} /> : <MockHistory courseIds={MOCK_PAPERS} />}
      </Suspense>
    </section>
  );
}

/**
 * XP, questions answered, accuracy, mistakes put right and cards known, over every paper. `xp` is any
 * paper's `xpTotal`: every paper's progress is derived with the xp events of all papers (see `slicesOf`
 * in progressByCourse.ts), so it is already the learner's overall XP, the same as the calendar's.
 */
function Totals({
  stats,
  progressByCourse,
  xp,
}: {
  stats: LearnerStats;
  progressByCourse: Record<CourseId, Progress>;
  xp: number;
}) {
  const id = useId();
  const corrected = COURSE_IDS.reduce((sum, c) => sum + progressByCourse[c].mistakesCorrected, 0);
  const known = COURSE_IDS.reduce((sum, c) => sum + Object.values(progressByCourse[c].cards).filter((card) => card.state === 'known').length, 0);
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="sr-only">
        Totals
      </h2>
      <StatTiles
        className="grid grid-cols-2 sm:grid-cols-5"
        tiles={[
          { label: 'XP', value: String(xp) },
          { label: 'Questions', value: String(stats.answered) },
          { label: 'Accuracy', value: percent(stats.accuracy) },
          { label: 'Mistakes put right', value: String(corrected) },
          { label: 'Cards known', value: String(known) },
        ]}
      />
      {stats.answered === 0 ? <p className="mt-2 text-muted">No answers yet. Your figures fill in as you answer questions.</p> : null}
    </section>
  );
}

/** Each paper's mastery, accuracy, topics started and levels passed. */
function PaperCards({
  stats,
  progressByCourse,
  papers,
}: {
  stats: LearnerStats;
  progressByCourse: Record<CourseId, Progress>;
  papers: readonly CourseId[];
}) {
  const id = useId();
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="text-lg font-semibold">
        Your papers
      </h2>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {papers.map((courseId) => (
          <PaperCard key={courseId} courseId={courseId} progress={progressByCourse[courseId]} paperStats={stats.byPaper[courseId]} />
        ))}
      </div>
    </section>
  );
}

function PaperCard({ courseId, progress, paperStats }: { courseId: CourseId; progress: Progress; paperStats: PaperStats }) {
  const title = courseTitle(courseId);
  const standing = paperStanding(courseId, progress);
  const outlined = courseById(courseId);
  const levels = outlined ? topicsOf(outlined).flatMap((t) => t.levels) : [];
  const passed = levels.filter((l) => progress.levels[l.id]?.passed).length;
  return (
    <article aria-label={`Paper ${paperNumber(courseId)} · ${title}`} className={`fl-card fl-card-hued ${paperHue(courseId)} flex min-w-0 flex-col gap-1 p-4`}>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">Paper {paperNumber(courseId)}</p>
      <h3 className="font-semibold leading-snug break-words">{title}</h3>
      <p className="mt-1 text-2xl font-bold tabular-nums">
        {standing.mastery}% <span className="text-sm font-medium text-muted">mastery</span>
      </p>
      <p className="text-sm text-muted">
        {paperStats.answered === 0 ? 'No answers yet' : `${percent(paperStats.accuracy)} accuracy over ${paperStats.answered} answers`}
      </p>
      <p className="text-sm text-muted">
        {standing.startedIds.length} of {standing.total} topics started
      </p>
      <p className="text-sm text-muted">{levels.length > 0 ? `${passed} of ${levels.length} levels passed` : 'Topics coming soon'}</p>
    </article>
  );
}

/** A unit of the syllabus with the learner's mean mastery over its started topics. */
interface UnitStanding {
  id: string;
  title: string;
  started: number;
  total: number;
  mastery: number;
}

function unitsOf(courseId: CourseId, progress: Progress): UnitStanding[] {
  const units = new Map<string, { title: string; mastery: number[]; total: number }>();
  for (const topic of catalogueTopics(courseId, progress)) {
    const unit = units.get(topic.unitId) ?? { title: topic.unitTitle, mastery: [], total: 0 };
    unit.total += 1;
    if (topic.started) unit.mastery.push(topic.mastery);
    units.set(topic.unitId, unit);
  }
  return [...units].map(([id, u]) => ({ id, title: u.title, started: u.mastery.length, total: u.total, mastery: meanMastery(u.mastery) }));
}

/** Mastery of each unit of the chosen paper; the select picks the paper shown here (not the learner's paper). */
function Units({
  paper,
  onPaper,
  progress,
  papers,
}: {
  paper: CourseId;
  onPaper: (paper: CourseId) => void;
  progress: Progress;
  papers: readonly CourseId[];
}) {
  const id = useId();
  const units = unitsOf(paper, progress);
  const outlined = courseById(paper);
  const comingSoon = units.length === 0 || !outlined || topicsOf(outlined).length === 0;
  return (
    <Card title="By unit">
      <div className="mt-3 flex flex-col gap-1">
        <label htmlFor={`${id}-paper`} className="font-semibold">
          Paper
        </label>
        <select
          id={`${id}-paper`}
          value={paper}
          onChange={(e) => {
            const next = papers.find((c) => c === e.target.value);
            if (next) onPaper(next);
          }}
          className="min-h-11 rounded-xl border border-control bg-surface px-3 py-2 text-base"
        >
          {papers.map((c) => (
            <option key={c} value={c}>
              {courseTitle(c)}
            </option>
          ))}
        </select>
      </div>
      {/* A paper with no topics written yet says so; its syllabus units (if any) still follow, at 0%. */}
      {comingSoon ? <p className="mt-4 text-muted">Topics for this paper are coming soon.</p> : null}
      {units.length > 0 ? (
        <ul aria-label={`Units of ${courseTitle(paper)}`} className="mt-4 flex flex-col gap-3">
          {units.map((unit) => (
            <li key={unit.id} className="flex flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 font-medium break-words">{unit.title}</span>
                <span className="shrink-0 text-sm font-semibold tabular-nums">{unit.mastery}%</span>
              </span>
              <div
                role="progressbar"
                aria-label={`${unit.title}: ${unit.mastery}% mastery`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={unit.mastery}
                className="h-2 overflow-hidden rounded-full bg-surface-2"
              >
                <div className="fl-fill h-full rounded-full" style={{ width: `${unit.mastery}%` }} />
              </div>
              <span className="text-sm text-muted">
                {unit.started} of {unit.total} {unit.total === 1 ? 'topic' : 'topics'} started
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}

/** The chosen paper's weakest ideas (answered often enough and still weak), each with a link to practise it. */
function WeakestIdeas({ paper, progress, answered }: { paper: CourseId; progress: Progress; answered: number }) {
  const outlined = courseById(paper);
  const keys = outlined ? topicsOf(outlined).flatMap((t) => t.concepts.map((c) => conceptKey(t.id, c.id))) : [];
  const weakest = weakConcepts(progress, keys).slice(0, WEAKEST_COUNT);
  return (
    <Card title="Weakest ideas">
      <p className="mt-1 text-sm text-muted">In {courseTitle(paper)}</p>
      {weakest.length === 0 ? (
        <p className="mt-2 text-muted">
          {answered === 0 ? 'No answers yet in this paper.' : 'No weak ideas in this paper right now. Keep it up.'}
        </p>
      ) : (
        <ol className="mt-2 divide-y divide-divider">
          {weakest.map((key) => {
            const [topicId = '', conceptId = ''] = key.split(':');
            const topic = topicById(topicId);
            const concept = topic?.concepts.find((c) => c.id === conceptId);
            const title = concept?.title ?? key;
            return (
              <li key={key} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0">
                  <span className="block font-medium break-words">{title}</span>
                  <span className="block text-sm text-muted">
                    {topic ? `${topic.title} · ` : ''}
                    {Math.round(progress.conceptMastery[key]?.value ?? 0)}% mastery
                  </span>
                </span>
                <Link
                  href={routes.practicePlay('concept', key)}
                  className="inline-flex min-h-11 shrink-0 items-center rounded-xl px-2 font-semibold text-accent underline-offset-4 hover:underline"
                >
                  Practise<span className="sr-only"> {title}</span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
