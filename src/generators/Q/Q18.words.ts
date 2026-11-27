/**
 * Q18 relation words (c1): what a word such as "maternal aunt" means, and the relation read the
 * other way ("Ravi is Asha’s maternal uncle; how is Asha related to Ravi?"). Each verify expands
 * the printed definition or statement into family steps and names the relation by the verify route.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { buildClan, relationOf } from './Q18.family';
import {
  DEFINITION,
  FAMILY,
  INDIAN,
  NAMES,
  answerText,
  cap,
  dropInLaw,
  err,
  generationSlip,
  lowerFirst,
  mcqMeta,
  personName,
  sexOfTerm,
  sexSwap,
  sexWord,
  sideSwap,
  termsConvention,
  textMcq,
  withRetries,
  type McqBody,
} from './Q18.shared';
import { definitionTerms, evalPhrase, expandDefinition, newCtx, relationSet, type Fact, type Problem } from './Q18.solve';

// ---------------------------------------------------------------- what a word means

const REVERSE: Record<string, string> = {
  'paternal uncle': 'nephew',
  'maternal uncle': 'nephew',
  'paternal aunt': 'niece',
  'maternal aunt': 'niece',
  'paternal grandfather': 'grandson',
  'maternal grandfather': 'grandson',
  'paternal grandmother': 'granddaughter',
  'maternal grandmother': 'granddaughter',
  'great-grandfather': 'great-grandson',
  'great-grandmother': 'great-granddaughter',
  'great-grandson': 'great-grandfather',
  'great-granddaughter': 'great-grandmother',
  grandson: 'paternal grandfather',
  granddaughter: 'paternal grandmother',
  nephew: 'paternal uncle',
  niece: 'paternal aunt',
  'father-in-law': 'son-in-law',
  'mother-in-law': 'daughter-in-law',
  'son-in-law': 'father-in-law',
  'daughter-in-law': 'mother-in-law',
};

const EXTRA: Record<string, [string, string, string][]> = {
  cousin: [
    ['nephew', 'Put the cousin one generation too low.', 'A nephew is a son of one’s brother or sister; a cousin is in one’s own generation.'],
    ['niece', 'Put the cousin one generation too low.', 'A niece is a daughter of one’s brother or sister; a cousin is in one’s own generation.'],
    ['paternal uncle', 'Gave the cousin’s parent instead of the cousin.', 'A paternal uncle is the brother of one’s father; a son or daughter of that uncle is the cousin.'],
  ],
  'brother-in-law': [
    ['father-in-law', 'Went one generation too high.', 'A father-in-law is the father of one’s husband or wife, a generation above.'],
    ['son-in-law', 'Took a sister’s husband for a daughter’s husband.', 'A son-in-law is the husband of one’s daughter, a generation below.'],
  ],
  'sister-in-law': [
    ['mother-in-law', 'Went one generation too high.', 'A mother-in-law is the mother of one’s husband or wife, a generation above.'],
    ['daughter-in-law', 'Took a brother’s wife for a son’s wife.', 'A daughter-in-law is the wife of one’s son, a generation below.'],
  ],
  grandson: [['nephew', 'Took a child’s son for a brother’s or sister’s son.', 'A nephew is a son of one’s brother or sister.']],
  granddaughter: [['niece', 'Took a child’s daughter for a brother’s or sister’s daughter.', 'A niece is a daughter of one’s brother or sister.']],
};

/** Words a learner confuses with `term`, each with its named slip. */
function confusions(term: string): CommonError<string>[] {
  const out: CommonError<string>[] = [];
  const add = (t: string | null | undefined, mistake: string, why: string) => {
    if (t === null || t === undefined || t === term || out.some((o) => o.value === t)) return;
    out.push(err(t, mistake, why));
  };
  const means = (t: string) => `${cap(t)} means ${lowerFirst(DEFINITION[t] ?? t)}.`;
  const side = sideSwap(term);
  add(side, 'Mixed up the father’s side and the mother’s side.', side === null ? '' : means(side));
  const sx = sexSwap(term);
  add(sx, 'Took the wrong sex.', sx === null ? '' : means(sx));
  const gen = generationSlip(term, sexOfTerm(term) ?? 'M');
  if (gen !== null) add(gen.value, gen.mistake, gen.why);
  const rev = REVERSE[term];
  add(rev, 'Read the relation the wrong way round.', rev === undefined ? '' : means(rev));
  const blood = dropInLaw(term);
  add(blood, 'Left out the marriage link.', `A relation through a marriage is named with “-in-law”.`);
  for (const [t, m, w] of EXTRA[term] ?? []) add(t, m, w);
  return out;
}

