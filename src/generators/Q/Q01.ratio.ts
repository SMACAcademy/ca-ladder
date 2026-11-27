/**
 * Q01 ratio templates: ratio basics and operations (c1), duplicate, triplicate and their inverses
 * (c2) and the compounded ratio (c3). Each verify works the question again from the printed text
 * by a different route: unit conversion by fractions of the larger unit, the unitary method, a
 * search over whole numbers, or checking the offered answer against every given condition.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { Fraction } from '@/engine/math/fraction';
import type { Template } from '../api';
import {
  COUNT,
  LOWEST,
  PEOPLE,
  RUPEES,
  WHOLE,
  answerRatio,
  answerText,
  cellsOf,
  coprime,
  count,
  err,
  listing,
  lowest,
  mcqMeta,
  numericMcq,
  people,
  person,
  ratio,
  ratioMcq,
  ratioOrNone,
  ratiosIn,
  readNumber,
  rupees,
  rupeesIn,
  sameRatio,
  shows,
  unlist,
  whole,
  withRetries,
  type McqBody,
} from './Q01.shared';

const isRatio = (q: McqQuestion, terms: number[]) => {
  const shown = answerRatio(answerText(q));
  return shown.length === terms.length && sameRatio(shown, terms) && shown.join(':') === ratio(...terms);
};

// ---------------------------------------------------------------- c1: a ratio of two quantities in different units

interface UnitFamily {
  small: string;
  /** Small units in one large unit. */
  f: number;
  /** A factor learners wrongly use, and why it is wrong. */
  wrong: number;
  wrongMistake: string;
  wrongWhy: string;
  bigText(n: number): string;
  smallText(n: number): string;
  bigRange: [number, number];
  smallRange: [number, number, number];
  items: [string, string][];
}

