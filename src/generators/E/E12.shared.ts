/**
 * Shared pieces for the E12 templates (business cycles): template metadata, the people and towns of
 * the scenarios, and the builders of a word-based theory topic: a term matcher, a scene classifier, a
 * "which of these" picker, a statement bank, a true/false-with-reason bank and hand-made reasoning
 * items. The option builders come from the shared objective-paper module, so the options look the
 * same as those of every other objective topic.
 */
import type { CommonError, Difficulty, McqQuestion, TfQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';

export { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';

export const TOPIC = 'E12';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type TfBody = Omit<TfQuestion, StaticKeys>;

/** Static fields of an E12 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** Static fields of an E12 true/false template: two marks, verdict and reason. */
export function tfMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'tf' as const, difficulty, version, marks: 2 };
}

/** The text of the correct option of an MCQ. */
export const correctText = (q: McqQuestion) => answerText(q);

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const noStop = (s: string) => s.replace(/\.$/, '');

// ---------------------------------------------------------------- people and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const TOWNS = ['Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar', 'Udupi', 'Bokaro'] as const;

export interface Cast {
  who: string;
  town: string;
}
export const cast = (rng: Rng): Cast => ({ who: rng.pick(PEOPLE), town: rng.pick(TOWNS) });

// ---------------------------------------------------------------- term and meaning

export interface Term {
  term: string;
  definition: string;
  /** The term most often confused with this one; it is the key wrong option. */
  confused: string;
}

/**
 * A two-way term MCQ: either the meaning is printed and the options are terms, or the term is
 * printed and the options are meanings. The term most often confused with the right one is the key
 * wrong option. `askTerm` and `askMeaning` are the two questions.
 */