function meaningBody(rng: Rng): McqBody | null {
  const term = rng.pick(Object.keys(DEFINITION));
  const def = DEFINITION[term] as string;
  const pool = confusions(term);
  const askWord = rng.bool();
  const usable = askWord ? pool : pool.filter((e) => DEFINITION[e.value] !== undefined);
  if (usable.length < 3) return null;
  const key = usable[0] as CommonError<string>;
  const errors = usable.map((e) => ({
    ...e,
    value: askWord ? cap(e.value) : (DEFINITION[e.value] as string),
    ...(e === key ? { key: true as const } : {}),
  }));
  const who = personName(rng, rng.bool() ? 'M' : 'F');
  const where = rng.pick(['a family history', 'a wedding invitation', 'a letter from a cousin', 'a revision sheet', 'a school essay', 'a newspaper story']);
  const text = askWord
    ? rng.pick([
        `Which relation word means “${def}”?`,
        `${who} reads about “${lowerFirst(def)}” in ${where}. Which relation word names that person?`,
      ])
    : rng.pick([`What is a ${term}?`, `${who} meets the word “${term}” in ${where}. Which description fits it?`]);
  return textMcq(rng, {
    prompt: rich(text),
    conventions: [INDIAN],
    hints: ['Read the description from the person it starts with: one’s father, one’s mother, one’s husband or wife.', 'Paternal is the father’s side and maternal the mother’s side.'],
    working: [{ title: 'Meaning', text: `${cap(term)}: ${lowerFirst(def)}.` }],
    explanation: `A ${term} is ${lowerFirst(def)}.`,
    correct: askWord ? cap(term) : def,
    errors,
  });
}

function verifyMeaning(q: McqQuestion): boolean {
  const word = /^(?:Which relation word means “(.+)”\?|.+ reads about “(.+)” in .+\. Which relation word names that person\?)$/.exec(q.prompt.text);
  if (word) {
    const def = (word[1] ?? word[2]) as string;
    const set = definitionTerms(cap(def));
    if (set.size !== 1 || !set.has(answerText(q).toLowerCase())) return false;
    return q.options.filter((o) => o.id !== q.answer).every((o) => !set.has(o.text.toLowerCase()));
  }
  const m = /^(?:What is a ([a-z -]+)\?|.+ meets the word “([a-z -]+)” in .+\. Which description fits it\?)$/.exec(q.prompt.text);
  if (!m) return false;
  const term = (m[1] ?? m[2]) as string;
  return q.options.every((o) => {
    const set = definitionTerms(o.text);
    return o.id === q.answer ? set.size === 1 && set.has(term) : !set.has(term);
  });
}

export const meaningTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-word-meaning', 'c1', 'easy'),
  generate: withRetries(meaningBody, 20),
  verify: verifyMeaning,
};

// ---------------------------------------------------------------- the relation read the other way

const FORWARD = new Set([
  'paternal uncle', 'paternal aunt', 'maternal uncle', 'maternal aunt',
  'paternal grandfather', 'paternal grandmother', 'maternal grandfather', 'maternal grandmother',
  'father-in-law', 'mother-in-law', 'son-in-law', 'daughter-in-law',
]);

/** The definition read for a turned-round relation: an uncle or aunt by birth. */
const bloodReading = (term: string) => (/ (uncle|aunt)$/.test(term) ? DEFINITION[term]?.split(', or ')[0] : DEFINITION[term]);

/** The problem a statement "X is Y’s maternal uncle. Y is female." gives, one per reading of the word. */
function reverseProblems(X: string, Y: string, term: string, ySex: Fact): Problem[] {
  const def = bloodReading(term);
  if (def === undefined) return [];
  return expandDefinition(def.replace(/one’s/g, `${Y}’s`)).map((phrase) => {
    const ctx = newCtx({});
    const node = evalPhrase(ctx, phrase);
    return { facts: [...ctx.facts, { t: 'same', a: X, b: node }, ySex], named: [X, Y], open: ctx.open, nodes: ctx.nodes };
  });
}