const FAMILIES: UnitFamily[] = [
  {
    small: 'minutes',
    f: 60,
    wrong: 100,
    wrongMistake: 'Took 1 hour as 100 minutes.',
    wrongWhy: 'An hour has 60 minutes, not 100.',
    bigText: (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`,
    smallText: (n) => `${n} minutes`,
    bigRange: [1, 5],
    smallRange: [10, 55, 5],
    items: [
      ['the bus ride to college', 'the walk to the bus stop'],
      ['the mock test', 'the break after it'],
      ['the shop’s morning shift', 'the lunch break'],
      ['the train journey', 'the wait at the junction'],
    ],
  },
  {
    small: 'g',
    f: 1000,
    wrong: 100,
    wrongMistake: 'Took 1 kg as 100 g.',
    wrongWhy: 'A kilogram is 1,000 grams, not 100.',
    bigText: (n) => `${n} kg`,
    smallText: (n) => `${n} g`,
    bigRange: [1, 9],
    smallRange: [50, 950, 50],
    items: [
      ['the bag of rice', 'the packet of cardamom'],
      ['the box of mangoes', 'the bag of cashews'],
      ['the sack of sugar', 'the pack of tea'],
      ['the tin of ghee', 'the jar of honey'],
    ],
  },
  {
    small: 'cm',
    f: 100,
    wrong: 1000,
    wrongMistake: 'Took 1 metre as 1,000 cm.',
    wrongWhy: 'A metre is 100 centimetres; 1,000 is the number of millimetres in a metre.',
    bigText: (n) => `${n} ${n === 1 ? 'metre' : 'metres'}`,
    smallText: (n) => `${n} cm`,
    bigRange: [1, 9],
    smallRange: [5, 95, 5],
    items: [
      ['the curtain cloth', 'the ribbon'],
      ['the garden hose', 'the tap pipe'],
      ['the shelf plank', 'the bracket'],
      ['the saree border', 'the lace trim'],
    ],
  },
  {
    small: 'ml',
    f: 1000,
    wrong: 100,
    wrongMistake: 'Took 1 litre as 100 ml.',
    wrongWhy: 'A litre is 1,000 millilitres, not 100.',
    bigText: (n) => `${n} ${n === 1 ? 'litre' : 'litres'}`,
    smallText: (n) => `${n} ml`,
    bigRange: [1, 5],
    smallRange: [50, 950, 50],
    items: [
      ['the can of cooking oil', 'the bottle of vinegar'],
      ['the jug of buttermilk', 'the glass of juice'],
      ['the tin of paint', 'the bottle of thinner'],
      ['the drum of phenyl', 'the bottle of hand wash'],
    ],
  },
];

/** A quantity such as '3 hours' or '250 g' as a fraction of the larger unit (hour, kg, metre, litre). */
function inLargeUnit(s: string): Fraction | null {
  const m = /^(\d+) (hours?|minutes|kg|g|metres?|cm|litres?|ml)$/.exec(s);
  if (!m) return null;
  const n = Number(m[1]);
  const per: Record<string, number> = { hour: 1, hours: 1, minutes: 60, kg: 1, g: 1000, metre: 1, metres: 1, cm: 100, litre: 1, litres: 1, ml: 1000 };
  return new Fraction(n, per[m[2] ?? ''] ?? NaN);
}

export const simplifyRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('ratio-different-units', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const fam = rng.pick(FAMILIES);
    const big = rng.int(...fam.bigRange);
    const small = rng.step(...fam.smallRange);
    const [bigItem, smallItem] = rng.pick(fam.items);
    const bigFirst = rng.bool();
    const correct = bigFirst ? lowest([big * fam.f, small]) : lowest([small, big * fam.f]);
    if (correct.some((t) => t > 60) || correct[0] === correct[1]) return null;
    const rows = bigFirst
      ? [[bigItem, fam.bigText(big)], [smallItem, fam.smallText(small)]]
      : [[smallItem, fam.smallText(small)], [bigItem, fam.bigText(big)]];
    const first = rows[0]?.[0] ?? '';
    const second = rows[1]?.[0] ?? '';
    const order = (x: number, y: number) => (bigFirst ? [x, y] : [y, x]);
    const text = rng.pick([
      `${who} writes down the two quantities below. What is the ratio of ${first} to ${second}?`,
      `From the list below, ${who} wants the ratio of ${first} to ${second}. What is it?`,
      `Using the quantities below, find the ratio of ${first} to ${second}, as ${who} would enter it in a worksheet.`,
    ]);
    const wrongDirection = order(big, small * fam.f);
    return ratioMcq(rng, {
      prompt: rich(text, [table(['Item', 'Quantity'], rows)]),
      conventions: [LOWEST],
      hints: [`Write both quantities in ${fam.small} first.`, 'Then divide both terms by their highest common factor.'],
      working: [
        { title: 'Same unit', text: `${fam.bigText(big)} = ${count(big * fam.f)} ${fam.small}` },
        { title: 'Ratio', text: `${order(big * fam.f, small).join(':')} = ${correct.join(':')}` },
      ],
      explanation: `A ratio compares like with like, so both quantities go into ${fam.small}: ${order(big * fam.f, small).join(':')}, which is ${correct.join(':')} in its lowest terms.`,
      correct: correct.join(':'),
      errors: [
        err(ratio(...order(big, small)), 'Compared the numbers without putting them in the same unit.', `${fam.bigText(big)} is ${count(big * fam.f)} ${fam.small}, so both figures must be in ${fam.small} before they are compared.`, true),
        err(ratio(...order(small, big * fam.f)), 'Wrote the ratio the wrong way round.', `The question asks for ${first} to ${second}, so the figure for ${first} comes first.`),
        err(ratio(...order(big * fam.wrong, small)), fam.wrongMistake, fam.wrongWhy),
        wrongDirection.every((t) => t <= 999) ? err(ratio(...wrongDirection), `Multiplied the figure in ${fam.small} by ${fam.f} instead of converting the larger unit.`, `The larger unit is changed into ${fam.small}; the figure already in ${fam.small} stays as it is.`) : err('', '', ''),
      ],
    });
  }, 40),
  verify(q) {
    const a = inLargeUnit(cellsOf(q, 0)[1] ?? '');
    const b = inLargeUnit(cellsOf(q, 1)[1] ?? '');
    if (a === null || b === null) return false;
    const r = a.div(b);
    return isRatio(q, [r.numerator, r.denominator]);
  },
};

// ---------------------------------------------------------------- c1: dividing an amount in a given ratio

const SHARE_LEADS = [
  'A grandparent’s gift is to be shared out.',
  'A family sells a plot of farmland and divides the money.',
  'A quiz team splits its prize money.',
  'A joint fixed deposit matures and is paid out.',
  'A housing society refunds a deposit to its members.',
  'A stall at the college fair closes its accounts.',
] as const;

export const divideInRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('divide-in-ratio', 'c1', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick([2, 3, 3]);
    const terms = Array.from({ length: n }, () => rng.int(1, 9));
    if (new Set(terms).size !== n || !coprime(...terms)) return null;
    const names = people(rng, n, PEOPLE);
    const sum = terms.reduce((s, t) => s + t, 0);
    const part = rng.step(500, 25000, 500);
    const total = part * sum;
    const i = rng.int(0, n - 1);
    const t = terms[i] ?? 0;
    const target = names[i] ?? '';
    const share = part * t;
    const j = (i + 1 + rng.int(0, n - 2)) % n;
    const other = names[j] ?? '';
    // Dividing by the other parts is a believable slip only while it gives less than the whole
    // amount; a "share" larger than the sum shared is dropped, and equal sharing becomes the key.
    const otherParts = (total * t) / (sum - t);
    const believable = otherParts < total;
    const text = `${rng.pick(SHARE_LEADS)} ${rupees(total)} is shared ${n === 2 ? 'between' : 'among'} ${listing(names)} in the ratio ${terms.join(':')}. How much does ${target} receive?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['The whole amount is shared out, in the order the names are given.'],
      hints: [`The ratio has ${terms.join(' + ')} = ${sum} parts in all.`, `${target} gets ${t} of those parts.`],
      working: [
        { title: 'Total parts', text: `${terms.join(' + ')} = ${sum}` },
        { title: `${target}’s share`, text: `${rupees(total)} × ${t}/${sum} = ${rupees(share)}` },
      ],
      explanation: `One part is ${rupees(total)} ÷ ${sum} = ${rupees(part)}, and ${target} gets ${t} parts: ${rupees(share)}.`,
      answer: share,
      errors: [
        ...(believable
          ? [
              err(otherParts, 'Divided by the other parts instead of by all the parts.', `The ratio has ${sum} parts in all, so one part is ${rupees(total)} ÷ ${sum}.`, true),
              err(total / n, 'Shared the amount equally.', `The ratio ${terms.join(':')} says the shares are not equal.`),
            ]
          : [err(total / n, 'Shared the amount equally.', `The ratio ${terms.join(':')} says the shares are not equal.`, true)]),
        err(part * (terms[j] ?? 0), `Gave ${other}’s share.`, `${target}’s term in the ratio is ${t}, not ${terms[j] ?? 0}.`),
        err(total - share, `Gave what the ${n === 2 ? 'other person receives' : 'others receive together'}.`, `${target}’s share is ${t} parts out of ${sum}.`),
        err(part, 'Stopped at the value of one part.', `One part is ${rupees(total)} ÷ ${sum} = ${rupees(part)}, and ${target} gets ${t} of them.`),
      ],
      format: RUPEES,
    });
  }, 40),
  verify(q) {
    const m = /shared (?:between|among) (.+?) in the ratio (\d+(?::\d+)+)\. How much does (\S+) receive\?/.exec(q.prompt.text);
    const total = rupeesIn(q.prompt.text)[0];
    if (!m || total === undefined) return false;
    const names = unlist(m[1] ?? '');
    const terms = (m[2] ?? '').split(':').map(Number);
    const k = names.indexOf(m[3] ?? '');
    if (k < 0 || names.length !== terms.length) return false;
    // Unitary method: the value of one part, then the person's parts.
    const one = total / terms.reduce((s, x) => s + x, 0);
    return shows(q, one * (terms[k] ?? NaN));
  },
};

