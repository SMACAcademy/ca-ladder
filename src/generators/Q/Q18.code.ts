/**
 * Q18 coded relations (c4): a table of codes ("X + Y" means "X is the father of Y") and an
 * expression such as "P + Q − R". The expression is a walk through the hidden family in which each
 * link is one of the coded relations, read with the left-hand person as the subject. Each verify
 * decodes the printed table and expression on its own.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { basicRel, buildClan, relationOf, walk, type Family } from './Q18.family';
import {
  FAMILY,
  INDIAN,
  LETTERS,
  answerText,
  answersRelation,
  err,
  letterNames,
  mcqMeta,
  relationMcq,
  relationSlips,
  sexSwap,
  sideSwap,
  termsConvention,
  textMcq,
  trueStatementMcq,
  verifyTrueStatement,
  withRetries,
  type McqBody,
  type SlipKind,
} from './Q18.shared';
import { BASIC, expressionFacts, expressionNames, legendOf, relationSet, type Basic, type Fact, type Problem } from './Q18.solve';

const CLASSIC = ['+', '−', '×', '÷'] as const;
const MORE = ['+', '−', '×', '÷', '@', '#', '$', '%'] as const;

interface Coded {
  fam: Family;
  path: number[];
  names: Map<number, string>;
  legend: Map<string, Basic>;
  rows: string[][];
  expr: string;
  facts: Fact[];
  X: string;
  E: string;
  truth: string;
}

/** A legend of nRel codes and an expression of `ops` links that it decodes to one relation. */
function coded(rng: Rng, ops: number, nRel: number, want: (t: string) => boolean): Coded | null {
  const rels = rng.shuffle(BASIC).slice(0, nRel);
  if (!rels.some((r) => ['father', 'mother', 'son', 'daughter'].includes(r))) return null;
  const syms = rng.shuffle(nRel <= 4 ? CLASSIC : MORE).slice(0, nRel);
  const symOf = new Map<Basic, string>(rels.map((r, i) => [r, syms[i] as string]));
  const { fam } = buildClan(rng);
  const path = walk(fam, rng, ops, undefined, (a, b) => {
    const r = basicRel(fam, a, b);
    return r !== null && symOf.has(r);
  });
  if (path === null) return null;
  const x = path[0] as number;
  const ego = path[ops] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null || !want(truth)) return null;
  const names = letterNames(rng, path);
  const N = (id: number) => names.get(id) as string;
  const tokens: string[] = [N(x)];
  const facts: Fact[] = [];
  for (let i = 0; i < ops; i++) {
    const a = path[i] as number;
    const b = path[i + 1] as number;
    const r = basicRel(fam, a, b) as Basic;
    tokens.push(symOf.get(r) as string, N(b));
    facts.push({ t: 'rel', a: N(a), rel: r, b: N(b) });
  }
  const X = N(x);
  const E = N(ego);
  const set = relationSet({ facts, named: [...names.values()] }, X, E);
  if (set.size !== 1) return null;
  if ([...set][0] !== truth) throw new Error(`Q18 code: expression gives ${[...set][0] ?? ''}, model gives ${truth}`);
  const legend = new Map<string, Basic>(rels.map((r) => [symOf.get(r) as string, r]));
  const rows = rng.shuffle(rels).map((r) => [`X ${symOf.get(r) as string} Y`, `X is the ${r} of Y`]);
  return { fam, path, names, legend, rows, expr: tokens.join(' '), facts, X, E, truth };
}

const legendTable = (c: Coded) => table(['Code', 'Meaning'], c.rows);

const decodeLines = (c: Coded) =>
  c.facts.map((f, i) => {
    const tokens = c.expr.split(' ');
    const a = tokens[2 * i] as string;
    const sym = tokens[2 * i + 1] as string;
    const b = tokens[2 * i + 2] as string;
    return { title: `${a} ${sym} ${b}`, text: f.t === 'rel' ? `${f.a} is the ${f.rel} of ${f.b}.` : '' };
  });

const CODE_HINTS = ['Decode one symbol at a time: the letter on the left is the subject.', 'Then join the links, fixing each person’s sex from the word.'];

function problemOf(q: McqQuestion, expr: string): Problem | null {
  const legend = legendOf(q.prompt.tables?.[0]?.rows ?? []);
  const facts = expressionFacts(expr, legend);
  if (facts === null) return null;
  return { facts, named: expressionNames(expr) };
}

