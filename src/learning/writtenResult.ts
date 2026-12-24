// Apart from paperMarks.ts, which the pages that only list marks load.
import type { LongQuestion, McqQuestion, Question, SetQuestion } from '@/content/types';
import type { MockState } from './mockState';
import { countedGroups, objectiveIds } from './paperMarks';

/** One multiple-choice question of a paper, marked. */
export interface ChoiceRow {
  id: string;
  question: McqQuestion;
  /** The case it stands on, if any. */
  whole: SetQuestion | undefined;
  option: string | null;
  score: number;
  /** False in a case study beyond the number asked for. */
  counts: boolean;
  msSpent: number;
}

/** One written part of a paper. */
export interface WrittenRow {
  id: string;
  question: LongQuestion;
  /** Said to be finished on paper. */
  done: boolean;
  /** The learner's marking; null until it is done. */
  mark: { ticked: number[]; score: number } | null;
  counts: boolean;
  msSpent: number;
}

/** The parts of one numbered question (or case study), in paper order. */
export interface GroupResult {
  label: string;
  compulsory: boolean;
  counts: boolean;
  choices: ChoiceRow[];
  written: WrittenRow[];
}

export interface WrittenResult {
  score: number;
  outOf: number;
  choice: { score: number; outOf: number };
  written: { score: number; outOf: number };
  /** Written answers that count and are still to be marked. */
  toMark: number;
  /** The multiple-choice part. */
  objective: ChoiceRow[];
  groups: GroupResult[];
  /** The marks earned and set in each topic, of what counts and was marked: the first topic met first. */
  byTopic: { topicId: string; score: number; outOf: number }[];
  /** Questions of the paper that could not be rebuilt: never scored. */
  unavailable: number;
}

/** Marks a handed-in paper of Intermediate or Final from its questions, rebuilt (`rebuildMockQuestions`). */
export function writtenResult(state: MockState, byId: ReadonlyMap<string, Question>, cases: ReadonlyMap<string, SetQuestion>): WrittenResult {
  const { questionIds, paper } = state.started;
  if (!paper) throw new Error('This mock has no written paper');
  const answered = (id: string) => (state.answers[id]?.option ?? null) !== null;
  const counted = countedGroups(paper, answered);

  const choiceRow = (id: string, counts: boolean): ChoiceRow[] => {
    const question = byId.get(id);
    if (question?.kind !== 'mcq') return [];
    const option = state.answers[id]?.option ?? null;
    return [{ id, question, whole: cases.get(id), option, score: option === question.answer ? question.marks : 0, counts, msSpent: state.answers[id]?.msSpent ?? 0 }];
  };
  const writtenRow = (id: string, counts: boolean): WrittenRow[] => {
    const question = byId.get(id);
    if (question?.kind !== 'long') return [];
    return [{ id, question, done: answered(id), mark: state.marks[id] ?? null, counts, msSpent: state.answers[id]?.msSpent ?? 0 }];
  };

  const objective = objectiveIds({ questionIds, paper }).flatMap((id) => choiceRow(id, true));
  const groups = paper.groups.map((g, i): GroupResult => {
    const counts = counted[i] ?? false;
    return { label: g.label, compulsory: g.compulsory, counts, choices: g.ids.flatMap((id) => choiceRow(id, counts)), written: g.ids.flatMap((id) => writtenRow(id, counts)) };
  });

  const choices = [...objective, ...groups.flatMap((g) => g.choices)].filter((r) => r.counts);
  const parts = groups.flatMap((g) => g.written).filter((r) => r.counts);
  const choiceScore = choices.reduce((n, r) => n + r.score, 0);
  const writtenScore = parts.reduce((n, r) => n + (r.mark?.score ?? 0), 0);
  // What the multiple-choice part is out of does not depend on which case studies were chosen: all carry the same.
  const optional = paper.groups.filter((g) => !g.compulsory);
  const marksIn = (ids: readonly string[]) => ids.reduce((n, id) => n + (byId.get(id)?.kind === 'mcq' ? (byId.get(id)?.marks ?? 0) : 0), 0);
  const choiceOutOf =
    marksIn(objectiveIds({ questionIds, paper })) +
    marksIn(paper.groups.filter((g) => g.compulsory).flatMap((g) => g.ids)) +
    (optional.length > 0 ? (marksIn(optional.flatMap((g) => g.ids)) / optional.length) * paper.answerAny : 0);

  const topics = new Map<string, { topicId: string; score: number; outOf: number }>();
  const add = (topicId: string, score: number, outOf: number) => {
    const t = topics.get(topicId) ?? { topicId, score: 0, outOf: 0 };
    topics.set(topicId, { topicId, score: t.score + score, outOf: t.outOf + outOf });
  };
  for (const r of choices) add(r.question.topicId, r.score, r.question.marks);
  for (const r of parts) if (r.mark || !r.done) add(r.question.topicId, r.mark?.score ?? 0, r.question.steps.reduce((n, s) => n + s.marks, 0));

  return {
    score: choiceScore + writtenScore,
    outOf: paper.marks,
    choice: { score: choiceScore, outOf: choiceOutOf },
    written: { score: writtenScore, outOf: paper.marks - choiceOutOf },
    toMark: parts.filter((r) => r.done && !r.mark).length,
    objective,
    groups,
    byTopic: [...topics.values()],
    unavailable: questionIds.filter((id) => !byId.has(id)).length,
  };
}