// ---------------------------------------------------------------- c2: duplicate and triplicate ratios

export const duplicateRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('duplicate-triplicate', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([2, 3]);
    const a = rng.int(1, k === 2 ? 9 : 6);
    const b = rng.int(1, k === 2 ? 9 : 6);
    if (a === b || !coprime(a, b)) return null;
    const word = k === 2 ? 'duplicate' : 'triplicate';
    const otherWord = k === 2 ? 'triplicate' : 'duplicate';
    const ko = 5 - k;
    const shape = rng.pick(['plain', 'plain', 'solid'] as const);
    const who = person(rng);
    const text =
      shape === 'plain'
        ? rng.pick([`What is the ${word} ratio of ${a}:${b}?`, `${who} is asked for the ${word} ratio of ${a}:${b}. What is it?`])
        : k === 2
          ? `The sides of two square tiles are in the ratio ${a}:${b}. The ratio of their areas is the duplicate ratio of the sides. What is the ratio of their areas?`
          : `The edges of two cube-shaped storage boxes are in the ratio ${a}:${b}. The ratio of their volumes is the triplicate ratio of the edges. What is the ratio of their volumes?`;
    const doubled = k === 2 ? 'Doubled each term instead of squaring it.' : 'Tripled each term instead of cubing it.';
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: [k === 2 ? 'The duplicate ratio of a:b is a²:b².' : 'The triplicate ratio of a:b is a³:b³.'],
      working: [{ title: `${word[0]?.toUpperCase() ?? ''}${word.slice(1)} ratio`, text: `${a}${k === 2 ? '²' : '³'}:${b}${k === 2 ? '²' : '³'} = ${a ** k}:${b ** k}` }],
      explanation: `The ${word} ratio raises each term to the power ${k}: ${a}:${b} becomes ${a ** k}:${b ** k}.`,
      correct: ratio(a ** k, b ** k),
      errors: [
        err(ratio(a, b), doubled, `Multiplying both terms by ${k} leaves the ratio as ${a}:${b}; the ${word} ratio raises each term to the power ${k}.`, true),
        err(ratio(a ** ko, b ** ko), `Mixed up the ${word} ratio with the ${otherWord} ratio.`, `${k === 2 ? 'Duplicate means squared; triplicate means cubed.' : 'Triplicate means cubed; duplicate means squared.'}`),
        err(ratio(b ** k, a ** k), 'Wrote the ratio the wrong way round.', `The first term of ${a}:${b} stays first.`),
        err(ratioOrNone(a ** k, b), 'Raised only the first term to the power.', `Both terms are raised to the power ${k}.`),
      ],
    });
  }, 40),
  verify(q) {
    const r = ratiosIn(q.prompt.text)[0];
    if (r?.length !== 2) return false;
    const k = /duplicate/.test(q.prompt.text) ? 2 : /triplicate/.test(q.prompt.text) ? 3 : NaN;
    // Compound the ratio with itself k times.
    let x = new Fraction(1, 1);
    for (let i = 0; i < k; i++) x = x.mul(new Fraction(r[0] ?? 0, r[1] ?? 1));
    return isRatio(q, [x.numerator, x.denominator]);
  },
};

// ---------------------------------------------------------------- c2: sub-duplicate and sub-triplicate ratios

