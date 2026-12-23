'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { examOf } from '@/content/exams';
import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { cardsDueFromOutline } from '@/learning/practice';
import { topicStarted, type Progress } from '@/learning/progress';
import { rankFor } from '@/learning/ranks';
import { recommendNext } from '@/learning/recommend';
import type { Learner } from '@/storage';
import { startedTopicIds } from '@/ui/cards/startedCards';
import { ButtonLink, buttonClass } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { EmptyState } from '@/ui/components/EmptyState';
import { Icon, type IconName } from '@/ui/components/Icon';
import { ProgressRing } from '@/ui/components/ProgressRing';
import { LearnerAvatar } from '@/ui/learners/LearnerAvatar';
import { courseById, topicById, topicsOf, type OutlineCourse } from '@/ui/outline';
import { withBase } from '@/ui/basePath';
import { routes } from '@/ui/routes';
import { LoadingState } from '@/ui/store/StoreGate';
import { useDailyState, useLocalDay, type DailyState } from '@/ui/practice/daily/useDailyState';
import { practiceLinks, type PracticeLink } from '@/ui/practice/practiceLinks';
import { useLearnerStats } from '@/ui/progress/useLearnerStats';
import { ReadinessRow } from '@/ui/readiness/ReadinessMeter';
import { usePageTitle } from '@/ui/shell/TopBar';
import { useLearner, useProgressByCourse, useSettings, useStore } from '@/ui/store/StoreProvider';
import { continueTarget } from './continueTarget';
import { ExamCountdown } from './ExamCountdown';
import { PapersOverview } from './PapersOverview';
import { meanMastery, paperStanding } from './paperStanding';
import { QuickActions } from './QuickActions';
import { RecentActivity } from './RecentActivity';
import { StatTiles } from './StatTiles';
import { WeekChart } from './WeekChart';

export function HomeScreen() {
  const learner = useLearner();
  const progressByCourse = useProgressByCourse();
  const router = useRouter();

  useEffect(() => {
    // A first visit (no learner yet) starts on the landing page, which leads on to making a learner.
    if (!learner) router.replace(routes.welcome);
  }, [learner, router]);

  if (!learner || !progressByCourse) return <LoadingState label="Getting things ready…" />;
  return <Home learner={learner} progressByCourse={progressByCourse} />;
}

/** On phones (no sidebar), the app's name at the top left, leading back to the landing page. */
function BrandLink() {
  return (
    <Link
      href={routes.welcome}
      title="About CA Ladder"
      className="-mb-2 inline-flex min-h-11 items-center gap-2 self-start rounded-control pr-2 font-display font-bold lg:hidden"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- the app's own mark, already in the offline shell */}
      <img src={withBase('/icons/icon.svg')} alt="" width={28} height={28} className="shrink-0 rounded-control" />
      CA Ladder
    </Link>
  );
}

/** The way to the pages about the whole course; phones have no sidebar to find them in. */
function CoursePathCard() {
  const link = buttonClass('secondary', false, 'px-3 text-sm');
  return (
    <Card title="The whole CA course" className="lg:hidden">
      <p className="mt-1 text-sm text-muted">What to do next, what to study first, and every official link.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href={routes.path} className={link}>
          CA path
        </Link>
        <Link href={routes.plan} className={link}>
          Study plan
        </Link>
        <Link href={routes.compare} className={link}>
          One idea, three levels
        </Link>
        <Link href={routes.links} className={link}>
          Official links
        </Link>
      </div>
    </Card>
  );
}

