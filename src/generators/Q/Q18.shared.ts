/**
 * Shared pieces for the Q18 blood-relation templates: template metadata, the convention sentences,
 * relation words and their definitions, the named slips every relation question draws its wrong
 * options from, and the step that makes a set of statements fix exactly one relation.
 */
import type { CommonError, Difficulty, McqQuestion } from '@/content/types';
import type { Rng } from '../rng';
import { answerText, err, textMcq, type McqBody } from '../shared/objective';
import { basicRel, relationOf, type Family } from './Q18.family';
import { relationSet, sexSet, type Fact, type Problem, type Sex } from './Q18.solve';

export { answerText, err, textMcq, withRetries, type McqBody } from '../shared/objective';

export const TOPIC = 'Q18';

/** Static fields of a Q18 template: every question is a one-mark, four-option MCQ. */
export function mcqMeta(name: string, conceptId: string, difficulty: Difficulty, version = 2) {
  return { id: `${TOPIC}.${name}`, topicId: TOPIC, conceptId, kind: 'mcq' as const, difficulty, version, marks: 1 };
}

// ---------------------------------------------------------------- conventions

export const LETTERS = 'Each letter stands for a different person.';
export const NAMES = 'Different names stand for different people.';
export const FAMILY =
  'Brothers and sisters share both parents, the father and mother of a child are married to each other, and nobody has married more than once.';
export const PHOTO = 'The person in the photograph is not the speaker.';
export const INDIAN = 'Relation words are used as in Indian English.';
export const CBD = 'Choose “Cannot be determined” only when the statements fit more than one relation.';

/** Definitions of the relation words that need one, as printed in the conventions. */
export const DEFINITION: Record<string, string> = {
  'paternal grandfather': 'The father of one’s father',
  'paternal grandmother': 'The mother of one’s father',
  'maternal grandfather': 'The father of one’s mother',
  'maternal grandmother': 'The mother of one’s mother',
  'great-grandfather': 'The father of a grandparent',
  'great-grandmother': 'The mother of a grandparent',
  grandson: 'A son of one’s son or daughter',
  granddaughter: 'A daughter of one’s son or daughter',
  'great-grandson': 'A son of a grandchild',
  'great-granddaughter': 'A daughter of a grandchild',
  'paternal uncle': 'A brother of one’s father, or the husband of a sister of one’s father',
  'paternal aunt': 'A sister of one’s father, or the wife of a brother of one’s father',
  'maternal uncle': 'A brother of one’s mother, or the husband of a sister of one’s mother',
  'maternal aunt': 'A sister of one’s mother, or the wife of a brother of one’s mother',
  nephew: 'A son of one’s brother or sister',
  niece: 'A daughter of one’s brother or sister',
  cousin: 'A son or daughter of a brother or sister of one’s father or mother',
  'father-in-law': 'The father of one’s husband or wife',
  'mother-in-law': 'The mother of one’s husband or wife',
  'son-in-law': 'The husband of one’s daughter',
  'daughter-in-law': 'The wife of one’s son',
  'brother-in-law': 'A brother of one’s husband or wife, or the husband of one’s sister',
  'sister-in-law': 'A sister of one’s husband or wife, or the wife of one’s brother',
};

export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const article = (term: string) => (/^[aeiou]/.test(term) ? 'An' : 'A');

/** One convention sentence defining every word among `terms` that needs a definition, or null. */
export function termsConvention(terms: string[]): string | null {
  const defs = [...new Set(terms.map((t) => t.toLowerCase()))]
    .filter((t) => DEFINITION[t] !== undefined)
    .sort()
    .map((t) => `${article(t)} ${t} is ${lowerFirst(DEFINITION[t] as string)}.`);
  return defs.length === 0 ? null : defs.join(' ');
}