export const subDuplicateTemplate: Template<McqQuestion> = {
  ...mcqMeta('sub-duplicate-triplicate', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([2, 2, 3]);
    const a = rng.int(1, k === 2 ? 7 : 5);
    const b = rng.int(1, k === 2 ? 7 : 5);
    if (a === b || !coprime(a, b)) return null;
    const s = rng.int(1, k === 2 ? 4 : 2);
    const p = (a * s) ** k;
    const q = (b * s) ** k;
    if (p > 2000 || q > 2000) return null;
    const word = k === 2 ? 'sub-duplicate' : 'sub-triplicate';
    const root = k === 2 ? 'square root' : 'cube root';
    const who = person(rng);
    const text = rng.pick([
      `What is the ${word} ratio of ${p}:${q}?`,
      `${who} has to write the ${word} ratio of ${p}:${q} in its lowest terms. What is it?`,
      `Find the ${word} ratio of ${p}:${q}.`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: [`The ${word} ratio of x:y takes the ${root} of each term.`, s > 1 ? `${p} = ${a * s}${k === 2 ? '²' : '³'}.` : `${p} = ${a}${k === 2 ? '²' : '³'}.`],
      working: [
        { title: `${root[0]?.toUpperCase() ?? ''}${root.slice(1)}s`, text: `${p}:${q} → ${a * s}:${b * s}` },
        ...(s > 1 ? [{ title: 'Lowest terms', text: `${a * s}:${b * s} = ${a}:${b}` }] : []),
      ],
      explanation: `The ${word} ratio takes the ${root} of each term: ${a * s}:${b * s}${s > 1 ? `, which is ${a}:${b} in its lowest terms` : ''}.`,
      correct: ratio(a, b),
      errors: [
        err(ratio(p, q), `Divided each term by ${k} instead of taking the ${root}.`, `Dividing both terms by ${k} leaves the ratio unchanged; the ${word} ratio takes the ${root} of each term.`, true),
        err(ratio(p * p, q * q), `Squared the terms, giving the duplicate ratio instead.`, `“Sub-” means the reverse: take the ${root}, do not raise to a power.`),
        err(ratio(b, a), 'Wrote the ratio the wrong way round.', `The first term of ${p}:${q} gives the first term of the answer.`),
        err(ratioOrNone(a * s, q), `Took the ${root} of the first term only.`, `Both terms are replaced by their ${root}s.`),
      ],
    });
  }, 40),
  verify(q) {
    const r = ratiosIn(q.prompt.text)[0];
    if (r?.length !== 2) return false;
    const k = /sub-duplicate/.test(q.prompt.text) ? 2 : /sub-triplicate/.test(q.prompt.text) ? 3 : NaN;
    // Search for the whole-number roots instead of using Math.sqrt or Math.cbrt.
    const rootOf = (n: number) => {
      for (let x = 1; x ** k <= n; x++) if (x ** k === n) return x;
      return NaN;
    };
    return isRatio(q, [rootOf(r[0] ?? 0), rootOf(r[1] ?? 0)]);
  },
};

// ---------------------------------------------------------------- c3: compounded ratio of two ratios

export const compoundedRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('compounded-ratio', 'c3', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c, d] = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
    if (a === b || c === d || !coprime(a, b) || !coprime(c, d)) return null;
    const correct = ratio(a * c, b * d);
    if (correct === '1:1') return null;
    const reduced = correct !== `${a * c}:${b * d}`;
    const [x, y] = people(rng, 2, PEOPLE);
    const shape = rng.pick(['plain', 'plain', 'wages'] as const);
    const text =
      shape === 'plain'
        ? rng.pick([`What is the compounded ratio of ${a}:${b} and ${c}:${d}?`, `Find the ratio compounded of ${a}:${b} and ${c}:${d}.`])
        : `The daily wages of ${x} and ${y} are in the ratio ${a}:${b}, and the numbers of days they worked last month are in the ratio ${c}:${d}. Their earnings for the month are in the compounded ratio of these two ratios. What is the ratio of their earnings?`;
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: ['The compounded ratio of a:b and c:d is ac:bd.', 'Multiply the first terms together and the second terms together.'],
      working: [
        { title: 'Multiply term by term', text: `${a} × ${c} : ${b} × ${d} = ${a * c}:${b * d}` },
        ...(reduced ? [{ title: 'Lowest terms', text: `${a * c}:${b * d} = ${correct}` }] : []),
      ],
      explanation: `Compounding multiplies the ratios: ${a}:${b} compounded with ${c}:${d} is ${a * c}:${b * d}${reduced ? `, which is ${correct}` : ''}.`,
      correct,
      errors: [
        err(ratio(a + c, b + d), 'Added the terms instead of multiplying them.', 'Compounding multiplies the first terms together and the second terms together.', true),
        err(ratio(a * d, b * c), 'Multiplied across, which divides one ratio by the other.', `a × d : b × c is ${a}:${b} ÷ ${c}:${d}, not their product.`),
        err(ratio(a * d + b * c, b * d), 'Added the two ratios as fractions.', 'The compounded ratio is the product of the ratios, not their sum.'),
      ],
    });
  }, 40),
  verify(q) {
    const [r1, r2] = ratiosIn(q.prompt.text);
    if (r1?.length !== 2 || r2?.length !== 2) return false;
    const x = new Fraction(r1[0] ?? 0, r1[1] ?? 1).mul(new Fraction(r2[0] ?? 0, r2[1] ?? 1));
    return isRatio(q, [x.numerator, x.denominator]);
  },
};

