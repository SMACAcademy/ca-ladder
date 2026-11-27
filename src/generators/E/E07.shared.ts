/**
 * Shared pieces for the E07 theory of cost templates: template metadata, the firms and people of the
 * scenarios, convention sentences, and the builders of its theory questions: a term matcher, a scene
 * classifier, a two-sided picker, a two-way grid, a statement bank and a true/false-with-reason bank.
 * The option builders come from the shared objective-paper module, so Paper 4 options look the same
 * as Paper 3 ones. The figures themselves live in `E07.math.ts`.
 */
import type { CommonError, Difficulty, McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';

export {
  RUPEES,
  answerText,
  count,
  err,
  numericMcq,
  readNumber,
  rowNumbers,
  rupeesIn,
  shows,
  textMcq,
  withRetries,
  type McqBody,
} from '../shared/objective';

export const TOPIC = 'E07';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type TfBody = Omit<TfQuestion, StaticKeys>;

/** Static fields of an E07 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** Static fields of an E07 true/false template: two marks, verdict and reason. */
export function tfMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'tf' as const, difficulty, version, marks: 2 };
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const upperFirst = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const noStop = (s: string) => s.replace(/\.$/, '');

// ---------------------------------------------------------------- people, firms and conventions

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const FIRMS = [
  'Nilgiri Pickles', 'Sahyadri Castings', 'Kaveri Bottling', 'Thar Handlooms', 'Konark Paper Bags',
  'Ganga Footwear', 'Deccan Bearings', 'Vindhya Ceramics', 'Teesta Tea Packers', 'Godavari Agro Foods',
  'Malabar Coir Works', 'Aravalli Tiles',
] as const;

export const firm = (rng: Rng) => rng.pick(FIRMS);
export const person = (rng: Rng) => rng.pick(PEOPLE);

export const SHORT_RUN = 'Short run: the firm’s plant is fixed and only its variable inputs change with output.';
export const WHOLE_UNITS = 'Output is counted in whole units, and all costs are for the same period.';
export const NORMAL_RETURN = 'Implicit costs are valued at what the owner’s resources would earn in their next best use.';
export const CONSTANT_PRICES = 'The prices of the variable inputs stay the same at every output.';
export const THREE_PLANTS = 'Only these three plant sizes can be built, and all inputs can be changed in the long run.';

// ---------------------------------------------------------------- term and definition

export interface Term {
  term: string;
  definition: string;
  /** The term most often confused with this one; it is the key wrong option. */
  confused: string;
}

/**
 * A two-way term MCQ: either the definition is printed and the options are terms, or the term is
 * printed and the options are definitions. The term most often confused with the right one is the
 * key wrong option.
 */
