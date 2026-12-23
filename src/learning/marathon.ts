import type { CourseId, Difficulty, Question } from '@/content/types';
import { makeRng } from '@/generators/rng';
import type { StoredEvent } from '@/storage/types';
import { conceptKey } from './conceptKey';
import { CONFIG } from './config';
import { drawGenerated, spentTemplates } from './ladder';
import type { LoadedTopic } from './load';
import { weightedIndex } from './practice';
import { practiceLevelId } from './practiceId';
import type { Progress } from './progress';

/** `mixed` adapts to the learner as the run goes; the others keep to one difficulty. */
export type MarathonDifficulty = 'mixed' | Difficulty;

export interface MarathonScope {
  courseId: CourseId;
  /** The topics the run draws from: one topic, or every topic of the paper. */
  topicIds: string[];
  /** The ticked sub-topics (concept keys) of a one-topic run; null is the whole scope. */
  conceptKeys: string[] | null;
  difficulty: MarathonDifficulty;
  /** Negative marking: only MCQs are served. */
  negative: boolean;
}

/** Negative marking (+1 right, −¼ wrong, 0 for a skip) is offered only on some papers, and only where the scope has an MCQ. */
export const negativeMarkingOffered = (courseId: CourseId): boolean => CONFIG.marathon.negativePapers.includes(courseId);

/** One answer of the run so far, as `nextMarathonBatch` wants it. */
export interface MarathonAnswer {
  questionId: string;
  /** `conceptKey` of the question's concept. */
  conceptKey: string;
  correct: boolean;
  /**
   * Skipped or timed out. It counts as a miss for the difficulty of a mixed run, but not for the
   * concept's weight: leaving a question is not evidence of weakness in its idea.
   */
  unanswered?: boolean;
}

const LADDER: readonly Difficulty[] = ['easy', 'medium', 'complex'];

/**
 * `practice:marathon:<scope>`, where the scope is the topic id when the run is over one topic and
 * the paper otherwise, with `~neg` added in negative mode. The ticked sub-topics are not part of it.
 */
export function marathonLevelId(s: Pick<MarathonScope, 'courseId' | 'topicIds' | 'negative'>): string {
  const only = s.topicIds.length === 1 ? s.topicIds[0] : undefined;
  return `${practiceLevelId('marathon', only ?? s.courseId)}${s.negative ? '~neg' : ''}`;
}

/**
 * How hard the next question of a mixed run is, from the answers so far: it starts easy, goes one
 * step up after every `stepUpAfter` right answers in a row, and one step down after every miss (a
 * skip or timeout is a miss here).
 */
export function marathonDifficulty(answers: readonly { correct: boolean }[]): Difficulty {
  let level = 0;
  let streak = 0;
  for (const a of answers) {
    if (!a.correct) {
      level = Math.max(0, level - 1);
      streak = 0;
    } else if (++streak >= CONFIG.marathon.stepUpAfter) {
      level = Math.min(LADDER.length - 1, level + 1);
      streak = 0;
    }
  }
  return LADDER[level] as Difficulty;
}

/**
 * How much a concept (by `conceptKey`) is wanted: 101 less its mastery (0 to 100), more again for
 * every miss on it in this run and less for every right answer, never below `floor`. A skip or
 * timeout (`unanswered`) leaves it as it was.
 */
export function conceptWeight(
  key: string,
  mastery: number,
  answers: readonly { conceptKey: string; correct: boolean; unanswered?: boolean }[],
): number {
  const { missBoost, correctRelief, floor } = CONFIG.marathon.weight;
  let weight = 101 - Math.min(100, Math.max(0, mastery));
  for (const a of answers) if (a.conceptKey === key && !a.unanswered) weight += a.correct ? -correctRelief : missBoost;
  return Math.max(floor, weight);
}

/** The items of the difficulty wanted; when `fallback` and there are none, those of the nearest difficulty that has any. */
function atDifficulty<T extends { difficulty: Difficulty }>(items: readonly T[], wanted: Difficulty, fallback: boolean): T[] {
  const exact = items.filter((x) => x.difficulty === wanted);
  if (exact.length > 0 || !fallback) return exact;
  const at = LADDER.indexOf(wanted);
  const nearest = [...LADDER].sort((a, b) => Math.abs(LADDER.indexOf(a) - at) - Math.abs(LADDER.indexOf(b) - at));
  for (const d of nearest) {
    const found = items.filter((x) => x.difficulty === d);
    if (found.length > 0) return found;
  }
  return [];
}