// ---------------------------------------------------------------- c3: compounded ratio of a duplicate and a sub-duplicate

export const compoundPowersTemplate: Template<McqQuestion> = {
  ...mcqMeta('compound-of-powers', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([2, 2, 3]);
    const [a, b, c, d] = [rng.int(1, k === 2 ? 5 : 4), rng.int(1, k === 2 ? 5 : 4), rng.int(1, 5), rng.int(1, 5)];
    if (a === b || c === d || !coprime(a, b) || !coprime(c, d)) return null;
    const word = k === 2 ? 'duplicate' : 'triplicate';
    const c2 = c * c;
    const d2 = d * d;
    const correct = ratio(a ** k * c, b ** k * d);
    if (correct === '1:1') return null;
    const text = rng.pick([
      `Find the ratio compounded of the ${word} ratio of ${a}:${b} and the sub-duplicate ratio of ${c2}:${d2}.`,
      `What is the compounded ratio of the ${word} ratio of ${a}:${b} and the sub-duplicate ratio of ${c2}:${d2}?`,
      `${person(rng)} takes the ${word} ratio of ${a}:${b} and the sub-duplicate ratio of ${c2}:${d2}, and compounds them. What ratio results?`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: [
        `The ${word} ratio of ${a}:${b} is ${a ** k}:${b ** k}; the sub-duplicate ratio of ${c2}:${d2} is ${c}:${d}.`,
        'Then multiply the two ratios term by term.',
      ],
      working: [
        { title: `${word[0]?.toUpperCase() ?? ''}${word.slice(1)} ratio`, text: `${a ** k}:${b ** k}` },
        { title: 'Sub-duplicate ratio', text: `${c}:${d}` },
        { title: 'Compounded', text: `${a ** k} × ${c} : ${b ** k} × ${d} = ${correct}` },
      ],
      explanation: `First change each ratio as the question says, ${a ** k}:${b ** k} and ${c}:${d}, then multiply them term by term to get ${correct}.`,
      correct,
      errors: [
        err(ratio(a * c2, b * d2), 'Compounded the two ratios as given, without changing them first.', `The question asks for the ${word} ratio of the first and the sub-duplicate ratio of the second.`, true),
        err(ratio(a ** k + c, b ** k + d), 'Added the changed ratios instead of multiplying them.', 'Compounding multiplies the terms.'),
        err(ratio(a ** k * c2 * c2, b ** k * d2 * d2), 'Squared the second ratio instead of taking its square root.', 'The sub-duplicate ratio takes the square root of each term.'),
        err(ratio(a * k * c, b * k * d), `Multiplied the first ratio’s terms by ${k} instead of raising them to the power ${k}.`, `The ${word} ratio of ${a}:${b} is ${a ** k}:${b ** k}.`),
      ],
    });
  }, 40),
  verify(q) {
    const [r1, r2] = ratiosIn(q.prompt.text);
    if (r1?.length !== 2 || r2?.length !== 2) return false;
    const k = /duplicate ratio of \d+:\d+ and/.test(q.prompt.text) ? 2 : 3;
    const root = (n: number) => {
      for (let x = 1; x * x <= n; x++) if (x * x === n) return x;
      return NaN;
    };
    const first = new Fraction((r1[0] ?? 0) ** k, (r1[1] ?? 1) ** k);
    const s1 = root(r2[0] ?? 0);
    const s2 = root(r2[1] ?? 0);
    if (!Number.isInteger(s1) || !Number.isInteger(s2)) return false;
    const x = first.mul(new Fraction(s1, s2));
    return isRatio(q, [x.numerator, x.denominator]);
  },
};

// ---------------------------------------------------------------- c1: joining a:b and b:c into a:b:c

/** What is compared: one person's (`one`) and several people's (`what`). */
const JOINED = [
  { one: 'monthly savings', what: 'monthly savings' },
  { one: 'age', what: 'ages' },
  { one: 'marks in the mock test', what: 'marks in the mock test' },
  { one: 'monthly salary', what: 'monthly salaries' },
] as const;