export function termTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  terms: Term[];
  noun: string;
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.terms);
      const askTerm = rng.bool();
      const others = p.terms.filter((t) => t.term !== target.term);
      return textMcq(rng, {
        prompt: { text: askTerm ? `“${target.definition}”\n\nWhich ${p.noun} does this describe?` : `Which of these describes the ${p.noun} “${target.term}”?` },
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Definition', text: `${target.term}: ${target.definition}` }],
        explanation: `${target.term}: ${target.definition}`,
        correct: askTerm ? target.term : target.definition,
        errors: others.map((t) =>
          err(
            askTerm ? t.term : t.definition,
            t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Matched the description to “${t.term}”.`,
            `${t.term}: ${t.definition}`,
            t.term === target.confused ? true : undefined,
          ),
        ),
      });
    }),
    verify(q) {
      const t = q.prompt.text;
      const answer = answerText(q);
      const byDefinition = p.terms.filter((x) => t.startsWith(`“${x.definition}”`));
      const byTerm = p.terms.filter((x) => t.endsWith(`“${x.term}”?`));
      if (byDefinition.length === 1) return byDefinition[0]?.term === answer && byTerm.length === 0;
      if (byTerm.length === 1) return byTerm[0]?.definition === answer;
      return false;
    },
  };
}

/** Every confused partner exists, differs from its term, and no two definitions are the same. */
export function termsSound(list: Term[]): boolean {
  const names = new Set(list.map((t) => t.term));
  return list.every((t) => names.has(t.confused) && t.confused !== t.term) && new Set(list.map((t) => t.definition)).size === list.length && names.size === list.length;
}

// ---------------------------------------------------------------- classify a scene

export interface Category {
  name: string;
  meaning: string;
  /** The category most often mistaken for this one; it is the key wrong option. */
  confused: string;
  /** Situations that show this category and no other. */
  scenes: string[];
  /** Categories a reader could fairly say also fit these scenes; they are never offered with them. */
  alsoFits?: string[];
}

/**
 * A recognition MCQ: a scene that shows exactly one category, and category names as options. The
 * category most often confused with the right one is the key wrong option. Verify looks the scene up
 * and checks the answer is its owner.
 */
export function categoryTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  categories: Category[];
  ask: string;
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.categories);
      const s = rng.pick(target.scenes);
      const others = p.categories.filter((c) => c.name !== target.name && !(target.alsoFits ?? []).includes(c.name));
      return textMcq(rng, {
        prompt: { text: `${s}\n\n${p.ask}` },
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Match', text: `${target.name}: ${target.meaning}` }],
        explanation: `${target.name}. ${upperFirst(target.meaning)}`,
        correct: target.name,
        errors: others.map((c) =>
          err(
            c.name,
            c.name === target.confused ? `Mixed up “${target.name}” with “${c.name}”.` : `Picked “${c.name}”, which describes a different thing.`,
            `${c.name}: ${c.meaning}`,
            c.name === target.confused ? true : undefined,
          ),
        ),
      });
    }),
    verify(q) {
      const s = q.prompt.text.split('\n\n')[0] ?? '';
      const owner = p.categories.filter((c) => c.scenes.includes(s));
      const names = new Set(p.categories.map((c) => c.name));
      const barred = owner[0]?.alsoFits ?? [];
      return owner.length === 1 && owner[0]?.name === answerText(q) && q.options.every((o) => names.has(o.text) && !barred.includes(o.text));
    },
  };
}

/** Every partner exists, every scene has one owner, and at least three wrong options always remain. */
export function categoriesSound(list: Category[]): boolean {
  const names = new Set(list.map((c) => c.name));
  const scenes = list.flatMap((c) => c.scenes);
  const barredOk = (c: Category) => {
    const barred = c.alsoFits ?? [];
    return barred.every((b) => names.has(b) && b !== c.name && b !== c.confused) && list.length - 1 - new Set(barred).size >= 3;
  };
  return list.length >= 4 && list.every((c) => names.has(c.confused) && c.confused !== c.name && c.scenes.length > 0 && barredOk(c)) && new Set(scenes).size === scenes.length;
}

// ---------------------------------------------------------------- two-sided picker

/** One item of a two-sided pool, for example an explicit cost or an implicit cost. */
export interface Sided {
  text: string;
  side: string;
  /** Why the item is on its side, in one sentence. */
  why: string;
  /** The slip of a learner who puts the item on the other side. */
  mistake: string;
  /** An item that is the pool's key confusion whenever it is shown as a wrong option. */
  trap?: boolean;
}

/**
 * "Which of these is X?": one item of the side asked among three of the other side, the side drawn
 * evenly. The first trap among the wrong options is the key; otherwise the first wrong option drawn
 * is. Verify reads the side from the question and checks that exactly one option is on it.
 */
export function pickTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  /** The question for each of the two sides. */
  asks: Record<string, string>;
  leads: ((rng: Rng) => string)[];
  items: Sided[];
  hints: string[];
  version?: number;
}): Template<McqQuestion> {
  const sides = Object.keys(p.asks);
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const side = rng.pick(sides);
      const right = rng.pick(p.items.filter((x) => x.side === side));
      const wrong = rng.shuffle(p.items.filter((x) => x.side !== side)).slice(0, 3);
      const keyAt = Math.max(0, wrong.findIndex((x) => x.trap === true));
      return textMcq(rng, {
        prompt: { text: `${rng.pick(p.leads)(rng)} ${p.asks[side] ?? ''}` },
        conventions: [],
        hints: p.hints,
        working: [
          { title: 'The option that fits', text: `${noStop(right.text)}: ${lowerFirst(right.why)}` },
          { title: 'The other three', text: wrong.map((w) => `${noStop(w.text)}: ${lowerFirst(w.why)}`).join(' ') },
        ],
        explanation: `${noStop(right.text)}. ${right.why}`,
        correct: right.text,
        errors: wrong.map((w, i) => err(w.text, w.mistake, w.why, i === keyAt ? true : undefined)),
      });
    }),
    verify(q) {
      const side = sides.find((s) => q.prompt.text.endsWith(` ${p.asks[s] ?? ''}`));
      if (side === undefined) return false;
      const found = q.options.map((o) => p.items.find((x) => x.text === o.text));
      if (found.some((x) => x === undefined)) return false;
      const fits = q.options.filter((_, i) => found[i]?.side === side);
      return fits.length === 1 && fits[0]?.id === q.answer;
    },
  };
}

/** Each side has at least four items, texts are unique and every item is on a known side. */
export function sidedSound(items: Sided[], sides: string[]): boolean {
  return new Set(items.map((x) => x.text)).size === items.length && items.every((x) => sides.includes(x.side)) && sides.every((s) => items.filter((x) => x.side === s).length >= 4);
}

// ---------------------------------------------------------------- two-way grid

/** One axis of a two-by-two grid: two labels and the slip of swapping them. */
export interface Axis {
  labels: [string, string];
  slip: string;
}

export interface GridItem {
  text: string;
  a: string;
  b: string;
  /** The axis a learner most often gets wrong for this item; flipping it gives the key option. */
  trap: 'a' | 'b';
  because: string;
}

/**
 * A grid classification: a scene is put on both axes at once, and the four options are the four
 * label pairs. Flipping the item's trap axis gives the key.
 */
export function gridTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  axes: [Axis, Axis];
  pair: (a: string, b: string) => string;
  items: GridItem[];
  ask: string;
  hints: string[];
  version?: number;
}): Template<McqQuestion> {
  const [A, B] = p.axes;
  const other = (axis: Axis, label: string) => (axis.labels[0] === label ? axis.labels[1] : axis.labels[0]);
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const it = rng.pick(p.items);
      return textMcq(rng, {
        prompt: { text: `${it.text}\n\n${p.ask}` },
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Reasoning', text: it.because }],
        explanation: `${p.pair(it.a, it.b)}. ${it.because}`,
        correct: p.pair(it.a, it.b),
        errors: [
          err(p.pair(other(A, it.a), it.b), A.slip, it.because, it.trap === 'a' ? true : undefined),
          err(p.pair(it.a, other(B, it.b)), B.slip, it.because, it.trap === 'b' ? true : undefined),
          err(p.pair(other(A, it.a), other(B, it.b)), `${noStop(A.slip)}, and also ${lowerFirst(B.slip)}`, it.because),
        ],
      });
    }),
    verify(q) {
      const scene = q.prompt.text.split('\n\n')[0];
      const hits = p.items.filter((x) => x.text === scene);
      if (hits.length !== 1) return false;
      const it = hits[0] as GridItem;
      const all = A.labels.flatMap((a) => B.labels.map((b) => p.pair(a, b)));
      return answerText(q) === p.pair(it.a, it.b) && q.options.every((o) => all.includes(o.text)) && new Set(q.options.map((o) => o.text)).size === 4;
    },
  };
}

// ---------------------------------------------------------------- statements

export interface Statement {
  text: string;
  truth: boolean;
  /** One precise sentence giving the model reason for the verdict. */
  reason: string;
  /** The slip of a learner who gives the statement the other verdict. */
  mistake: string;
  why: string;
}

export const ASK_CORRECT = 'Which of these statements is correct?';
export const ASK_NOT_CORRECT = 'Which of these statements is not correct?';

/**
 * A one-mark question over a pool of true and false statements: one true among three false, or one
 * false among three true, the two asks drawn evenly. A statement listed in `keyTexts` is the key
 * whenever it is shown as a wrong option; otherwise the first wrong option drawn is.
 */
export function statementTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  leads: ((rng: Rng) => string)[];
  statements: Statement[];
  hints: string[];
  keyTexts?: string[];
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const askCorrect = rng.bool();
      const right = rng.pick(p.statements.filter((x) => x.truth === askCorrect));
      const wrong = rng.shuffle(p.statements.filter((x) => x.truth !== askCorrect)).slice(0, 3);
      const keyAt = Math.max(0, wrong.findIndex((s) => (p.keyTexts ?? []).includes(s.text)));
      return textMcq(rng, {
        prompt: { text: `${rng.pick(p.leads)(rng)} ${askCorrect ? ASK_CORRECT : ASK_NOT_CORRECT}` },
        conventions: [],
        hints: p.hints,
        working: [
          { title: askCorrect ? 'The correct statement' : 'The statement that is not correct', text: `${right.text} ${right.reason}` },
          { title: 'The other three', text: askCorrect ? 'Each of the other statements gets the idea wrong, as its feedback explains.' : 'Each of the other statements is a correct account of the idea.' },
        ],
        explanation: `“${noStop(right.text)}” is ${askCorrect ? 'correct' : 'not correct'}. ${right.reason}`,
        correct: right.text,
        errors: wrong.map((s, i) => err(s.text, s.mistake, s.reason, i === keyAt ? true : undefined)),
      });
    }),
    verify(q) {
      const askCorrect = q.prompt.text.endsWith(ASK_CORRECT);
      if (!askCorrect && !q.prompt.text.endsWith(ASK_NOT_CORRECT)) return false;
      const found = q.options.map((o) => p.statements.find((s) => s.text === o.text));
      if (found.some((s) => s === undefined)) return false;
      const fits = q.options.filter((_, i) => found[i]?.truth === askCorrect);
      return fits.length === 1 && fits[0]?.id === q.answer;
    },
  };
}

/** A true/false-with-reason template over a pool of statements, true and false drawn evenly. */
export function tfStatementTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  leads: ((rng: Rng) => string)[];
  statements: Statement[];
  hints: string[];
  version?: number;
}): Template<TfQuestion> {
  return {
    ...tfMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate(rng): TfBody {
      const truth = rng.bool();
      const s = rng.pick(p.statements.filter((x) => x.truth === truth));
      const wrongVerdict: CommonError<boolean> = err(!truth, s.mistake, s.why, true);
      return {
        prompt: { text: `${rng.pick(p.leads)(rng)}\n\n“${s.text}”\n\nIs the statement true or false? Give the reason.` },
        conventions: [],
        hints: p.hints,
        working: [{ title: truth ? 'Why it is true' : 'Why it is false', text: s.reason }],
        explanation: `${truth ? 'True' : 'False'}. ${s.reason}`,
        answer: truth,
        reason: s.reason,
        errors: [wrongVerdict],
      };
    },
    verify(q) {
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1];
      const s = p.statements.find((x) => x.text === quoted);
      return s !== undefined && s.truth === q.answer && s.reason === q.reason && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** Statement texts are unique, and each verdict has at least four statements. */
export function statementsSound(list: Statement[]): boolean {
  return new Set(list.map((s) => s.text)).size === list.length && list.filter((s) => s.truth).length >= 4 && list.filter((s) => !s.truth).length >= 4;
}
