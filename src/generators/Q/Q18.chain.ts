/**
 * Q18 relations stated directly (c2) and through marriage (c5): a chain of statements such as
 * "P is the father of Q. Q is the sister of R." walked through a hidden family, and single
 * sentences such as "P is the daughter of Q’s brother." Each verify reads the statements alone.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { basicRel, buildClan, relationOf, walk } from './Q18.family';
import { fixOnly, phraseFacts, renderPhrase, stepsOf, type Form, type Step } from './Q18.phrase';
import {
  FAMILY,
  LETTERS,
  answersRelation,
  factLine,
  letterNames,
  mcqMeta,
  relationMcq,
  relationSlips,
  settle,
  sexWord,
  withRetries,
  type McqBody,
  type SlipKind,
} from './Q18.shared';
import { relationSet, statementFacts, type Basic, type Fact, type Problem } from './Q18.solve';

const IN_LAW = new Set(['father-in-law', 'mother-in-law', 'son-in-law', 'daughter-in-law', 'brother-in-law', 'sister-in-law']);

const CHAIN_HINTS = [
  'Work along the chain one link at a time, starting from the person asked about.',
  'Fix each person’s sex from the word used about them before naming the relation.',
];

interface ChainSpec {
  links: number;
  /** Only answers this test allows. */
  want: (term: string) => boolean;
  keyOrder: SlipKind[];
  marriage?: boolean;
  /** The first link is the marriage of the person asked about. */
  spouseFirst?: boolean;
  /** Tries for a family that gives such a chain, when few do. */
  tries?: number;
}

function chainBody(rng: Rng, spec: ChainSpec): McqBody | null {
  const { fam } = buildClan(rng);
  const path = walk(fam, rng, spec.links);
  if (path === null) return null;
  const x = path[0] as number;
  const ego = path[spec.links] as number;
  if (spec.marriage === true && !path.some((p, i) => i > 0 && fam.p(path[i - 1] as number).spouse === p)) return null;
  if (spec.spouseFirst === true && fam.p(x).spouse !== path[1]) return null;
  const truth = relationOf(fam, x, ego);
  if (truth === null || !spec.want(truth)) return null;
  // the two ends must not be one link apart when the chain is longer, or the chain is a detour
  if (spec.links > 1 && fam.neighbours(x).includes(ego) && rng.bool(0.7)) return null;
  const names = letterNames(rng, path);
  const N = (id: number) => names.get(id) as string;
  const facts: Fact[] = [];
  for (let i = 0; i < spec.links; i++) {
    const a = path[i] as number;
    const b = path[i + 1] as number;
    const forward = rng.bool(0.65);
    const [s, o] = forward ? [a, b] : [b, a];
    facts.push({ t: 'rel', a: N(s), rel: basicRel(fam, s, o) as Basic, b: N(o) });
  }
  const settled = settle(fam, names, facts, x, ego);
  if (settled === null) return null;
  const X = N(x);
  const E = N(ego);
  const lines = settled.facts.map(factLine);
  const fixedProblem: Problem = { facts: settled.facts, named: [...names.values()] };
  const working = path.slice(1).map((p, i) => {
    const t = relationOf(fam, x, p);
    const sure = t !== null && i > 0 && relationSet(fixedProblem, X, N(p)).size === 1;
    return {
      title: `Link ${i + 1}`,
      text: sure ? `${factLine(settled.facts[i] as Fact)} So ${X} is ${N(p)}’s ${t}.` : factLine(settled.facts[i] as Fact),
    };
  });
  for (const f of settled.added) working.push({ title: 'Sex given', text: factLine(f) });
  return relationMcq(
    rng,
    {
      prompt: rich(`${lines.join(' ')}\n\nHow is ${X} related to ${E}?`),
      conventions: [LETTERS, FAMILY],
      hints: CHAIN_HINTS,
      working,
      explanation: `Following the links from ${X} to ${E}: ${X} is ${E}’s ${truth}.`,
    },
    truth,
    relationSlips({ fam, x, ego, answer: truth, label: N, path }),
    spec.keyOrder,
  );
}

/** Rebuild the chain from the printed statements and check the one relation they allow. */
function verifyChain(q: McqQuestion): boolean {
  const facts = statementFacts(q.prompt.text);
  const m = /How is ([A-Z]) related to ([A-Z])\?/.exec(q.prompt.text);
  if (!m || facts.length === 0) return false;
  const named = [...new Set(facts.flatMap((f) => (f.t === 'rel' ? [f.a, f.b] : f.t === 'sex' ? [f.a] : [])))];
  return answersRelation(q, { facts, named }, m[1] as string, m[2] as string);
}

const BLOOD_KEYS: SlipKind[] = ['reverse', 'side', 'sex', 'generation', 'dropLast'];
const IN_LAW_KEYS: SlipKind[] = ['inlaw', 'reverse', 'sex', 'dropLast'];

function chainTemplate(name: string, conceptId: string, difficulty: McqQuestion['difficulty'], spec: ChainSpec): Template<McqQuestion> {
  return {
    ...mcqMeta(name, conceptId, difficulty),
    generate: withRetries((rng) => chainBody(rng, spec), spec.tries ?? 40),
    verify: verifyChain,
  };
}

