import { CASE_STUDIES, CASE_STUDY_MARKS, CASE_STUDY_TOPIC, HIGHER_BLUEPRINT, type HigherCourseId, type HigherSection, type WrittenShape } from '@/content/higherBlueprint';
import type { SetQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { makeRng, type Rng } from '@/generators/rng';
import type { StoredEvent, WrittenPaper } from '@/storage/types';
import type { LoadedTopic } from './load';
import type { MockKind } from './mock';
import { mockStates } from './mockState';
import { weightedIndex } from './practice';

/** A mock of CA Intermediate or CA Final, ready to start. */
export interface WrittenPlan {
  kind: MockKind;
  courseId: HigherCourseId;
  topicId?: string;
  seed: string;
  /** The multiple-choice questions, then the parts of the written questions, as `paper` groups them. */
  questionIds: string[];
  durationMs: number;
  isFull: boolean;
  paper: WrittenPaper;
}

export interface WrittenMockInput {
  kind: MockKind;
  courseId: HigherCourseId;
  /** The topic of a topic test. */
  topicId?: string;
  liveTopics: readonly LoadedTopic[];
  seed: string;
  /** Templates earlier mocks of the paper asked (`seenTemplates`): left for last. */
  seen?: ReadonlySet<string>;
}

/** The templates the learner's mocks of a paper have asked so far. */
export function seenTemplates(events: readonly StoredEvent[], courseId: HigherCourseId): Set<string> {
  const ids = mockStates(events).filter((m) => m.started.courseId === courseId).flatMap((m) => m.started.questionIds);
  return new Set(ids.flatMap((id) => /^gen:(.+?):/.exec(id)?.[1] ?? []));
}

interface Item {
  template: Template;
  topicId: string;
  marks: number;
  /** The section's place in the blueprint. */
  section: number;
}

/** Candidate papers drawn; the one nearest to the section weights, with the least repeated, is set. */
const TRIES = 40;
/** How far a template asked before, or a topic already in the paper, is held back. */
const SEEN_WEIGHT = 0.02;
const REPEAT_WEIGHT = 0.1;
/** The most parts one written question has. */
const MOST_PARTS = 4;

/** One paper being drawn: what it has taken, and how far each section is from its share. */
class Draft {
  readonly used = new Set<Template>();
  readonly topics = new Map<string, number>();
  private readonly got: number[];
  private readonly shares: number[];
  private total = 0;
  private repeats = 0;

  constructor(
    private readonly rng: Rng,
    sections: readonly HigherSection[],
    private readonly target: number,
    private readonly seen: ReadonlySet<string>,
  ) {
    const sum = sections.reduce((n, s) => n + s.weight, 0) || 1;
    this.shares = sections.map((s) => s.weight / sum);
    this.got = sections.map(() => 0);
  }

  take(item: Item): Item {
    this.used.add(item.template);
    this.topics.set(item.topicId, (this.topics.get(item.topicId) ?? 0) + 1);
    this.got[item.section] = (this.got[item.section] ?? 0) + item.marks;
    this.total += item.marks;
    if (this.seen.has(item.template.id)) this.repeats += 1;
    return item;
  }

  /** One of `items` by the need of its section, not taken here; undefined when none is left. */
  pick(items: readonly Item[], not: readonly Item[] = []): Item | undefined {
    const open = items.filter((i) => !this.used.has(i.template) && !not.includes(i));
    if (open.length === 0) return undefined;
    const inSection = new Map<number, number>();
    for (const i of open) inSection.set(i.section, (inSection.get(i.section) ?? 0) + 1);
    const weights = open.map((i) => {
      const need = Math.max(0.01, (this.shares[i.section] ?? 0) - (this.got[i.section] ?? 0) / this.target);
      const repeat = this.topics.has(i.topicId) || not.some((n) => n.topicId === i.topicId) ? REPEAT_WEIGHT : 1;
      return (need / (inSection.get(i.section) ?? 1)) * repeat * (this.seen.has(i.template.id) ? SEEN_WEIGHT : 1);
    });
    return open[weightedIndex(weights, this.rng)];
  }

  /** Parts that add up to exactly `marks`, at most `MOST_PARTS` of them; null when what is left cannot make it. */
  pickSum(items: readonly Item[], marks: number): Item[] | null {
    /** How many parts of each size are still open. */
    const open = new Map<number, number>();
    for (const i of items) if (!this.used.has(i.template)) open.set(i.marks, (open.get(i.marks) ?? 0) + 1);
    const canMake = (left: number, parts: number): boolean => {
      if (left === 0) return true;
      if (parts === 0) return false;
      return [...open].some(([size, n]) => {
        if (n === 0 || size > left) return false;
        open.set(size, n - 1);
        const ok = canMake(left - size, parts - 1);
        open.set(size, n);
        return ok;
      });
    };
    const chosen: Item[] = [];
    let left = marks;
    while (left > 0) {
      // Only a size that leaves something the other parts can make up.
      const sizes = new Set<number>();
      for (const [size, n] of open) {
        if (n === 0 || size > left) continue;
        open.set(size, n - 1);
        if (canMake(left - size, MOST_PARTS - chosen.length - 1)) sizes.add(size);
        open.set(size, n);
      }
      const next = this.pick(items.filter((i) => sizes.has(i.marks)), chosen);
      if (!next) return null;
      chosen.push(next);
      open.set(next.marks, (open.get(next.marks) ?? 1) - 1);
      left -= next.marks;
    }
    return chosen.map((i) => this.take(i));
  }

  /** Lower is better: marks away from the sections' shares, topics asked again and templates seen before. */
  cost(): number {
    const off = this.got.reduce((n, g, i) => n + Math.abs(g / (this.total || 1) - (this.shares[i] ?? 0)), 0);
    const again = [...this.topics.values()].reduce((n, k) => n + (k - 1), 0);
    return off + again * 0.01 + this.repeats * 0.05;
  }
}

/** The multiple-choice part: cases for about four fifths of its marks, then single questions to make them up exactly. */
function drawObjective(draft: Draft, sets: readonly Item[], singles: readonly Item[], marks: number): Item[] | null {
  const chosen: Item[] = [];
  let left = marks;
  while (left >= 6 + marks * 0.1) {
    const next = draft.pick(sets.filter((s) => s.marks <= left - marks * 0.1), chosen);
    if (!next) break;
    chosen.push(draft.take(next));
    left -= next.marks;
  }
  while (left > 0) {
    const next = draft.pick(singles.filter((s) => s.marks <= left));
    if (!next) return null;
    chosen.push(draft.take(next));
    left -= next.marks;
  }
  return chosen;
}

const freshSeed = (rng: Rng) => rng.int(1, 2 ** 31 - 1);

/** The ids of an item's questions: every question of a case, or the question itself. */
function idsOf(item: Item, rng: Rng): string[] {
  const { question } = buildQuestion(item.template, freshSeed(rng));
  return question.kind === 'set' ? (question as SetQuestion).items.map((q) => q.id) : [question.id];
}

function itemsOf(input: WrittenMockInput): Item[] {
  const { sections } = HIGHER_BLUEPRINT[input.courseId];
  return input.liveTopics.flatMap(({ pack, templates }) => {
    const topicId = pack.topic.id;
    const section = sections.findIndex((s) => s.topicIds.includes(topicId));
    return section < 0 ? [] : templates.map((template) => ({ template, topicId, marks: template.marks, section }));
  });
}

/**
 * A mock of CA Intermediate or CA Final from the live topics, by `HIGHER_BLUEPRINT`:
 * - `full`: the exam's paper. Multiple choice, one compulsory written question and a choice among the others;
 *   for the open-book paper, five case studies of which four are answered.
 * - `half`: half of that (two case studies for the open-book paper). A paper of 50 marks has none.
 * - `sprint`: the multiple-choice part alone.
 * - `topic`: both cases, four single questions and two written answers of one topic.
 * The same input gives the same plan.
 */
export function planWrittenMock(input: WrittenMockInput): WrittenPlan {
  const { kind, courseId, seed, seen = new Set<string>() } = input;
  const shape = HIGHER_BLUEPRINT[courseId];
  const rng = makeRng(seed);
  const all = itemsOf(input);
  const plan = (objective: Item[], groups: { label: string; items: Item[]; compulsory: boolean }[], answerAny: number, marks: number): WrittenPlan => {
    const first = objective.flatMap((i) => idsOf(i, rng));
    const written = groups.map((g) => ({ label: g.label, ids: g.items.flatMap((i) => idsOf(i, rng)), compulsory: g.compulsory }));
    return {
      kind,
      courseId,
      ...(kind === 'topic' && input.topicId !== undefined ? { topicId: input.topicId } : {}),
      seed,
      questionIds: [...first, ...written.flatMap((g) => g.ids)],
      durationMs: Math.ceil((marks * shape.msPerMark) / 60_000) * 60_000,
      isFull: kind === 'full',
      paper: { marks, groups: written, answerAny },
    };
  };

  if (kind === 'topic') {
    const own = all.filter((i) => i.topicId === input.topicId);
    if (own.length === 0) throw new Error(`A topic test needs a topic of ${courseId}, not '${input.topicId ?? ''}'`);
    const draft = new Draft(rng, [], 1, seen);
    const take = (items: Item[], most: number) => {
      const out: Item[] = [];
      for (let next = draft.pick(items); next && out.length < most; next = draft.pick(items)) out.push(draft.take(next));
      return out;
    };
    const objective = [...take(own.filter((i) => i.template.kind === 'set'), 2), ...take(own.filter((i) => i.template.kind === 'mcq'), 4)];
    const written = take(own.filter((i) => i.template.kind === 'long'), 2);
    const marks = [...objective, ...written].reduce((n, i) => n + i.marks, 0);
    return plan(objective, written.map((i, n) => ({ label: `Question ${n + 1}`, items: [i], compulsory: true })), 0, marks);
  }

  if (shape.written === null && kind !== 'sprint') {
    const { set, answer } = CASE_STUDIES[kind];
    const own = all.filter((i) => i.topicId === CASE_STUDY_TOPIC);
    // Each case is followed by its written part.
    const studies = own.flatMap((item, at) => {
      const next = own[at + 1];
      return item.template.kind === 'set' && next?.template.kind === 'long' ? [[item, next]] : [];
    });
    const order = rng.shuffle(studies.map((_, n) => n));
    const picked = [...order.filter((n) => !seen.has(studies[n]?.[0]?.template.id ?? '')), ...order.filter((n) => seen.has(studies[n]?.[0]?.template.id ?? ''))];
    const chosen = picked.slice(0, set).sort((a, b) => a - b);
    if (chosen.length < set) throw new Error(`${courseId} needs ${set} case studies`);
    const groups = chosen.map((n) => ({ label: `Case ${n + 1}`, items: studies[n] ?? [], compulsory: set === answer }));
    return plan([], groups, set === answer ? 0 : answer, answer * CASE_STUDY_MARKS);
  }

  const items = all.filter((i) => i.topicId !== CASE_STUDY_TOPIC);
  const written: WrittenShape | null = kind === 'full' ? shape.written : kind === 'half' ? shape.half : null;
  if (kind !== 'sprint' && written === null) throw new Error(`${courseId} has no ${kind} paper`);
  const objectiveMarks = kind === 'half' ? shape.objective / 2 : shape.objective;
  const writtenMarks = written ? written.compulsory + written.answer * written.optional : 0;
  const setMarks = objectiveMarks + (written ? written.compulsory + written.set * written.optional : 0);

  let best: { cost: number; objective: Item[]; questions: Item[][] } | null = null;
  for (let attempt = 0; attempt < TRIES; attempt++) {
    const draft = new Draft(rng, shape.sections, setMarks, seen);
    const of = (k: Template['kind']) => items.filter((i) => i.template.kind === k);
    const questions: Item[][] = [];
    // The written questions first: their marks must add up exactly, so they need the widest choice.
    for (const marks of written ? [written.compulsory, ...Array.from({ length: written.set }, () => written.optional)] : []) {
      const parts = draft.pickSum(of('long'), marks);
      if (!parts) break;
      questions.push(parts);
    }
    if (written && questions.length < written.set + 1) continue;
    const objective = drawObjective(draft, of('set'), of('mcq'), objectiveMarks);
    if (!objective) continue;
    const cost = draft.cost();
    if (!best || cost < best.cost) best = { cost, objective, questions };
  }
  if (!best) throw new Error(`No ${kind} paper of ${courseId} could be set from these topics`);
  return plan(
    best.objective,
    best.questions.map((parts, n) => ({ label: `Question ${n + 1}`, items: parts, compulsory: n === 0 })),
    written?.answer ?? 0,
    objectiveMarks + writtenMarks,
  );
}