/** The greeting for the time of day: morning until noon, afternoon until 5 pm, then evening. */
function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** "Good evening, Asha", a line on the streak and today's goal, and (from 1024 px) the learner's figures. */
function Greeting({
  learner,
  progress,
  answered,
  accuracy,
  mastery,
}: {
  learner: Learner;
  progress: Progress;
  answered: number;
  accuracy: number | null;
  mastery: number;
}) {
  const [hour] = useState(() => new Date().getHours());
  const goal = learner.dailyGoalXp;
  const streak = progress.streak > 0 ? `${progress.streak} ${progress.streak === 1 ? 'day' : 'days'} in a row.` : 'No streak yet.';
  const today = progress.xpToday >= goal ? 'Daily goal reached.' : `${goal - progress.xpToday} XP to today’s goal.`;
  return (
    // The greeting card: the skin's accent and challenge washes.
    <header className="fl-hero flex flex-wrap items-center justify-between gap-3 px-4 py-5 lg:gap-x-6 lg:gap-y-4 lg:px-6">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold">
          {greetingFor(hour)}, {learner.nickname}
        </h1>
        <p className="mt-1 hidden text-muted lg:block">
          {streak} {today}
        </p>
      </div>
      <Link
        href={routes.learners}
        className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-1 text-sm font-medium text-accent lg:hidden"
      >
        <LearnerAvatar learner={learner} size={36} />
        {/* The name starts with the visible word, and says who is learning now. */}
        Switch<span className="sr-only"> learner, now {learner.nickname}</span>
      </Link>
      <StatTiles
        className="hidden w-full grid-cols-5 lg:grid xl:w-auto xl:min-w-[32rem]"
        tiles={[
          { label: 'XP', value: String(progress.xpTotal) },
          { label: 'Day streak', value: String(progress.streak) },
          { label: 'Questions', value: String(answered) },
          { label: 'Accuracy', value: accuracy === null ? '—' : `${Math.round(accuracy * 100)}%` },
          { label: 'Avg mastery', value: `${mastery}%` },
        ]}
      />
    </header>
  );
}

function Home({ learner, progressByCourse }: { learner: Learner; progressByCourse: Record<CourseId, Progress> }) {
  usePageTitle('Home');
  const { unlockAll } = useSettings();
  const day = useLocalDay();
  const course = courseById(learner.courseId);
  const progress = progressByCourse[learner.courseId];
  const daily = useDailyState(useStore(), learner, progress);
  // What is waiting is counted as of opening the screen.
  const [now] = useState(() => Date.now());

  const stats = useLearnerStats(learner.id);
  const mastery = useMemo(
    () => meanMastery(examOf(learner.courseId).papers.flatMap((id) => paperStanding(id, progressByCourse[id]).startedMastery)),
    [progressByCourse, learner.courseId],
  );
  const links = practiceLinks({ learner, progress, focusTopic: null, daily, now });
  // Quick sheets open the first started topic's sheet, or the paper's topics before any is started.
  const firstStarted = startedTopicIds(learner.courseId, progress)[0];
  const sheets: PracticeLink = firstStarted
    ? { href: routes.topicSheet(firstStarted), status: topicById(firstStarted)?.title ?? '' }
    : { href: routes.course(learner.courseId), status: 'Start a topic first' };

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <BrandLink />
      <Greeting learner={learner} progress={progress} answered={stats.answered} accuracy={stats.accuracy} mastery={mastery} />
      <PapersOverview learner={learner} progressByCourse={progressByCourse} unlockAll={unlockAll} aside={<ExamCountdown learner={learner} />} />
      <CoursePathCard />
      <ReadinessRow progressByCourse={progressByCourse} />
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[3fr_2fr] lg:items-start">
        {course ? (
          <NextStepCard key={`${learner.courseId}-${day}`} course={course} progress={progress} daily={daily} unlockAll={unlockAll} />
        ) : null}
        <TodayCard progress={progress} goal={learner.dailyGoalXp} links={links} />
      </div>
      <QuickActions links={links} sheets={sheets} />
      {/* On phones the week chart stays in the Today card, and recent activity is on the progress page. */}
      <div className="hidden gap-4 lg:grid lg:grid-cols-2 lg:items-start">
        <Card title="This week">
          <div className="mt-2">
            <WeekChart xpByDay={progress.xpByDay} />
          </div>
        </Card>
        <RecentActivity activity={stats.activity} />
      </div>
      <Link href={routes.progress} className={buttonClass('secondary', false, 'self-start lg:self-end')}>
        <Icon name="chart" size={18} />
        Your progress
      </Link>
      {course ? <CourseCard course={course} progress={progress} /> : null}
    </div>
  );
}

/** The text a card ends its reason with: a full stop unless the title already ends in punctuation. */
const endSentence = (text: string) => (/[.!?]$/.test(text) ? text : `${text}.`);

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