/** The template id inside a generated question id (`gen:<templateId>:<version>:<seed>`). */
const templateOfId = (questionId: string | undefined): string | undefined => /^gen:(.+):\d+:\d+$/.exec(questionId ?? '')?.[1];

/**
 * The next `CONFIG.marathon.batch` questions of a run (fewer when the scope runs out, none when
 * nothing can be served: the run is over). Ask again when the last question of the batch has been
 * answered, passing every answer so far. A pure function of its arguments, so the same run always
 * goes the same way.
 *
 * Every `handwrittenEvery`-th question of the run is a hand-written one the run has not asked yet,
 * while the scope has any; the others are generated. The difficulty is the fixed one, or, in a mixed
 * run, the one the answers so far call for (`marathonDifficulty`; the nearest the scope has when it
 * has none of it). A concept is drawn by `conceptWeight` (the mastery in `progress` and the answers
 * of the run), then one of its templates, not the one just used when there is another. A fixed
 * difficulty serves only that difficulty. Negative mode serves only MCQs. Every question has a seed
 * and an id the run has not used.
 */
export function nextMarathonBatch(
  scope: MarathonScope,
  packs: LoadedTopic[],
  progress: Progress,
  answered: readonly MarathonAnswer[],
  seed: string,
): Question[] {
  const keys = scope.conceptKeys === null ? null : new Set(scope.conceptKeys);
  const wanted =
    scope.difficulty === 'mixed'
      ? { difficulty: marathonDifficulty(answered), fixed: false }
      : { difficulty: scope.difficulty, fixed: true };
  const servable = (x: { topicId: string; conceptId: string; kind: Question['kind'] }) =>
    (keys === null || keys.has(conceptKey(x.topicId, x.conceptId))) && (!scope.negative || x.kind === 'mcq');
  const inScope = packs.filter((p) => scope.topicIds.includes(p.pack.topic.id));
  const handwritten = inScope.flatMap(({ pack }) => pack.handwritten.filter(servable));
  const templates = inScope.flatMap(({ templates: all, pack }) => all.filter((t) => t.topicId === pack.topic.id && servable(t)));

  const weightOf = (x: { topicId: string; conceptId: string }) => {
    const key = conceptKey(x.topicId, x.conceptId);
    return conceptWeight(key, progress.conceptMastery[key]?.value ?? 0, answered);
  };
  const rng = makeRng(`${seed}:${answered.length}`);
  const used = new Set(answered.map((a) => a.questionId));
  const spent = spentTemplates(used);
  let lastTemplateId = templateOfId(answered[answered.length - 1]?.questionId);
  const batch: Question[] = [];

  while (batch.length < CONFIG.marathon.batch) {
    const position = answered.length + batch.length;
    const authored = atDifficulty(handwritten.filter((q) => !used.has(q.id)), wanted.difficulty, !wanted.fixed);
    const generated = atDifficulty(templates.filter((t) => !(t.fixed && spent.has(t.id))), wanted.difficulty, !wanted.fixed);
    const authoredTurn = (position + 1) % CONFIG.marathon.handwrittenEvery === 0;

    let question: Question;
    if (authored.length > 0 && (authoredTurn || generated.length === 0)) {
      question = authored[weightedIndex(authored.map(weightOf), rng)] as Question;
    } else if (generated.length > 0) {
      const fresh = generated.filter((t) => t.id !== lastTemplateId);
      const candidates = fresh.length > 0 ? fresh : generated;
      const concepts = [...new Map(candidates.map((t) => [conceptKey(t.topicId, t.conceptId), t])).values()];
      const chosen = concepts[weightedIndex(concepts.map(weightOf), rng)] as (typeof concepts)[number];
      const own = candidates.filter((t) => t.topicId === chosen.topicId && t.conceptId === chosen.conceptId);
      question = drawGenerated([rng.pick(own)], 1, rng, used, 'Marathon')[0] as Question;
    } else {
      break;
    }
    used.add(question.id);
    batch.push(question);
    lastTemplateId = question.templateId;
    spent.add(question.templateId);
  }
  return batch;
}

