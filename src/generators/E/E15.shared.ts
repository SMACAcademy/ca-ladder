/**
 * Shared pieces for the E15 templates (fiscal functions and market failure): template metadata, names
 * and places, a quantity format, straight-line demand and supply printed as equations, and three
 * builders used by the theory templates: classify a situation, pick the (in)correct statement, and
 * judge one statement true or false. The option builders come from the shared objective-paper module, so both
 * objective papers show their options the same way.
 */
import type { CommonError, Difficulty, McqQuestion, TfQuestion } from '@/content/types';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { answerText, count, err, textMcq, withRetries, type McqBody, type OptionFormat } from '../shared/objective';

export {
  RUPEES,
  answerText,
  count,
  err,
  near,
  numericMcq,
  readNumber,
  textMcq,
  withRetries,
  type McqBody,
  type OptionFormat,
} from '../shared/objective';

export const TOPIC = 'E15';

type StaticKeys = 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks';
export type TfBody = Omit<TfQuestion, StaticKeys>;

/** Static fields of an E15 multiple-choice template: one mark, four options. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

/** Static fields of an E15 true/false template: two marks, verdict and reason. */
export function tfMeta(name: string, conceptId: string, difficulty: Difficulty, version = 1) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'tf' as const, difficulty, version, marks: 2 };
}

export const rupees = (n: number) => formatRupees(n);

// ---------------------------------------------------------------- people, firms and places

export const PEOPLE = [
  'Meera', 'Arjun', 'Farhan', 'Gurpreet', 'Lakshmi', 'Joseph', 'Nandini', 'Tenzin', 'Imran', 'Kavya',
  'Suresh', 'Ananya', 'Rahul', 'Fatima', 'Venkat', 'Pooja', 'Harish', 'Sneha', 'Deepak', 'Zoya',
] as const;

export const TOWNS = [
  'Hosapete', 'Karimnagar', 'Bhilwara', 'Sangli', 'Tezpur', 'Palakkad', 'Rewa', 'Jalna', 'Kurnool', 'Hisar',
  'Ratlam', 'Udupi', 'Haldwani', 'Bokaro',
] as const;

export const STATES = ['Odisha', 'Gujarat', 'Kerala', 'Punjab', 'Assam', 'Karnataka', 'Bihar', 'Maharashtra', 'Telangana', 'Rajasthan'] as const;

export interface Cast {
  who: string;
  town: string;
  state: string;
}
export const cast = (rng: Rng): Cast => ({ who: rng.pick(PEOPLE), town: rng.pick(TOWNS), state: rng.pick(STATES) });

// ---------------------------------------------------------------- quantities and straight lines

/** A quantity format with a unit word: '1,250 tonnes'. */
export function units(word: string): OptionFormat {
  return {
    dp: 0,
    text: (n) => `${count(n)} ${word}`,
    roundingNote: `Quantities in the options are rounded to the nearest whole number of ${word}.`,
  };
}

/** 'Qd = 1,200 − 20P' for intercept 1200 and slope 20. */
export const demandLine = (a: number, b: number) => `Qd = ${count(a)} − ${count(b)}P`;

/** 'Qs = 200 + 20P', or 'Qs = 20P − 200' when the intercept is negative. */
export function supplyLine(c: number, d: number): string {
  if (c > 0) return `Qs = ${count(c)} + ${count(d)}P`;
  if (c < 0) return `Qs = ${count(d)}P − ${count(-c)}`;
  return `Qs = ${count(d)}P`;
}

/** Read 'Qd = 1,200 − 20P' back as [a, b]. */
export function readDemand(text: string): [number, number] | null {
  const m = /Qd = ([\d,]+) − ([\d,]+)P/.exec(text);
  return m ? [num(m[1]), num(m[2])] : null;
}

/** Read any form written by `supplyLine` back as [c, d]. */
export function readSupply(text: string): [number, number] | null {
  let m = /Qs = ([\d,]+) \+ ([\d,]+)P/.exec(text);
  if (m) return [num(m[1]), num(m[2])];
  m = /Qs = ([\d,]+)P − ([\d,]+)/.exec(text);
  if (m) return [-num(m[2]), num(m[1])];
  m = /Qs = ([\d,]+)P\b/.exec(text);
  if (m) return [0, num(m[1])];
  return null;
}

/** Inverse curves in price form: 'P = 600 − 2Q' and 'P = 120 + 2Q'. */
export const priceDown = (a: number, b: number) => `P = ${count(a)} − ${b === 1 ? '' : count(b)}Q`;
export const priceUp = (c: number, d: number) => `P = ${count(c)} + ${d === 1 ? '' : count(d)}Q`;

/** Read 'P = 600 − 2Q' (or 'P = 600 − Q') back as [a, b]. */
export function readPriceDown(text: string): [number, number] | null {
  const m = /P = ([\d,]+) − ([\d,]*)Q/.exec(text);
  return m ? [num(m[1]), m[2] === '' ? 1 : num(m[2])] : null;
}