function reverseSet(problems: Problem[], Y: string, X: string): Set<string> {
  const out = new Set<string>();
  for (const p of problems) for (const t of relationSet(p, Y, X)) out.add(t);
  return out;
}

function reverseBody(rng: Rng): McqBody | null {
  const { fam } = buildClan(rng);
  const pairs: [number, number, string][] = [];
  for (const a of fam.people)
    for (const b of fam.people) {
      const t = a.id === b.id ? null : relationOf(fam, a.id, b.id);
      if (t !== null && FORWARD.has(t)) pairs.push([a.id, b.id, t]);
    }
  if (pairs.length === 0) return null;
  const [x, y, given] = rng.pick(pairs);
  const truth = relationOf(fam, y, x);
  if (truth === null) return null;
  const X = personName(rng, fam.sexOf(x));
  const Y = personName(rng, fam.sexOf(y));
  if (X === Y) return null;
  const ySex: Fact = { t: 'sex', a: Y, sex: fam.sexOf(y) };
  const set = reverseSet(reverseProblems(X, Y, given, ySex), Y, X);
  if (set.size !== 1) return null;
  if (!set.has(truth)) throw new Error(`Q18 reverse: words give ${[...set][0] ?? ''}, model gives ${truth}`);
  const errors: CommonError<string>[] = [
    err(cap(given), 'Read the relation the wrong way round.', `${X} is ${Y}’s ${given}; the question asks what ${Y} is to ${X}.`, true),
  ];
  const sx = sexSwap(truth);
  if (sx !== null) errors.push(err(cap(sx), `Took ${Y} to be ${fam.sexOf(y) === 'M' ? 'female' : 'male'}.`, `${Y} is ${sexWord(fam.sexOf(y))}, so the word is “${truth}”.`));
  const gen = generationSlip(truth, fam.sexOf(y));
  if (gen !== null) errors.push(err(cap(gen.value), gen.mistake, gen.why));
  const blood = dropInLaw(truth);
  if (blood !== null) errors.push(err(cap(blood), 'Left out the marriage link.', `${Y} is related to ${X} through a marriage, so the word ends in “-in-law”.`));
  const body = textMcq(rng, {
    prompt: rich(`${X} is ${Y}’s ${given}. ${Y} is ${sexWord(fam.sexOf(y))}.\n\nHow is ${Y} related to ${X}?`),
    conventions: [NAMES, FAMILY],
    hints: [`Say what “${given}” means, starting from ${Y}.`, `Then turn it round: what is ${Y} to ${X}?`],
    working: [
      { title: 'The word', text: `${X} is ${lowerFirst((bloodReading(given) as string).replace(/one’s/g, `${Y}’s`))}.` },
      { title: 'Turned round', text: `So ${Y} is ${X}’s ${truth}.` },
    ],
    explanation: `${X} is ${Y}’s ${given}, so ${Y}, being ${sexWord(fam.sexOf(y))}, is ${X}’s ${truth}.`,
    correct: cap(truth),
    errors,
  });
  if (body === null) return null;
  const c = termsConvention([given, ...body.options.map((o) => o.text)]);
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

function verifyReverse(q: McqQuestion): boolean {
  const m = /^([A-Z][a-z]+) is ([A-Z][a-z]+)’s ([a-z -]+)\. \2 is (male|female)\.\n\nHow is \2 related to \1\?$/.exec(q.prompt.text);
  if (!m) return false;
  const X = m[1] as string;
  const Y = m[2] as string;
  const set = reverseSet(reverseProblems(X, Y, m[3] as string, { t: 'sex', a: Y, sex: m[4] === 'male' ? 'M' : 'F' }), Y, X);
  if (set.size !== 1) return false;
  const term = [...set][0] as string;
  return answerText(q).toLowerCase() === term && q.options.filter((o) => o.id !== q.answer).every((o) => o.text.toLowerCase() !== term);
}

export const reverseTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-turned-round', 'c1', 'easy'),
  generate: withRetries(reverseBody, 20),
  verify: verifyReverse,
};