/** Add the definitions of the relation words shown in the options to a built question. */
export function withTermDefinitions(body: McqBody | null, extra: string[] = []): McqBody | null {
  if (body === null) return null;
  const c = termsConvention([...body.options.map((o) => o.text), ...extra]);
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

// ---------------------------------------------------------------- relation words

const SEX_PAIRS: [string, string][] = [
  ['father', 'mother'],
  ['son', 'daughter'],
  ['brother', 'sister'],
  ['husband', 'wife'],
  ['grandfather', 'grandmother'],
  ['grandson', 'granddaughter'],
  ['great-grandfather', 'great-grandmother'],
  ['great-grandson', 'great-granddaughter'],
  ['uncle', 'aunt'],
  ['nephew', 'niece'],
  ['father-in-law', 'mother-in-law'],
  ['son-in-law', 'daughter-in-law'],
  ['brother-in-law', 'sister-in-law'],
];

/** The same relation with the other sex: 'paternal uncle' → 'paternal aunt'. Null for 'cousin'. */
export function sexSwap(term: string): string | null {
  const words = term.split(' ');
  const last = words[words.length - 1] as string;
  for (const [m, f] of SEX_PAIRS) {
    if (last === m) return [...words.slice(0, -1), f].join(' ');
    if (last === f) return [...words.slice(0, -1), m].join(' ');
  }
  return null;
}

/** The same relation on the other side of the family, or null when the word has no side. */
export function sideSwap(term: string): string | null {
  if (term.startsWith('paternal ')) return term.replace('paternal ', 'maternal ');
  if (term.startsWith('maternal ')) return term.replace('maternal ', 'paternal ');
  return null;
}

/** The sex a relation word carries, or null ('cousin'). */
export function sexOfTerm(term: string): Sex | null {
  const last = term.split(' ').pop() as string;
  for (const [m, f] of SEX_PAIRS) {
    if (last === m) return 'M';
    if (last === f) return 'F';
  }
  return null;
}

/** A relation one generation off, with the slip that gives it. */
export function generationSlip(term: string, sex: Sex): { value: string; mistake: string; why: string } | null {
  const m = sex === 'M';
  const side = term.split(' ')[0];
  if (/ (uncle|aunt)$/.test(term))
    return {
      value: `${side} ${m ? 'grandfather' : 'grandmother'}`,
      mistake: 'Went one generation too high.',
      why: `An uncle or aunt is in the parents’ generation, not the grandparents’.`,
    };
  if (/ (grandfather|grandmother)$/.test(term))
    return {
      value: m ? 'father' : 'mother',
      mistake: 'Went one generation too low.',
      why: 'A grandparent is a parent’s parent, two generations up, not one.',
    };
  if (term === 'great-grandfather' || term === 'great-grandmother')
    return {
      value: `paternal ${m ? 'grandfather' : 'grandmother'}`,
      mistake: 'Went one generation too low.',
      why: 'A great-grandparent is a grandparent’s parent, three generations up, not two.',
    };
  if (term === 'great-grandson' || term === 'great-granddaughter')
    return {
      value: m ? 'grandson' : 'granddaughter',
      mistake: 'Went one generation too high.',
      why: 'A great-grandchild is a grandchild’s child, three generations down, not two.',
    };
  if (term === 'nephew' || term === 'niece')
    return {
      value: m ? 'son' : 'daughter',
      mistake: 'Treated a brother’s or sister’s child as one’s own child.',
      why: 'A nephew or niece is the child of a brother or sister, not of the person asked about.',
    };
  if (term === 'grandson' || term === 'granddaughter')
    return {
      value: m ? 'son' : 'daughter',
      mistake: 'Went one generation too high.',
      why: 'A grandchild is a child’s child, two generations down, not one.',
    };
  if (term === 'cousin')
    return {
      value: m ? 'brother' : 'sister',
      mistake: 'Took cousins to be brother and sister.',
      why: 'Cousins are children of two brothers or sisters; they do not share parents.',
    };
  if (term === 'father' || term === 'mother')
    return {
      value: m ? 'paternal grandfather' : 'maternal grandmother',
      mistake: 'Went one generation too high.',
      why: 'One step up from a person is a parent, not a grandparent.',
    };
  if (term === 'son' || term === 'daughter')
    return {
      value: m ? 'grandson' : 'granddaughter',
      mistake: 'Went one generation too low.',
      why: 'One step down from a person is a child, not a grandchild.',
    };
  if (term === 'brother' || term === 'sister')
    return {
      value: 'cousin',
      mistake: 'Took brothers and sisters to be cousins.',
      why: 'People who share both parents are brothers and sisters, not cousins.',
    };
  return null;
}

/** The blood word an in-law slip gives: 'father-in-law' → 'father'. */
export const dropInLaw = (term: string): string | null => (term.endsWith('-in-law') ? term.replace('-in-law', '') : null);

// ---------------------------------------------------------------- named slips for a relation answer

export type SlipKind = 'reverse' | 'side' | 'sex' | 'generation' | 'inlaw' | 'dropLast' | 'dropFirst' | 'short' | 'only' | 'head';

/** 'Q’s', or 'your' for you. */
export const poss = (name: string) => (name === 'you' ? 'your' : `${name}’s`);

export interface Slip {
  kind: SlipKind;
  value: string;
  mistake: string;
  why: string;
}

export interface SlipCtx {
  fam: Family;
  /** The person asked about and the person the relation is to. */
  x: number;
  ego: number;
  answer: string;
  label: (id: number) => string;
  /** The chain from x to ego, ends included, when the slips that drop a link apply. */
  path?: number[];
}

/** Every named slip that gives a relation word different from the answer. */
export function relationSlips(c: SlipCtx): Slip[] {
  const X = c.label(c.x);
  const E = c.label(c.ego);
  const out: Slip[] = [];
  const add = (s: Slip | null) => {
    if (s !== null && s.value !== c.answer && !out.some((o) => o.value === s.value)) out.push(s);
  };
  const rev = relationOf(c.fam, c.ego, c.x);
  if (rev !== null)
    add({
      kind: 'reverse',
      value: rev,
      mistake: 'Read the relation the wrong way round.',
      why: `“${cap(rev)}” would describe ${E}, not ${X}; the question asks what ${X} is to ${E}.`,
    });
  const side = sideSwap(c.answer);
  if (side !== null)
    add({
      kind: 'side',
      value: side,
      mistake: 'Mixed up the father’s side and the mother’s side.',
      why: `The link runs through ${poss(E)} ${c.answer.startsWith('paternal') ? 'father' : 'mother'}, so the word is “${c.answer}”.`,
    });
  const sx = sexSwap(c.answer);
  const xSex = c.fam.sexOf(c.x);
  if (sx !== null)
    add({
      kind: 'sex',
      value: sx,
      mistake: `Took ${X} to be ${xSex === 'M' ? 'a woman' : 'a man'}.`,
      why: `The words used make ${X} ${xSex === 'M' ? 'male' : 'female'}, so the word is “${c.answer}”.`,
    });
  const gen = generationSlip(c.answer, xSex);
  if (gen !== null) add({ kind: 'generation', ...gen });
  if (c.answer === 'cousin') {
    add({
      kind: 'generation',
      value: xSex === 'M' ? 'nephew' : 'niece',
      mistake: 'Put the cousin one generation too low.',
      why: 'A cousin is in one’s own generation: a child of a brother or sister of one’s father or mother.',
    });
    for (const par of c.fam.parents(c.x)) {
      const t = relationOf(c.fam, par, c.ego);
      if (t !== null && / (uncle|aunt)$/.test(t))
        add({
          kind: 'dropLast',
          value: t,
          mistake: `Gave the relation of a parent of ${X}.`,
          why: `“${cap(t)}” describes a parent of ${X}; ${X} is one generation lower, a cousin.`,
        });
    }
  }
  const blood = dropInLaw(c.answer);
  if (blood !== null)
    add({
      kind: 'inlaw',
      value: blood,
      mistake: 'Left out the marriage link.',
      why: `${cap(X)} is related to ${E} through a marriage, so the word ends in “-in-law”.`,
    });
  const path = c.path;
  if (path !== undefined && path.length >= 3) {
    const y = path[path.length - 2] as number;
    const t = relationOf(c.fam, c.x, y);
    if (t !== null)
      add({
        kind: 'dropLast',
        value: t,
        mistake: `Stopped one link short, at ${c.label(y)}.`,
        why: `“${cap(t)}” stops at ${c.label(y)}, but the question asks about ${E}.`,
      });
    const z = path[1] as number;
    const u = relationOf(c.fam, z, c.ego);
    if (u !== null)
      add({
        kind: 'dropFirst',
        value: u,
        mistake: `Gave the relation of ${c.label(z)} instead of ${X}.`,
        why: `“${cap(u)}” describes ${c.label(z)}; the question asks about ${X}, one link further on.`,
      });
  }
  return out;
}

/**
 * Turn the slips into wrong options: the first kind in `keyOrder` that is present is the key
 * mistake. Null when no slip of those kinds exists or fewer than three slips remain.
 */
export function slipErrors(slips: Slip[], keyOrder: SlipKind[]): CommonError<string>[] | null {
  const key = keyOrder.map((k) => slips.find((s) => s.kind === k)).find((s) => s !== undefined);
  if (key === undefined || slips.length < 3) return null;
  return slips.map((s) => err(cap(s.value), s.mistake, s.why, s === key ? true : undefined));
}

// ---------------------------------------------------------------- making statements fix one relation

export const LETTER_POOL = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'J', 'K', 'L', 'M', 'N', 'P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W'] as const;