function NextStepCard({
  course,
  progress,
  daily,
  unlockAll,
}: {
  course: OutlineCourse;
  progress: Progress;
  daily: DailyState | null;
  unlockAll: boolean;
}) {
  // What is due is counted as of opening the screen (the card is opened afresh when the local day changes).
  const [now] = useState(() => Date.now());
  const topics = topicsOf(course);
  const place = continueTarget(course, progress, unlockAll);
  if (!place) {
    return (
      <EmptyState title={`Topics for ${course.title} are on the way`}>
        Pick one of your papers above.
      </EmptyState>
    );
  }
  // Until today's log is read the card waits, so it never shows a step that then changes.
  if (!daily) {
    return (
      <Card title="Next step" tone="accent">
        <p className="mt-2 text-muted">Finding your next step…</p>
      </Card>
    );
  }
  const started = topics.filter((t) => topicStarted(progress, t.id));
  const step = recommendNext({
    progress,
    place,
    startedTopic: started.length > 0,
    cardsDue: cardsDueFromOutline(progress, started, now),
    daily,
  });

  let reason: string;
  let action: string;
  let href: string;
  switch (step.kind) {
    case 'resume':
      reason = 'Pick up where you left off';
      action = 'Resume';
      href = routes.play(step.levelId);
      break;
    case 'mistakes':
      reason = `${plural(step.count, 'mistake', 'mistakes')} waiting. Put ${step.count === 1 ? 'it' : 'them'} right while ${step.count === 1 ? 'it is' : 'they are'} fresh.`;
      action = 'Review mistakes';
      href = routes.mistakes;
      break;
    case 'cards':
      reason = `${plural(step.count, 'card', 'cards')} to revise. A quick go keeps the rules fresh.`;
      action = 'Revise cards';
      href = routes.cards;
      break;
    case 'mission':
      reason = 'Today’s mission is ready: cards and questions picked for today.';
      action = 'Start the mission';
      href = routes.mission;
      break;
    case 'level':
      reason = `Next in ${step.topicTitle}: ${endSentence(step.levelTitle)}`;
      action = place.kind === 'start' ? 'Start' : 'Continue';
      href = routes.play(step.levelId);
      break;
    case 'smart':
      reason = 'Every level is passed. Keep your weakest ideas fresh.';
      action = 'Smart practice';
      href = routes.practicePlay('smart', course.id);
      break;
  }
  return (
    <Card title="Next step" tone="accent">
      <p className="mt-1 font-medium">{reason}</p>
      {step.kind === 'resume' ? (
        <>
          <p className="mt-2 text-xl font-semibold leading-snug">{step.title}</p>
          {place.kind === 'resume' ? (
            <>
              <p className="text-muted">{place.topicTitle}</p>
              <p className="mt-1 text-sm text-muted">
                {place.answered} of {place.total} answered
              </p>
            </>
          ) : null}
        </>
      ) : null}
      <ButtonLink href={href} block className="mt-4">
        {action}
      </ButtonLink>
    </Card>
  );
}

/** Today's mission or challenge: where it goes, whether it is done, and its bonus. */
function DailyRow({ title, icon, hue, bonus, link }: { title: string; icon: IconName; hue: 'correct' | 'challenge'; bonus: number; link: PracticeLink }) {
  return (
    <li className={`fl-hue-${hue} flex min-w-0 items-center gap-3`}>
      <span className="fl-hue-badge">
        <Icon name={icon} size={18} />
      </span>
      <span className="flex min-w-0 flex-col">
        {link.href ? (
          <Link href={link.href} className="font-semibold text-accent underline-offset-4 hover:underline">
            {title}
          </Link>
        ) : (
          <span className="font-semibold">{title}</span>
        )}
        <span className="text-sm text-muted">{[link.status, `+${bonus} XP bonus`].filter(Boolean).join(' · ')}</span>
      </span>
    </li>
  );
}

/**
 * Today: XP towards the daily goal, a streak to repair, and today's mission and challenge. On phones it
 * also holds the streak, XP and rank pills, the week chart and the next rank; from 1024 px the top bar,
 * the sidebar and the This week card show those.
 */
