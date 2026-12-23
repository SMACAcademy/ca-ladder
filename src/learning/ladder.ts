import type { Concept, LevelKind, LevelSpec, Question, TopicPack } from '@/content/types';
import { buildQuestion, SeedRejectedError, type Template } from '@/generators/api';
import { makeRng, type Rng } from '@/generators/rng';
import type { Progress } from './progress';

export interface SessionPlan {
  sessionId: string;
  levelId: string;
  levelKind: LevelKind;
  seed: string;
  questions: Question[];
  hintsOpen: boolean;
  timerSeconds?: number;
  passMark: number;
}

export const MAX_SEED = 2147483646;
/** Fresh seeds to try when a template rejects one (or a seed repeats) before giving up. */
const SEED_RETRIES = 10;

function matchingTemplates(templates: Template[], level: LevelSpec): Template[] {
  const { templateIds, difficulty, kinds, conceptIds } = level.source;
  if (!templateIds && !difficulty && !kinds && !conceptIds) return [];
  return templates.filter(
    (t) =>
      (!templateIds || templateIds.includes(t.id)) &&
      (!difficulty || difficulty.includes(t.difficulty)) &&
      (!kinds || kinds.includes(t.kind)) &&
      (!conceptIds || conceptIds.includes(t.conceptId)),
  );
}

/** A plan for `level` with the given identity and no questions yet. */
function planShell(level: LevelSpec, sessionId: string, seed: string): SessionPlan {
  return {
    sessionId,
    levelId: level.id,
    levelKind: level.kind,
    seed,
    questions: [],
    hintsOpen: level.hintsOpen ?? false,
    passMark: level.passMark,
    ...(level.timerSeconds === undefined ? {} : { timerSeconds: level.timerSeconds }),
  };
}

/**
 * Plans one run of a level. Deterministic for (learnerId, level, attemptNo): the seed is
 * `${learnerId}:${level.id}:${attemptNo}` and the session id is the same string.
 *
 * Lesson and cards levels have no questions. Question levels take their handwritten questions
 * first, then fill up with generated ones, going round the matching templates in a seeded order so
 * no template repeats until every one has been used.
 */
export function planSession(
  pack: TopicPack,
  templates: Template[],
  level: LevelSpec,
  learnerId: string,
  attemptNo: number,
): SessionPlan {
  if (level.source.topicIds) throw new Error('lookback levels arrive in Phase 3');

  const seed = `${learnerId}:${level.id}:${attemptNo}`;
  const plan = planShell(level, seed, seed);
  if (level.kind === 'lesson' || level.kind === 'cards') return plan;

  const rng = makeRng(seed);
  const questions: Question[] = [];

  const handwritten = (level.source.handwrittenIds ?? []).map((id) => {
    const q = pack.handwritten.find((h) => h.id === id);
    if (!q) throw new Error(`Level ${level.id} names unknown handwritten question '${id}'`);
    return q;
  });
  questions.push(...(handwritten.length > level.count ? rng.shuffle(handwritten).slice(0, level.count) : handwritten));

  const matching = matchingTemplates(templates, level);
  if (questions.length < level.count && matching.length === 0) {
    throw new Error(`Level ${level.id} has no questions to draw from (needs ${level.count}, found ${questions.length})`);
  }

  if (questions.length < level.count) {
    const order = rng.shuffle(matching);
    const used = new Set(questions.map((q) => q.id));
    questions.push(...drawGenerated(order, level.count - questions.length, rng, used, `Level ${level.id}`));
  }

  return { ...plan, questions };
}

/** The template ids of the generated questions among `ids`. */
export function spentTemplates(ids: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const id of ids) {
    const template = /^gen:(.+):\d+:\d+$/.exec(id)?.[1];
    if (template !== undefined) out.add(template);
  }
  return out;
}

/**
 * `order` and, when it holds fixed templates, every other template after it: a set drawn from it stays full although a
 * fixed template asked for twice is asked once. Left as it is otherwise.
 */
export function withSpares(order: readonly Template[], all: readonly Template[], rng: Rng): readonly Template[] {
  return order.some((t) => t.fixed) ? [...order, ...rng.shuffle(all)] : order;
}

/**
 * `count` generated questions, going round `order` (so no template repeats until each has been
 * used), each built from a fresh seed drawn from `rng` and with an id not in `used`. `used` gains
 * every id drawn. A `fixed` template gives one question at most (`used` counts); when only spent ones are left the
 * result is shorter than `count`. `label` names the caller in the error thrown when a template yields nothing usable.
 */