export function termTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  terms: Term[];
  askTerm: string;
  askMeaning: (term: string) => string;
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  const byMeaning = (t: Term) => `“${t.definition}”\n\n${p.askTerm}`;
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.terms);
      const showMeaning = rng.bool();
      const others = p.terms.filter((t) => t.term !== target.term);
      const errors = others.map((t) =>
        err(
          showMeaning ? t.term : t.definition,
          t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Matched the description to “${t.term}”.`,
          `${t.term}: ${t.definition}`,
          t.term === target.confused ? true : undefined,
        ),
      );
      return textMcq(rng, {
        prompt: { text: showMeaning ? byMeaning(target) : p.askMeaning(target.term) },
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Meaning', text: `${target.term}: ${target.definition}` }],
        explanation: `${target.term}: ${target.definition}`,
        correct: showMeaning ? target.term : target.definition,
        errors,
      });
    }),
    verify(q) {
      const t = q.prompt.text;
      const answer = correctText(q);
      const meaning = p.terms.filter((x) => byMeaning(x) === t);
      const term = p.terms.filter((x) => p.askMeaning(x.term) === t);
      if (meaning.length === 1) return meaning[0]?.term === answer && term.length === 0;
      if (term.length === 1) return term[0]?.definition === answer;
      return false;
    },
  };
}

/** Every confused partner exists and differs from its term, and terms and meanings are unique. */
export function termsSound(list: Term[]): boolean {
  const names = new Set(list.map((t) => t.term));
  return list.length >= 4 && list.every((t) => names.has(t.confused) && t.confused !== t.term) && new Set(list.map((t) => t.definition)).size === list.length && names.size === list.length;
}

// ---------------------------------------------------------------- classify a scene

export interface Category {
  name: string;
  meaning: string;
  /** The category most often mistaken for this one; it is the key wrong option. */
  confused: string;
  /** Situations that show this category. */
  scenes: string[];
  /** Categories a reader could fairly say also fit these scenes; never offered with them. */
  alsoFits?: string[];
}

/**
 * A recognition MCQ: a scene and category names as options. The category most often confused with
 * the right one is the key wrong option; the others are drawn from the rest, leaving out any category
 * that could fairly be said to fit too. Verify looks the scene up and checks the answer is its owner.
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
        explanation: `${target.name}. ${target.meaning}`,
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
      return owner.length === 1 && owner[0]?.name === correctText(q) && q.options.every((o) => names.has(o.text) && !barred.includes(o.text));
    },
  };
}

/**
 * Every confused partner exists, every scene belongs to one category, a barred category is neither
 * the category itself nor its key, and at least three wrong options remain.
 */
export function categoriesSound(list: Category[]): boolean {
  const names = new Set(list.map((c) => c.name));
  const scenes = list.flatMap((c) => c.scenes);
  const barredOk = (c: Category) => {
    const barred = c.alsoFits ?? [];
    return barred.every((b) => names.has(b) && b !== c.name && b !== c.confused) && list.length - 1 - new Set(barred).size >= 3;
  };
  return list.length >= 4 && list.every((c) => names.has(c.confused) && c.confused !== c.name && c.scenes.length > 0 && barredOk(c)) && new Set(scenes).size === scenes.length;
}

// ---------------------------------------------------------------- picker

/** One item of a pool with two or more sides, for example an indicator and its kind. */
export interface Sided {
  text: string;
  side: string;
  /** Why the item is on its side, in one sentence. */
  why: string;
  /** The slip of a learner who picks the item for another side; it must fit every other side. */
  mistake: string;
  /** An item that is the pool's key confusion whenever it is shown as a wrong option. */
  trap?: boolean;
}

/**
 * "Which of these is X?": one item of the side asked among three of the other sides. The first trap
 * among the wrong options is the key; otherwise the first wrong option drawn is. Verify reads the side
 * from the question and checks that exactly one option is on it.
 */
export function pickTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  /** The question for each side. */
  asks: Record<string, string>;
  leads: ((c: Cast) => string)[];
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
      const lead = rng.pick(p.leads)(cast(rng));
      return textMcq(rng, {
        prompt: { text: `${lead} ${p.asks[side] ?? ''}` },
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

/** Texts are unique, every item is on a known side, and each side has at least `least` items. */
export function sidedSound(items: Sided[], sides: string[], least = 4): boolean {
  return new Set(items.map((x) => x.text)).size === items.length && items.every((x) => sides.includes(x.side)) && sides.every((s) => items.filter((x) => x.side === s).length >= least);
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
 * A one-mark question over a pool of true and false statements: one true statement among three false
 * ones ("which is correct?") or one false statement among three true ones ("which is not correct?"),
 * the two asks drawn evenly. A statement listed in `keyTexts` is the key whenever it is shown as a
 * wrong option; otherwise the first wrong option drawn is.
 */
export function statementTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  leads: ((c: Cast) => string)[];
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
      const lead = rng.pick(p.leads)(cast(rng));
      return textMcq(rng, {
        prompt: { text: `${lead} ${askCorrect ? ASK_CORRECT : ASK_NOT_CORRECT}` },
        conventions: [],
        hints: p.hints,
        working: [
          { title: askCorrect ? 'The correct statement' : 'The statement that is not correct', text: `${right.text} ${right.reason}` },
          {
            title: 'The other three',
            text: askCorrect ? 'Each of the other statements gets the idea wrong, as its feedback explains.' : 'Each of the other statements is a correct account of the idea.',
          },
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
  leads: ((c: Cast) => string)[];
  statements: Statement[];
  hints: string[];
  version?: number;
}): Template<TfQuestion> {
  return {
    ...tfMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate(rng): TfBody {
      const truth = rng.bool();
      const s = rng.pick(p.statements.filter((x) => x.truth === truth));
      const lead = rng.pick(p.leads)(cast(rng));
      return {
        prompt: { text: `${lead}\n\n“${s.text}”\n\nIs the statement true or false? Give the reason.` },
        conventions: [],
        hints: p.hints,
        working: [{ title: truth ? 'Why it is true' : 'Why it is false', text: s.reason }],
        explanation: `${truth ? 'True' : 'False'}. ${s.reason}`,
        answer: truth,
        reason: s.reason,
        errors: [truth ? err(false, s.mistake, s.why, true) : err(true, s.mistake, s.why, true)],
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

// ---------------------------------------------------------------- hand-made items

export interface FixedMcq {
  prompt: string;
  correct: string;
  /** At least three wrong options; exactly one is marked `key`. */
  wrong: CommonError<string>[];
  working: string;
  explanation: string;
}

/**
 * A reasoning MCQ drawn from hand-made items: each item has its own right answer and at least three
 * wrong options that are named misconceptions. The key wrong option is always shown.
 */
export function fixedMcqTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  items: FixedMcq[];
  hint: string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version),
    generate: withRetries((rng): McqBody | null => {
      const item = rng.pick(p.items);
      return textMcq(rng, {
        prompt: { text: item.prompt },
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Reasoning', text: item.working }],
        explanation: item.explanation,
        correct: item.correct,
        errors: item.wrong,
      });
    }),
    verify(q) {
      const owner = p.items.filter((i) => i.prompt === q.prompt.text);
      const item = owner[0];
      if (owner.length !== 1 || item === undefined) return false;
      const allowed = new Set([item.correct, ...item.wrong.map((w) => w.value)]);
      return correctText(q) === item.correct && q.options.every((o) => allowed.has(o.text));
    },
  };
}

/** Each fixed item has a unique prompt, at least three distinct wrong options and exactly one key. */
export function fixedItemsSound(list: FixedMcq[]): boolean {
  const prompts = list.map((i) => i.prompt);
  return (
    new Set(prompts).size === prompts.length &&
    list.every((i) => {
      const wrong = new Set(i.wrong.map((w) => w.value));
      return wrong.size === i.wrong.length && wrong.size >= 3 && !wrong.has(i.correct) && i.wrong.filter((w) => w.key === true).length === 1;
    })
  );
}
