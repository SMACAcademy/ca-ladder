/**
 * The compact way to write a topic of CA Intermediate or CA Final: one `src/content/<paper>/<ID>.pack.ts` file
 * that gives both the topic's pack and its question templates.
 *
 *     export const { pack, templates } = defineGuide('B07', { ... });
 *
 * Every question is a template, so all of the app's practice (levels, smart practice, marathon, mistakes) serves it:
 * - `mcq`, `tf`, `caseSet` and `long` are written once; the options change places from one run to the next, and no
 *   run asks the same one twice (`Template.fixed`).
 * - `calc` draws new figures each time from `vars`. Its `answer` and its `check` are two separate workings of the
 *   same figure, and the tests hold them against each other.
 *
 * The ladder is built from the questions given (see `ladderOf`). docs/authoring-guides.md is the writer's guide.
 */
import { formatPercent, formatRupees, isWhole, roundTo } from '@/engine/math/money';
import type { Template } from '@/generators/api';
import { mcqFromErrors } from '@/generators/errors';
import { makeRng, type Rng } from '@/generators/rng';
import { cardsLevel, lessonLevel, questionLevel } from './pack';
import { rich } from './rich';
import { SYLLABUS } from './syllabus';
import type {
  CommonError,
  CourseId,
  Difficulty,
  LessonBlock,
  LevelSpec,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  NumericUnit,
  Question,
  QuestionKind,
  SetQuestion,
  Table,
  TfQuestion,
  TopicPack,
} from './types';

// ------------------------------------------------------------------ what a writer gives

/** A wrong option: its text, the slip that leads to it, and why it is wrong. The first of a list is the usual slip. */
export type Wrong = [text: string, mistake: string, why: string];
/** A step of the working: its heading and its text. */
export type Work = [title: string, text: string];
type Three<T> = [T, T, T];

interface Common {
  /** The concept's id. */
  c: string;
  d: Difficulty;
  hint: string | string[];
  work: Work[];
  /** The rule behind the answer, in a sentence or two. */
  why: string;
  /** What the question takes as given (a rate, a rounding, the law it is under); else the topic's `under`. */
  note?: string | string[];
  marks?: number;
}

export interface McqSpec extends Common {
  ask: string;
  table?: Table;
  right: string;
  wrong: Three<Wrong>;
}

export interface TfSpec extends Common {
  ask: string;
  right: boolean;
  /** Why the statement is true or false. */
  reason: string;
  /** The slip behind the wrong verdict, and why it is wrong. */
  slip: [mistake: string, why: string];
}

type Vars<K extends string> = Record<K, number>;
type Draw = readonly number[];
/** A figure in a question: from `min` to `max` in steps of `step`, or one of a list. */
export const range = (min: number, max: number, step: number): Draw => {
  const out: number[] = [];
  for (let i = 0; min + i * step <= max + step * 1e-9; i++) out.push(roundTo(min + i * step, 6));
  return out;
};

export interface CalcSpec<K extends string> extends Omit<Common, 'work' | 'why' | 'note'> {
  /** The figures to draw: `range(min, max, step)` or a list of values. */
  vars: Record<K, Draw>;
  /** False to throw a draw away (an awkward or impossible set of figures). */
  when?: (v: Vars<K>) => boolean;
  ask: (v: Vars<K>) => string;
  table?: (v: Vars<K>) => Table;
  unit: NumericUnit;
  /** Decimal places of the answer: 0 for rupees and counts, else 2, unless given. */
  dp?: number;
  answer: (v: Vars<K>) => number;
  /** The same figure worked another way (not the same expression copied). */
  check: (v: Vars<K>) => number;
  /** Shown as options (`mcq`, the default) or typed in (`numeric`). */
  as?: 'mcq' | 'numeric';
  /** At least three slips that give a different figure; the first is the usual one. */
  wrong: [value: (v: Vars<K>) => number, mistake: string, why: string][];
  work: (v: Vars<K>) => Work[];
  why: string | ((v: Vars<K>) => string);
  /** The conventions the figures rest on. Needed: say the rounding, the method or the law. */
  note: string | string[];
  /** Words after a `plain` or `ratio` figure, such as "times" or "days". */
  suffix?: string;
}

