import { BLUEPRINT } from '@/content/blueprint';
import type { CourseId, Question, SetQuestion } from '@/content/types';
import type { MockStartedPayload, StoredEvent } from '@/storage/types';
import { topicOfAttempt } from './conceptKey';
import { rebuildQuestions } from './ladder';
import type { LoadedTopic } from './load';

/** One question's answer in a mock as it stands: the latest change wins. */
export interface MockAnswer {
  /** The option chosen; null when none is (never chosen, or cleared). */
  option: string | null;
  marked: boolean;
  /** Time spent on the question, in all. */
  msSpent: number;
}

/** A mock paper as its events tell it. */
export interface MockState {
  started: MockStartedPayload;
  /** Keyed by question id; only questions of the paper, and only changes made by the deadline and before it was handed in. */
  answers: Record<string, MockAnswer>;
  /** The first hand-in; null while the paper is open. */
  submitted: { reason: 'submit' | 'time'; at: number } | null;
  /** The learner's marking of the written answers, by question id: only once handed in, and only of answers given. */
  marks: Record<string, { ticked: number[]; score: number }>;
}

/** Right, wrong and skipped answers of a group of questions, and the net mark (+1, −¼, 0). */
export interface MockTally {
  right: number;
  wrong: number;
  skipped: number;
  net: number;
}

export interface MockQuestionResult {
  questionId: string;
  /** Null when the question was not answered (skipped, cleared or out of time). */
  correct: boolean | null;
  option: string | null;
  msSpent: number;
  marked: boolean;
  topicId: string;
  /** The blueprint chapter of the question's topic; '' when the topic is in none. */
  chapterId: string;
}

export interface MockResult extends MockTally {
  /** The chapters with a question in the paper, in paper order. */
  byChapter: (MockTally & { chapterId: string })[];
  /** The topics with a question in the paper, in the order they first come. */
  byTopic: (MockTally & { topicId: string })[];
  /** The paper's questions that could be rebuilt, in paper order. */
  perQuestion: MockQuestionResult[];
  /** Questions of the paper that were not given (changed or gone since it was set): never scored. */
  unavailable: string[];
}

/** The net mark of an MCQ paper: +1 for a right answer, −¼ for a wrong one, 0 for a skip. */
export const netMark = (right: number, wrong: number): number => right - 0.25 * wrong;

/**
 * Every mock paper in `events` (the newest first), each with its answers and hand-in. An answer or
 * hand-in naming a mock that was never started is ignored, as is an answer to a question not in the
 * paper, one made after the deadline, and anything after the first hand-in.
 */
export function mockStates(events: readonly StoredEvent[]): MockState[] {
  const byId = new Map<string, MockState>();
  for (const e of events) {
    if (e.type === 'mock_started') {
      const started = (e as StoredEvent<'mock_started'>).payload;
      if (!byId.has(started.mockId)) byId.set(started.mockId, { started, answers: {}, submitted: null, marks: {} });
    } else if (e.type === 'mock_answer') {
      const a = (e as StoredEvent<'mock_answer'>).payload;
      const state = byId.get(a.mockId);
      if (!state || state.submitted || e.at > state.started.deadline || !state.started.questionIds.includes(a.questionId)) continue;
      state.answers[a.questionId] = { option: a.option, marked: a.marked, msSpent: a.msSpent };
    } else if (e.type === 'mock_submitted') {
      const s = (e as StoredEvent<'mock_submitted'>).payload;
      const state = byId.get(s.mockId);
      if (state && !state.submitted) state.submitted = { reason: s.reason, at: s.at };
    } else if (e.type === 'mock_marked') {
      const m = (e as StoredEvent<'mock_marked'>).payload;
      const state = byId.get(m.mockId);
      if (state?.submitted && (state.answers[m.questionId]?.option ?? null) !== null) state.marks[m.questionId] = { ticked: m.ticked, score: m.score };
    }
  }
  // Newest first; the sort is stable, so mocks started at the same moment are the later-logged first.
  return [...byId.values()].reverse().sort((x, y) => y.started.startedAt - x.started.startedAt);
}

/** The paper's mock still open (started and not handed in), or null. There is at most one per paper. */
export function openMock(events: readonly StoredEvent[], courseId: CourseId): MockState | null {
  return mockStates(events).find((m) => m.started.courseId === courseId && m.submitted === null) ?? null;
}

/**
 * Time left on the paper at `now` (at the hand-in, once handed in): never below 0 and never more than
 * the paper's time, whatever the device clock says. Pass the mock clock's time (`mockClock`).
 */
export function remainingMs(state: MockState, now: number): number {
  const { startedAt, deadline } = state.started;
  const end = state.submitted ? Math.min(now, state.submitted.at) : now;
  return Math.min(Math.max(0, deadline - startedAt), Math.max(0, deadline - end));
}

const GEN_ID = /^gen:(.+):(\d+):(\d+)$/;