/** Read 'P = 120 + 2Q' (or 'P = 120 + Q') back as [c, d]. */
export function readPriceUp(text: string): [number, number] | null {
  const m = /P = ([\d,]+) \+ ([\d,]*)Q/.exec(text);
  return m ? [num(m[1]), m[2] === '' ? 1 : num(m[2])] : null;
}

const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));

/** Every amount written as '₹ 1,20,000' in a string, in order. */
export const rupeesIn = (s: string) => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1]));

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- classify a situation

/** One situation to classify, with its right label and the label a learner most often picks instead. */
export interface Situation {
  /** Words that appear in this situation's text and in no other situation of the same template. */
  marker: string;
  text: (c: Cast) => string;
  answer: string;
  key: string;
  /** Why the key label does not fit this situation. */
  keyWhy: string;
  /** Why the right label fits, in one sentence. */
  because: string;
  /** Labels never offered with this situation, because they could be argued to fit. */
  exclude?: string[];
}

/**
 * A classification template: the situation's label is right, its key label is always shown, and the
 * other two wrong options are drawn from the remaining labels (less any excluded ones). Verify finds
 * the situation by its marker and checks the answer is its label, shown once.
 */
export function classifyTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  situations: Situation[];
  /** What each label means, used to say why a plain wrong pick does not fit. */
  meanings: Record<string, string>;
  ask: string[];
  hints: string[];
  mistake: (label: string) => string;
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version ?? 1),
    generate: withRetries((rng): McqBody | null => {
      const s = rng.pick(p.situations);
      const c = cast(rng);
      const pool = Object.keys(p.meanings).filter((l) => l !== s.answer && l !== s.key && !(s.exclude ?? []).includes(l));
      if (pool.length < 2) return null;
      const [o1, o2] = rng.shuffle(pool) as [string, string];
      const errors: CommonError<string>[] = [
        err(s.key, p.mistake(s.key), s.keyWhy, true),
        err(o1, p.mistake(o1), `${o1}: ${lowerFirst(p.meanings[o1] ?? '')} Here, ${lowerFirst(s.because)}`),
        err(o2, p.mistake(o2), `${o2}: ${lowerFirst(p.meanings[o2] ?? '')} Here, ${lowerFirst(s.because)}`),
      ];
      return textMcq(rng, {
        prompt: { text: `${s.text(c)} ${rng.pick(p.ask)}` },
        conventions: [],
        hints: p.hints,
        working: [
          { title: 'What is happening', text: s.because },
          { title: 'Match the label', text: `${s.answer}: ${lowerFirst(p.meanings[s.answer] ?? '')}` },
        ],
        explanation: `${s.answer}. ${s.because}`,
        correct: s.answer,
        errors,
      });
    }),
    verify(q) {
      const hits = p.situations.filter((s) => q.prompt.text.includes(s.marker));
      if (hits.length !== 1) return false;
      const s = hits[0] as Situation;
      const shown = q.options.filter((o) => o.text === s.answer);
      return shown.length === 1 && shown[0]?.id === q.answer && q.options.some((o) => o.text === s.key);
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
 * A one-mark question over a pool of true and false statements: one true statement among three false
 * ones ("which is correct?") or one false statement among three true ones ("which is not correct?"),
 * the two asks drawn evenly. Picking a wrong option is the slip recorded on that statement. A
 * statement marked as the pool's key confusion is the key whenever it is shown; otherwise the first
 * wrong option drawn is.
 */
export function statementTemplate(p: {
  name: string;
  conceptId: string;
  difficulty: Difficulty;
  leads: ((c: Cast) => string)[];
  statements: Statement[];
  hints: string[];
  /** Texts of statements that are the key confusion when they are shown as a wrong option. */
  keyTexts?: string[];
  version?: number;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, p.conceptId, p.difficulty, p.version ?? 1),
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
          { title: 'The other three', text: askCorrect ? 'Each of the other statements gets the idea wrong, as its feedback explains.' : 'Each of the other statements is a correct account of the idea.' },
        ],
        explanation: `“${right.text.replace(/\.$/, '')}” is ${askCorrect ? 'correct' : 'not correct'}. ${right.reason}`,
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
    ...tfMeta(p.name, p.conceptId, p.difficulty, p.version ?? 1),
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
        errors: [truth ? err(false, s.mistake, s.why) : err(true, s.mistake, s.why, true)],
      };
    },
    verify(q) {
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1];
      const s = p.statements.find((x) => x.text === quoted);
      return s !== undefined && s.truth === q.answer && s.reason === q.reason && q.errors.every((e) => e.value !== q.answer);
    },
  };
}

/** The text of the correct option of an MCQ. */
export const correctText = (q: McqQuestion) => answerText(q);