export const MALE_NAMES = [
  'Arjun', 'Rohan', 'Kabir', 'Vivek', 'Sameer', 'Nikhil', 'Pranav', 'Rahul', 'Karthik', 'Imran', 'Harish', 'Manoj',
  'Tarun', 'Suresh', 'Aditya', 'Farhan',
] as const;
export const FEMALE_NAMES = [
  'Kavya', 'Meera', 'Ananya', 'Priya', 'Sneha', 'Divya', 'Nandini', 'Ritu', 'Shalini', 'Pooja', 'Farida', 'Lakshmi',
  'Isha', 'Gauri', 'Revathi', 'Tanvi',
] as const;

export const personName = (rng: Rng, sex: Sex) => rng.pick(sex === 'M' ? MALE_NAMES : FEMALE_NAMES);

/** Letters for the given people, drawn at random. */
export function letterNames(rng: Rng, ids: number[]): Map<number, string> {
  const letters = rng.shuffle(LETTER_POOL);
  return new Map(ids.map((id, i) => [id, letters[i] as string]));
}

export const sexWord = (s: Sex) => (s === 'M' ? 'male' : 'female');

/**
 * Add "X is male." statements, taken from the model, for named people whose sex the statements
 * leave open, until the relation of x to ego is fixed. Throws when the statements fix a relation
 * different from the model's, since that is a bug, not an awkward seed. Null when even the added
 * sexes leave more than one relation, or no relation is fixed.
 */