export const combineRatiosTemplate: Template<McqQuestion> = {
  ...mcqMeta('combine-ratios', 'c1', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const [a, b, c, d] = [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
    if (a === b || c === d || b === c || !coprime(a, b) || !coprime(c, d)) return null;
    const correct = lowest([a * c, b * c, b * d]);
    if (correct.some((t) => t > 99)) return null;
    const [x, y, z] = people(rng, 3, PEOPLE) as [string, string, string];
    const ctx = rng.pick(JOINED);
    const text = `The ratio of ${x}’s ${ctx.one} to ${y}’s is ${a}:${b}, and the ratio of ${y}’s to ${z}’s is ${c}:${d}. What is the ratio of the ${ctx.what} of ${x}, ${y} and ${z}?`;
    const joined = `${a * c}:${b * c}:${b * d}`;
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: [`${y} appears in both ratios: as ${b} in the first and as ${c} in the second.`, `Scale both ratios so that ${y}’s term is the same in each.`],
      working: [
        { title: 'Scale the first ratio', text: c === 1 ? `${a}:${b} stays as it is` : `${a}:${b} = ${a * c}:${b * c} (× ${c})` },
        { title: 'Scale the second ratio', text: b === 1 ? `${c}:${d} stays as it is` : `${c}:${d} = ${b * c}:${b * d} (× ${b})` },
        { title: 'Join', text: joined === correct.join(':') ? joined : `${joined} = ${correct.join(':')}` },
      ],
      explanation: `With ${y}’s term made ${b * c} in both ratios, they join as ${joined}${joined === correct.join(':') ? '' : `, which is ${correct.join(':')}`}.`,
      correct: correct.join(':'),
      errors: [
        err(ratio(a, b, d), `Put the ratios side by side without making ${y}’s terms equal.`, `${y} is ${b} in the first ratio and ${c} in the second, so the ratios must be scaled first.`, true),
        err(ratio(a, c, d), `Used ${y}’s term from the second ratio and dropped the first.`, `${x}’s term ${a} belongs with ${y}’s ${b}, not with ${c}.`),
        err(ratio(a * c, b * d, b * c), `Wrote ${y}’s and ${z}’s terms the wrong way round.`, `The order asked for is ${x}, ${y}, ${z}.`),
      ],
    });
  }, 40),
  verify(q) {
    const [r1, r2] = ratiosIn(q.prompt.text);
    const ans = answerRatio(answerText(q));
    if (r1?.length !== 2 || r2?.length !== 2 || ans.length !== 3) return false;
    const [x, y, z] = ans as [number, number, number];
    // The answer must give back both ratios, and be in its lowest terms.
    return x * (r1[1] ?? 0) === y * (r1[0] ?? 0) && y * (r2[1] ?? 0) === z * (r2[0] ?? 0) && ans.join(':') === ratio(x, y, z);
  },
};

// ---------------------------------------------------------------- c1: a ratio that changes when a number is added

export const ratioChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('ratio-after-adding', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 8);
    const b = rng.int(3, 9);
    if (a >= b || !coprime(a, b)) return null;
    const x = rng.int(3, 30);
    const k = rng.int(2, 30);
    const [c, d] = lowest([a * x + k, b * x + k]) as [number, number];
    if (c > 60 || d > 60) return null;
    const askFirst = rng.bool();
    const answer = askFirst ? a * x : b * x;
    const who = person(rng);
    const text = rng.pick([
      `Two numbers are in the ratio ${a}:${b}. When ${k} is added to each, the ratio becomes ${c}:${d}. What is the ${askFirst ? 'smaller' : 'larger'} number?`,
      `${who} thinks of two numbers in the ratio ${a}:${b}. Adding ${k} to each makes the ratio ${c}:${d}. Find the ${askFirst ? 'smaller' : 'larger'} number.`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE],
      hints: [`Call the numbers ${a}x and ${b}x.`, `Then (${a}x + ${k}) : (${b}x + ${k}) = ${c}:${d}; cross-multiply and solve for x.`],
      working: [
        { title: 'Equation', text: `${d}(${a}x + ${k}) = ${c}(${b}x + ${k})` },
        { title: 'Solve', text: `${c * b - d * a}x = ${(d - c) * k}, so x = ${x}` },
        { title: 'Numbers', text: `${a * x} and ${b * x}` },
      ],
      explanation: `The numbers are ${a * x} and ${b * x}; adding ${k} gives ${a * x + k} and ${b * x + k}, which are in the ratio ${c}:${d}.`,
      answer,
      errors: [
        err(x, 'Gave the multiplier x instead of the number.', `The numbers are ${a}x and ${b}x, so x = ${x} has to be multiplied by ${askFirst ? a : b}.`, true),
        err(askFirst ? b * x : a * x, `Gave the ${askFirst ? 'larger' : 'smaller'} number.`, `The question asks for the ${askFirst ? 'smaller' : 'larger'} number.`),
        err(answer + k, `Gave the number after ${k} was added.`, 'The question asks for the number before anything was added.'),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [r1, r2] = ratiosIn(q.prompt.text);
    const k = Number(/(?:When|Adding) (\d+) (?:is added )?to each/.exec(q.prompt.text)?.[1]);
    if (r1?.length !== 2 || r2?.length !== 2 || !Number.isFinite(k)) return false;
    // Search the multiplier that gives the new ratio.
    for (let x = 1; x <= 1000; x++) {
      if (sameRatio([(r1[0] ?? 0) * x + k, (r1[1] ?? 0) * x + k], r2)) {
        const small = /smaller/.test(q.prompt.text);
        return shows(q, (small ? (r1[0] ?? 0) : (r1[1] ?? 0)) * x);
      }
    }
    return false;
  },
};

// ---------------------------------------------------------------- c1: incomes and expenditures in given ratios, equal savings