/** The question an id stands on: the case itself for a question of a case (`<case id>#2`), else the id. */
export const caseIdOf = (questionId: string): string => questionId.replace(/#\d+$/, '');

/**
 * The questions of a stored mock rebuilt from the loaded topics. Unlike practice, a question whose
 * template's version moved on since the paper was set is not rebuilt (it would be another question):
 * it is `changed`. One whose topic or template is gone, or that cannot be rebuilt, is `missing`.
 * Neither kind is scored. A question of a case is rebuilt with its case, which `cases` gives by the question's id.
 */
export function rebuildMockQuestions(
  topics: readonly LoadedTopic[],
  questionIds: readonly string[],
): { questions: Question[]; cases: Map<string, SetQuestion>; changed: string[]; missing: string[] } {
  const questions: Question[] = [];
  const cases = new Map<string, SetQuestion>();
  /** Each case is built once for all its questions. */
  const built = new Map<string, Question | undefined>();
  const changed: string[] = [];
  const missing: string[] = [];
  for (const id of questionIds) {
    const baseId = caseIdOf(id);
    const gen = GEN_ID.exec(baseId);
    const topicId = topicOfAttempt({ questionId: id });
    const topic = topics.find((t) => t.pack.topic.id === topicId);
    const template = gen ? topic?.templates.find((t) => t.id === gen[1]) : undefined;
    if (gen && template && template.version !== Number(gen[2])) {
      changed.push(id);
      continue;
    }
    if (!built.has(baseId)) built.set(baseId, topic ? rebuildQuestions(topic.pack, topic.templates, [baseId]).questions[0] : undefined);
    const base = built.get(baseId);
    const question = baseId === id ? base : base?.kind === 'set' ? base.items.find((item) => item.id === id) : undefined;
    if (!question) {
      missing.push(id);
      continue;
    }
    questions.push(question);
    if (base?.kind === 'set' && base !== question) cases.set(id, base);
  }
  return { questions, cases, changed, missing };
}

/** The two objective papers of Foundation. Every other mock has written answers and carries its `paper`. */
export const isObjectiveCourse = (courseId: CourseId): courseId is 'Q' | 'E' => courseId === 'Q' || courseId === 'E';

/** The blueprint chapter of `topicId` in the paper, or '' when it is in none. */
function chapterOfTopic(courseId: 'Q' | 'E', topicId: string): string {
  return BLUEPRINT[courseId].find((c) => c.topicIds.includes(topicId))?.id ?? '';
}

function tallyOf(rows: readonly MockQuestionResult[]): MockTally {
  const right = rows.filter((r) => r.correct === true).length;
  const wrong = rows.filter((r) => r.correct === false).length;
  return { right, wrong, skipped: rows.length - right - wrong, net: netMark(right, wrong) };
}

function groupBy(rows: readonly MockQuestionResult[], key: (r: MockQuestionResult) => string): Map<string, MockQuestionResult[]> {
  const groups = new Map<string, MockQuestionResult[]>();
  for (const r of rows) groups.set(key(r), [...(groups.get(key(r)) ?? []), r]);
  return groups;
}

/**
 * The marks of a mock: each of its questions found in `questions` (rebuilt, see
 * `rebuildMockQuestions`) is right, wrong or skipped by its latest answer; one with no option is
 * skipped, never wrong. Questions not in `questions` are `unavailable` and count nothing.
 */
export function mockResult(state: MockState, questions: readonly Question[]): MockResult {
  const { courseId, questionIds } = state.started;
  if (!isObjectiveCourse(courseId)) throw new Error(`A mock of ${courseId} is marked by writtenResult`);
  const perQuestion: MockQuestionResult[] = [];
  const unavailable: string[] = [];
  for (const questionId of questionIds) {
    const q = questions.find((candidate) => candidate.id === questionId);
    if (!q) {
      unavailable.push(questionId);
      continue;
    }
    const answer = state.answers[questionId];
    const option = answer?.option ?? null;
    perQuestion.push({
      questionId,
      // Marked as an MCQ is (the option against the answer); a question of any other kind never comes in a mock.
      correct: option === null ? null : q.kind === 'mcq' && option === q.answer,
      option,
      msSpent: answer?.msSpent ?? 0,
      marked: answer?.marked ?? false,
      topicId: q.topicId,
      chapterId: chapterOfTopic(courseId, q.topicId),
    });
  }
  const chapters = groupBy(perQuestion, (r) => r.chapterId);
  const order = BLUEPRINT[courseId].map((c) => c.id);
  const byChapter = [...chapters]
    .sort(([a], [b]) => (order.indexOf(a) + 1 || Infinity) - (order.indexOf(b) + 1 || Infinity))
    .map(([chapterId, rows]) => ({ chapterId, ...tallyOf(rows) }));
  const byTopic = [...groupBy(perQuestion, (r) => r.topicId)].map(([topicId, rows]) => ({ topicId, ...tallyOf(rows) }));
  return { ...tallyOf(perQuestion), byChapter, byTopic, perQuestion, unavailable };
}
