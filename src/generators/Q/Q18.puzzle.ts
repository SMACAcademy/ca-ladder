/**
 * Q18 family puzzles (c7) and what the statements can and cannot fix (c6). A group of five to seven
 * members of a hidden family is described by one statement per link of a tree that joins them all,
 * in shuffled order. Questions ask a relation, a married couple, the member who holds a relation,
 * which statement is true, how many members are male, whose sex is not given, or a relation that
 * the statements leave open. Each verify reads the statements alone.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { basicRel, buildClan, relationOf, walk, type Family } from './Q18.family';
import {
  CBD,
  FAMILY,
  INDIAN,
  LETTERS,
  answerText,
  answersRelation,
  cap,
  err,
  factLine,
  generationSlip,
  letterNames,
  mcqMeta,
  linkLine,
  relationMcq,
  relationSlips,
  settle,
  slipErrors,
  sexSwap,
  sideSwap,
  termsConvention,
  textMcq,
  trueStatementMcq,
  verifyTrueStatement,
  withRetries,
  type McqBody,
} from './Q18.shared';
import { fittingFamilies, marriedInAll, marriedInSome, relationSet, sexSet, statementFacts, type Basic, type Fact, type Problem } from './Q18.solve';

const UNDETERMINED = 'Cannot be determined';
const WORDS = ['', '', '', 'Three', 'Four', 'Five', 'Six', 'Seven'];

interface Group {
  fam: Family;
  ids: number[];
  edges: [number, number][];
  names: Map<number, string>;
  facts: Fact[];
}

/** A connected group of n people, joined by the links of a tree, each link one statement. */
function group(rng: Rng, n: number, useSpouse = true): Group | null {
  const { fam } = buildClan(rng);
  const start = rng.int(0, fam.people.length - 1);
  const ids = [start];
  const edges: [number, number][] = [];
  const queue = [start];
  while (queue.length > 0 && ids.length < n) {
    const q = queue.shift() as number;
    for (const nb of rng.shuffle(fam.neighbours(q))) {
      if (ids.includes(nb) || ids.length >= n) continue;
      if (!useSpouse && fam.p(q).spouse === nb) continue;
      ids.push(nb);
      edges.push([q, nb]);
      queue.push(nb);
    }
  }
  if (ids.length < n) return null;
  const names = letterNames(rng, ids);
  const N = (id: number) => names.get(id) as string;
  const facts: Fact[] = rng.shuffle(edges).map(([a, b]) => {
    const [s, o] = rng.bool(0.6) ? [a, b] : [b, a];
    return { t: 'rel', a: N(s), rel: basicRel(fam, s, o) as Basic, b: N(o) };
  });
  return { fam, ids, edges, names, facts };
}

/** The tree path between two members. */
function treePath(g: Group, from: number, to: number): number[] {
  const prev = new Map<number, number>([[from, -1]]);
  const queue = [from];
  while (queue.length > 0) {
    const q = queue.shift() as number;
    for (const [a, b] of g.edges) {
      const n = a === q ? b : b === q ? a : null;
      if (n === null || prev.has(n)) continue;
      prev.set(n, q);
      queue.push(n);
    }
  }
  const out = [to];
  while (out[0] !== from) out.unshift(prev.get(out[0] as number) as number);
  return out;
}