export function settle(
  fam: Family,
  names: Map<number, string>,
  facts: Fact[],
  x: number,
  ego: number,
  maxAdded = 2,
): { facts: Fact[]; added: Fact[] } | null {
  const truth = relationOf(fam, x, ego);
  if (truth === null) return null;
  const named = [...names.values()];
  const X = names.get(x) as string;
  const E = names.get(ego) as string;
  let current = [...facts];
  const added: Fact[] = [];
  for (let round = 0; round <= maxAdded; round++) {
    const p: Problem = { facts: current, named };
    const set = relationSet(p, X, E);
    if (set.size === 1) {
      const only = [...set][0];
      if (only !== truth)
        throw new Error(`Q18: statements give ${only}, model gives ${truth}: ${current.map(factLine).join(' ')} (${X} to ${E})`);
      return { facts: current, added };
    }
    if (set.size === 0 || round === maxAdded) return null;
    // the first named person whose sex the statements leave open
    const open = [...names.entries()].find(([, n]) => sexSet(p, n).size > 1);
    if (open === undefined) return null;
    const fact: Fact = { t: 'sex', a: open[1], sex: fam.sexOf(open[0]) };
    current = [...current, fact];
    added.push(fact);
  }
  return null;
}

/** The sentence of a fact: 'P is the father of Q.' or 'P is female.' */
export function factLine(f: Fact): string {
  if (f.t === 'rel') return `${f.a} is the ${f.rel} of ${f.b}.`;
  if (f.t === 'sex') return `${f.a} is ${sexWord(f.sex)}.`;
  throw new Error('no line for this fact');
}

