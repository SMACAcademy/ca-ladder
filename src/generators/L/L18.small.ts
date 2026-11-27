/**
 * L18 small limited liability partnership (c5). The classification templates print the figures in a
 * table and verify by reading the table back and testing it again in `smallOf`, which works only from
 * the printed cells. Figures are percentages of the limits in force, so the pools stay on the right
 * side of a limit whatever the limits are.
 */
import type { CommonError, LongQuestion, McqQuestion, SetQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import {
  ACT,
  CONTRIBUTION_CEILING_CRORE,
  CONTRIBUTION_LAKH,
  FIRMS,
  LONG_MARKS,
  SMALL_LIMITS,
  TF_ASK,
  TOPIC,
  TURNOVER_CEILING_CRORE,
  TURNOVER_LAKH,
  bankTf,
  err,
  lakh,
  longParts,
  mcqBody,
  mcqOk,
  meta,
  pickTwo,
  sumOf,
  type Body,
  type TfEntry,
} from './L18.shared';

// ---------------------------------------------------------------- the test

export const SMALL = 'It is a small LLP';
export const NOT_CONTRIBUTION = 'It is not a small LLP: its contribution is above the limit';
export const NOT_TURNOVER = 'It is not a small LLP: its turnover is above the limit';
export const NOT_BOTH = 'It is not a small LLP: both its contribution and its turnover are above the limit';

export const SMALL_HEAD = ['LLP', 'Contribution', 'Turnover, preceding financial year'];

const readLakh = (s: string | undefined) => Number.parseFloat((s ?? '').replace(/[^\d.]/g, ''));

/** The classification worked out from a printed row alone (the independent route used by verify). */
export function smallOf(row: string[]): string {
  const c = readLakh(row[1]);
  const t = readLakh(row[2]);
  const cOver = c > CONTRIBUTION_LAKH;
  const tOver = t > TURNOVER_LAKH;
  if (cOver && tOver) return NOT_BOTH;
  if (cOver) return NOT_CONTRIBUTION;
  return tOver ? NOT_TURNOVER : SMALL;
}

const ofLimit = (limit: number, pcts: number[]) => pcts.map((p) => (p * limit) / 100);
/** Contribution within the limit, and turnover within it but above the contribution limit. */
const C_IN = ofLimit(CONTRIBUTION_LAKH, [20, 40, 60, 80, 100]);
const T_IN = ofLimit(TURNOVER_LAKH, [70, 90, 100]);
const C_OVER = ofLimit(CONTRIBUTION_LAKH, [120, 160, 200, 320]);
const T_OVER = ofLimit(TURNOVER_LAKH, [110, 150, 200, 250]);

export type SmallCase = 'small' | 'contribution' | 'turnover' | 'both';
export const SMALL_CASES: SmallCase[] = ['small', 'contribution', 'turnover', 'both'];

export interface Figures {
  c: number;
  t: number;
}

export function makeFigures(rng: Rng, kind: SmallCase): Figures {
  return { c: rng.pick(kind === 'contribution' || kind === 'both' ? C_OVER : C_IN), t: rng.pick(kind === 'turnover' || kind === 'both' ? T_OVER : T_IN) };
}

const LABEL: Record<SmallCase, string> = { small: SMALL, contribution: NOT_CONTRIBUTION, turnover: NOT_TURNOVER, both: NOT_BOTH };

/** The named slips for a set of figures. */
function smallErrors(f: Figures, kind: SmallCase): CommonError<string>[] {
  const ceiling = `Measured the figures against ₹ ${CONTRIBUTION_CEILING_CRORE} crore and ₹ ${TURNOVER_CEILING_CRORE} crore.`;
  const ceilingWhy = `Those are only the most that rules may raise the limits to; the limits in force are ${lakh(CONTRIBUTION_LAKH)} and ${lakh(TURNOVER_LAKH)}.`;
  const cWhy = `Contribution of ${lakh(f.c)} is ${f.c > CONTRIBUTION_LAKH ? 'above' : 'within'} the limit of ${lakh(CONTRIBUTION_LAKH)}.`;
  const tWhy = `Turnover of ${lakh(f.t)} is ${f.t > TURNOVER_LAKH ? 'above' : 'within'} the limit of ${lakh(TURNOVER_LAKH)}.`;
  const out: CommonError<string>[] = [];
  if (kind === 'small') {
    out.push(
      f.t === TURNOVER_LAKH
        ? err(NOT_TURNOVER, 'Treated a figure equal to the limit as above it.', `The turnover must not exceed the limit; ${lakh(f.t)} does not exceed it.`, true)
        : err(NOT_TURNOVER, 'Compared the turnover with the contribution limit.', `Turnover has its own limit of ${lakh(TURNOVER_LAKH)}; ${lakh(f.t)} is within it.`, true),
      err(NOT_CONTRIBUTION, f.c === CONTRIBUTION_LAKH ? 'Treated a figure equal to the limit as above it.' : 'Misjudged the contribution.', cWhy),
      err(NOT_BOTH, 'Misjudged both figures.', `${cWhy} ${tWhy}`),
    );
    return out;
  }
  out.push(err(SMALL, ceiling, ceilingWhy, true));
  if (kind === 'contribution') out.push(err(NOT_TURNOVER, 'Blamed the wrong figure.', `${tWhy} ${cWhy}`), err(NOT_BOTH, 'Blamed both figures.', tWhy));
  if (kind === 'turnover') out.push(err(NOT_CONTRIBUTION, 'Blamed the wrong figure.', `${cWhy} ${tWhy}`), err(NOT_BOTH, 'Blamed both figures.', cWhy));
  if (kind === 'both') out.push(err(NOT_CONTRIBUTION, 'Tested only the contribution.', tWhy), err(NOT_TURNOVER, 'Tested only the turnover.', cWhy));
  return out;
}

const within = (x: number, lim: number) => (x <= lim ? 'within' : 'above');

function smallWorking(name: string, f: Figures): string {
  return `${name}: contribution ${lakh(f.c)} is ${within(f.c, CONTRIBUTION_LAKH)} ${lakh(CONTRIBUTION_LAKH)}; turnover ${lakh(f.t)} is ${within(f.t, TURNOVER_LAKH)} ${lakh(TURNOVER_LAKH)}.`;
}

const SMALL_HINTS = ['Test contribution and turnover each against its own limit; both must be met.', 'A figure equal to a limit is within it.'];

export const mcqSmallLlpTemplate: Template<McqQuestion> = {
  ...meta('L18.mcq-small-llp', 'c5', 'mcq', 'medium', 1),
  generate(rng): Body<McqQuestion> | null {
    const [name] = pickTwo(rng, FIRMS);
    const kind = rng.pick(SMALL_CASES);
    const f = makeFigures(rng, kind);
    return mcqBody(rng, {
      prompt: rich(`The figures of ${name} LLP are given below. Is it a small limited liability partnership?`, [table(SMALL_HEAD, [[`${name} LLP`, lakh(f.c), lakh(f.t)]])]),
      conventions: [ACT, SMALL_LIMITS],
      hints: SMALL_HINTS,
      working: [{ title: 'Test both limits', text: smallWorking(`${name} LLP`, f) }],
      explanation: `${LABEL[kind]}. ${smallWorking(`${name} LLP`, f)}`,
      correct: LABEL[kind],
      errors: smallErrors(f, kind),
    });
  },
  verify(q) {
    const row = q.prompt.tables?.[0]?.rows[0];
    return row !== undefined && q.conventions.includes(SMALL_LIMITS) && mcqOk(q, smallOf(row));
  },
};

const SMALL_STATEMENTS: TfEntry[] = [
  {
    id: 'both',
    text: 'To be a small LLP, {llp} LLP must be within the contribution limit and also within the turnover limit.',
    answer: true,
    reason: 'Section 2(1)(ta) joins the contribution test and the turnover test, so both must be met.',
    mistake: 'Thought one test is enough.',
    why: 'The two tests stand together.',
  },
  {
    id: 'statement',
    text: 'The turnover of an LLP is tested, for this purpose, as per its Statement of Account and Solvency for the immediately preceding financial year.',
    answer: true,
    reason: 'Section 2(1)(ta) takes the turnover as per the Statement of Account and Solvency for the immediately preceding financial year.',
    mistake: 'Took the current year’s turnover.',
    why: 'The test looks back to the last completed year.',
  },
  {
    id: 'raise',
    text: `The Central Government may raise the limits by rules, but only up to ₹ ${CONTRIBUTION_CEILING_CRORE} crore of contribution and ₹ ${TURNOVER_CEILING_CRORE} crore of turnover.`,
    answer: true,
    reason: `Section 2(1)(ta) allows such higher amount as may be prescribed, not exceeding ₹ ${CONTRIBUTION_CEILING_CRORE} crore of contribution and ₹ ${TURNOVER_CEILING_CRORE} crore of turnover.`,
    mistake: 'Thought the limits can never change.',
    why: 'The Act leaves room for rules within those ceilings.',
  },
  {
    id: 'penalty',
    text: 'For non-compliance with the Act, a small LLP is liable to one-half of the penalty specified, subject to the maximum the Act sets for this relief.',
    answer: true,
    reason: 'Section 76A(3) gives a small LLP and its partners one-half of the penalty specified, subject to a maximum.',
    mistake: 'Thought small LLPs have no relief from penalties.',
    why: 'Lighter penalties are the main benefit of the status.',
  },
  {
    id: 'ceiling-is-limit',
    text: `An LLP with contribution of ${lakh(4 * CONTRIBUTION_LAKH)} and turnover of ${lakh(4 * TURNOVER_LAKH)} is a small LLP, because the limits in force are ₹ ${CONTRIBUTION_CEILING_CRORE} crore and ₹ ${TURNOVER_CEILING_CRORE} crore.`,
    answer: false,
    reason: `₹ ${CONTRIBUTION_CEILING_CRORE} crore and ₹ ${TURNOVER_CEILING_CRORE} crore are only the most that rules may raise the limits to; the limits in force are ${lakh(CONTRIBUTION_LAKH)} and ${lakh(TURNOVER_LAKH)}.`,
    mistake: 'Took the ceilings for the limits.',
    why: 'Until rules raise them, the lower figures in the definition apply.',
  },
  {
    id: 'one-test',
    text: `An LLP with contribution of ${lakh(CONTRIBUTION_LAKH / 2)} and turnover of ${lakh(2 * TURNOVER_LAKH)} is a small LLP, because it is within one of the two limits.`,
    answer: false,
    reason: 'Section 2(1)(ta) joins the two tests, so turnover above its limit takes the LLP out of the definition.',
    mistake: 'Thought one test is enough.',
    why: 'Both tests must be met.',
  },
  {
    id: 'no-designated',
    text: '{llp} LLP, being a small LLP, need not have any designated partners.',
    answer: false,
    reason: 'Section 7(1) applies to every LLP, and small LLP status removes none of its requirements.',
    mistake: 'Took the status to remove the basic structure.',
    why: 'The status eases penalties; it does not change who must run the LLP.',
  },
  {
    id: 'current-year',
    text: 'Whether {llp} LLP is a small LLP depends on the turnover it expects for the coming financial year.',
    answer: false,
    reason: 'Section 2(1)(ta) looks to the Statement of Account and Solvency for the immediately preceding financial year.',
    mistake: 'Looked forward instead of back.',
    why: 'The test uses filed figures of the last completed year.',
  },
];

const SMALL_VERDICTS: Record<string, boolean> = {
  both: true,
  statement: true,
  raise: true,
  penalty: true,
  'ceiling-is-limit': false,
  'one-test': false,
  'no-designated': false,
  'current-year': false,
};

export const tfSmallTemplate: Template<TfQuestion> = bankTf({
  id: 'L18.tf-small',
  conceptId: 'c5',
  difficulty: 'medium',
  entries: SMALL_STATEMENTS,
  key: SMALL_VERDICTS,
  conventions: [SMALL_LIMITS],
  hints: ['Two tests, both to be met, on the figures of the preceding financial year.', 'Keep apart the limits in force and the ceilings for rules.'],
});

// ---------------------------------------------------------------- case set: three LLPs

const SET_ID = 'L18.set-small-case';
const SET_VERSION = 1;

export const setSmallCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c5', 'set', 'complex', 7, SET_VERSION),
  generate(rng, ctx): Body<SetQuestion> | null {
    const names = rng.shuffle(FIRMS).slice(0, 3);
    const kinds = rng.shuffle<SmallCase>(['small', ...rng.shuffle(SMALL_CASES.filter((k) => k !== 'small')).slice(0, 2)]);
    if (names.length < 3) return null;
    const figures = kinds.map((k) => makeFigures(rng, k));
    const rows = names.map((n, i) => [`${n} LLP`, lakh(figures[i]?.c ?? 0), lakh(figures[i]?.t ?? 0)]);
    const id = (n: number) => `gen:${SET_ID}:${SET_VERSION}:${ctx.seed}#${n}`;
    const conventions = [ACT, SMALL_LIMITS];
    const base = { templateId: SET_ID, topicId: TOPIC, conceptId: 'c5', difficulty: 'complex' as const, conventions, hints: [], working: [] };

    const mcqItems = rows.map((row, i) => {
      const k = kinds[i] ?? 'small';
      const f = figures[i] as Figures;
      const item: McqQuestion = {
        ...base,
        id: id(i + 1),
        kind: 'mcq',
        marks: 1,
        prompt: { text: `Is ${row[0]} a small LLP?` },
        explanation: `${LABEL[k]}. ${smallWorking(row[0] ?? '', f)}`,
        ...mcqFromErrors(rng, LABEL[k], smallErrors(f, k)),
      };
      return item;
    });

    // Part 4: a new contribution, on the LLP that is small today.
    const at = kinds.indexOf('small');
    const small = figures[at] as Figures;
    const smallName = rows[at]?.[0] ?? '';
    const room = CONTRIBUTION_LAKH - small.c;
    const added = room > 0 && rng.bool() ? room : room + rng.pick([1, 5, 10]);
    const stays = small.c + added <= CONTRIBUTION_LAKH;
    const fresh: TfQuestion = {
      ...base,
      id: id(4),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nA new partner brings ${lakh(added)} of contribution into ${smallName}. Turnover does not change. ${smallName} remains a small LLP.` },
      explanation: `${stays ? 'True' : 'False'}. Contribution becomes ${lakh(small.c)} + ${lakh(added)} = ${lakh(small.c + added)}.`,
      answer: stays,
      reason: `Contribution becomes ${lakh(small.c + added)}, which is ${within(small.c + added, CONTRIBUTION_LAKH)} the limit of ${lakh(CONTRIBUTION_LAKH)}, so the LLP ${stays ? 'remains' : 'does not remain'} a small LLP.`,
      errors: [
        stays
          ? err(false, 'Treated a figure equal to the limit as above it.', `The contribution must not exceed the limit, and ${lakh(small.c + added)} does not exceed it.`, true)
          : err(true, 'Looked only at the contribution before the new partner came in.', `The test is on the new contribution of ${lakh(small.c + added)}.`, true),
      ],
    };

    // Part 5: the penalty relief, on any of the three.
    const j = rng.int(0, 2);
    const claimName = rows[j]?.[0] ?? '';
    const isSmall = kinds[j] === 'small';
    const penalty: TfQuestion = {
      ...base,
      id: id(5),
      kind: 'tf',
      marks: 2,
      prompt: { text: `${TF_ASK}\n\nFor non-compliance with the Act, ${claimName} can claim the relief of paying one-half of the penalty specified, which Section 76A gives to a small LLP.` },
      explanation: `${isSmall ? 'True' : 'False'}. ${claimName} ${isSmall ? 'is' : 'is not'} a small LLP.`,
      answer: isSmall,
      reason: `${smallWorking(claimName, figures[j] as Figures)} So ${claimName} ${isSmall ? 'is' : 'is not'} a small LLP and ${isSmall ? 'can' : 'cannot'} claim the relief.`,
      errors: [err(!isSmall, isSmall ? 'Missed the relief open to a small LLP.' : 'Gave the relief to an LLP outside the definition.', `The relief goes only to an LLP within both limits, and ${claimName} ${isSmall ? 'is' : 'is not'} one.`, true)],
    };

    return {
      prompt: rich('Read the figures of three LLPs and answer every part.', [table(SMALL_HEAD, rows)]),
      conventions,
      hints: [...SMALL_HINTS, 'Keep apart the limits in force and the ceilings for rules.'],
      working: [
        ...rows.map((r, i) => ({ title: `Part ${i + 1}`, text: smallWorking(r[0] ?? '', figures[i] as Figures) })),
        { title: 'Part 4', text: `${lakh(small.c)} + ${lakh(added)} = ${lakh(small.c + added)}, against ${lakh(CONTRIBUTION_LAKH)}.` },
        { title: 'Part 5', text: `${claimName} ${isSmall ? 'is' : 'is not'} a small LLP.` },
      ],
      explanation: 'An LLP is small only when both its contribution and its turnover are within the limits in force; the penalty relief follows the status.',
      items: [...mcqItems, fresh, penalty],
    };
  },
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== 3 || q.items.length !== 5) return false;
    const classesOk = q.items.slice(0, 3).every((item, i) => {
      const row = rows[i];
      return row !== undefined && item.kind === 'mcq' && item.prompt.text === `Is ${row[0]} a small LLP?` && mcqOk(item, smallOf(row));
    });
    const f = q.items[3];
    const p = q.items[4];
    if (f?.kind !== 'tf' || p?.kind !== 'tf') return false;
    const fm = /A new partner brings ₹ ([\d.]+) lakh of contribution into (.+) LLP\. Turnover does not change/.exec(f.prompt.text);
    const fRow = rows.find((r) => r[0] === `${fm?.[2]} LLP`);
    if (fm === null || fRow === undefined || smallOf(fRow) !== SMALL) return false;
    const fOk = (readLakh(fRow[1]) + Number(fm[1]) <= CONTRIBUTION_LAKH) === f.answer;
    const pm = /Act, (.+ LLP) can claim the relief/.exec(p.prompt.text);
    const pRow = rows.find((r) => r[0] === pm?.[1]);
    if (pRow === undefined) return false;
    return classesOk && fOk && (smallOf(pRow) === SMALL) === p.answer && sumOf(q.items.map((x) => x.marks)) === q.marks;
  },
};

// ---------------------------------------------------------------- long answer

type LongVariation = 'contribution' | 'turnover';

export const longSmallTemplate: Template<LongQuestion> = {
  ...meta('L18.long-small', 'c5', 'long', 'complex', 7),
  generate(rng): Body<LongQuestion> | null {
    const [llp] = pickTwo(rng, FIRMS);
    const kind = rng.pick(SMALL_CASES);
    const f = makeFigures(rng, kind);
    const variation = rng.pick<LongVariation>(['contribution', 'turnover']);
    const newC = variation === 'contribution' ? (f.c <= CONTRIBUTION_LAKH ? rng.pick(C_OVER) : rng.pick(C_IN)) : f.c;
    const newT = variation === 'turnover' ? (f.t <= TURNOVER_LAKH ? rng.pick(T_OVER) : rng.pick(T_IN)) : f.t;
    const small = f.c <= CONTRIBUTION_LAKH && f.t <= TURNOVER_LAKH;
    const vSmall = newC <= CONTRIBUTION_LAKH && newT <= TURNOVER_LAKH;
    const isIt = (yes: boolean) => (yes ? 'is a small LLP' : 'is not a small LLP');
    const steps = [
      `Section 2(1)(ta) defines a small LLP as one whose contribution does not exceed ${lakh(CONTRIBUTION_LAKH)} and whose turnover, as per the Statement of Account and Solvency for the immediately preceding financial year, does not exceed ${lakh(TURNOVER_LAKH)}, or such higher amounts as may be prescribed, within ceilings of ₹ ${CONTRIBUTION_CEILING_CRORE} crore and ₹ ${TURNOVER_CEILING_CRORE} crore.`,
      `The contribution of ${llp} LLP, ${lakh(f.c)}, is ${within(f.c, CONTRIBUTION_LAKH)} the limit, and its turnover, ${lakh(f.t)}, is ${within(f.t, TURNOVER_LAKH)} the limit.`,
      `${llp} LLP ${isIt(small)}.`,
      `Both limits must still be met: contribution ${lakh(newC)} against ${lakh(CONTRIBUTION_LAKH)}, and turnover ${lakh(newT)} against ${lakh(TURNOVER_LAKH)}.`,
      `In that case the LLP ${vSmall ? 'would be a small LLP' : 'would not be a small LLP'}.`,
    ];
    const ask = variation === 'contribution' ? `its contribution were ${lakh(newC)}` : `its turnover for that year were ${lakh(newT)}`;
    return {
      prompt: {
        text: `${llp} LLP has contribution of ${lakh(f.c)}. Its turnover, as per its Statement of Account and Solvency for the immediately preceding financial year, is ${lakh(f.t)}.\n\n(a) Is ${llp} LLP a small limited liability partnership?\n(b) What would be your answer if ${ask}, other facts being the same?`,
      },
      conventions: [ACT, SMALL_LIMITS],
      hints: SMALL_HINTS,
      ...longParts(steps),
      explanation: `On the facts given: ${llp} LLP ${isIt(small)}. On the changed facts: the LLP ${vSmall ? 'would be a small LLP' : 'would not be a small LLP'}.`,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const m = /has contribution of ₹ ([\d.]+) lakh\. Its turnover, .+ is ₹ ([\d.]+) lakh\./.exec(t);
    if (m === null) return false;
    const c = Number(m[1]);
    const tu = Number(m[2]);
    const vc = /if its contribution were ₹ ([\d.]+) lakh/.exec(t);
    const vt = /if its turnover for that year were ₹ ([\d.]+) lakh/.exec(t);
    if ((vc === null) === (vt === null)) return false;
    const small = c <= CONTRIBUTION_LAKH && tu <= TURNOVER_LAKH;
    const vSmall = (vc !== null ? Number(vc[1]) : c) <= CONTRIBUTION_LAKH && (vt !== null ? Number(vt[1]) : tu) <= TURNOVER_LAKH;
    return (
      q.conventions.includes(SMALL_LIMITS) &&
      q.steps.length === 5 &&
      q.steps.every((s, i) => s.marks === LONG_MARKS[i]) &&
      (q.steps[2]?.text ?? '').endsWith(small ? ' is a small LLP.' : ' is not a small LLP.') &&
      (q.steps[4]?.text ?? '').endsWith(vSmall ? 'would be a small LLP.' : 'would not be a small LLP.')
    );
  },
};

export const smallTemplates: Template[] = [mcqSmallLlpTemplate, tfSmallTemplate, setSmallCaseTemplate, longSmallTemplate];