export const incomeSavingsTemplate: Template<McqQuestion> = {
  ...mcqMeta('income-expenditure-savings', 'c1', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const a = rng.int(2, 8);
    const b = rng.int(a + 1, 9);
    const c = rng.int(1, 8);
    const d = rng.int(c + 1, 9);
    if (!coprime(a, b) || !coprime(c, d) || a * d <= b * c || d - c === b - a) return null;
    // The one-multiplier slip needs income term > expenditure term for the person asked about.
    const askable = [a > c, b > d];
    if (!askable[0] && !askable[1]) return null;
    const askFirst = askable[0] && askable[1] ? rng.bool() : askable[0] === true;
    const [ti, te] = askFirst ? [a, c] : [b, d];
    const lo = Math.ceil(15000 / (ti * (d - c)) / 100) * 100;
    const hi = Math.floor(300000 / (ti * (d - c)) / 100) * 100;
    if (lo > hi) return null;
    const k = rng.step(lo, hi, 100);
    const x = (d - c) * k;
    const y = (b - a) * k;
    const save = k * (a * d - b * c);
    const [p1, p2] = people(rng, 2, PEOPLE) as [string, string];
    const T = askFirst ? p1 : p2;
    const income = ti * x;
    // Believable households: each saves at least a tenth and at most half of the income.
    if (save < 2000 || save > 0.5 * a * x || save < 0.1 * b * x) return null;
    const co = (n: number) => (n === 1 ? '' : String(n));
    const text = `The monthly incomes of ${p1} and ${p2} are in the ratio ${a}:${b}, and their monthly expenditures are in the ratio ${c}:${d}. Each of them saves ${rupees(save)} a month. What is ${T}’s monthly income?`;
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: ['Saving is income less expenditure.'],
      hints: [`Take the incomes as ${a}x and ${b}x and the expenditures as ${co(c)}y and ${d}y: two different multipliers.`, `Then ${a}x − ${co(c)}y = ${b}x − ${d}y = ${rupees(save)}.`],
      working: [
        { title: 'Equal savings', text: `${a}x − ${co(c)}y = ${b}x − ${d}y, so ${co(b - a)}x = ${co(d - c)}y` },
        { title: 'Solve', text: `x = ${rupees(x)}, y = ${rupees(y)}` },
        { title: `${T}’s income`, text: `${ti} × ${rupees(x)} = ${rupees(income)}` },
      ],
      explanation: `With incomes ${rupees(a * x)} and ${rupees(b * x)} and expenditures ${rupees(c * y)} and ${rupees(d * y)}, each saves ${rupees(save)}, so ${T}’s income is ${rupees(income)}.`,
      answer: income,
      errors: [
        err((ti * save) / (ti - te), 'Used one multiplier for both the incomes and the expenditures.', 'The incomes and the expenditures are two separate ratios, so each needs its own multiplier.', true),
        err((askFirst ? b : a) * x, `Gave ${askFirst ? p2 : p1}’s income.`, `The question asks for ${T}’s income.`),
        err(te * y, `Gave ${T}’s expenditure.`, `Income is expenditure plus the saving of ${rupees(save)}.`),
        err(x, 'Gave the multiplier x instead of the income.', `${T}’s income is ${ti}x, so x = ${rupees(x)} has to be multiplied by ${ti}.`),
      ],
      format: RUPEES,
    });
  }, 300),
  verify(q) {
    const [inc, exp] = ratiosIn(q.prompt.text);
    const save = rupeesIn(q.prompt.text)[0];
    const m = /incomes of (\S+) and (\S+) are/.exec(q.prompt.text);
    const T = /What is (\S+)’s monthly income\?/.exec(q.prompt.text)?.[1];
    if (inc?.length !== 2 || exp?.length !== 2 || save === undefined || !m || T === undefined) return false;
    const income = readNumber(answerText(q));
    const first = T === m[1];
    // Check the offered income: it fixes both incomes, the savings give both expenditures, and those must be in the stated ratio.
    const x = income / (first ? (inc[0] ?? 1) : (inc[1] ?? 1));
    const e1 = (inc[0] ?? 0) * x - save;
    const e2 = (inc[1] ?? 0) * x - save;
    return e1 > 0 && e2 > 0 && Math.abs(e1 * (exp[1] ?? 0) - e2 * (exp[0] ?? 0)) < 1e-6;
  },
};

// ---------------------------------------------------------------- c2: what to add so a ratio becomes a duplicate ratio