function TodayCard({ progress, goal, links }: { progress: Progress; goal: number; links: Record<'mission' | 'challenge', PracticeLink> }) {
  const reached = progress.xpToday >= goal;
  const { freezes, repair } = progress.streakState;
  const rank = rankFor(progress.xpTotal);
  return (
    <Card title="Today">
      {/* The streak, total xp and rank as stat pills; each icon takes its pill's hue. */}
      <div className="mt-3 flex flex-wrap gap-2 lg:hidden">
        {progress.streak > 0 ? (
          <p className="fl-stat-pill fl-hue-review">
            <Icon name="flame" size={18} />
            <span>
              <span className="text-base">{progress.streak}</span>{' '}
              <span className="font-medium text-muted">{progress.streak === 1 ? 'day in a row' : 'days in a row'}</span>
            </span>
          </p>
        ) : null}
        <p className="fl-stat-pill fl-hue-challenge">
          <Icon name="bolt" size={18} />
          <span>
            {progress.xpTotal} XP <span className="font-medium text-muted">in all</span>
          </span>
        </p>
        <p className="fl-stat-pill fl-hue-learn">
          <Icon name="medal" size={18} />
          <span>{rank.name}</span>
        </p>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-4">
        <ProgressRing
          value={progress.xpToday}
          max={goal}
          label="XP today"
          valueText={`${progress.xpToday} of ${goal} XP`}
        >
          <span className="text-xl font-bold leading-none">{progress.xpToday}</span>
          <span className="text-xs text-muted">of {goal} XP</span>
        </ProgressRing>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <p>{reached ? 'Daily goal reached. Nice work.' : `${goal - progress.xpToday} XP to today’s goal.`}</p>
          {progress.streak > 0 ? null : (
            <p className="text-muted">No streak yet. Finish a level or earn 10 XP today to start one.</p>
          )}
          {freezes > 0 ? (
            <p className="text-sm text-muted">{freezes === 1 ? '1 freeze saved' : `${freezes} freezes saved`}</p>
          ) : null}
        </div>
      </div>
      {repair ? (
        <p className="mt-4 rounded-xl border border-accent bg-accent-soft px-3 py-2 text-sm">
          {repair.answersToday >= repair.needed
            ? `Earn ${CONFIG.streak.qualifyingXp} XP today to repair your ${repair.length}-day streak.`
            : `Answer ${repair.needed} questions today to repair your ${repair.length}-day streak (${repair.needed - repair.answersToday} to go).`}
        </p>
      ) : null}
      <ul className="mt-4 flex flex-col gap-3">
        <DailyRow title="Daily mission" icon="flag" hue="correct" bonus={CONFIG.daily.bonus.mission} link={links.mission} />
        <DailyRow title="Daily challenge" icon="trophy" hue="challenge" bonus={CONFIG.daily.bonus.challenge} link={links.challenge} />
      </ul>
      <div className="mt-4 lg:hidden">
        <WeekChart xpByDay={progress.xpByDay} />
      </div>
      {rank.next ? (
        <p className="mt-4 text-sm text-muted lg:hidden">
          {rank.next.xp - progress.xpTotal} XP to {rank.next.name}
        </p>
      ) : null}
      {rank.next ? (
        <div
          role="progressbar"
          aria-label={`Progress to ${rank.next.name}`}
          aria-valuemin={rank.xp}
          aria-valuemax={rank.next.xp}
          aria-valuenow={progress.xpTotal}
          className="mt-1 h-2 overflow-hidden rounded-full bg-surface-2 lg:hidden"
        >
          <div
            className="fl-fill h-full rounded-full"
            style={{ width: `${Math.round(((progress.xpTotal - rank.xp) / (rank.next.xp - rank.xp)) * 100)}%` }}
          />
        </div>
      ) : null}
    </Card>
  );
}

function CourseCard({ course, progress }: { course: OutlineCourse; progress: Progress }) {
  const topics = topicsOf(course);
  const levels = topics.flatMap((t) => t.levels);
  const passed = levels.filter((l) => progress.levels[l.id]?.passed).length;
  return (
    <Card eyebrow="Your paper" title={course.title} className="lg:hidden">
      <p className="mt-1 text-sm text-muted">
        {topics.length === 1 ? '1 topic' : `${topics.length} topics`}
        {levels.length > 0 ? ` · ${passed} of ${levels.length} levels passed` : ''}
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <ButtonLink href={routes.course(course.id)} variant="secondary">
          Learn
        </ButtonLink>
        <ButtonLink href={routes.cards} variant="secondary">
          Cards
        </ButtonLink>
      </div>
    </Card>
  );
}