export function drawGenerated(order: readonly Template[], count: number, rng: Rng, used: Set<string>, label: string): Question[] {
  const drawn: Question[] = [];
  const spent = spentTemplates(used);
  let passed = 0; // templates passed over in a row, all spent
  for (let i = 0; drawn.length < count && passed < order.length; i++) {
    const template = order[i % order.length] as Template;
    if (template.fixed && spent.has(template.id)) {
      passed += 1;
      continue;
    }
    passed = 0;
    if (template.fixed) spent.add(template.id);
    let built: Question | null = null;
    for (let tries = 0; built === null && tries < SEED_RETRIES; tries++) {
      const questionSeed = rng.int(1, MAX_SEED);
      try {
        const candidate = buildQuestion(template, questionSeed).question;
        if (!used.has(candidate.id)) built = candidate;
      } catch (error) {
        if (!(error instanceof SeedRejectedError)) throw error;
      }
    }
    if (built === null) throw new Error(`${label}: template ${template.id} produced no usable question`);
    used.add(built.id);
    drawn.push(built);
  }
  return drawn;
}

/**
 * The pack's concepts grouped by the first ladder level whose questions use them (through its
 * matching templates or its handwritten questions), in ladder order, each concept once and in pack
 * order within its group. Concepts no level uses come last, under `level: null`. Empty groups are left out.
 */
export function conceptsByFirstLevel(pack: TopicPack, templates: Template[]): { level: LevelSpec | null; concepts: Concept[] }[] {
  const firstLevel = new Map<string, string>();
  for (const level of pack.ladder) {
    if (level.kind === 'lesson' || level.kind === 'cards' || level.source.topicIds) continue;
    const handwritten = new Set(level.source.handwrittenIds ?? []);
    const used = [
      ...matchingTemplates(templates, level).map((t) => t.conceptId),
      ...pack.handwritten.filter((q) => handwritten.has(q.id)).map((q) => q.conceptId),
    ];
    for (const conceptId of used) if (!firstLevel.has(conceptId)) firstLevel.set(conceptId, level.id);
  }
  const groups: { level: LevelSpec | null; concepts: Concept[] }[] = [];
  for (const level of [...pack.ladder, null]) {
    const concepts = pack.concepts.filter((c) => (firstLevel.get(c.id) ?? null) === (level?.id ?? null));
    if (concepts.length > 0) groups.push({ level, concepts });
  }
  return groups;
}

/** `gen:<templateId>:<version>:<seed>` */
const GEN_ID = /^gen:(.+):(\d+):(\d+)$/;

/**
 * Rebuilds the questions of a stored session from their ids, in the order given. Generated ids use
 * the stored seed with the current template version (the id then carries that version); ids whose
 * template or handwritten question no longer exists are returned in `missing`.
 */
export function rebuildSession(
  pack: TopicPack,
  templates: Template[],
  _level: LevelSpec,
  questionIds: string[],
): { questions: Question[]; missing: string[] } {
  return rebuildQuestions(pack, templates, questionIds);
}

/** `rebuildSession` without a level: the questions of `questionIds` rebuilt from the pack and templates. */
export function rebuildQuestions(pack: TopicPack, templates: Template[], questionIds: readonly string[]): { questions: Question[]; missing: string[] } {
  const questions: Question[] = [];
  const missing: string[] = [];
  for (const id of questionIds) {
    const gen = GEN_ID.exec(id);
    if (gen) {
      const template = templates.find((t) => t.id === gen[1]);
      if (!template) {
        missing.push(id);
        continue;
      }
      try {
        questions.push(buildQuestion(template, Number(gen[3])).question);
      } catch (error) {
        if (!(error instanceof SeedRejectedError)) throw error;
        missing.push(id);
      }
    } else {
      const q = pack.handwritten.find((h) => h.id === id);
      if (q) questions.push(q);
      else missing.push(id);
    }
  }
  return { questions, missing };
}

/**
 * The plan of a stored session: its identity and seed as stored, its questions rebuilt from the
 * stored ids (see `rebuildSession`), and the other settings read from the level. `missing` holds the
 * ids that could not be rebuilt.
 */
export function planFromStored(
  pack: TopicPack,
  templates: Template[],
  level: LevelSpec,
  stored: { sessionId: string; seed: string; questionIds: string[] },
): { plan: SessionPlan; missing: string[] } {
  const { questions, missing } = rebuildSession(pack, templates, level, stored.questionIds);
  return { plan: { ...planShell(level, stored.sessionId, stored.seed), questions }, missing };
}

/** The first two levels (lesson, cards) are always open; after that a level opens once the one before it is passed. */
export function isUnlocked(
  ladder: readonly Pick<LevelSpec, 'id'>[],
  levelId: string,
  progress: Progress,
  unlockAll: boolean,
): boolean {
  const index = ladder.findIndex((l) => l.id === levelId);
  if (index < 0) return false;
  if (index < 2 || unlockAll) return true;
  const previous = ladder[index - 1] as Pick<LevelSpec, 'id'>;
  return progress.levels[previous.id]?.passed === true;
}

const EPSILON = 1e-9;

/** 0 below the pass mark, 1 for a pass, 2 from 85%, 3 for full marks. */
export function starsFor(score: number, max: number, passMark: number): 0 | 1 | 2 | 3 {
  if (!(max > 0)) return 0;
  const ratio = score / max;
  if (ratio < passMark - EPSILON) return 0;
  if (ratio >= 1 - EPSILON) return 3;
  if (ratio >= 0.85 - EPSILON) return 2;
  return 1;
}