export const addToDuplicateTemplate: Template<McqQuestion> = {
  ...mcqMeta('add-to-reach-duplicate', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const m = rng.int(1, 3);
    const n = rng.int(2, 4);
    if (m >= n || !coprime(m, n)) return null;
    // Half the time x is a multiple of n², so the "first term only" slip is a whole number too.
    const x = rng.bool() ? n * n * rng.int(1, 2) : rng.int(2, 20);
    const k = rng.int(Math.ceil((x + 1) / (m * m)), Math.ceil((x + 1) / (m * m)) + 3);
    const p = m * m * k - x;
    const q = n * n * k - x;
    if (p <= 0 || q <= 0 || q > 150 || !coprime(p, q)) return null;
    const text = rng.pick([
      `What number must be added to each term of the ratio ${p}:${q} to make it equal to the duplicate ratio of ${m}:${n}?`,
      `${person(rng)} adds the same number to each term of the ratio ${p}:${q}, and the result equals the duplicate ratio of ${m}:${n}. What number was added?`,
    ]);
    return numericMcq(rng, {
      prompt: rich(text),
      conventions: [WHOLE],
      hints: [`The duplicate ratio of ${m}:${n} is ${m * m}:${n * n}.`, `Solve (${p} + x) : (${q} + x) = ${m * m}:${n * n} by cross-multiplying.`],
      working: [
        { title: 'Duplicate ratio', text: `${m}²:${n}² = ${m * m}:${n * n}` },
        { title: 'Equation', text: `${n * n}(${p} + x) = ${m * m}(${q} + x)` },
        { title: 'Solve', text: `${n * n - m * m}x = ${m * m * q - n * n * p}, so x = ${x}` },
      ],
      explanation: `Adding ${x} gives ${p + x}:${q + x}, which is ${m * m}:${n * n}, the duplicate ratio of ${m}:${n}.`,
      answer: x,
      errors: [
        err(whole((m * q - n * p) / (n - m)), `Used ${m}:${n} itself instead of its duplicate ratio.`, `The duplicate ratio of ${m}:${n} is ${m * m}:${n * n}.`, true),
        err(whole((m ** 3 * q - n ** 3 * p) / (n ** 3 - m ** 3)), `Used the triplicate ratio ${m ** 3}:${n ** 3}.`, 'Duplicate means squared, not cubed.'),
        err(whole((m * m * q) / (n * n) - p), 'Added the number to the first term only.', `The same number is added to both terms: (${p} + x) : (${q} + x).`),
        err(whole((m * m * q - n * n * p) / (n * n + m * m)), 'Divided by the sum of the squares instead of their difference.', `Collecting the x terms gives (${n * n} − ${m * m})x, so divide by ${n * n - m * m}.`),
        err(p + x, 'Gave the first term of the new ratio, not the number added.', `The new ratio is ${p + x}:${q + x}; the number added is the difference from ${p}.`),
        err(q + x, 'Gave the second term of the new ratio, not the number added.', `The number added is the difference between ${q + x} and ${q}.`),
      ],
      format: COUNT,
    });
  }, 40),
  verify(q) {
    const [r, base] = ratiosIn(q.prompt.text);
    if (r?.length !== 2 || base?.length !== 2) return false;
    const target = [(base[0] ?? 0) ** 2, (base[1] ?? 0) ** 2];
    for (let x = 1; x <= 1000; x++) if (sameRatio([(r[0] ?? 0) + x, (r[1] ?? 0) + x], target)) return shows(q, x);
    return false;
  },
};

// ---------------------------------------------------------------- c3: the missing ratio in a compound

export const missingRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('missing-ratio-in-compound', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const t = Array.from({ length: 6 }, () => rng.int(1, 9));
    const [a, b, c, d, x, y] = t as [number, number, number, number, number, number];
    if (a === b || c === d || x === y || !coprime(a, b) || !coprime(c, d) || !coprime(x, y)) return null;
    const [P, Q] = lowest([a * c * x, b * d * y]) as [number, number];
    if (P > 200 || Q > 200 || P === Q) return null;
    const text = rng.pick([
      `The ratio compounded of ${a}:${b}, ${c}:${d} and a third ratio is ${P}:${Q}. What is the third ratio?`,
      `${person(rng)} compounds ${a}:${b} and ${c}:${d} with an unknown ratio and gets ${P}:${Q}. What is the unknown ratio?`,
    ]);
    return ratioMcq(rng, {
      prompt: rich(text),
      conventions: [LOWEST],
      hints: [`Compounding multiplies: (${a} × ${c} × p) : (${b} × ${d} × q) = ${P}:${Q}.`, `So p:q = ${P} × ${b * d} : ${Q} × ${a * c}.`],
      working: [
        { title: 'Known ratios compounded', text: `${a * c}:${b * d}` },
        { title: 'Divide them out', text: `p:q = ${P} × ${b * d} : ${Q} × ${a * c} = ${P * b * d}:${Q * a * c}` },
        { title: 'Lowest terms', text: ratio(x, y) },
      ],
      explanation: `Compounding ${a}:${b}, ${c}:${d} and ${ratio(x, y)} gives ${a * c * x}:${b * d * y}, which is ${P}:${Q}.`,
      correct: ratio(x, y),
      errors: [
        err(ratio(P * a * c, Q * b * d), 'Multiplied by the known ratios instead of dividing by them.', 'The known ratios are already inside the compound, so they are divided out.', true),
        err(ratio(y, x), 'Turned the missing ratio upside down.', `Divide ${P}:${Q} by the known ratios, keeping the terms in order.`),
        err(ratio(P * b, Q * a), `Divided by ${a}:${b} only and forgot ${c}:${d}.`, 'Both known ratios have to be divided out.'),
        err(ratio(P, Q), 'Gave the compounded ratio itself.', 'The question asks for the ratio that was compounded with the two known ones.'),
      ],
    });
  }, 40),
  verify(q) {
    const rs = ratiosIn(q.prompt.text);
    const [r1, r2, total] = rs;
    const ans = answerRatio(answerText(q));
    if (r1?.length !== 2 || r2?.length !== 2 || total?.length !== 2 || ans.length !== 2) return false;
    // Compound the offered answer with the two known ratios; it must give the stated result.
    const got = new Fraction(r1[0] ?? 0, r1[1] ?? 1).mul(new Fraction(r2[0] ?? 0, r2[1] ?? 1)).mul(new Fraction(ans[0] ?? 0, ans[1] ?? 1));
    return got.eq(new Fraction(total[0] ?? 0, total[1] ?? 1)) && ans.join(':') === ratio(...ans);
  },
};