// ---------------------------------------------------------------- "If P + Q − R, how is P related to R?"

function decodeBody(rng: Rng, ops: number, nRel: number, want: (t: string) => boolean, keyOrder: SlipKind[]): McqBody | null {
  const c = coded(rng, ops, nRel, want);
  if (c === null) return null;
  const x = c.path[0] as number;
  const ego = c.path[ops] as number;
  return relationMcq(
    rng,
    {
      prompt: rich(`The table gives the meaning of each code.\n\nIf ${c.expr}, how is ${c.X} related to ${c.E}?`, [legendTable(c)]),
      conventions: [LETTERS, FAMILY],
      hints: CODE_HINTS,
      working: [...decodeLines(c), { title: 'Together', text: `${c.X} is ${c.E}’s ${c.truth}.` }],
      explanation: `Decoded, the expression says ${c.facts.map((f) => (f.t === 'rel' ? `${f.a} is the ${f.rel} of ${f.b}` : '')).join(', ')}; so ${c.X} is ${c.E}’s ${c.truth}.`,
    },
    c.truth,
    relationSlips({ fam: c.fam, x, ego, answer: c.truth, label: (id) => c.names.get(id) as string, path: c.path }),
    keyOrder,
  );
}

function verifyDecode(q: McqQuestion): boolean {
  const m = /If ([A-Z](?: \S+ [A-Z])+), how is ([A-Z]) related to ([A-Z])\?$/.exec(q.prompt.text);
  if (!m) return false;
  const p = problemOf(q, m[1] as string);
  return p !== null && answersRelation(q, p, m[2] as string, m[3] as string);
}

const KEYS: SlipKind[] = ['reverse', 'side', 'sex', 'inlaw', 'generation', 'dropLast'];
const notSibling = (t: string) => !['brother', 'sister'].includes(t);
const compound = (t: string) => !['brother', 'sister', 'father', 'mother', 'son', 'daughter', 'husband', 'wife'].includes(t);

export const codeTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-two-links', 'c4', 'easy'),
  generate: withRetries((rng) => decodeBody(rng, 2, 4, notSibling, KEYS), 40),
  verify: verifyDecode,
};

export const codeThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-three-links', 'c4', 'medium'),
  generate: withRetries((rng) => decodeBody(rng, 3, 4, compound, KEYS), 40),
  verify: verifyDecode,
};

export const codeFourTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-four-links', 'c4', 'complex'),
  generate: withRetries((rng) => decodeBody(rng, 4, rng.pick([5, 6]), compound, KEYS), 40),
  verify: verifyDecode,
};

// ---------------------------------------------------------------- "Which expression means that P is the X of S?"

function encodeBody(rng: Rng, ops: number, nRel: number): McqBody | null {
  const c = coded(rng, ops, nRel, ops === 2 ? notSibling : compound);
  if (c === null) return null;
  const tokens = c.expr.split(' ');
  const named = [...c.names.values()];
  const wrong: (CommonError<string> & { t2: string | null })[] = [];
  for (let i = 1; i < tokens.length; i += 2) {
    for (const [sym, rel] of c.legend) {
      if (sym === tokens[i]) continue;
      const mutated = [...tokens];
      mutated[i] = sym;
      const expr = mutated.join(' ');
      const facts = expressionFacts(expr, c.legend);
      if (facts === null) continue;
      const set = relationSet({ facts, named }, c.X, c.E);
      if (set.size === 1 && set.has(c.truth)) continue;
      const a = tokens[i - 1] as string;
      const b = tokens[i + 1] as string;
      const t2 = set.size === 1 ? ([...set][0] as string) : null;
      const says = `“${a} ${sym} ${b}” says ${a} is the ${rel} of ${b}`;
      const why =
        t2 !== null && t2 !== 'none' && t2 !== 'self'
          ? `${says}, so this expression makes ${c.X} the ${t2} of ${c.E}.`
          : set.size === 0
            ? `${says}, which cannot hold together with the other links.`
            : `${says}, which does not make ${c.X} the ${c.truth} of ${c.E}.`;
      wrong.push({ value: expr, mistake: `Used “${sym}” (${rel}) for the link from ${a} to ${b}.`, why, t2 });
    }
  }
  const keyed = wrong.find((w) => w.t2 !== null && (w.t2 === sexSwap(c.truth) || w.t2 === sideSwap(c.truth))) ?? wrong.find((w) => w.t2 !== null && w.t2 !== 'none');
  if (keyed === undefined) return null;
  const pool = [keyed, ...rng.shuffle(wrong.filter((w) => w !== keyed))].slice(0, 5);
  if (pool.length < 3) return null;
  const body = textMcq(rng, {
    prompt: rich(`The table gives the meaning of each code.\n\nWhich expression means that ${c.X} is the ${c.truth} of ${c.E}?`, [legendTable(c)]),
    conventions: [LETTERS, FAMILY],
    hints: ['Decode each option link by link.', `Keep the option that makes ${c.X} the ${c.truth} of ${c.E} and nothing else.`],
    working: [...decodeLines(c), { title: 'Together', text: `${c.expr} makes ${c.X} the ${c.truth} of ${c.E}.` }],
    explanation: `Only ${c.expr} decodes to ${c.X} being the ${c.truth} of ${c.E}.`,
    correct: c.expr,
    errors: pool.map((w) => err(w.value, w.mistake, w.why, w === keyed ? true : undefined)),
  });
  if (body === null) return null;
  const def = termsConvention([c.truth]);
  return def === null ? body : { ...body, conventions: [...body.conventions, INDIAN, def] };
}