/** One question of a case: options in words or figures. */
export interface CasePart {
  ask: string;
  right: string;
  wrong: Three<Wrong>;
  why: string;
  c?: string;
  marks?: number;
}

export interface CaseSpec extends Common {
  /** The case: at most about 1,100 characters, with its figures in `table` when there are many. */
  facts: string;
  table?: Table;
  parts: CasePart[];
}

export interface LongSpec extends Common {
  ask: string;
  table?: Table;
  /** The marking scheme: each point the answer must make, with its marks. They add up to the question's marks. */
  steps: [text: string, marks: number][];
}

export type GuideQuestion = (topicId: string, templateId: string, under: string[]) => Template;

export interface GuideSpec {
  /** One or two sentences on what the topic is about. */
  summary: string;
  /** True for a topic of rules rather than figures: it then needs 15 cards. */
  theory?: boolean;
  /** What every question is answered under when it says nothing itself, e.g. 'Answer under the Companies Act, 2013.' */
  under: string | string[];
  concepts: { id: string; title: string; oneLiner: string; links: string[] }[];
  /** 3 to 6 teaching blocks (text, example, steps, table) and one `why` or more, in reading order. */
  lesson: LessonBlock[];
  cards: [concept: string, front: string, back: string, example: string, usualMistake: string][];
  questions: GuideQuestion[];
  glossary: [term: string, definition: string][];
}

// ------------------------------------------------------------------ question builders

const list = (x: string | string[] | undefined): string[] => (x === undefined ? [] : typeof x === 'string' ? [x] : x);
const steps = (work: Work[]) => work.map(([title, text]) => ({ title, text }));
const slips = (wrong: readonly Wrong[]): CommonError<string>[] =>
  wrong.map(([value, mistake, why], i) => (i === 0 ? { value, mistake, why, key: true as const } : { value, mistake, why }));

interface TemplateFrame {
  id: string;
  topicId: string;
  conceptId: string;
  difficulty: Difficulty;
  version: 1;
  marks: number;
}
const frame = (topicId: string, id: string, spec: Pick<Common, 'c' | 'd'>, marks: number): TemplateFrame => ({
  id,
  topicId,
  conceptId: spec.c,
  difficulty: spec.d,
  version: 1,
  marks,
});

const shownRight = (q: Pick<McqQuestion, 'options' | 'answer'>) => q.options.find((o) => o.id === q.answer)?.text;

/** A multiple-choice question in words. */
export function mcq(spec: McqSpec): GuideQuestion {
  return (topicId, id, under) => {
    const template: Template<McqQuestion> = {
      ...frame(topicId, id, spec, spec.marks ?? 1),
      kind: 'mcq',
      fixed: true,
      generate: (rng) => ({
        prompt: rich(spec.ask, spec.table ? [spec.table] : undefined),
        conventions: spec.note === undefined ? under : list(spec.note),
        hints: list(spec.hint),
        working: steps(spec.work),
        explanation: spec.why,
        ...mcqFromErrors(rng, spec.right, slips(spec.wrong)),
      }),
      verify: (q) => shownRight(q) === spec.right && q.options.length === 4 && q.errors.length === 3,
    };
    return template as unknown as Template;
  };
}

/** A statement to judge true or false. */
export function tf(spec: TfSpec): GuideQuestion {
  return (topicId, id, under) => {
    const template: Template<TfQuestion> = {
      ...frame(topicId, id, spec, spec.marks ?? 1),
      kind: 'tf',
      fixed: true,
      generate: () => ({
        prompt: rich(`State whether the statement is true or false, and give a reason.\n\n“${spec.ask}”`),
        conventions: spec.note === undefined ? under : list(spec.note),
        hints: list(spec.hint),
        working: steps(spec.work),
        explanation: spec.why,
        answer: spec.right,
        reason: spec.reason,
        errors: [{ value: !spec.right, mistake: spec.slip[0], why: spec.slip[1], key: true }],
      }),
      verify: (q) => q.answer === spec.right,
    };
    return template as unknown as Template;
  };
}

