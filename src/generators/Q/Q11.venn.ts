/**
 * Q11 counting templates: two groups (c2) and three groups (c3), each given in words or in a small
 * table, never as a diagram. The generators start from the counts of the separate regions of the
 * Venn diagram and print the totals a survey would report; each verify reads those totals back and
 * splits them into regions again before counting.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  BOTH_INCLUDES_ALL,
  COUNT,
  THREE_GROUPS,
  TWO_GROUPS,
  answerText,
  count,
  err,
  mcqMeta,
  numericMcq,
  person,
  readNumber,
  withRetries,
  type McqBody,
} from './Q11.shared';

const EVERYONE = 'Everyone surveyed answered every question.';

// ---------------------------------------------------------------- c2: two groups in words

type TwoAsk = 'at-least-one' | 'only-a' | 'exactly-one';

const TWO_ASK: Record<TwoAsk, (a: string, b: string) => string> = {
  'at-least-one': (a, b) => `How many ${a} or ${b} (or both)?`,
  'only-a': (a, b) => `How many ${a} but do not ${b}?`,
  'exactly-one': () => 'How many do exactly one of the two?',
};

export const unionCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-set-count', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(TWO_GROUPS);
    const both = rng.int(4, 25);
    const onlyA = rng.int(6, 60);
    const onlyB = rng.int(6, 60);
    const a = onlyA + both;
    const b = onlyB + both;
    const ask = rng.pick<TwoAsk>(['at-least-one', 'only-a', 'exactly-one']);
    let answer: number;
    let errors: CommonError<number>[];
    let rule: string;
    switch (ask) {
      case 'at-least-one':
        answer = a + b - both;
        rule = `n(A ∪ B) = n(A) + n(B) − n(A ∩ B) = ${a} + ${b} − ${both} = ${answer}`;
        errors = [
          err(a + b, 'Added the two groups without taking out the overlap.', `The ${both} who do both are counted once in each group, so take them out once.`, true),
          err(a + b - 2 * both, 'Took out the overlap twice.', 'That counts those in exactly one group and leaves out those who do both.'),
          err(a + b + both, 'Added the overlap instead of taking it out.', 'Those who do both are already counted twice in n(A) + n(B).'),
          err(a, `Counted only those who ${g.a}.`, `Those who ${g.b} but not the other are in the union too.`),
          err(b, `Counted only those who ${g.b}.`, `Those who ${g.a} but not the other are in the union too.`),
        ];
        break;
      case 'only-a':
        answer = a - both;
        rule = `n(A − B) = n(A) − n(A ∩ B) = ${a} − ${both} = ${answer}`;
        errors = [
          err(a, 'Gave everyone in the first group, including those who do both.', `The ${both} who do both must be taken out of the first group.`, true),
          err(b - both, `Counted those who ${g.b} only.`, 'The question asks about the first group.'),
          err(a + b - 2 * both, 'Counted everyone in exactly one group.', 'The question asks only about the first group.'),
          err(a - b, 'Took one group from the other.', 'Take only the overlap out of the first group.'),
          err(both, 'Gave the number who do both.', 'Those are exactly the people to take out of the first group.'),
        ];
        break;
      case 'exactly-one':
        answer = a + b - 2 * both;
        rule = `n(A only) + n(B only) = (${a} − ${both}) + (${b} − ${both}) = ${answer}`;
        errors = [
          err(a + b - both, 'Counted those who do both as well.', 'That is n(A ∪ B); those who do both do not do exactly one.', true),
          err(a + b, 'Added the two groups.', 'Those who do both are counted twice that way and should not be counted at all.'),
          err(a - both, 'Counted only the first group’s members who are in no other group.', 'Exactly one also takes in the second group’s members who are not in the first.'),
          err(b - both, 'Counted only the second group’s members who are in no other group.', 'Exactly one also takes in the first group’s members who are not in the second.'),
        ];
        break;
    }
    const who = person(rng);
    const text = `${who} surveys some ${g.people}. Of them, ${a} ${g.a}, ${b} ${g.b} and ${both} do both. ${TWO_ASK[ask](g.a, g.b)}`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['The figure for each group counts everyone in it, including those who do both.'],
      hints: ['Those who do both are counted in each of the two groups.', 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B).'],
      working: [
        { title: 'Regions', text: `First group only: ${a} − ${both} = ${onlyA}; second group only: ${b} − ${both} = ${onlyB}; both: ${both}.` },
        { title: 'Count', text: rule },
      ],
      explanation: `${rule}.`,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /Of them, (\d+) .+?, (\d+) .+? and (\d+) do both\./.exec(q.prompt.text);
    if (!m) return false;
    const [a, b, both] = [Number(m[1]), Number(m[2]), Number(m[3])];
    const onlyA = a - both;
    const onlyB = b - both;
    const t = q.prompt.text;
    const expected = /or both\)\?/.test(t) ? onlyA + onlyB + both : /exactly one/.test(t) ? onlyA + onlyB : /but do not/.test(t) ? onlyA : NaN;
    return readNumber(answerText(q)) === expected;
  },
};

// ---------------------------------------------------------------- c2: two groups and those in neither

const twoTable = (rows: [string, number][]) =>
  table(['Group', 'Number of people'], rows.map(([label, n]) => [label, count(n)]));

/** Rows of a two-group table, by label. */
function twoRows(q: McqQuestion): Map<string, number> {
  const out = new Map<string, number>();
  for (const row of q.prompt.tables?.[0]?.rows ?? []) out.set(row[0] ?? '', readNumber(row[1]));
  return out;
}