function verifyEncode(q: McqQuestion): boolean {
  const m = /Which expression means that ([A-Z]) is the ([a-z -]+) of ([A-Z])\?$/.exec(q.prompt.text);
  if (!m) return false;
  const X = m[1] as string;
  const term = m[2] as string;
  const E = m[3] as string;
  for (const o of q.options) {
    const p = problemOf(q, o.text);
    const fits = p !== null && (() => {
      const set = relationSet(p, X, E);
      return set.size === 1 && set.has(term);
    })();
    if ((o.id === q.answer) !== fits) return false;
  }
  return answerText(q) !== '';
}

export const encodeTwoTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-which-expression-two', 'c4', 'easy'),
  generate: withRetries((rng) => encodeBody(rng, 2, 4), 40),
  verify: verifyEncode,
};

export const encodeThreeTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-which-expression-three', 'c4', 'medium'),
  generate: withRetries((rng) => encodeBody(rng, 3, 4), 40),
  verify: verifyEncode,
};

// ---------------------------------------------------------------- "If P + Q − R × S, which statement is true?"

function trueBody(rng: Rng): McqBody | null {
  const ops = rng.pick([3, 4]);
  const c = coded(rng, ops, rng.pick([4, 5]), compound);
  if (c === null) return null;
  const x = c.path[0] as number;
  const ego = c.path[ops] as number;
  const slips = relationSlips({ fam: c.fam, x, ego, answer: c.truth, label: (id) => c.names.get(id) as string, path: c.path });
  return trueStatementMcq(
    rng,
    {
      prompt: rich(`The table gives the meaning of each code.\n\nIf ${c.expr}, which of these statements is true?`, [legendTable(c)]),
      conventions: [LETTERS, FAMILY],
      hints: CODE_HINTS,
      working: [...decodeLines(c), { title: 'Together', text: `${c.X} is ${c.E}’s ${c.truth}.` }],
      explanation: `Decoded link by link, the expression makes ${c.X} the ${c.truth} of ${c.E}; each other statement contradicts it.`,
    },
    { facts: c.facts, named: [...c.names.values()] },
    c.X,
    c.E,
    c.truth,
    slips,
    ['side', 'sex', 'reverse', 'generation', 'inlaw', 'dropLast'],
    c.fam.sexOf(ego),
  );
}

function verifyTrue(q: McqQuestion): boolean {
  const m = /If ([A-Z](?: \S+ [A-Z])+), which of these statements is true\?$/.exec(q.prompt.text);
  if (!m) return false;
  const p = problemOf(q, m[1] as string);
  return p !== null && verifyTrueStatement(q, p);
}

export const codeTrueTemplate: Template<McqQuestion> = {
  ...mcqMeta('code-which-statement', 'c4', 'complex'),
  generate: withRetries(trueBody, 40),
  verify: verifyTrue,
};
