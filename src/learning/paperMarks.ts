import type { MockStartedPayload, StoredEvent, WrittenPaper } from '@/storage/types';
import { countedEvents } from './mockLog';
import { caseIdOf, mockStates } from './mockState';

type Started = Pick<MockStartedPayload, 'questionIds'> & { paper: WrittenPaper };

/** The ids of a paper that are in no group: the multiple-choice part. */
export function objectiveIds({ questionIds, paper }: Started): string[] {
  const grouped = new Set(paper.groups.flatMap((g) => g.ids));
  return questionIds.filter((id) => !grouped.has(id));
}

/**
 * Which of a paper's groups count: the compulsory ones, and of the others the first `answerAny` answered, in paper
 * order, as an examiner stops at the number asked for. `answered` says whether a question has an answer.
 */
export function countedGroups(paper: WrittenPaper, answered: (questionId: string) => boolean): boolean[] {
  let left = paper.answerAny;
  return paper.groups.map((g) => {
    if (g.compulsory) return true;
    if (left === 0 || !g.ids.some(answered)) return false;
    left -= 1;
    return true;
  });
}

/**
 * How many of a paper's questions are still to be answered to do all it asks: every open part of the multiple choice
 * and of the groups that count, and, for each optional question not begun yet, the parts of the next one in the paper.
 */
export function unansweredIn(started: Started, answered: (questionId: string) => boolean): number {
  const { questionIds, paper } = started;
  const counts = countedGroups(paper, answered);
  const begun = paper.groups.filter((g, i) => !g.compulsory && counts[i]).length;
  const next = paper.groups.filter((g, i) => !g.compulsory && !counts[i] && !g.ids.some(answered)).slice(0, paper.answerAny - begun);
  const wanted = [...objectiveIds(started), ...paper.groups.filter((_, i) => counts[i]).flatMap((g) => g.ids), ...next.flatMap((g) => g.ids)];
  return wanted.filter((id) => questionIds.includes(id) && !answered(id)).length;
}

/** What a handed-in paper earned, read from the log alone (no topic is loaded). */
export interface PaperTotals {
  score: number;
  outOf: number;
  /** Written answers given that count and are not marked yet. */
  toMark: number;
}

/**
 * The marks of every handed-in mock that carries a `paper`, by mock id: its multiple-choice marks from the attempts
 * written at the hand-in, and its written marks as the learner gave them.
 */
export function paperTotals(log: readonly StoredEvent[]): Map<string, PaperTotals> {
  const events = countedEvents(log);
  const attempts = new Map<string, StoredEvent<'attempt'>['payload']>();
  for (const e of events) {
    if (e.type !== 'attempt') continue;
    const p = (e as StoredEvent<'attempt'>).payload;
    const key = `${p.sessionId}|${p.questionId}`;
    if (!attempts.has(key)) attempts.set(key, p);
  }
  const totals = new Map<string, PaperTotals>();
  for (const m of mockStates(events)) {
    const { paper, mockId, questionIds } = m.started;
    if (!paper || !m.submitted) continue;
    const answered = (id: string) => (m.answers[id]?.option ?? null) !== null;
    const counts = countedGroups(paper, answered);
    const counted = [...objectiveIds({ questionIds, paper }), ...paper.groups.flatMap((g, i) => (counts[i] ? g.ids : []))];
    let score = 0;
    let toMark = 0;
    // A case is one attempt for all its questions, so it is read once.
    for (const id of new Set(counted.map(caseIdOf))) {
      const attempt = attempts.get(`${mockId}|${id}`);
      if (m.marks[id]) score += m.marks[id].score;
      else if (attempt && attempt.kind !== 'long') score += attempt.result.score;
      else if (m.answers[id]?.option === 'done') toMark += 1;
    }
    totals.set(mockId, { score, outOf: paper.marks, toMark });
  }
  return totals;
}