export const chainTwoTemplate = chainTemplate('chain-two-links', 'c2', 'easy', { links: 2, want: (t) => !IN_LAW.has(t), keyOrder: BLOOD_KEYS });
export const chainThreeTemplate = chainTemplate('chain-three-links', 'c2', 'medium', {
  links: 3,
  want: (t) => !['brother', 'sister', 'husband', 'wife'].includes(t),
  keyOrder: BLOOD_KEYS,
});
export const chainGreatTemplate = chainTemplate('chain-great-grandparent', 'c2', 'medium', {
  links: 3,
  want: (t) => t.startsWith('great-'),
  keyOrder: BLOOD_KEYS,
  tries: 400,
});
export const chainFourTemplate = chainTemplate('chain-four-links', 'c2', 'complex', {
  links: 4,
  want: (t) => !['brother', 'sister', 'husband', 'wife', 'father', 'mother', 'son', 'daughter'].includes(t),
  keyOrder: BLOOD_KEYS,
});
export const inLawDirectTemplate = chainTemplate('in-law-two-links', 'c5', 'easy', {
  links: 2,
  want: (t) => IN_LAW.has(t),
  keyOrder: IN_LAW_KEYS,
  marriage: true,
});
export const inLawThreeTemplate = chainTemplate('in-law-three-links', 'c5', 'medium', {
  links: 3,
  want: (t) => IN_LAW.has(t),
  keyOrder: IN_LAW_KEYS,
  marriage: true,
});
export const uncleByMarriageTemplate = chainTemplate('chain-uncle-by-marriage', 'c5', 'medium', {
  links: 3,
  want: (t) => / (uncle|aunt)$/.test(t),
  keyOrder: BLOOD_KEYS,
  marriage: true,
  spouseFirst: true,
  tries: 400,
});
export const inLawFourTemplate = chainTemplate('in-law-four-links', 'c5', 'complex', {
  links: 4,
  want: (t) => IN_LAW.has(t),
  keyOrder: IN_LAW_KEYS,
  marriage: true,
});

// ---------------------------------------------------------------- one sentence: "P is the daughter of Q’s brother."

function possessiveProblem(X: string, E: string, phrase: string, extra: Fact[]): Problem {
  const { facts, node, open, nodes } = phraseFacts({}, phrase);
  return { facts: [...facts, { t: 'same', a: X, b: node }, ...extra], named: [X, E], open, nodes };
}

function possessiveBody(rng: Rng, len: number, forms: Form[]): McqBody | null {
  const { fam, core } = buildClan(rng);
  const ego = rng.bool(0.6) ? rng.pick(core) : rng.int(0, fam.people.length - 1);
  const path = walk(fam, rng, len, ego);
  if (path === null) return null;
  const x = path[len] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null || (len > 2 && ['brother', 'sister', 'father', 'mother', 'son', 'daughter'].includes(truth))) return null;
  const raw = stepsOf(fam, path);
  if (raw === null) return null;
  const names = letterNames(rng, [x, ego]);
  const X = names.get(x) as string;
  const E = names.get(ego) as string;
  const form = rng.pick(forms);
  const egoSex: Fact = { t: 'sex', a: E, sex: fam.sexOf(ego) };
  let extra: Fact[] = [];
  const problemOf = (steps: Step[]) => ({ p: possessiveProblem(X, E, renderPhrase(E, steps, form), extra), x: X, ego: E });
  let fixed = fixOnly(fam, path, raw, problemOf, rng);
  if (fixed === null) {
    extra = [egoSex];
    fixed = fixOnly(fam, path, raw, problemOf, rng);
  }
  if (fixed === null) return null;
  if ([...fixed.set][0] !== truth) throw new Error(`Q18 possessive: statements give ${[...fixed.set][0] ?? ''}, model gives ${truth}`);
  const phrase = renderPhrase(E, fixed.steps, form);
  const sentence = `${X} is ${phrase}.${extra.length > 0 ? ` ${E} is ${sexWord(fam.sexOf(ego))}.` : ''}`;
  const working = path.slice(1).map((p, i) => {
    const t = relationOf(fam, p, ego);
    const w = fixed.steps[i] as Step;
    return { title: `Step ${i + 1}`, text: `${i === 0 ? `${E}’s` : 'Then that person’s'} ${w.only ? 'only ' : ''}${w.word}${t === null ? '' : `: ${E}’s ${t}`}.` };
  });
  return relationMcq(
    rng,
    {
      prompt: rich(`${sentence}\n\nHow is ${X} related to ${E}?`),
      conventions: [LETTERS, FAMILY],
      hints: [`Start from ${E} and take the relation words one at a time.`, `Name what each person reached is to ${E}.`],
      working,
      explanation: `${X} is ${phrase}, which makes ${X} ${E}’s ${truth}.`,
    },
    truth,
    relationSlips({ fam, x, ego, answer: truth, label: (id) => names.get(id) ?? `${E}’s relative` }),
    ['side', 'reverse', 'sex', 'generation', 'inlaw'],
  );
}

function verifyPossessive(q: McqQuestion): boolean {
  const text = q.prompt.text;
  const s = /^([A-Z]) is (.+?)\.(?: ([A-Z]) is (male|female)\.)?\n\nHow is ([A-Z]) related to ([A-Z])\?$/.exec(text);
  if (!s) return false;
  const X = s[1] as string;
  const E = s[6] as string;
  if (s[5] !== X) return false;
  const extra: Fact[] = s[3] === undefined ? [] : [{ t: 'sex', a: s[3], sex: s[4] === 'male' ? 'M' : 'F' }];
  return answersRelation(q, possessiveProblem(X, E, s[2] as string, extra), X, E);
}

export const possessiveTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('possessive-two-steps', 'c2', 'easy'),
  generate: withRetries((rng) => possessiveBody(rng, 2, ['possessive', 'of-last']), 40),
  verify: verifyPossessive,
};

export const possessiveThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('possessive-three-steps', 'c2', 'medium'),
  generate: withRetries((rng) => possessiveBody(rng, 3, ['possessive', 'of-last', 'of-all']), 40),
  verify: verifyPossessive,
};
