'use client';

import { useRouter } from 'next/navigation';
import { lazy, Suspense, useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { examOf, paperNumber, isHigher } from '@/content/exams';
import { CASE_STUDY_TOPIC, HIGHER_BLUEPRINT, type HigherCourseId, type WrittenShape } from '@/content/higherBlueprint';
import type { CourseId } from '@/content/types';
import { CONFIG } from '@/learning/config';
import { paperCoverage, type MockKind } from '@/learning/mock';
import { mockClock } from '@/learning/mockClock';
import { isObjectiveCourse, openMock, remainingMs, type MockState } from '@/learning/mockState';
import type { Learner } from '@/storage';
import { Button, ButtonLink } from '@/ui/components/Button';
import { courseById, courseTitle, topicsOf, type OutlineTopic } from '@/ui/outline';
import { routes } from '@/ui/routes';
import { usePageTitle } from '@/ui/shell/TopBar';
import { LoadingState } from '@/ui/store/StoreGate';
import { useRefresh, useSnapshot, useStore } from '@/ui/store/StoreProvider';
import { useRequiredLearner } from '@/ui/store/useRequiredLearner';
import { mockKindTitle, paperTimeText } from './mockTitles';

/** The past papers and their trend: loaded apart, after the hub. */
const MockHistory = lazy(() => import('./histories').then((m) => ({ default: m.MockHistory })));
const WrittenHistory = lazy(() => import('./histories').then((m) => ({ default: m.WrittenHistory })));

/** What every rehearsal states before it starts. */
const RULES = '−¼ for each wrong answer; skipped questions score 0; the clock cannot be paused.';
const WRITTEN_RULES = 'No mark is lost for a wrong answer. Long answers go on paper, and you mark them afterwards against the marking scheme. The clock cannot be paused.';
const CHOICE_RULES = 'No mark is lost for a wrong answer, so answer every question. The clock cannot be paused.';

type Objective = 'Q' | 'E';
/** Each objective paper alone, as the history takes it: the same array every render. */
const ONLY: Record<Objective, readonly Objective[]> = { Q: ['Q'], E: ['E'] };

/** The paper the hub opens on: the one in the link, else the learner's own; a Foundation learner on a paper without mocks starts on Paper 3. */
function firstPaper(paper: string | null, learner: Learner): CourseId {
  const exam = examOf(learner.courseId);
  const asked = exam.papers.find((c) => c === paper);
  if (asked) return asked;
  return exam.id === 'foundation' && !isObjectiveCourse(learner.courseId) ? 'Q' : learner.courseId;
}

/** The time now, by the mock clock, again every few seconds, for the time left on an open paper. */
function useMockNow(): number {
  const [now, setNow] = useState(() => mockClock.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(mockClock.now()), 5_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/**
 * The mock papers hub: choose a paper, see how much of it is ready, and start a full or practice
 * paper, a half paper, an MCQ sprint or a topic test, or resume the paper still open. Below, the
 * paper's past mocks and their trend.
 */
export function MockHub({ paper }: { paper: string | null }) {
  const active = useRequiredLearner();
  if (!active) return <LoadingState label="Getting things ready…" />;
  return <Hub learner={active.learner} initial={firstPaper(paper, active.learner)} />;
}

function Hub({ learner, initial }: { learner: Learner; initial: CourseId }) {
  usePageTitle('Mock papers');
  const id = useId();
  const [paper, setPaper] = useState<CourseId>(initial);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-[960px] flex-col gap-5">
      <header>
        <h1 className="text-2xl font-bold">Mock papers</h1>
        <p className="mt-1 text-muted">
          {examOf(learner.courseId).id === 'foundation'
            ? 'Exam-style papers: the real clock, −¼ marking, and a result that tells you what to practise.'
            : 'Exam-style papers: the real clock, case-based multiple choice, written answers with a choice, and a result that tells you what to practise.'}
        </p>
      </header>

      <section aria-labelledby={`${id}-paper`} className="flex flex-col gap-2">
        <h2 id={`${id}-paper`} className="text-lg font-semibold">
          Paper
        </h2>
        <div role="radiogroup" aria-labelledby={`${id}-paper`} className="flex flex-wrap gap-2">
          {examOf(learner.courseId).papers.map((c) => (
            <PaperChip key={c} name={`${id}-papers`} checked={paper === c} onSelect={() => setPaper(c)}>
              Paper {paperNumber(c)} · {courseTitle(c)}
            </PaperChip>
          ))}
        </div>
      </section>

      {isObjectiveCourse(paper) ? (
        <ObjectivePaper key={paper} learner={learner} courseId={paper} />
      ) : isHigher(paper) ? (
        <HigherPaper key={paper} learner={learner} courseId={paper} />
      ) : (
        <p className="fl-card border-dashed border-control p-4 text-muted">Written-paper mocks come later.</p>
      )}
    </div>
  );
}

const writtenText = (w: WrittenShape) => `Question 1 is compulsory; answer any ${w.answer} of the other ${w.set}.`;
/** A half of a paper: what the exam does with it. */
const HALF_NOTES: Partial<Record<HigherCourseId, string>> = {
  T: 'In the exam, 3A and 3B are one sitting of 3 hours: when you are ready, sit one after the other.',
  G: 'In the exam, 3A and 3B are one sitting of 3 hours: when you are ready, sit one after the other.',
  F: 'In the exam, 6A and 6B are one sitting of 3 hours: when you are ready, sit one after the other.',
  S: 'In the exam, 6A and 6B are one sitting of 3 hours: when you are ready, sit one after the other.',
};

/** The rehearsals of a paper of Intermediate or Final, sized from its blueprint. */
function higherRehearsals(courseId: HigherCourseId): Rehearsal[] {
  const { marks, objective, msPerMark, written, half } = HIGHER_BLUEPRINT[courseId];
  const size = (m: number) => `${m} marks · ${paperTimeText(Math.ceil((m * msPerMark) / 60_000) * 60_000)}`;
  const topic: Rehearsal = {
    kind: 'topic',
    title: 'Topic test',
    size: 'About 30 marks, at the exam’s pace',
    description: 'Cases, single questions and written answers from one topic you choose.',
    rules: WRITTEN_RULES,
  };
  const sprint: Rehearsal = {
    kind: 'sprint',
    title: 'MCQ sprint',
    size: size(objective),
    description: written ? 'The multiple-choice part of the paper alone, mostly on cases.' : 'Multiple choice on integrated cases, for a shorter sitting.',
    rules: CHOICE_RULES,
  };
  if (!written) {
    return [
      { kind: 'full', title: 'Full paper', size: size(marks), description: 'Five case studies of 25 marks, open book: answer any four. There is one set of five, so keep it for a true rehearsal.', rules: WRITTEN_RULES },
      { kind: 'half', title: 'Half paper', size: size(50), description: 'Two of the five case studies, both to be answered.', rules: WRITTEN_RULES },
      sprint,
      topic,
    ];
  }
  return [
    { kind: 'full', title: 'Full paper', size: size(marks), description: `${objective} marks of multiple choice, mostly on cases, then written questions. ${writtenText(written)}`, rules: WRITTEN_RULES },
    ...(half ? [{ kind: 'half' as const, title: 'Half paper', size: size(marks / 2), description: `The same shape in half the time. ${writtenText(half)}`, rules: WRITTEN_RULES }] : []),
    sprint,
    topic,
  ];
}

/** A paper of Intermediate or Final: its rehearsals and the mocks handed in. */
function HigherPaper({ learner, courseId }: { learner: Learner; courseId: HigherCourseId }) {
  const { events } = useSnapshot();
  const historyId = useId();
  const only = useMemo(() => [courseId], [courseId]);
  const outlined = courseById(courseId);
  const topics = outlined ? topicsOf(outlined) : [];
  const open = openMock(events, courseId);
  return (
    <>
      <p className="text-muted">
        {HALF_NOTES[courseId] ? `${HALF_NOTES[courseId]} ` : ''}The exam also gives 15 minutes to read the paper before the clock starts. Keep paper, a pen and your calculator ready.
      </p>
      <section aria-label="Rehearsals">
        <ul className="grid gap-3 sm:grid-cols-2">
          {higherRehearsals(courseId).map((r) => (
            <RehearsalCard
              key={r.kind}
              rehearsal={r}
              learner={learner}
              courseId={courseId}
              // The full case studies are sat as a paper, not as a topic.
              topics={r.kind === 'topic' ? topics.filter((t) => t.id !== CASE_STUDY_TOPIC) : topics}
              open={open}
            />
          ))}
        </ul>
      </section>
      <section aria-labelledby={historyId} className="flex flex-col gap-2">
        <h2 id={historyId} className="text-lg font-semibold">
          Your mock papers
        </h2>
        <Suspense fallback={<LoadingState label="Getting your papers ready…" />}>
          <WrittenHistory courseIds={only} />
        </Suspense>
      </section>
    </>
  );
}

/** A choice of paper: a real radio button drawn as a chip, so the row is one tab stop and the arrows move the choice. */
function PaperChip({ name, checked, onSelect, children }: { name: string; checked: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <label className="relative inline-flex max-w-full cursor-pointer">
      <input type="radio" name={name} checked={checked} onChange={onSelect} className="peer sr-only" />
      <span className="fl-chip max-w-full py-2 text-left break-words peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
        {children}
      </span>
    </label>
  );
}

/** One of the four rehearsals as the hub offers it. */
interface Rehearsal {
  kind: MockKind;
  title: string;
  /** Its size and time: "20 questions · 24 minutes". */
  size: string;
  description: string;
  rules: string;
}

const questionsSize = (questions: number) => `${questions} questions · ${paperTimeText(questions * CONFIG.mock.msPerQuestion)}`;

function ObjectivePaper({ learner, courseId }: { learner: Learner; courseId: Objective }) {
  const { events } = useSnapshot();
  const historyId = useId();
  const outlined = courseById(courseId);
  const topics = outlined ? topicsOf(outlined) : [];
  const coverage = paperCoverage(
    courseId,
    topics.map((t) => t.id),
  );
  const open = openMock(events, courseId);

  const { mock } = CONFIG;
  const rehearsals: Rehearsal[] = [
    {
      kind: 'full',
      title: coverage.chaptersLive === coverage.chaptersTotal ? 'Full paper' : `Practice paper (${coverage.fullCount} questions)`,
      size: questionsSize(coverage.fullCount),
      rules: RULES,
      description:
        coverage.chaptersLive === coverage.chaptersTotal
          ? 'The whole paper, chapter by chapter as the exam sets it.'
          : 'Every chapter ready so far, with as many questions as the exam gives each.',
    },
    { kind: 'half', title: 'Half paper', size: questionsSize(coverage.halfCount), rules: RULES, description: 'Half the questions of each chapter ready, in half the time.' },
    { kind: 'sprint', title: 'MCQ sprint', size: questionsSize(mock.sprintCount), rules: RULES, description: 'A short run across the chapters ready, weighted as the exam weights them.' },
    { kind: 'topic', title: 'Topic test', size: questionsSize(mock.topicCount), rules: RULES, description: 'Questions from one topic you choose.' },
  ];

  return (
    <>
      <p className="font-semibold">
        {coverage.chaptersLive} of {coverage.chaptersTotal} chapters ready
      </p>
      {coverage.chaptersLive === 0 ? (
        <p className="fl-card border-dashed border-control p-4 text-muted">No topics of this paper are ready yet.</p>
      ) : (
        <section aria-label="Rehearsals">
          <ul className="grid gap-3 sm:grid-cols-2">
            {rehearsals.map((r) => (
              <RehearsalCard key={r.kind} rehearsal={r} learner={learner} courseId={courseId} topics={topics} open={open} />
            ))}
          </ul>
        </section>
      )}
      <section aria-labelledby={historyId} className="flex flex-col gap-2">
        <h2 id={historyId} className="text-lg font-semibold">
          Your mock papers
        </h2>
        <Suspense fallback={<LoadingState label="Getting your papers ready…" />}>
          <MockHistory courseIds={ONLY[courseId]} />
        </Suspense>
      </section>
    </>
  );
}

/** A rehearsal: what it is, its size and time, the rules, and a way to start it (or to resume the paper open). */
function RehearsalCard({
  rehearsal,
  learner,
  courseId,
  topics,
  open,
}: {
  rehearsal: Rehearsal;
  learner: Learner;
  courseId: Objective | HigherCourseId;
  topics: OutlineTopic[];
  open: MockState | null;
}) {
  const id = useId();
  const { kind, title, size, description, rules } = rehearsal;
  const [topicId, setTopicId] = useState(topics[0]?.id ?? '');
  const start = useStartMock(learner, courseId);

  let action: ReactNode;
  if (open?.started.kind === kind) {
    action = <ResumeLink mock={open} />;
  } else if (open) {
    action = <p className="text-sm text-muted">One paper at a time. Finish or hand in the paper that is open first: {mockKindTitle(open.started)}.</p>;
  } else {
    action = (
      <>
        {start.failed ? (
          <p role="alert" className="text-sm">
            The paper could not be set. Check your connection, then try again.
          </p>
        ) : null}
        <Button aria-busy={start.busy} disabled={start.busy} onClick={() => void start.run(kind, kind === 'topic' ? topicId : undefined, topics)}>
          Start<span className="sr-only"> {title.toLowerCase()}</span>
        </Button>
        {/* The live region stays in place for screen readers, but takes no room under Start until it speaks. */}
        <p role="status" className={start.busy ? 'text-sm text-muted' : 'sr-only'}>
          {start.busy ? 'Setting the paper…' : ''}
        </p>
      </>
    );
  }

  return (
    <li className="fl-card flex min-w-0 flex-col gap-2 p-4">
      <h2 className="text-lg font-semibold leading-snug break-words">
        {title}
      </h2>
      <p className="font-semibold">{size}</p>
      <p className="text-sm text-muted">{description}</p>
      <p className="text-sm">{rules}</p>
      {kind === 'topic' && !open ? (
        <div className="flex flex-col gap-1">
          <label htmlFor={`${id}-topic`} className="text-sm font-semibold">
            Topic
          </label>
          <select
            id={`${id}-topic`}
            value={topicId}
            onChange={(e) => setTopicId(e.target.value)}
            className="min-h-11 w-full min-w-0 rounded-xl border border-control bg-surface px-3 py-2 text-base"
          >
            {topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <div className="mt-auto flex flex-col items-start gap-2 pt-1">{action}</div>
    </li>
  );
}

/** "Resume: N min left" to the open paper; once its time is up, the way to its result. */
function ResumeLink({ mock }: { mock: MockState }) {
  const now = useMockNow();
  const left = remainingMs(mock, now);
  if (left <= 0) return <ButtonLink href={routes.mockRun(mock.started.mockId)}>Time up: see the result</ButtonLink>;
  return <ButtonLink href={routes.mockRun(mock.started.mockId)}>Resume: {Math.ceil(left / 60_000)} min left</ButtonLink>;
}

/**
 * Sets a mock of `kind` on the paper from its live topics (only `topicId` for a topic test) and opens
 * it. The planning and mock code load only when a paper is started.
 */
function useStartMock(learner: Learner, courseId: Objective | HigherCourseId) {
  const store = useStore();
  const { events } = useSnapshot();
  const refresh = useRefresh();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const run = async (kind: MockKind, topicId: string | undefined, topics: readonly OutlineTopic[]) => {
    setBusy(true);
    setFailed(false);
    try {
      const [{ loadTopic }, { startMock }] = await Promise.all([import('@/learning/load'), import('@/ui/store/mockActions')]);
      const ids = kind === 'topic' && topicId ? [topicId] : topics.map((t) => t.id);
      const liveTopics = await Promise.all(ids.map((tid) => loadTopic(tid)));
      const input = { kind, ...(kind === 'topic' && topicId ? { topicId } : {}), liveTopics, seed: crypto.randomUUID() };
      let plan;
      if (isObjectiveCourse(courseId)) {
        const { planMock } = await import('@/learning/mock');
        plan = planMock({ ...input, courseId });
      } else {
        const { planWrittenMock, seenTemplates } = await import('@/learning/writtenMock');
        plan = planWrittenMock({ ...input, courseId, seen: seenTemplates(events, courseId) });
      }
      const mockId = await startMock(store, learner, plan);
      await refresh();
      router.push(routes.mockRun(mockId));
    } catch (error) {
      console.error('Could not set the mock paper.', error);
      setFailed(true);
      setBusy(false);
    }
  };
  return { busy, failed, run };
}
