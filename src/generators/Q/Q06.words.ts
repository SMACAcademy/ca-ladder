/**
 * Q06 recognition templates (c1): the vocabulary of time value, which value a situation calls for,
 * and which expression gives it. Each verify classifies the prompt or evaluates the offered
 * expressions on its own, without the generator's tables.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import { fvBySteps, pvBySteps } from './Q06.math';
import {
  DUE,
  FIRMS,
  ORDINARY,
  YEARLY,
  answerText,
  count,
  err,
  mcqMeta,
  near,
  person,
  rupees,
  textMcq,
  withRetries,
  yearRate,
  years,
  type McqBody,
} from './Q06.shared';

// ---------------------------------------------------------------- c1: what a term means

interface Term {
  term: string;
  definition: string;
  /** The term a learner most often mixes this one up with. */
  confused: string;
  /** Words that appear in this definition and in no other. */
  marker: RegExp;
}

const TERMS: Term[] = [
  {
    term: 'Annuity',
    definition: 'A series of equal payments made at equal intervals of time.',
    confused: 'Perpetuity',
    marker: /equal payments made at equal intervals/,
  },
  {
    term: 'Ordinary annuity',
    definition: 'An annuity whose payments are made at the end of each period.',
    confused: 'Annuity due',
    marker: /made at the end of each period/,
  },
  {
    term: 'Annuity due',
    definition: 'An annuity whose payments are made at the beginning of each period.',
    confused: 'Ordinary annuity',
    marker: /made at the beginning of each period/,
  },
  {
    term: 'Perpetuity',
    definition: 'An annuity whose payments go on for ever.',
    confused: 'Annuity',
    marker: /go on for ever/,
  },
  {
    term: 'Sinking fund',
    definition: 'A fund built up by regular deposits, with interest, to meet a known sum needed at a future date.',
    confused: 'Future value',
    marker: /known sum needed at a future date/,
  },
  {
    term: 'Present value',
    definition: 'The sum which, invested today at the given rate, would grow to a stated future amount.',
    confused: 'Future value',
    marker: /invested today at the given rate/,
  },
  {
    term: 'Future value',
    definition: 'What a sum, or a series of payments, will have grown to with interest by a later date.',
    confused: 'Present value',
    marker: /will have grown to with interest/,
  },
  {
    term: 'Net present value',
    definition: 'The present value of a project’s cash inflows less the present value of its cash outflows.',
    confused: 'Present value',
    marker: /cash inflows less the present value/,
  },
  {
    term: 'Discount factor',
    definition: 'The present value of ₹ 1 receivable at the end of a stated number of periods.',
    confused: 'Present value',
    marker: /of ₹ 1 receivable at the end/,
  },
];

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const definitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('definition-mcq', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const others = rng.shuffle(TERMS.filter((t) => t.term !== target.term));
    const where = rng.pick(['a pension leaflet', 'a loan agreement', 'a project report', 'a revision sheet', 'an insurance brochure', 'a fund’s fact sheet']);
    const errors = others.map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${lowerFirst(t.definition)}`,
        t.term === target.confused ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `${who} reads this line in ${where}: “${target.definition}” Which term does it describe?`,
          `Which term matches this description, found by ${who} in ${where}?\n\n${target.definition}`,
        ])
      : rng.pick([
          `${who} meets the term “${target.term}” in ${where}. What does it mean?`,
          `In ${where}, ${who} sees the term “${target.term}”. Which description fits?`,
        ]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [],
      hints: [
        askTerm
          ? 'Ask what the description is about: a series of payments, their timing, a fund, or a value at a date.'
          : 'Picture a small example with rupees and dates.',
      ],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => TERMS.filter((t) => t.marker.test(s)).map((t) => t.term);
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).join() === named.term;
    return byMarker(q.prompt.text).join() === answer;
  },
};

// ---------------------------------------------------------------- c1: which value the situation calls for

type Need = 'fv-ord' | 'pv-ord' | 'fv-due' | 'pv-due' | 'pv-perp' | 'pv-single';

const NEED_TEXT: Record<Need, string> = {
  'fv-ord': 'Future value of an ordinary annuity',
  'pv-ord': 'Present value of an ordinary annuity',
  'fv-due': 'Future value of an annuity due',
  'pv-due': 'Present value of an annuity due',
  'pv-perp': 'Present value of a perpetuity',
  'pv-single': 'Present value of a single sum',
};

/** Timing words: 'at the end of every', 'at the start of every', 'for ever', 'a single payment'. */
const TIMING = { end: /at the end of every/, start: /at the start of every/, ever: /for ever/, single: /a single payment/ };
/** Question words: 'today' asks for a present value; 'when the term ends' asks for a future value. */
const ASK = { pv: /today/, fv: /when the term ends/ };

export const situationTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-value-needed', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const firm = rng.pick(FIRMS);
    const a = rng.step(2000, 50000, 500);
    const n = rng.int(3, 10);
    const r = rng.pick([6, 8, 9, 10, 12]);
    const need = rng.pick<Need>(['fv-ord', 'pv-ord', 'fv-due', 'pv-due', 'pv-perp', 'pv-single']);
    const scenes: Record<Need, string[]> = {
      'fv-ord': [
        `${who} puts ${rupees(a)} into a recurring deposit at the end of every year for ${years(n)}. How much will the account hold when the term ends?`,
        `${firm} transfers ${rupees(a)} to a reserve account at the end of every year for ${years(n)}. What will the reserve hold when the term ends?`,
      ],
      'pv-ord': [
        `${who} will receive a pension of ${rupees(a)} at the end of every year for ${years(n)}. What is the pension worth today?`,
        `${firm} will repay a loan by paying ${rupees(a)} at the end of every year for ${years(n)}. What sum does that repay in today’s money?`,
      ],
      'fv-due': [
        `${who} pays a premium of ${rupees(a)} into a savings plan at the start of every year for ${years(n)}. How much will the plan hold when the term ends?`,
        `${firm} deposits ${rupees(a)} in a fund at the start of every year for ${years(n)}. What will the fund hold when the term ends?`,
      ],
      'pv-due': [
        `${who} rents out a shop for ${years(n)}, the rent of ${rupees(a)} a year being received at the start of every year. What is the rent worth today?`,
        `${firm} takes a machine on lease for ${years(n)}, paying ${rupees(a)} at the start of every year. What is the lease worth today?`,
      ],
      'pv-perp': [
        `A trust wants to award a prize of ${rupees(a)} every year for ever, the first award one year from now. What must it invest today?`,
        `${who} wants to endow a scholarship of ${rupees(a)} a year that will be paid for ever, starting one year from now. What sum is needed today?`,
      ],
      'pv-single': [
        `${who} will receive a single payment of ${rupees(a)} at the end of ${years(n)}. What is it worth today?`,
        `${firm} is owed a single payment of ${rupees(a)} due in ${years(n)}. What is that debt worth today?`,
      ],
    };
    const keyOf: Record<Need, Need> = {
      'fv-ord': 'pv-ord',
      'pv-ord': 'fv-ord',
      'fv-due': 'fv-ord',
      'pv-due': 'pv-ord',
      'pv-perp': 'pv-ord',
      'pv-single': 'pv-ord',
    };
    const why: Record<Need, string> = {
      'fv-ord': 'The payments come at the end of each year and the question asks what they will have grown to.',
      'pv-ord': 'The payments come at the end of each year and the question asks for their value today.',
      'fv-due': 'The payments come at the start of each year and the question asks what they will have grown to.',
      'pv-due': 'The payments come at the start of each year and the question asks for their value today.',
      'pv-perp': 'The payments never stop and the question asks for their value today.',
      'pv-single': 'There is one payment, not a series, and the question asks for its value today.',
    };
    const slip: Record<Need, string> = {
      'fv-ord': 'Used a future value although the question asks for a value today, or the reverse.',
      'pv-ord': 'Used a present value although the question asks for a later value, or the reverse.',
      'fv-due': 'Missed whether the payments come at the start or the end of each period.',
      'pv-due': 'Missed whether the payments come at the start or the end of each period.',
      'pv-perp': 'Missed that the payments go on for ever.',
      'pv-single': 'Treated a single payment as a series of payments.',
    };
    const errors: CommonError<string>[] = rng.shuffle((Object.keys(NEED_TEXT) as Need[]).filter((k) => k !== need)).map((k) =>
      err(
        NEED_TEXT[k],
        k === keyOf[need] ? slip[need] : `Chose the ${lowerFirst(NEED_TEXT[k])}.`,
        why[need],
        k === keyOf[need] ? true : undefined,
      ),
    );
    return textMcq(rng, {
      prompt: rich(`${rng.pick(scenes[need])} Which value answers the question? (The rate is ${yearRate(r)}.)`),
      conventions: [YEARLY],
      hints: ['When does each payment fall: at the start of each period, at the end, for ever, or only once?', 'Is the value wanted today or when the term ends?'],
      working: [
        { title: 'Timing of the payments', text: need.endsWith('due') ? 'At the start of each year: an annuity due.' : need === 'pv-perp' ? 'Every year without end: a perpetuity.' : need === 'pv-single' ? 'One payment only: a single sum.' : 'At the end of each year: an ordinary annuity.' },
        { title: 'Date of the value', text: need.startsWith('fv') ? 'When the term ends: a future value.' : 'Today: a present value.' },
      ],
      explanation: `${why[need]} So the question needs the ${lowerFirst(NEED_TEXT[need])}.`,
      correct: NEED_TEXT[need],
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const pv = ASK.pv.test(t);
    const fv = ASK.fv.test(t);
    if (pv === fv) return false;
    const hits: Need[] = [];
    if (TIMING.end.test(t)) hits.push(pv ? 'pv-ord' : 'fv-ord');
    if (TIMING.start.test(t)) hits.push(pv ? 'pv-due' : 'fv-due');
    if (TIMING.ever.test(t) && pv) hits.push('pv-perp');
    if (TIMING.single.test(t) && pv) hits.push('pv-single');
    return hits.length === 1 && answerText(q) === NEED_TEXT[hits[0] as Need];
  },
};

// ---------------------------------------------------------------- c1: which expression gives the value

type Form = 'fv-ord' | 'pv-ord' | 'fv-due' | 'pv-due' | 'sinking';

const dec = (x: number) => String(roundTo(x, 6));
const amt = (p: number) => `₹ ${count(p)}`;
const fvExpr = (p: number, i: number, n: number, times?: number) => `${amt(p)} × [(${dec(1 + i)})^${n} − 1] ÷ ${dec(i)}${times === undefined ? '' : ` × ${dec(times)}`}`;
const pvExpr = (p: number, i: number, n: number, times?: number) => `${amt(p)} × [1 − (${dec(1 + i)})^-${n}] ÷ ${dec(i)}${times === undefined ? '' : ` × ${dec(times)}`}`;
const sfExpr = (p: number, i: number, n: number) => `${amt(p)} × ${dec(i)} ÷ [(${dec(1 + i)})^${n} − 1]`;
const loanExpr = (p: number, i: number, n: number) => `${amt(p)} × ${dec(i)} ÷ [1 − (${dec(1 + i)})^-${n}]`;
const timesN = (p: number, n: number) => `${amt(p)} × ${n}`;
const overN = (p: number, n: number) => `${amt(p)} ÷ ${n}`;
const single = (p: number, i: number, k: number) => `${amt(p)} × (${dec(1 + i)})^${k}`;

/** Value of an offered expression, or NaN when it is not in a recognised form. */
export function evaluate(expr: string): number {
  const n = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
  let m = /^₹ ([\d,]+) × \[\(([\d.]+)\)\^(\d+) − 1\] ÷ ([\d.]+)(?: × ([\d.]+))?$/.exec(expr);
  if (m) return (n(m[1]) * (n(m[2]) ** n(m[3]) - 1)) / n(m[4]) * (m[5] === undefined ? 1 : n(m[5]));
  m = /^₹ ([\d,]+) × \[1 − \(([\d.]+)\)\^-(\d+)\] ÷ ([\d.]+)(?: × ([\d.]+))?$/.exec(expr);
  if (m) return (n(m[1]) * (1 - n(m[2]) ** -n(m[3]))) / n(m[4]) * (m[5] === undefined ? 1 : n(m[5]));
  m = /^₹ ([\d,]+) × ([\d.]+) ÷ \[\(([\d.]+)\)\^(\d+) − 1\]$/.exec(expr);
  if (m) return (n(m[1]) * n(m[2])) / (n(m[3]) ** n(m[4]) - 1);
  m = /^₹ ([\d,]+) × ([\d.]+) ÷ \[1 − \(([\d.]+)\)\^-(\d+)\]$/.exec(expr);
  if (m) return (n(m[1]) * n(m[2])) / (1 - n(m[3]) ** -n(m[4]));
  m = /^₹ ([\d,]+) × (\d+)$/.exec(expr);
  if (m) return n(m[1]) * n(m[2]);
  m = /^₹ ([\d,]+) ÷ (\d+)$/.exec(expr);
  if (m) return n(m[1]) / n(m[2]);
  m = /^₹ ([\d,]+) × \(([\d.]+)\)\^(-?\d+)$/.exec(expr);
  if (m) return n(m[1]) * n(m[2]) ** Number(m[3]);
  return NaN;
}

export const formulaTemplate: Template<McqQuestion> = {
  ...mcqMeta('rule-identify-formula', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = person(rng);
    const firm = rng.pick(FIRMS);
    const form = rng.pick<Form>(['fv-ord', 'pv-ord', 'fv-due', 'pv-due', 'sinking']);
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const i = r / 100;
    const n = rng.int(3, 10);
    const a = form === 'sinking' ? rng.step(100000, 2000000, 50000) : rng.step(5000, 100000, 1000);
    let text: string;
    let correct: string;
    let errors: CommonError<string>[];
    switch (form) {
      case 'fv-ord':
        text = `${who} deposits ${rupees(a)} at the end of each year for ${years(n)} at ${yearRate(r)}. Which expression gives the balance just after the last deposit?`;
        correct = fvExpr(a, i, n);
        errors = [
          err(pvExpr(a, i, n), 'Used the present-value formula for a future value.', 'The question asks what the deposits will have grown to, so the factor is [(1 + i)^n − 1] ÷ i.', true),
          err(fvExpr(a, i, n, 1 + i), 'Treated the deposits as made at the start of each year.', 'End-of-year deposits form an ordinary annuity; the extra × (1 + i) belongs to an annuity due.'),
          err(timesN(a, n), 'Added the deposits and left out the interest.', 'Each deposit except the last earns compound interest.'),
          err(single(a, i, n), 'Grew one deposit for the whole term.', `There are ${n} deposits, not one.`),
        ];
        break;
      case 'pv-ord':
        text = `${firm} will receive ${rupees(a)} at the end of each year for ${years(n)}. At ${yearRate(r)}, which expression gives the value of these receipts today?`;
        correct = pvExpr(a, i, n);
        errors = [
          err(fvExpr(a, i, n), 'Used the future-value formula for a present value.', 'The value today discounts each receipt, so the factor is [1 − (1 + i)^−n] ÷ i.', true),
          err(pvExpr(a, i, n, 1 + i), 'Treated the receipts as coming at the start of each year.', 'End-of-year receipts form an ordinary annuity; the extra × (1 + i) belongs to an annuity due.'),
          err(timesN(a, n), 'Added the receipts without discounting them.', 'A rupee received later is worth less today.'),
          err(single(a, i, -n), 'Discounted one receipt only.', `There are ${n} receipts, one at the end of each year.`),
        ];
        break;
      case 'fv-due':
        text = `${who} pays ${rupees(a)} into a plan at the beginning of each year for ${years(n)} at ${yearRate(r)}. Which expression gives the value of the plan at the end of year ${n}?`;
        correct = fvExpr(a, i, n, 1 + i);
        errors = [
          err(fvExpr(a, i, n), 'Left out the extra year of growth of an annuity due.', 'Each payment is made a year earlier than in an ordinary annuity, so the whole value grows by one more factor of (1 + i).', true),
          err(pvExpr(a, i, n, 1 + i), 'Used the present-value formula for a future value.', 'The question asks for the value at the end of the term.'),
          err(timesN(a, n), 'Added the payments and left out the interest.', 'Every payment earns compound interest until the end of the term.'),
        ];
        break;
      case 'pv-due':
        text = `${firm} leases a godown for ${years(n)}, paying ${rupees(a)} at the beginning of each year. At ${yearRate(r)}, which expression gives the value of the lease payments today?`;
        correct = pvExpr(a, i, n, 1 + i);
        errors = [
          err(pvExpr(a, i, n), 'Treated the payments as made at the end of each year.', 'The first payment is made today and is not discounted, so the ordinary value is multiplied by (1 + i).', true),
          err(fvExpr(a, i, n, 1 + i), 'Used the future-value formula for a present value.', 'The question asks for the value today.'),
          err(timesN(a, n), 'Added the payments without discounting them.', 'Payments made later are worth less today.'),
        ];
        break;
      case 'sinking':
        text = `${firm} must repay ${rupees(a)} of debentures at the end of ${years(n)} and will build a sinking fund by equal deposits at the end of each year, invested at ${yearRate(r)}. Which expression gives each deposit?`;
        correct = sfExpr(a, i, n);
        errors = [
          err(overN(a, n), 'Divided the sum needed by the number of years, ignoring interest.', 'The deposits earn interest, so each deposit can be less than an equal share of the sum.', true),
          err(loanExpr(a, i, n), 'Used the present-value factor, as for a loan instalment.', 'The fund must reach the sum at the end, so the future-value factor [(1 + i)^n − 1] is used.'),
          err(single(a, i, -n), 'Gave the single sum to invest today instead of a yearly deposit.', 'The fund is built by a deposit every year.'),
        ];
        break;
    }
    return textMcq(rng, {
      prompt: rich(text),
      conventions: [YEARLY, form.endsWith('due') ? DUE : ORDINARY],
      hints: ['Is the value wanted at the end of the term or today?', 'Do the payments come at the start or the end of each year?'],
      working: [
        { title: 'Rate as a decimal', text: `i = ${r}% = ${dec(i)}; n = ${n}` },
        { title: 'Expression', text: correct },
      ],
      explanation: `The expression is ${correct}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const a = Number((/₹ ([\d,]+)/.exec(t)?.[1] ?? '').replace(/,/g, ''));
    const n = Number(/for (\d+) years?/.exec(t)?.[1] ?? /end of (\d+) years?/.exec(t)?.[1]);
    const r = Number(/([\d.]+)% a year/.exec(t)?.[1]);
    const due = /beginning of each year/.test(t);
    let expected = NaN;
    if (/sinking fund/.test(t)) expected = a / fvBySteps(1, r, n);
    else if (/today/.test(t)) expected = pvBySteps(a, r, n, due);
    else expected = fvBySteps(a, r, n, due);
    const hits = q.options.filter((o) => near(evaluate(o.text), expected, 1e-6 * expected));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};