export const twoSetNeitherTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-set-neither', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(TWO_GROUPS);
    const who = person(rng);
    const askNeither = rng.bool();
    // Regions first.
    const both = askNeither ? rng.int(4, 20) : rng.int(15, 45);
    const neither = askNeither ? rng.int(both + 3, both + 40) : rng.int(3, Math.floor((both - 4) / 3));
    const onlyA = rng.int(10, 70);
    const onlyB = rng.int(10, 70);
    const a = onlyA + both;
    const b = onlyB + both;
    const N = onlyA + onlyB + both + neither;
    const rowA = `Who ${g.a}`;
    const rowB = `Who ${g.b}`;
    let answer: number;
    let rows: [string, number][];
    let ask: string;
    let errors: CommonError<number>[];
    let steps: string;
    if (askNeither) {
      answer = neither;
      rows = [['People surveyed', N], [rowA, a], [rowB, b], ['Who do both', both]];
      ask = 'How many do neither?';
      steps = `At least one: ${a} + ${b} − ${both} = ${a + b - both}. Neither: ${N} − ${a + b - both} = ${neither}.`;
      errors = [
        err(N - a - b, 'Took both groups from the total without adding back those who do both.', `The ${both} who do both were taken away twice.`, true),
        err(a + b - both, 'Gave the number who do at least one.', 'Those who do neither are the rest of the people surveyed.'),
        err(N - a - b - both, 'Took away those who do both a third time.', 'They must be added back once, not taken away again.'),
        err(N - both, 'Took only those who do both from the total.', 'Everyone in either group must come off the total.'),
      ];
    } else {
      answer = both;
      rows = [['People surveyed', N], [rowA, a], [rowB, b], ['Who do neither', neither]];
      ask = 'How many do both?';
      steps = `At least one: ${N} − ${neither} = ${N - neither}. Both: ${a} + ${b} − ${N - neither} = ${both}.`;
      errors = [
        err(a + b - N, 'Left out those who do neither.', `Only ${N - neither} people are in at least one group, not all ${N}.`, true),
        err(a + b - N - neither, 'Took those who do neither off the wrong side.', 'They come off the total, which makes the overlap larger, not smaller.'),
        err(N - neither, 'Gave the number who do at least one.', 'The overlap is n(A) + n(B) − n(A ∪ B).'),
        err(neither, 'Gave the number who do neither.', 'The question asks for those who do both.'),
      ];
    }
    return numericMcq(rng, {
      prompt: rich(
        `${who} surveys ${count(N)} ${g.people}. The results are below. ${ask}`,
        [twoTable(rows)],
      ),
      conventions: ['The figure for each group counts everyone in it, including those who do both.', EVERYONE],
      hints: ['n(A ∪ B) = n(A) + n(B) − n(A ∩ B).', 'Those who do neither are the people surveyed less n(A ∪ B).'],
      working: [{ title: 'At least one, then the rest', text: steps }],
      explanation: steps,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const r = twoRows(q);
    const [labelA, labelB] = [...r.keys()].filter((k) => k.startsWith('Who ') && !/^Who do (both|neither)$/.test(k));
    const N = r.get('People surveyed');
    const a = r.get(labelA ?? '');
    const b = r.get(labelB ?? '');
    if (N === undefined || a === undefined || b === undefined) return false;
    const both = r.get('Who do both');
    const neither = r.get('Who do neither');
    let expected = NaN;
    if (both !== undefined) {
      const onlyA = a - both;
      const onlyB = b - both;
      expected = N - onlyA - onlyB - both;
    } else if (neither !== undefined) {
      // n(A only) + n(B only) + n(both) = N − neither, with n(A only) = a − both and n(B only) = b − both.
      expected = a + b - (N - neither);
    }
    return readNumber(answerText(q)) === expected;
  },
};