/** Attempts to find a draw the question accepts, in `buildQuestion`'s own order. */
const MAX_ATTEMPTS = 20;

/** The figure as an answer shows it. */
export function showFigure(value: number, unit: NumericUnit, dp: number, suffix?: string): string {
  const plain = () => {
    const [whole = '0', fraction] = Math.abs(roundTo(value, dp)).toFixed(dp).split('.');
    const body = formatRupees(Number(whole)).replace(/^₹ /, '');
    return `${value < 0 ? '-' : ''}${body}${fraction === undefined ? '' : `.${fraction}`}`;
  };
  const after = suffix === undefined ? '' : ` ${suffix}`;
  switch (unit) {
    case 'rupees':
      return dp > 0 ? formatRupees(value, { paise: true }) : formatRupees(value);
    case 'percent':
      return formatPercent(value, dp);
    case 'years':
    case 'months':
      return `${plain()} ${unit}`;
    default:
      return `${plain()}${after}`;
  }
}

/** "1 months" and "3 month(s)", which drawn figures leave behind, put right in every text of a question. */
function tidyCounts<T>(value: T): T {
  if (typeof value === 'string') {
    return value
      .replace(/(\d[\d,.]*) ((?:[a-z]+ ){0,2}[a-z]+)\(s\)/g, (_, n: string, noun: string) => `${n} ${noun}${n === '1' ? '' : 's'}`)
      .replace(/(^|[^\d.,/–−-])1 (month|day|year|share|unit|quarter|week|hour)s\b(?!’)/g, (_, before: string, noun: string) => `${before}1 ${noun}`) as T;
  }
  if (Array.isArray(value)) return value.map((v: unknown) => tidyCounts(v)) as T;
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, tidyCounts(v as unknown)])) as T;
  return value;
}

/** How many draws a calculation may look at to avoid poor wrong options. */
const REDRAWS = 12;

/**
 * A wrong option that gives itself away, or that cannot be told from the answer: nil, below nought beside an answer
 * above it (unless it is the answer with its sign turned, which tests direction), or within a fifth of a percent.
 */
function isPoorOption(value: number, answer: number): boolean {
  if (answer === 0) return false;
  if (value === 0) return true;
  if (answer > 0 && value < 0) return value !== -answer;
  return Math.abs(value - answer) < Math.abs(answer) * 0.002;
}