type ServableItem = { topicId: string; conceptId: string; kind: Question['kind'] };

/** The hand-written questions and templates of a loaded topic that belong to that topic. */
function itemsOf({ pack, templates }: LoadedTopic): ServableItem[] {
  return [...pack.handwritten, ...templates.filter((t) => t.topicId === pack.topic.id)];
}

/** True when the scope (its topics, among those `packs` holds, and its ticked concepts) has an MCQ to serve: what negative marking needs. */
export function scopeHasMcq(scope: Pick<MarathonScope, 'topicIds' | 'conceptKeys'>, packs: readonly LoadedTopic[]): boolean {
  const keys = scope.conceptKeys === null ? null : new Set(scope.conceptKeys);
  return packs
    .filter((p) => scope.topicIds.includes(p.pack.topic.id))
    .some((p) => itemsOf(p).some((x) => x.kind === 'mcq' && (keys === null || keys.has(conceptKey(x.topicId, x.conceptId)))));
}

/** The concepts of a topic with something a marathon can serve (only MCQs when `mcqOnly`), in pack order. */
export function scopeConcepts(loaded: LoadedTopic, mcqOnly: boolean): { id: string; title: string }[] {
  const items = itemsOf(loaded).filter((x) => !mcqOnly || x.kind === 'mcq');
  return loaded.pack.concepts.filter((c) => items.some((x) => x.conceptId === c.id)).map((c) => ({ id: c.id, title: c.title }));
}

/** One run of a marathon: the answers of one session. A skip or timeout is not answered. */
export interface MarathonRun {
  sessionId: string;
  levelId: string;
  answered: number;
  /** Answered fully right. */
  correct: number;
  /** +1 for every right MCQ, −¼ for every wrong one (the score negative marking gives). */
  net: number;
  /** When the last answer was recorded. */
  at: number;
}

/** The runs of a marathon level, from the stored events, in the order they began. */
export function marathonRuns(events: readonly StoredEvent[], levelId: string): MarathonRun[] {
  const runs = new Map<string, MarathonRun>();
  for (const e of events) {
    if (e.type !== 'attempt') continue;
    const { payload } = e as StoredEvent<'attempt'>;
    if (payload.levelId !== levelId) continue;
    const run = runs.get(payload.sessionId) ?? { sessionId: payload.sessionId, levelId, answered: 0, correct: 0, net: 0, at: e.at };
    const unanswered = payload.response.kind === 'skip' || payload.response.kind === 'timeout';
    if (!unanswered) run.answered += 1;
    if (payload.result.correct) run.correct += 1;
    if (payload.response.kind === 'mcq') run.net += payload.result.correct ? 1 : -0.25;
    run.at = Math.max(run.at, e.at);
    runs.set(payload.sessionId, run);
  }
  return [...runs.values()].map((r) => ({ ...r, net: Math.round(r.net * 100) / 100 }));
}

/**
 * The best of the runs: the most right answers, or in negative mode the highest net score. A tie goes
 * to the run that took fewer answers, then to the earlier one. Null when there are no runs.
 */
export function bestMarathonRun(runs: readonly MarathonRun[], negative: boolean): MarathonRun | null {
  const score = (r: MarathonRun) => (negative ? r.net : r.correct);
  let best: MarathonRun | null = null;
  for (const r of runs) {
    if (best === null || score(r) > score(best) || (score(r) === score(best) && r.answered < best.answered)) best = r;
  }
  return best;
}

/**
 * True when the run of `sessionId` beat the best of the runs before it (there has to be one), as
 * `bestMarathonRun` ranks runs: a run that only equals the best on every count does not take its place.
 */
export function isNewBestRun(runs: readonly MarathonRun[], sessionId: string, negative: boolean): boolean {
  const current = runs.find((r) => r.sessionId === sessionId);
  if (current === undefined) return false;
  const before = runs.filter((r) => r !== current);
  // Earlier runs come first in the list, so a tie goes to them.
  return before.length > 0 && bestMarathonRun([...before, current], negative) === current;
}