// ---------------------------------------------------------------- c2: two groups in percentages

export const twoSetPercentTemplate: Template<McqQuestion> = {
  ...mcqMeta('two-set-percent', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const g = rng.pick(TWO_GROUPS);
    const who = person(rng);
    const N = rng.step(200, 1500, 100);
    const z = rng.int(4, 15);
    const p = rng.int(2 * z + 4, 40);
    // x% + y% − p% = (100 − z)%, with each of x and y above p.
    const x = rng.int(p + 10, 100 - z - 10);
    const y = 100 - z + p - x;
    if (y <= p + 5 || y >= 96) return null;
    const of = (pc: number) => (pc * N) / 100;
    const answer = of(p);
    const steps = `At least one: 100% − ${z}% = ${100 - z}%. Both: ${x}% + ${y}% − ${100 - z}% = ${p}%. Number: ${p}% of ${count(N)} = ${count(answer)}.`;
    return numericMcq(rng, {
      prompt: rich(
        `${who} surveys ${count(N)} ${g.people}: ${x}% ${g.a}, ${y}% ${g.b} and ${z}% do neither. How many of them do both?`,
      ),
      conventions: ['Each percentage is of all the people surveyed, and counts everyone in that group.'],
      hints: ['Work in percentages first: those in at least one group are 100% less those in neither.', 'Both = first group + second group − at least one.'],
      working: [{ title: 'Percentages, then the number', text: steps }],
      explanation: steps,
      answer,
      errors: [
        err(of(x + y - 100), 'Left out those who do neither.', `Only ${100 - z}% are in at least one group, not 100%.`, true),
        err(of(x + y - 100 - z), 'Took those who do neither off the wrong side.', 'They come off the 100%, which makes the overlap larger.'),
        err(of(100 - z), 'Gave the number who do at least one.', 'The overlap is the two groups added less those in at least one.'),
        err(of(z), 'Gave the number who do neither.', 'The question asks for those who do both.'),
        err(p, 'Gave the percentage instead of the number of people.', `${p}% must be taken of the ${count(N)} people surveyed.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /surveys ([\d,]+) .+?: (\d+)% .+?, (\d+)% .+? and (\d+)% do neither/.exec(q.prompt.text);
    if (!m) return false;
    const N = Number((m[1] ?? '').replace(/,/g, ''));
    const [x, y, z] = [Number(m[2]), Number(m[3]), Number(m[4])];
    // In people: n(A) + n(B) − n(both) + n(neither) = N.
    const both = (x * N) / 100 + (y * N) / 100 + (z * N) / 100 - N;
    return readNumber(answerText(q)) === both;
  },
};

// ---------------------------------------------------------------- c3: three groups

interface Regions {
  a: number;
  b: number;
  c: number;
  ab: number;
  bc: number;
  ca: number;
  abc: number;
  none: number;
}

interface Totals {
  A: number;
  B: number;
  C: number;
  AB: number;
  BC: number;
  CA: number;
  ABC: number;
  N: number;
}

function drawRegions(rng: Rng): Regions {
  return {
    a: rng.int(8, 40),
    b: rng.int(8, 40),
    c: rng.int(8, 40),
    ab: rng.int(2, 15),
    bc: rng.int(2, 15),
    ca: rng.int(2, 15),
    abc: rng.int(2, 10),
    none: rng.int(5, 30),
  };
}

function totalsOf(r: Regions): Totals {
  return {
    A: r.a + r.ab + r.ca + r.abc,
    B: r.b + r.ab + r.bc + r.abc,
    C: r.c + r.bc + r.ca + r.abc,
    AB: r.ab + r.abc,
    BC: r.bc + r.abc,
    CA: r.ca + r.abc,
    ABC: r.abc,
    N: r.a + r.b + r.c + r.ab + r.bc + r.ca + r.abc + r.none,
  };
}

const LABELS = ['n(A)', 'n(B)', 'n(C)', 'n(A ∩ B)', 'n(B ∩ C)', 'n(C ∩ A)', 'n(A ∩ B ∩ C)'] as const;

function threeTable(t: Totals, withTotal: boolean) {
  const rows = [t.A, t.B, t.C, t.AB, t.BC, t.CA, t.ABC].map((v, i) => [LABELS[i] as string, count(v)]);
  if (withTotal) rows.unshift(['People surveyed', count(t.N)]);
  return table(['Count', 'Number of people'], rows);
}

/** The printed totals of a three-group table, split back into the eight regions. */
function regionsFromTable(q: McqQuestion): Regions | null {
  const get = (label: string) => {
    const row = q.prompt.tables?.[0]?.rows.find((r) => r[0] === label);
    return row ? readNumber(row[1]) : NaN;
  };
  const [A, B, C, AB, BC, CA, ABC] = LABELS.map(get) as [number, number, number, number, number, number, number];
  if ([A, B, C, AB, BC, CA, ABC].some((v) => !Number.isFinite(v))) return null;
  const ab = AB - ABC;
  const bc = BC - ABC;
  const ca = CA - ABC;
  const N = get('People surveyed');
  const r = { a: A - ab - ca - ABC, b: B - ab - bc - ABC, c: C - bc - ca - ABC, ab, bc, ca, abc: ABC, none: 0 };
  r.none = Number.isFinite(N) ? N - (r.a + r.b + r.c + ab + bc + ca + ABC) : 0;
  return r;
}

function threeIntro(rng: Rng, withTotal: boolean, N: number) {
  const g = rng.pick(THREE_GROUPS);
  const who = person(rng);
  const [x, y, z] = g.names;
  const lead = withTotal ? `${who} surveys ${count(N)} ${g.people}.` : `${who} surveys some ${g.people}.`;
  return `${lead} A, B and C are the sets of those who chose ${x}, ${y} and ${z}. The counts are below.`;
}

const THREE_RULE = 'n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(C ∩ A) + n(A ∩ B ∩ C)';

export const threeSetUnionTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-set-union', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = drawRegions(rng);
    const t = totalsOf(r);
    const singles = t.A + t.B + t.C;
    const pairs = t.AB + t.BC + t.CA;
    const answer = singles - pairs + t.ABC;
    const steps = `${t.A} + ${t.B} + ${t.C} − ${t.AB} − ${t.BC} − ${t.CA} + ${t.ABC} = ${answer}`;
    return numericMcq(rng, {
      prompt: rich(`${threeIntro(rng, false, t.N)} How many people chose at least one of the three?`, [threeTable(t, false)]),
      conventions: [BOTH_INCLUDES_ALL],
      hints: ['Add the three groups, take away the three overlaps, then deal with those in all three.', THREE_RULE],
      working: [
        { title: 'Rule', text: THREE_RULE },
        { title: 'Count', text: steps },
      ],
      explanation: `Those in all three are counted three times in the groups and taken away three times with the overlaps, so they are added back once: ${steps}.`,
      answer,
      errors: [
        err(singles - pairs, 'Did not add back those in all three.', 'They are added three times and taken away three times, so they must be added back once.', true),
        err(singles, 'Added the three groups without taking out any overlap.', 'Anyone in two or three groups is then counted more than once.'),
        err(singles - pairs - t.ABC, 'Took those in all three away instead of adding them back.', 'They have already been taken away three times with the overlaps.'),
        err(singles - 2 * pairs + 3 * t.ABC, 'Counted only those in exactly one group.', 'At least one also takes in those in two or three groups.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const r = regionsFromTable(q);
    if (!r) return false;
    return readNumber(answerText(q)) === r.a + r.b + r.c + r.ab + r.bc + r.ca + r.abc;
  },
};

export const threeSetExactlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-set-exactly', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const r = drawRegions(rng);
    const t = totalsOf(r);
    const pairs = t.AB + t.BC + t.CA;
    const singles = t.A + t.B + t.C;
    const two = rng.bool();
    let answer: number;
    let steps: string;
    let errors: CommonError<number>[];
    if (two) {
      answer = pairs - 3 * t.ABC;
      steps = `(${t.AB} + ${t.BC} + ${t.CA}) − 3 × ${t.ABC} = ${answer}`;
      errors = [
        err(pairs, 'Did not take out those in all three.', 'Each overlap figure includes those in all three groups.', true),
        err(pairs - t.ABC, 'Took out those in all three only once.', 'They sit in each of the three overlaps, so they come out three times.'),
        err(pairs - 2 * t.ABC, 'Took out those in all three twice.', 'They sit in each of the three overlaps, so they come out three times.'),
      ];
    } else {
      answer = singles - 2 * pairs + 3 * t.ABC;
      steps = `(${t.A} + ${t.B} + ${t.C}) − 2 × (${t.AB} + ${t.BC} + ${t.CA}) + 3 × ${t.ABC} = ${answer}`;
      errors = [
        err(singles - pairs + t.ABC, 'Gave the number in at least one group.', 'That includes those in two and in three groups.', true),
        err(singles - 2 * pairs + t.ABC, 'Added back those in all three only once.', 'They are counted three times in the groups and taken away six times with the doubled overlaps, so 3 × n(A ∩ B ∩ C) goes back.'),
        err(singles - 2 * pairs, 'Did not add back those in all three.', 'Taking each overlap away twice removes those in all three too often.'),
        err(singles - pairs, 'Took each overlap away only once.', 'Someone in two groups is counted twice in the groups, so each overlap goes twice.'),
      ];
    }
    return numericMcq(rng, {
      prompt: rich(`${threeIntro(rng, false, t.N)} How many people chose exactly ${two ? 'two' : 'one'} of the three?`, [threeTable(t, false)]),
      conventions: [BOTH_INCLUDES_ALL],
      hints: [
        'Split the counts into regions: those in all three, in exactly two, and in exactly one.',
        two ? 'Each overlap includes those in all three; take them out of each.' : 'A only = n(A) − n(A ∩ B) − n(C ∩ A) + n(A ∩ B ∩ C).',
      ],
      working: [
        { title: 'Regions', text: `Exactly two: ${r.ab} + ${r.bc} + ${r.ca} = ${r.ab + r.bc + r.ca}; exactly one: ${r.a} + ${r.b} + ${r.c} = ${r.a + r.b + r.c}.` },
        { title: 'Count', text: steps },
      ],
      explanation: `Exactly ${two ? 'two' : 'one'}: ${steps}.`,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const r = regionsFromTable(q);
    if (!r) return false;
    const expected = /exactly two/.test(q.prompt.text) ? r.ab + r.bc + r.ca : /exactly one/.test(q.prompt.text) ? r.a + r.b + r.c : NaN;
    return readNumber(answerText(q)) === expected;
  },
};

export const threeSetNoneTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-set-none', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = drawRegions(rng);
    r.none = rng.int(r.abc + 4, 45);
    const t = totalsOf(r);
    const singles = t.A + t.B + t.C;
    const pairs = t.AB + t.BC + t.CA;
    const union = singles - pairs + t.ABC;
    const answer = t.N - union;
    const steps = `At least one: ${t.A} + ${t.B} + ${t.C} − ${t.AB} − ${t.BC} − ${t.CA} + ${t.ABC} = ${union}. None: ${t.N} − ${union} = ${answer}.`;
    return numericMcq(rng, {
      prompt: rich(`${threeIntro(rng, true, t.N)} How many people chose none of the three?`, [threeTable(t, true)]),
      conventions: [BOTH_INCLUDES_ALL, EVERYONE],
      hints: ['First find n(A ∪ B ∪ C).', 'Those who chose none are the people surveyed less n(A ∪ B ∪ C).'],
      working: [
        { title: 'Rule', text: THREE_RULE },
        { title: 'Count', text: steps },
      ],
      explanation: steps,
      answer,
      errors: [
        err(t.N - (singles - pairs), 'Did not add back those in all three.', 'In n(A ∪ B ∪ C) they are added three times and taken away three times, so they go back once.', true),
        err(t.N - (singles - pairs - t.ABC), 'Took those in all three away instead of adding them back.', 'They were already taken away three times with the overlaps.'),
        err(union, 'Gave the number who chose at least one.', 'Those who chose none are what is left of the people surveyed.'),
        err(t.N - singles, 'Took the three groups off the total without the overlaps.', 'Anyone in two or three groups would then be taken off more than once.'),
        err(t.N - (union + t.ABC), 'Added back those in all three twice.', 'They are counted three times and taken away three times, so they go back only once.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const r = regionsFromTable(q);
    if (!r) return false;
    return readNumber(answerText(q)) === r.none && r.none > 0;
  },
};

type Letter = 'A' | 'B' | 'C';

export const threeSetOnlyOneTemplate: Template<McqQuestion> = {
  ...mcqMeta('three-set-only-one', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const r = drawRegions(rng);
    const t = totalsOf(r);
    const L = rng.pick<Letter>(['A', 'B', 'C']);
    const own = { A: t.A, B: t.B, C: t.C }[L];
    const [p, q] = { A: [t.AB, t.CA], B: [t.AB, t.BC], C: [t.BC, t.CA] }[L] as [number, number];
    const [pl, ql] = { A: ['n(A ∩ B)', 'n(C ∩ A)'], B: ['n(A ∩ B)', 'n(B ∩ C)'], C: ['n(B ∩ C)', 'n(C ∩ A)'] }[L] as [string, string];
    const answer = own - p - q + t.ABC;
    const steps = `n(${L}) − ${pl} − ${ql} + n(A ∩ B ∩ C) = ${own} − ${p} − ${q} + ${t.ABC} = ${answer}`;
    return numericMcq(rng, {
      prompt: rich(`${threeIntro(rng, false, t.N)} How many people are in ${L} only, in neither of the other two sets?`, [threeTable(t, false)]),
      conventions: [BOTH_INCLUDES_ALL],
      hints: [`Take out of n(${L}) everyone who is also in another set.`, 'Those in all three sit in both of the overlaps you take away.'],
      working: [{ title: `${L} only`, text: steps }],
      explanation: `Those in all three are taken away twice with the two overlaps, so they are added back once: ${steps}.`,
      answer,
      errors: [
        err(own - p - q, 'Did not add back those in all three.', 'They sit in both overlaps, so taking both away removes them twice.', true),
        err(own - p - q - t.ABC, 'Took those in all three away a third time.', 'They have already been taken away twice; they go back once.'),
        err(own - p, 'Took away only one of the two overlaps.', `Members of ${L} who are in either of the other sets must come out.`),
        err(own - p - q + 2 * t.ABC, 'Added back those in all three twice.', 'They were counted once in the group and taken away twice, so they go back once.'),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const r = regionsFromTable(q);
    const L = /in ([ABC]) only/.exec(q.prompt.text)?.[1];
    if (!r || L === undefined) return false;
    const expected = { A: r.a, B: r.b, C: r.c }[L as Letter];
    return readNumber(answerText(q)) === expected;
  },
};