/** One link of a working, saying no more than the statements fix. */
export function linkLine(p: Problem, fam: Family, a: number, b: number, N: (id: number) => string): string {
  const rel = basicRel(fam, a, b);
  if (rel === null) return `${N(a)} and ${N(b)} are related.`;
  const set = relationSet(p, N(a), N(b));
  if (set.size === 1 && set.has(rel)) return `${N(a)} is ${N(b)}’s ${rel}.`;
  if (rel === 'father' || rel === 'mother') return `${N(a)} is a parent of ${N(b)}.`;
  if (rel === 'son' || rel === 'daughter') return `${N(a)} is a child of ${N(b)}.`;
  return `${N(a)} and ${N(b)} are children of the same parents.`;
}

// ---------------------------------------------------------------- verify helpers

/** True when the statements fix one relation, the answer shows it, and no other option does. */
export function answersRelation(q: McqQuestion, p: Problem, x: string, ego: string): boolean {
  const set = relationSet(p, x, ego);
  if (set.size !== 1) return false;
  const term = [...set][0] as string;
  if (answerText(q).toLowerCase() !== term) return false;
  const others = q.options.filter((o) => o.id !== q.answer).map((o) => o.text.toLowerCase());
  return !others.includes(term) && !others.includes('cannot be determined');
}

/** Build a relation MCQ: the slips become wrong options, the shown relation words are defined. */
export function relationMcq(
  rng: Rng,
  parts: { prompt: McqBody['prompt']; conventions: string[]; hints: string[]; working: McqBody['working']; explanation: string },
  answer: string,
  slips: Slip[],
  keyOrder: SlipKind[],
): McqBody | null {
  const errors = slipErrors(slips, keyOrder);
  if (errors === null) return null;
  return withTermDefinitions(textMcq(rng, { ...parts, correct: cap(answer), errors }));
}

// ---------------------------------------------------------------- "Which statement is true?"

const STATEMENT = /^([A-Z]) is the ([a-z -]+) of ([A-Z])\.$/;

/**
 * Options that are statements about the people: the true one names what x is to ego, each wrong
 * one comes from a slip (a wrong word for the same pair, or the right word the wrong way round)
 * and is kept only when the statements rule it out.
 */
export function trueStatementMcq(
  rng: Rng,
  parts: { prompt: McqBody['prompt']; conventions: string[]; hints: string[]; working: McqBody['working']; explanation: string },
  p: Problem,
  X: string,
  E: string,
  truth: string,
  slips: Slip[],
  keyOrder: SlipKind[],
  egoSex: Sex,
): McqBody | null {
  const wrong: (Slip & { text: string })[] = [];
  const termSex = sexOfTerm(truth);
  for (const s of slips) {
    // the right word the wrong way round, kept only when the word could fit the other person
    if (s.kind === 'reverse' && termSex !== null && termSex !== egoSex) continue;
    const [a, t, b] = s.kind === 'reverse' ? [E, truth, X] : [X, s.value, E];
    if (relationSet(p, a, b).has(t)) continue;
    const text = `${a} is the ${t} of ${b}.`;
    if (wrong.some((w) => w.text === text)) continue;
    wrong.push(s.kind === 'reverse' ? { ...s, text, why: `${X} is ${E}’s ${truth}, not the other way round.` } : { ...s, text });
  }
  const key = keyOrder.map((k) => wrong.find((w) => w.kind === k)).find((w) => w !== undefined);
  if (key === undefined || wrong.length < 3) return null;
  const body = textMcq(rng, {
    ...parts,
    correct: `${X} is the ${truth} of ${E}.`,
    errors: wrong.map((w) => err(w.text, w.mistake, w.why, w === key ? true : undefined)),
  });
  if (body === null) return null;
  const terms = body.options.map((o) => STATEMENT.exec(o.text)?.[2] ?? '');
  const c = termsConvention(terms);
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

/** The answer is the one statement the facts make true; every other is ruled out. */
export function verifyTrueStatement(q: McqQuestion, p: Problem): boolean {
  for (const o of q.options) {
    const m = STATEMENT.exec(o.text);
    if (!m) return false;
    const set = relationSet(p, m[1] as string, m[3] as string);
    const term = m[2] as string;
    if (o.id === q.answer) {
      if (!(set.size === 1 && set.has(term))) return false;
    } else if (set.has(term)) return false;
  }
  return true;
}