/** A calculation with fresh figures each time. */
export function calc<const K extends string>(spec: CalcSpec<K>): GuideQuestion {
  return (topicId, id) => {
    const dp = spec.dp ?? (spec.unit === 'rupees' || spec.unit === 'count' ? 0 : 2);
    const names = Object.keys(spec.vars) as K[];
    const draw = (rng: Rng): Vars<K> => Object.fromEntries(names.map((k) => [k, rng.pick(spec.vars[k])])) as Vars<K>;
    const show = (n: number) => tidyCounts(showFigure(n, spec.unit, dp, spec.suffix));
    const kind = spec.as ?? 'mcq';

    /** The question for one draw and how many poor options it shows, or null when its figures do not work. */
    const once = (rng: Rng) => {
      const v = draw(rng);
      if (spec.when && !spec.when(v)) return null;
      const exact = spec.answer(v);
      if (!Number.isFinite(exact)) return null;
      const answer = roundTo(exact, dp);
      const body = tidyCounts({
        prompt: rich(spec.ask(v), spec.table ? [spec.table(v)] : undefined),
        conventions: list(spec.note),
        hints: list(spec.hint),
        working: steps(spec.work(v)),
        explanation: typeof spec.why === 'string' ? spec.why : spec.why(v),
      });
      const errors = spec.wrong
        .map(([value, mistake, why], i) => ({ value: roundTo(value(v), dp), mistake, why, ...(i === 0 ? { key: true as const } : {}) }))
        .filter((e) => Number.isFinite(e.value) && show(e.value) !== show(answer));
      if (kind === 'numeric') {
        const seen = new Set<number>();
        const distinct = errors.filter((e) => !seen.has(e.value) && seen.add(e.value));
        const tolerance = isWhole(exact * 10 ** dp) ? 0 : 10 ** -dp;
        return { v, poor: 0, body: { ...body, unit: spec.unit, answer, tolerance, display: show(answer), errors: distinct } };
      }
      const distinctTexts = (list: typeof errors) => new Set(list.map((e) => show(e.value))).size;
      if (distinctTexts(errors) < 3) return null;
      const good = errors.filter((e) => !isPoorOption(e.value, answer));
      const used = distinctTexts(good) >= 3 ? good : errors;
      const poor = used === good ? 0 : errors.length - good.length;
      return { v, poor, body: { ...body, ...mcqFromErrors(rng, show(answer), used.map((e) => ({ ...e, value: show(e.value) }))) } };
    };

    /** The first draw whose wrong options are all worth thinking about, or the best of a few when none is. */
    const build = (rng: Rng) => {
      let best = once(rng);
      for (let i = 1; best !== null && best.poor > 0 && i < REDRAWS; i++) {
        const next = once(rng);
        if (next !== null && next.poor < best.poor) best = next;
      }
      return best;
    };

    /** Draws the figures of a built question again from its id, to work the answer the other way. */
    const varsOf = (questionId: string): Vars<K> | null => {
      const seed = /:(\d+)$/.exec(questionId)?.[1];
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        const built = build(makeRng(`${id}:1:${seed}:${attempt}`));
        if (built) return built.v;
      }
      return null;
    };

    const template = {
      ...frame(topicId, id, spec, spec.marks ?? (spec.d === 'easy' ? 1 : 2)),
      kind,
      generate: (rng: Rng) => build(rng)?.body ?? null,
      verify: (q: McqQuestion | NumericQuestion) => {
        const v = varsOf(q.id);
        if (v === null) return false;
        const other = spec.check(v);
        if (Math.abs(other - spec.answer(v)) > 10 ** -(dp + 3) * Math.max(1, Math.abs(other) / 1e6)) return false;
        // The two workings agree; the figure shown is that figure, rounded.
        const figure = roundTo(spec.answer(v), dp);
        return q.kind === 'numeric' ? q.answer === figure : shownRight(q) === show(figure);
      },
    };
    return template as unknown as Template;
  };
}

/** A case with several multiple-choice questions on it, as the written papers set them. */
export function caseSet(spec: CaseSpec): GuideQuestion {
  return (topicId, id, under) => {
    const marks = spec.parts.reduce((sum, p) => sum + (p.marks ?? 2), 0);
    const template: Template<SetQuestion> = {
      ...frame(topicId, id, spec, marks),
      kind: 'set',
      fixed: true,
      generate: (rng, { seed }) => ({
        prompt: rich(spec.facts, spec.table ? [spec.table] : undefined),
        conventions: spec.note === undefined ? under : list(spec.note),
        hints: list(spec.hint),
        working: steps(spec.work),
        explanation: spec.why,
        items: spec.parts.map(
          (p, i): McqQuestion => ({
            id: `gen:${id}:1:${seed}#${i + 1}`,
            templateId: id,
            topicId,
            conceptId: p.c ?? spec.c,
            kind: 'mcq',
            difficulty: spec.d,
            marks: p.marks ?? 2,
            prompt: rich(p.ask),
            conventions: [],
            hints: [],
            working: [],
            explanation: p.why,
            ...mcqFromErrors(rng, p.right, slips(p.wrong)),
          }),
        ),
      }),
      verify: (q) => q.items.length === spec.parts.length && q.items.every((item, i) => item.kind === 'mcq' && shownRight(item) === spec.parts[i]?.right),
    };
    return template as unknown as Template;
  };
}