const sortedNames = (g: Group) => [...g.names.values()].sort();
const listOf = (xs: string[]) => (xs.length === 1 ? (xs[0] as string) : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1] as string}`);
const intro = (g: Group) => `${WORDS[g.ids.length] as string} members of a family are ${listOf(sortedNames(g))}.`;

/** The members named in the first sentence of a puzzle. */
function membersOf(text: string): string[] {
  const m = /members of a family are ([A-Z](?:, [A-Z])* and [A-Z])\./.exec(text);
  return m ? (m[1] as string).split(/, | and /) : [];
}

function puzzleProblem(text: string): Problem {
  return { facts: statementFacts(text), named: membersOf(text) };
}

const PUZZLE_HINTS = [
  'Put the members in generations first: parents above their children, husband and wife side by side.',
  'Fix each member’s sex from the words used about them, then read off the relation.',
];

// ---------------------------------------------------------------- "How is P related to U?"

function relationBody(rng: Rng, n: number): McqBody | null {
  const g = group(rng, n);
  if (g === null) return null;
  const pairs: [number, number][] = [];
  for (const x of g.ids) for (const y of g.ids) if (x !== y && relationOf(g.fam, x, y) !== null && treePath(g, x, y).length >= 3) pairs.push([x, y]);
  if (pairs.length === 0) return null;
  const [x, ego] = rng.pick(pairs);
  const settled = settle(g.fam, g.names, g.facts, x, ego, 1);
  if (settled === null) return null;
  const truth = relationOf(g.fam, x, ego) as string;
  const N = (id: number) => g.names.get(id) as string;
  const path = treePath(g, x, ego);
  const fixed: Problem = { facts: settled.facts, named: [...g.names.values()] };
  const working = path.slice(1).map((p, i) => {
    const t = relationOf(g.fam, x, p);
    const sure = t !== null && i > 0 && relationSet(fixed, N(x), N(p)).size === 1;
    return {
      title: `${N(path[i] as number)} to ${N(p)}`,
      text: `${linkLine(fixed, g.fam, path[i] as number, p, N)}${sure ? ` So ${N(x)} is ${N(p)}’s ${t}.` : ''}`,
    };
  });
  return relationMcq(
    rng,
    {
      prompt: rich(`${intro(g)}\n\n${settled.facts.map(factLine).join(' ')}\n\nHow is ${N(x)} related to ${N(ego)}?`),
      conventions: [LETTERS, FAMILY],
      hints: PUZZLE_HINTS,
      working,
      explanation: `Joining the links from ${N(x)} to ${N(ego)} through ${path.slice(1, -1).map(N).join(', ')}: ${N(x)} is ${N(ego)}’s ${truth}.`,
    },
    truth,
    relationSlips({ fam: g.fam, x, ego, answer: truth, label: N, path }),
    ['reverse', 'side', 'sex', 'inlaw', 'generation', 'dropLast'],
  );
}

function verifyRelation(q: McqQuestion): boolean {
  const m = /How is ([A-Z]) related to ([A-Z])\?$/.exec(q.prompt.text);
  return m !== null && answersRelation(q, puzzleProblem(q.prompt.text), m[1] as string, m[2] as string);
}

export const puzzleRelationTemplate: Template<McqQuestion> = {
  ...mcqMeta('puzzle-relation-five', 'c7', 'medium'),
  generate: withRetries((rng) => relationBody(rng, 5), 40),
  verify: verifyRelation,
};

export const puzzleRelationLargeTemplate: Template<McqQuestion> = {
  ...mcqMeta('puzzle-relation-seven', 'c7', 'complex'),
  generate: withRetries((rng) => relationBody(rng, rng.pick([6, 7])), 40),
  verify: verifyRelation,
};

// ---------------------------------------------------------------- "Which two of them are husband and wife?"

const pairText = (a: string, b: string) => [a, b].sort().join(' and ');

function coupleBody(rng: Rng): McqBody | null {
  const g = group(rng, rng.pick([5, 6]), false);
  if (g === null) return null;
  const named = [...g.names.values()];
  const p: Problem = { facts: g.facts, named };
  const N = (id: number) => g.names.get(id) as string;
  const couples = g.ids.filter((a) => {
    const s = g.fam.p(a).spouse;
    return s !== null && g.ids.includes(s) && a < s && marriedInAll(p, N(a), N(s));
  });
  if (couples.length === 0) return null;
  const a = rng.pick(couples);
  const b = g.fam.p(a).spouse as number;
  const wrong: CommonError<string>[] = [];
  let keyAt = -1;
  for (const u of rng.shuffle(g.ids)) {
    for (const v of g.ids) {
      if (u >= v || (u === a && v === b) || (u === b && v === a)) continue;
      const t = relationOf(g.fam, u, v);
      if (t === null || t === 'husband' || t === 'wife' || marriedInSome(p, N(u), N(v))) continue;
      const set = relationSet(p, N(u), N(v));
      if (!(set.size === 1 && set.has(t))) continue;
      const text = pairText(N(u), N(v));
      if (wrong.some((w) => w.value === text)) continue;
      if (keyAt === -1 && /-in-law$|^brother$|^sister$/.test(t)) keyAt = wrong.length;
      wrong.push(err(text, `Took ${N(u)} and ${N(v)} for a married couple.`, `${N(u)} is ${N(v)}’s ${t}, not ${N(v)}’s ${g.fam.sexOf(u) === 'M' ? 'husband' : 'wife'}.`));
    }
  }
  if (wrong.length < 3) return null;
  const key = keyAt === -1 ? 0 : keyAt;
  const chosen = [wrong[key] as CommonError<string>, ...rng.shuffle(wrong.filter((_, i) => i !== key)).slice(0, 4)];
  chosen[0] = { ...(chosen[0] as CommonError<string>), key: true };
  const child = g.fam.children(a).find((c) => g.ids.includes(c));
  return textMcq(rng, {
    prompt: rich(`${intro(g)}\n\n${g.facts.map(factLine).join(' ')}\n\nWhich of these pairs are husband and wife?`),
    conventions: [LETTERS, FAMILY],
    hints: ['No statement names a marriage directly.', 'Look for two members who are the father and the mother of the same child.'],
    working: [
      {
        title: 'Parents of one child',
        text:
          child === undefined
            ? `${N(a)} and ${N(b)} are both parents of one child in the family.`
            : `${N(a)} and ${N(b)} are both parents of ${N(child)}, and a child’s father and mother are married to each other.`,
      },
    ],
    explanation: `${N(a)} and ${N(b)} are the father and mother of the same child, so they are husband and wife; each other pair is related in another way.`,
    correct: pairText(N(a), N(b)),
    errors: chosen,
  });
}

function verifyCouple(q: McqQuestion): boolean {
  const p = puzzleProblem(q.prompt.text);
  for (const o of q.options) {
    const m = /^([A-Z]) and ([A-Z])$/.exec(o.text);
    if (!m) return false;
    const [a, b] = [m[1] as string, m[2] as string];
    if (o.id === q.answer ? !marriedInAll(p, a, b) : marriedInSome(p, a, b)) return false;
  }
  return true;
}

export const puzzleCoupleTemplate: Template<McqQuestion> = {
  ...mcqMeta('puzzle-married-couple', 'c7', 'medium'),
  generate: withRetries(coupleBody, 40),
  verify: verifyCouple,
};

// ---------------------------------------------------------------- "Who among them is the paternal aunt of U?"

const SIMPLE = new Set(['father', 'mother', 'son', 'daughter', 'brother', 'sister', 'husband', 'wife']);

function whoBody(rng: Rng): McqBody | null {
  const g = group(rng, rng.pick([6, 7]));
  if (g === null) return null;
  const N = (id: number) => g.names.get(id) as string;
  const named = [...g.names.values()];
  const cands: [number, number, string][] = [];
  for (const x of g.ids)
    for (const y of g.ids) {
      const t = x === y ? null : relationOf(g.fam, x, y);
      if (t === null || SIMPLE.has(t)) continue;
      if (g.ids.filter((z) => z !== y && relationOf(g.fam, z, y) === t).length !== 1) continue;
      cands.push([x, y, t]);
    }
  if (cands.length === 0) return null;
  const [x, y, term] = rng.pick(cands);
  const settled = settle(g.fam, g.names, g.facts, x, y, 1);
  if (settled === null) return null;
  const p: Problem = { facts: settled.facts, named };
  // nobody else can hold the relation
  for (const z of g.ids) if (z !== x && z !== y && relationSet(p, N(z), N(y)).has(term)) return null;
  const wrong: CommonError<string>[] = [];
  let key = -1;
  for (const z of rng.shuffle(g.ids)) {
    if (z === x || z === y) continue;
    const t = relationOf(g.fam, z, y);
    if (t === null) continue;
    const set = relationSet(p, N(z), N(y));
    if (!(set.size === 1 && set.has(t))) continue;
    const kind = t === sexSwap(term) ? 'sex' : t === sideSwap(term) ? 'side' : 'other';
    const mistake =
      kind === 'sex'
        ? `Picked ${N(z)}, who is of the other sex.`
        : kind === 'side'
          ? `Picked ${N(z)}, from the other side of the family.`
          : `Picked ${N(z)}, mixing up “${term}” with “${t}”.`;
    if (kind !== 'other' && key === -1) key = wrong.length;
    wrong.push(err(N(z), mistake, `${N(z)} is ${N(y)}’s ${t}, not ${N(y)}’s ${term}.`));
  }
  if (wrong.length < 3) return null;
  const k = key === -1 ? 0 : key;
  const chosen = [{ ...(wrong[k] as CommonError<string>), key: true as const }, ...rng.shuffle(wrong.filter((_, i) => i !== k)).slice(0, 4)];
  const path = treePath(g, x, y);
  const body = textMcq(rng, {
    prompt: rich(`${intro(g)}\n\n${settled.facts.map(factLine).join(' ')}\n\nWho among them is the ${term} of ${N(y)}?`),
    conventions: [LETTERS, FAMILY],
    hints: PUZZLE_HINTS,
    working: path.slice(1).map((pp, i) => ({ title: `${N(path[i] as number)} to ${N(pp)}`, text: linkLine(p, g.fam, path[i] as number, pp, N) })),
    explanation: `${N(x)} is ${N(y)}’s ${term}; no other member is.`,
    correct: N(x),
    errors: chosen,
  });
  if (body === null) return null;
  const c = termsConvention([term]);
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

function verifyWho(q: McqQuestion): boolean {
  const m = /Who among them is the ([a-z -]+) of ([A-Z])\?$/.exec(q.prompt.text);
  if (!m) return false;
  const term = m[1] as string;
  const y = m[2] as string;
  const p = puzzleProblem(q.prompt.text);
  const holders = p.named.filter((z) => z !== y && relationSet(p, z, y).has(term));
  const set = relationSet(p, answerText(q), y);
  return holders.length === 1 && holders[0] === answerText(q) && set.size === 1;
}

export const puzzleWhoTemplate: Template<McqQuestion> = {
  ...mcqMeta('puzzle-who-holds-relation', 'c7', 'complex'),
  generate: withRetries(whoBody, 40),
  verify: verifyWho,
};

// ---------------------------------------------------------------- "Which of these statements is true?"

function puzzleTrueBody(rng: Rng): McqBody | null {
  const g = group(rng, rng.pick([6, 7]));
  if (g === null) return null;
  const pairs: [number, number][] = [];
  for (const x of g.ids)
    for (const y of g.ids) {
      const t = x === y ? null : relationOf(g.fam, x, y);
      if (t !== null && !SIMPLE.has(t) && treePath(g, x, y).length >= 3) pairs.push([x, y]);
    }
  if (pairs.length === 0) return null;
  const [x, ego] = rng.pick(pairs);
  const settled = settle(g.fam, g.names, g.facts, x, ego, 1);
  if (settled === null) return null;
  const truth = relationOf(g.fam, x, ego) as string;
  const N = (id: number) => g.names.get(id) as string;
  const path = treePath(g, x, ego);
  return trueStatementMcq(
    rng,
    {
      prompt: rich(`${intro(g)}\n\n${settled.facts.map(factLine).join(' ')}\n\nWhich of these statements is true?`),
      conventions: [LETTERS, FAMILY],
      hints: PUZZLE_HINTS,
      working: path
        .slice(1)
        .map((pp, i) => ({ title: `${N(path[i] as number)} to ${N(pp)}`, text: linkLine({ facts: settled.facts, named: [...g.names.values()] }, g.fam, path[i] as number, pp, N) })),
      explanation: `${N(x)} is ${N(ego)}’s ${truth}; each other statement contradicts the family the statements describe.`,
    },
    { facts: settled.facts, named: [...g.names.values()] },
    N(x),
    N(ego),
    truth,
    relationSlips({ fam: g.fam, x, ego, answer: truth, label: N, path }),
    ['side', 'sex', 'reverse', 'generation', 'inlaw', 'dropLast'],
    g.fam.sexOf(ego),
  );
}

export const puzzleTrueTemplate: Template<McqQuestion> = {
  ...mcqMeta('puzzle-which-statement', 'c7', 'complex'),
  generate: withRetries(puzzleTrueBody, 40),
  verify: (q) => /Which of these statements is true\?$/.test(q.prompt.text) && verifyTrueStatement(q, puzzleProblem(q.prompt.text)),
};

// ---------------------------------------------------------------- c6: how many are male?

/** Members whose sex a statement gives directly: the subject of a relation word, or "P is female". */
function statedSex(facts: Fact[]): Set<string> {
  const out = new Set<string>();
  for (const f of facts) if (f.t === 'rel' || f.t === 'sex') out.add(f.a);
  return out;
}

function countBody(rng: Rng): McqBody | null {
  const g = group(rng, rng.pick([5, 6]));
  if (g === null) return null;
  const named = [...g.names.values()];
  let facts = g.facts;
  let p: Problem = { facts, named };
  const open = g.ids.filter((id) => sexSet(p, g.names.get(id) as string).size !== 1);
  if (open.length > 1) return null;
  if (open.length === 1) {
    const id = open[0] as number;
    facts = [...facts, { t: 'sex', a: g.names.get(id) as string, sex: g.fam.sexOf(id) }];
    p = { facts, named };
    if (g.ids.some((i) => sexSet(p, g.names.get(i) as string).size !== 1)) return null;
  }
  const askMale = rng.bool();
  const sex = askMale ? 'M' : 'F';
  const word = askMale ? 'male' : 'female';
  const answer = g.ids.filter((id) => g.fam.sexOf(id) === sex).length;
  const stated = statedSex(facts);
  const statedCount = g.ids.filter((id) => g.fam.sexOf(id) === sex && stated.has(g.names.get(id) as string)).length;
  const inferred = g.ids.filter((id) => g.fam.sexOf(id) === sex && !stated.has(g.names.get(id) as string)).map((id) => g.names.get(id) as string);
  if (statedCount >= answer) return null;
  const others = g.ids.length - answer;
  const errors = [
    err(String(statedCount), `Counted only those whose sex a statement names directly.`, `${listOf(inferred.sort())} ${inferred.length === 1 ? 'is' : 'are'} ${word} too: the marriages and the parents of each child fix it.`, true),
    err(String(others), `Counted the ${askMale ? 'female' : 'male'} members instead.`, `${others} of the ${g.ids.length} members are ${askMale ? 'female' : 'male'}; the question asks for the ${word} members.`),
    err(String(g.ids.length), 'Counted every member.', `Only the ${word} members are asked for, not all ${g.ids.length}.`),
  ];
  if (new Set([answer, statedCount, others, g.ids.length]).size < 4) return null;
  const sexes = g.ids.map((id) => `${g.names.get(id) as string} ${g.fam.sexOf(id) === 'M' ? 'male' : 'female'}`).sort();
  return textMcq(rng, {
    prompt: rich(`${intro(g)}\n\n${facts.map(factLine).join(' ')}\n\nHow many of the ${WORDS[g.ids.length]?.toLowerCase() ?? ''} members are ${word}?`),
    conventions: [LETTERS, FAMILY],
    hints: ['A relation word fixes the sex of its subject: father, son, brother and husband are male.', 'A husband’s wife is female, and a child’s other parent has the other sex.'],
    working: [
      { title: 'Sex of each member', text: `${sexes.join(', ')}.` },
      { title: 'Count', text: `${answer} ${answer === 1 ? 'member is' : 'members are'} ${word}.` },
    ],
    explanation: `Working out every member’s sex, including ${listOf(inferred.sort())} whose sex follows from the other statements, gives ${answer} ${word} members.`,
    correct: String(answer),
    errors,
  });
}

function verifyCount(q: McqQuestion): boolean {
  const m = /How many of the [a-z]+ members are (male|female)\?$/.exec(q.prompt.text);
  if (!m) return false;
  const want = m[1] === 'male' ? 'M' : 'F';
  const p = puzzleProblem(q.prompt.text);
  const counts = new Set(
    fittingFamilies(p).map(({ w, idx }) => p.named.filter((n) => w.sexOf(idx.get(n) as number) === want).length),
  );
  return counts.size === 1 && answerText(q) === String([...counts][0]);
}

export const countSexTemplate: Template<McqQuestion> = {
  ...mcqMeta('count-male-or-female', 'c6', 'medium'),
  generate: withRetries(countBody, 40),
  verify: verifyCount,
};

// ---------------------------------------------------------------- c6: whose sex is not given?

function whoseSexBody(rng: Rng): McqBody | null {
  const g = group(rng, rng.pick([4, 5]));
  if (g === null) return null;
  const named = [...g.names.values()];
  const p: Problem = { facts: g.facts, named };
  const N = (id: number) => g.names.get(id) as string;
  const open = g.ids.filter((id) => sexSet(p, N(id)).size !== 1);
  if (open.length !== 1) return null;
  const answer = open[0] as number;
  const stated = new Map<string, Fact>();
  for (const f of g.facts) if (f.t === 'rel' && !stated.has(f.a)) stated.set(f.a, f);
  const wrong: (CommonError<string> & { inferred: boolean })[] = [];
  for (const id of rng.shuffle(g.ids)) {
    if (id === answer) continue;
    const name = N(id);
    const s = g.fam.sexOf(id) === 'M' ? 'male' : 'female';
    const direct = stated.get(name);
    const viaSpouse = g.facts.find((f) => f.t === 'rel' && f.b === name && (f.rel === 'husband' || f.rel === 'wife'));
    if (direct !== undefined)
      wrong.push({ ...err(name, `Missed that a statement names ${name}’s sex.`, `“${factLine(direct)}” makes ${name} ${s}.`), inferred: false });
    else if (viaSpouse !== undefined)
      wrong.push({ ...err(name, `Missed that a marriage fixes ${name}’s sex.`, `“${factLine(viaSpouse)}” makes ${name} ${s}.`), inferred: true });
    else {
      const parentOf = g.facts.find((f) => f.t === 'rel' && f.b === name && (f.rel === 'son' || f.rel === 'daughter'));
      wrong.push({
        ...err(
          name,
          `Missed that ${name}’s sex follows from the other statements.`,
          parentOf !== undefined && parentOf.t === 'rel'
            ? `${name} is a parent of ${parentOf.a}, whose other parent is fixed by the statements, so ${name} must be ${s}.`
            : `Taken together, the statements leave only one possibility: ${name} is ${s}.`,
        ),
        inferred: true,
      });
    }
  }
  if (wrong.length < 3) return null;
  const k = Math.max(0, wrong.findIndex((w) => w.inferred));
  const pick = [wrong[k], ...rng.shuffle(wrong.filter((_, i) => i !== k)).slice(0, 2)] as typeof wrong;
  const errors = pick.map((w, i) => err(w.value, w.mistake, w.why, i === 0 ? true : undefined));
  return textMcq(rng, {
    prompt: rich(`${g.facts.map(factLine).join(' ')}\n\nWhose sex cannot be found from these statements?`),
    conventions: [LETTERS, FAMILY],
    hints: ['A relation word fixes the sex of its subject only.', 'A husband or wife fixes the other partner’s sex too, and so does being the other parent of a child.'],
    working: [
      { title: 'Sexes fixed', text: g.ids.filter((id) => id !== answer).map((id) => `${N(id)} ${g.fam.sexOf(id) === 'M' ? 'male' : 'female'}`).sort().join(', ') + '.' },
      { title: 'Left open', text: `Nothing fixes whether ${N(answer)} is male or female.` },
    ],
    explanation: `${N(answer)} appears only after “of” in statements that do not depend on ${N(answer)}’s sex, so it cannot be found.`,
    correct: N(answer),
    errors,
  });
}

function verifyWhoseSex(q: McqQuestion): boolean {
  if (!/Whose sex cannot be found from these statements\?$/.test(q.prompt.text)) return false;
  const facts = statementFacts(q.prompt.text);
  const named = [...new Set(facts.flatMap((f) => (f.t === 'rel' ? [f.a, f.b] : [])))];
  const p: Problem = { facts, named };
  return q.options.every((o) => (sexSet(p, o.text).size === 2) === (o.id === q.answer));
}

export const whoseSexTemplate: Template<McqQuestion> = {
  ...mcqMeta('whose-sex-is-open', 'c6', 'easy'),
  generate: withRetries(whoseSexBody, 40),
  verify: verifyWhoseSex,
};

// ---------------------------------------------------------------- c6: a relation the statements leave open

/**
 * The same kind of statements, but the relation is fixed: a sex stays open and the word does not
 * depend on it, so “Cannot be determined” is the wrong option here.
 */
function settledBody(rng: Rng): McqBody | null {
  const { fam } = buildClan(rng);
  const links = rng.pick([2, 3]);
  const path = walk(fam, rng, links);
  if (path === null) return null;
  const x = path[0] as number;
  const ego = path[links] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null || truth === 'husband' || truth === 'wife') return null;
  const names = letterNames(rng, path);
  const N = (id: number) => names.get(id) as string;
  const facts: Fact[] = [];
  for (let i = 0; i < links; i++) {
    const a = path[i] as number;
    const b = path[i + 1] as number;
    const [s, o] = rng.bool(0.5) ? [a, b] : [b, a];
    facts.push({ t: 'rel', a: N(s), rel: basicRel(fam, s, o) as Basic, b: N(o) });
  }
  const p: Problem = { facts, named: [...names.values()] };
  const X = N(x);
  const E = N(ego);
  const set = relationSet(p, X, E);
  if (set.size !== 1 || !set.has(truth)) return null;
  const openSex = p.named.find((n) => sexSet(p, n).size === 2);
  if (openSex === undefined) return null;
  const base = slipErrors(relationSlips({ fam, x, ego, answer: truth, label: N, path }), ['reverse', 'sex', 'side', 'generation', 'inlaw', 'dropLast', 'dropFirst']);
  if (base === null) return null;
  const errors: CommonError<string>[] = [
    err(UNDETERMINED, `Thought the open sex of ${openSex} leaves the relation open.`, `${openSex}’s sex is not given, but the word for ${X} does not depend on it.`, true),
    ...base.map((e) => err(e.value, e.mistake, e.why)),
  ];
  const body = textMcq(rng, {
    prompt: rich(`${facts.map(factLine).join(' ')}\n\nHow is ${X} related to ${E}?`),
    conventions: [LETTERS, FAMILY, CBD],
    hints: ['Check whether the statements fix the sex of everyone the answer depends on.', 'If two different relations both fit, the relation cannot be determined.'],
    working: [
      { title: 'The relation', text: `Joining the statements, ${X} is ${E}’s ${truth}.` },
      { title: 'The open sex', text: `${openSex}’s sex is not given, but changing it does not change the word for ${X}.` },
    ],
    explanation: `${X} is ${E}’s ${truth}. ${openSex}’s sex stays open, but the answer does not depend on it, so the relation can be determined.`,
    correct: cap(truth),
    errors,
  });
  if (body === null) return null;
  const c = termsConvention(body.options.map((o) => o.text));
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

function openBody(rng: Rng): McqBody | null {
  const { fam } = buildClan(rng);
  const links = rng.pick([2, 3]);
  const path = walk(fam, rng, links);
  if (path === null) return null;
  const x = path[0] as number;
  const ego = path[links] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null) return null;
  const names = letterNames(rng, path);
  const N = (id: number) => names.get(id) as string;
  const facts: Fact[] = [];
  for (let i = 0; i < links; i++) {
    const a = path[i] as number;
    const b = path[i + 1] as number;
    const [s, o] = rng.bool(0.5) ? [a, b] : [b, a];
    facts.push({ t: 'rel', a: N(s), rel: basicRel(fam, s, o) as Basic, b: N(o) });
  }
  const p: Problem = { facts, named: [...names.values()] };
  const X = N(x);
  const E = N(ego);
  const set = [...relationSet(p, X, E)];
  if (set.length !== 2 || set.includes('none') || set.includes('self') || !set.includes(truth)) return null;
  const [t1, t2] = set as [string, string];
  if (t2 !== sexSwap(t1) && t2 !== sideSwap(t1)) return null;
  // for each possible relation, the assumed sex that leads to it
  const assume = (t: string) => {
    for (const name of p.named) {
      if (sexSet(p, name).size !== 2) continue;
      for (const sx of ['M', 'F'] as const) {
        const s2 = relationSet({ ...p, facts: [...facts, { t: 'sex', a: name, sex: sx }] }, X, E);
        if (s2.size === 1 && s2.has(t)) return { name, sx };
      }
    }
    return null;
  };
  const a1 = assume(t1);
  const a2 = assume(t2);
  if (a1 === null || a2 === null) return null;
  const slipFor = (t: string, other: string, a: { name: string; sx: 'M' | 'F' }, key: boolean) =>
    err(
      cap(t),
      `Assumed ${a.name} is ${a.sx === 'M' ? 'male' : 'female'}.`,
      `Nothing in the statements gives ${a.name}’s sex, so the relation could equally be “${other}”.`,
      key ? true : undefined,
    );
  const errors: CommonError<string>[] = [slipFor(t1, t2, a1, true), slipFor(t2, t1, a2, false)];
  // a third slip: stopping one link short, when that relation is itself fixed
  const y = path[links - 1] as number;
  const short = relationOf(fam, x, y);
  const shortSet = relationSet(p, X, N(y));
  if (short !== null && links > 1 && shortSet.size === 1 && shortSet.has(short) && !set.includes(short))
    errors.push(err(cap(short), `Stopped one link short, at ${N(y)}.`, `${X} is ${N(y)}’s ${short}, but the question asks about ${E}.`));
  const gen = generationSlip(t1, fam.sexOf(x));
  if (gen !== null && !set.includes(gen.value)) errors.push(err(cap(gen.value), gen.mistake, gen.why));
  if (errors.length < 3) return null;
  const body = textMcq(rng, {
    prompt: rich(`${facts.map(factLine).join(' ')}\n\nHow is ${X} related to ${E}?`),
    conventions: [LETTERS, FAMILY, CBD],
    hints: ['Check whether the statements fix the sex of everyone the answer depends on.', 'If two different relations both fit, the relation cannot be determined.'],
    working: [
      { title: 'If one way', text: `If ${a1.name} is ${a1.sx === 'M' ? 'male' : 'female'}, ${X} is ${E}’s ${t1}.` },
      { title: 'If the other', text: `If ${a2.name} is ${a2.sx === 'M' ? 'male' : 'female'}, ${X} is ${E}’s ${t2}.` },
      { title: 'Conclusion', text: `Both fit the statements, so the relation cannot be determined.` },
    ],
    explanation: `The statements do not give ${a1.name}’s sex, and the answer depends on it: ${X} could be ${E}’s ${t1} or ${E}’s ${t2}.`,
    correct: UNDETERMINED,
    errors,
  });
  if (body === null) return null;
  const c = termsConvention(body.options.map((o) => o.text));
  return c === null ? body : { ...body, conventions: [...body.conventions, INDIAN, c] };
}

function verifyOpen(q: McqQuestion): boolean {
  const m = /How is ([A-Z]) related to ([A-Z])\?$/.exec(q.prompt.text);
  if (!m) return false;
  const facts = statementFacts(q.prompt.text);
  const named = [...new Set(facts.flatMap((f) => (f.t === 'rel' ? [f.a, f.b] : [])))];
  const set = relationSet({ facts, named }, m[1] as string, m[2] as string);
  if (answerText(q) !== UNDETERMINED) {
    const open = named.some((n) => sexSet({ facts, named }, n).size === 2);
    return open && set.size === 1 && set.has(answerText(q).toLowerCase()) && q.options.some((o) => o.text === UNDETERMINED);
  }
  return set.size >= 2 && q.options.filter((o) => o.id !== q.answer).every((o) => o.text !== UNDETERMINED);
}

export const cannotBeDeterminedTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-left-open', 'c6', 'complex'),
  generate: withRetries((rng) => (rng.bool(0.4) ? settledBody(rng) : openBody(rng)), 60),
  verify: verifyOpen,
};