/** A written answer, marked by the learner against the points it must make. */
export function long(spec: LongSpec): GuideQuestion {
  return (topicId, id, under) => {
    const marks = spec.steps.reduce((sum, [, m]) => sum + m, 0);
    const template: Template<LongQuestion> = {
      ...frame(topicId, id, spec, marks),
      kind: 'long',
      fixed: true,
      generate: () => ({
        prompt: rich(spec.ask, spec.table ? [spec.table] : undefined),
        conventions: spec.note === undefined ? under : list(spec.note),
        hints: list(spec.hint),
        working: steps(spec.work),
        explanation: spec.why,
        steps: spec.steps.map(([text, m]) => ({ text, marks: m })),
      }),
      verify: (q) => q.steps.length === spec.steps.length,
    };
    return template as unknown as Template;
  };
}

// ------------------------------------------------------------------ the topic

const byKind = (templates: Template[], keep: (t: Template) => boolean) => templates.filter(keep).map((t) => t.id);

/** Lesson, cards, first questions, applying it, cases, the exam mix and written answers: those the questions allow. */
function ladderOf(topicId: string, title: string, templates: Template[]): LevelSpec[] {
  const levels: LevelSpec[] = [lessonLevel(topicId, 1, `Learn: ${title}`), cardsLevel(topicId, 2, 'Key ideas on cards')];
  const add = (kind: LevelSpec['kind'], name: string, ids: string[], most: number, passMark: number, extra = {}) => {
    if (ids.length === 0) return;
    levels.push(
      questionLevel(topicId, levels.length + 1, kind as Exclude<LevelSpec['kind'], 'lesson' | 'cards'>, name, Math.min(ids.length, most), passMark, { templateIds: ids }, extra),
    );
  };
  const quick = (k: QuestionKind) => k !== 'set' && k !== 'long';
  add('recognition', 'First questions', byKind(templates, (t) => quick(t.kind) && t.difficulty === 'easy'), 8, 0.7);
  add('guided', 'Apply it, with hints', byKind(templates, (t) => quick(t.kind) && t.difficulty === 'medium'), 6, 0.7, { hintsOpen: true });
  add('complex', 'Case scenarios', byKind(templates, (t) => t.kind === 'set'), 3, 0.6);
  add('mixed', 'Exam mix', byKind(templates, (t) => quick(t.kind) && t.difficulty !== 'easy'), 10, 0.6);
  add('long', 'Write the answer', byKind(templates, (t) => t.kind === 'long'), 3, 0.6);
  return levels;
}

/** The pack and templates of one topic, its place and title read from the syllabus. */
export function defineGuide(topicId: string, spec: GuideSpec): { pack: TopicPack; templates: Template[] } {
  const place = SYLLABUS.find((t) => t.id === topicId);
  if (!place) throw new Error(`Topic '${topicId}' is not in the syllabus`);
  const under = list(spec.under);
  const templates = spec.questions.map((make, i) => make(topicId, `${topicId}.q${String(i + 1).padStart(2, '0')}`, under));
  const pack: TopicPack = {
    topic: {
      id: topicId,
      courseId: place.courseId as CourseId,
      unitId: place.unitId,
      unitTitle: place.unitTitle,
      title: place.title,
      summary: spec.summary,
      order: Number(topicId.slice(1)),
      ...(spec.theory ? { theory: true } : {}),
    },
    concepts: spec.concepts,
    lesson: spec.lesson,
    cards: spec.cards.map(([conceptId, front, back, example, usualMistake], i) => ({
      id: `${topicId}.card-${String(i + 1).padStart(2, '0')}`,
      conceptId,
      front,
      back,
      example,
      usualMistake,
    })),
    handwritten: [],
    ladder: ladderOf(topicId, place.title, templates),
    glossary: spec.glossary.map(([term, definition]) => ({ term, definition })),
  };
  return { pack, templates };
}

/** Kept for writers: the money and rate formats of question text. */
export const inr = formatRupees;
export const pct = formatPercent;
export type { Question };
