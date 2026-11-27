/**
 * E17 numeric templates: the equation of exchange, the Cambridge equation, Keynes's three motives
 * added up, speculative balances across wealth-holders, the square root rule and Friedman's wealth.
 * Every wrong option is the exact result of a named slip. Each verify reads the printed table and
 * checks the answer by the opposite route: it puts the answer back into the identity and tests the
 * balance, rather than repeating the generator's division.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { cambridgePrice, cashBalanceDemand, friedmanWealth, priceLevelExpanded, squareRootWithdrawal, transactionsVelocity } from './E17.math';
import {
  CAMBRIDGE_RULE,
  CRORE,
  FIGURE,
  FISHER_EXPANDED_RULE,
  FISHER_RULE,
  ILLUSTRATIVE,
  PEOPLE,
  PRICE,
  RUPEES,
  SQUARE_ROOT_RULE,
  answerText,
  count,
  crore,
  economy,
  err,
  given,
  mcqMeta,
  numericMcq,
  person,
  readNumber,
  withRetries,
  type McqBody,
} from './E17.shared';

const HEAD = ['Item', 'Value'];
const near = (a: number, b: number, tol: number) => Math.abs(a - b) <= tol;
const whole = (n: number) => Math.abs(n - Math.round(n)) < 1e-6;
const rs = (n: number) => RUPEES.text(n);
const two = (x: number) => x.toFixed(2);

// ---------------------------------------------------------------- c3: Fisher

const F = {
  M: 'Money in circulation (M)',
  V: 'Velocity of money in circulation (V)',
  P: 'Average price level (P)',
  T: 'Number of transactions in the year (T)',
  credit: 'Credit money (M′)',
  creditV: 'Velocity of credit money (V′)',
  up: 'Rise in M',
  upT: 'Rise in T',
} as const;

export const fisherVelocityTemplate: Template<McqQuestion> = {
  ...mcqMeta('fisher-velocity', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const M = rng.step(2000, 12000, 500);
    const V = rng.int(3, 9);
    const P = rng.pick([2, 3, 4, 5, 8]);
    const T = (M * V) / P;
    if (!Number.isInteger(T)) return null;
    const answer = transactionsVelocity(M, P, T);
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} has these yearly figures for the imaginary economy of ${economy(rng)}. What is the transactions velocity of money?`, [
        table(HEAD, [
          [F.M, crore(M)],
          [F.P, `₹ ${P}`],
          [F.T, `${count(T)} crore`],
        ]),
      ]),
      conventions: [FISHER_RULE, ILLUSTRATIVE],
      hints: ['Rearrange MV = PT so that V stands alone.'],
      working: [{ title: 'Velocity', text: `V = PT ÷ M = ₹ ${P} × ${count(T)} crore ÷ ${crore(M)} = ${answer}` }],
      explanation: `The value of transactions is ₹ ${P} × ${count(T)} crore = ${crore(P * T)}. Money of ${crore(M)} must change hands ${answer} times in the year to carry it.`,
      answer,
      errors: [
        err(T / M, 'Left the price level out and worked T ÷ M.', 'Money pays for the value of transactions, PT, not their number alone.', true),
        err((P * M) / T, 'Swapped M and T and worked PM ÷ T.', 'M belongs under PT: V = PT ÷ M.'),
        err(M / T, 'Left P out and turned the fraction over.', 'V is the value of transactions divided by the money stock.'),
        err(P + T / M, 'Added P to T ÷ M instead of multiplying.', 'P and T are multiplied to give the value of transactions.'),
      ],
      format: FIGURE,
    });
  }),
  verify(q) {
    const V = readNumber(answerText(q));
    return near(given(q, F.M) * V, given(q, F.P) * given(q, F.T), 1e-6);
  },
};

export const fisherExpandedTemplate: Template<McqQuestion> = {
  ...mcqMeta('fisher-expanded', 'c3', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const M = rng.step(2000, 10000, 500);
    const V = rng.int(3, 8);
    const credit = rng.step(1500, 8000, 500);
    const creditV = rng.int(2, 6);
    const P = rng.pick([4, 5, 6, 8, 10, 12, 15, 16, 20]);
    const value = M * V + credit * creditV;
    const T = value / P;
    if (!Number.isInteger(T) || V === creditV) return null;
    const answer = priceLevelExpanded(M, V, credit, creditV, T);
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} is given these yearly figures for the imaginary economy of ${economy(rng)}, which uses both currency and bank deposits. What is the average price level?`, [
        table(HEAD, [
          [F.M, crore(M)],
          [F.V, String(V)],
          [F.credit, crore(credit)],
          [F.creditV, String(creditV)],
          [F.T, `${count(T)} crore`],
        ]),
      ]),
      conventions: [FISHER_EXPANDED_RULE, ILLUSTRATIVE],
      hints: ['Work out the whole money flow MV + M′V′ before dividing by T.'],
      working: [
        { title: 'Money flow', text: `${crore(M)} × ${V} + ${crore(credit)} × ${creditV} = ${crore(M * V)} + ${crore(credit * creditV)} = ${crore(value)}` },
        { title: 'Price level', text: `P = ${crore(value)} ÷ ${count(T)} crore = ₹ ${answer}` },
      ],
      explanation: `The money flow of ${crore(value)} buys ${count(T)} crore transactions, so the average price level is ₹ ${answer}.`,
      answer,
      errors: [
        err((M * V) / T, 'Left credit money out and used MV alone.', 'The expanded equation counts bank deposits and their velocity as well.', true),
        err((M + credit) / T, 'Added the two stocks and left both velocities out.', 'Each stock of money works as many times as its velocity.'),
        err(((M + credit) * (V + creditV)) / T, 'Added the stocks and added the velocities before multiplying.', 'Each stock is multiplied by its own velocity, then the two products are added.'),
        err((credit * creditV) / T, 'Used credit money alone.', 'Currency and its velocity are part of the money flow too.'),
        err((M * creditV + credit * V) / T, 'Crossed the velocities.', 'V goes with M, and V′ goes with M′.'),
      ],
      format: PRICE,
    });
  }),
  verify(q) {
    const P = readNumber(answerText(q));
    const flow = given(q, F.M) * given(q, F.V) + given(q, F.credit) * given(q, F.creditV);
    return near(P * given(q, F.T), flow, 1e-6);
  },
};

export const fisherNewPriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('fisher-new-price', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const M = rng.step(2000, 12000, 500);
    const V = rng.int(3, 8);
    const P0 = rng.pick([10, 12, 15, 16, 20, 24, 25, 30, 40]);
    const T = (M * V) / P0;
    const a = rng.pick([10, 12, 15, 20, 25, 30]);
    const b = rng.pick([2, 4, 5, 6, 8, 10]);
    if (!Number.isInteger(T) || a <= b) return null;
    const up = (100 + a) / 100;
    const upT = (100 + b) / 100;
    const answer = (P0 * up) / upT;
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} studies the imaginary economy of ${economy(rng)}, where the money stock and the number of transactions both rise over a year and velocity does not change. What is the new average price level?`, [
        table(HEAD, [
          [F.M, crore(M)],
          [F.V, String(V)],
          [F.T, `${count(T)} crore`],
          [F.up, `${a}%`],
          [F.upT, `${b}%`],
        ]),
      ]),
      conventions: [FISHER_RULE, 'V stays constant.', 'Give the price correct to two decimal places.', ILLUSTRATIVE],
      hints: ['Find the old P first; M pushes it up and T pulls it down.'],
      working: [
        { title: 'Old price level', text: `P = MV ÷ T = ${crore(M)} × ${V} ÷ ${count(T)} crore = ₹ ${P0}` },
        { title: 'New price level', text: `₹ ${P0} × ${up} ÷ ${upT} = ${PRICE.text(answer)}` },
      ],
      explanation: `More money raises P in proportion, and more transactions lower it in proportion, so the new P is ₹ ${P0} × ${up} ÷ ${upT} = ${PRICE.text(answer)}.`,
      answer,
      errors: [
        err(P0 * up, 'Ignored the rise in transactions.', 'With more transactions, the same money flow is spread over more of them.', true),
        err(P0 * up * upT, 'Multiplied by the rise in T instead of dividing.', 'T is below the line: P = MV ÷ T.'),
        err(P0 / upT, 'Ignored the rise in money.', 'The rise in M is the main push on prices here.'),
        err((P0 * (100 + a + b)) / 100, 'Added the two percentages.', 'A rise in T works against a rise in M.'),
        err(P0 * up * up, 'Applied the rise in M twice.', 'The rise in M enters once; the second step should deal with T.'),
      ],
      format: PRICE,
      minGap: 0.015 * answer,
    });
  }),
  verify(q) {
    const newM = given(q, F.M) * (1 + given(q, F.up) / 100);
    const newT = given(q, F.T) * (1 + given(q, F.upT) / 100);
    return near(readNumber(answerText(q)) * newT, newM * given(q, F.V), 0.0051 * newT);
  },
};

// ---------------------------------------------------------------- c4: Cambridge

const C = {
  k: 'Share of nominal income held as money (k)',
  k1: 'k before the change',
  k2: 'k after the change',
  P: 'Price level (P, base year = 1.00)',
  Y: 'Real national income (Y)',
  Md: 'Money balances demanded (Md)',
  M: 'Money stock (M)',
} as const;

export const cambridgeDemandTemplate: Template<McqQuestion> = {
  ...mcqMeta('cambridge-demand', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([0.15, 0.2, 0.25, 0.3, 0.35, 0.4]);
    const P = rng.pick([1.1, 1.2, 1.25, 1.4, 1.5, 1.6, 1.8, 2]);
    const Y = rng.step(8000, 60000, 1000);
    const answer = cashBalanceDemand(k, P, Y);
    if (!whole(answer)) return null;
    const PY = P * Y;
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} has the figures below for the imaginary economy of ${economy(rng)}. Under the Cambridge approach, what is the demand for money balances?`, [
        table(HEAD, [
          [C.k, two(k)],
          [C.P, two(P)],
          [C.Y, crore(Y)],
        ]),
      ]),
      conventions: [CAMBRIDGE_RULE, ILLUSTRATIVE],
      hints: ['First turn real income into nominal income, PY.'],
      working: [
        { title: 'Nominal income', text: `PY = ${two(P)} × ${crore(Y)} = ${crore(PY)}` },
        { title: 'Demand for money', text: `Md = ${two(k)} × ${crore(PY)} = ${crore(answer)}` },
      ],
      explanation: `People hold ${two(k)} of nominal income of ${crore(PY)} as cash balances, which is ${crore(answer)}.`,
      answer,
      errors: [
        err(k * Y, 'Left the price level out and took k of real income.', 'k is a share of nominal income, PY.', true),
        err(PY, 'Stopped at nominal income.', 'Only the share k of nominal income is held as money.'),
        err((1 - k) * PY, 'Took the share not held as money.', 'k is the share held as cash balances; 1 − k is the rest.'),
        err((k * Y) / P, 'Divided by the price level.', 'Higher prices need more money, so P multiplies.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const Md = readNumber(answerText(q));
    return near(Md / given(q, C.k), given(q, C.P) * given(q, C.Y), 1e-6);
  },
};

export const cambridgeKTemplate: Template<McqQuestion> = {
  ...mcqMeta('cambridge-k', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45]);
    const P = rng.pick([1.2, 1.25, 1.4, 1.5, 1.6, 1.8, 2]);
    const Y = rng.step(8000, 60000, 1000);
    const Md = k * P * Y;
    if (!whole(Md)) return null;
    const PY = P * Y;
    const shown = Math.round(Md);
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} has these figures for the imaginary economy of ${economy(rng)}. What is the Cambridge k?`, [
        table(HEAD, [
          [C.Md, crore(shown)],
          [C.P, two(P)],
          [C.Y, crore(Y)],
        ]),
      ]),
      conventions: [CAMBRIDGE_RULE, 'Give k correct to two decimal places.', ILLUSTRATIVE],
      hints: ['k compares money balances with nominal income, not real income.'],
      working: [
        { title: 'Nominal income', text: `PY = ${two(P)} × ${crore(Y)} = ${crore(PY)}` },
        { title: 'Cambridge k', text: `k = ${crore(shown)} ÷ ${crore(PY)} = ${two(k)}` },
      ],
      explanation: `People hold ${crore(shown)} out of a nominal income of ${crore(PY)}, a share of ${two(k)}.`,
      answer: k,
      errors: [
        err(Md / Y, 'Divided by real income Y, not nominal income PY.', 'k is the share of nominal income held as money.', true),
        err(1 - k, 'Gave the share not held as money.', 'That is 1 − k, the part of income not held as cash balances.'),
        err(k / P, 'Divided by P once more after finding k.', 'P is used only to reach nominal income.'),
        err(PY / Md, 'Turned the fraction over.', 'k is money balances over nominal income.'),
      ],
      format: FIGURE,
    });
  }),
  verify(q) {
    const k = readNumber(answerText(q));
    return near(k * given(q, C.P) * given(q, C.Y), given(q, C.Md), 1e-6);
  },
};

export const cambridgePriceTemplate: Template<McqQuestion> = {
  ...mcqMeta('cambridge-price', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const [k1, k2] = rng.shuffle([0.2, 0.25, 0.3, 0.4, 0.5]) as [number, number];
    const P2 = rng.pick([1.2, 1.5, 1.6, 1.8, 2, 2.4, 3]);
    const Y = rng.step(8000, 60000, 2000);
    const M = k2 * P2 * Y;
    if (!whole(M)) return null;
    const shown = Math.round(M);
    const P1 = cambridgePrice(shown, k1, Y);
    const answer = cambridgePrice(shown, k2, Y);
    const direction = k2 > k1 ? 'rise' : 'fall';
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} studies the imaginary economy of ${economy(rng)}, where money demanded always equals the money stock. People’s habits change, so k moves as shown, while M and Y stay fixed. What is the price level after the ${direction} in k?`, [
        table(HEAD, [
          [C.M, crore(shown)],
          [C.Y, crore(Y)],
          [C.k1, two(k1)],
          [C.k2, two(k2)],
        ]),
      ]),
      conventions: [CAMBRIDGE_RULE, 'Md = M, so P = M ÷ kY.', 'Give P correct to two decimal places.', ILLUSTRATIVE],
      hints: ['Use the value of k that holds after the change.'],
      working: [{ title: 'New price level', text: `P = ${crore(shown)} ÷ (${two(k2)} × ${crore(Y)}) = ${two(answer)}` }],
      explanation: `With M and Y fixed, P moves against k: at k = ${two(k1)} P is ${two(P1)}, and at k = ${two(k2)} P is ${two(answer)}.`,
      answer,
      errors: [
        err(P1, 'Used k from before the change.', 'The question asks for P after the change in k.', true),
        err(shown / Y, 'Left k out and worked M ÷ Y.', 'Only the share k of nominal income is held as money.'),
        err((P1 * k2) / k1, 'Moved P the same way as k.', 'A higher k means less spending from the same M, so P moves the other way.'),
        err((shown * k2) / Y, 'Multiplied by k instead of dividing.', 'From M = kPY, k goes under M: P = M ÷ kY.'),
      ],
      format: FIGURE,
    });
  }),
  verify(q) {
    const P = readNumber(answerText(q));
    const kY = given(q, C.k2) * given(q, C.Y);
    return near(kY * P, given(q, C.M), 0.0051 * kY);
  },
};

// ---------------------------------------------------------------- c5: Keynes's motives added up

const K = {
  Y: 'National income (Y)',
  t: 'Share of income kept for transactions',
  p: 'Share of income kept for precautions',
  r: 'Current rate of interest',
} as const;

export const keynesTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('keynes-total', 'c5', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const Y = rng.step(20000, 80000, 1000);
    const t = rng.pick([15, 20, 25, 30]);
    const p = rng.pick([2, 4, 5, 6, 8, 10]);
    const low = rng.pick([3, 4, 5]);
    const rates = [low, low + 2, low + 4, low + 6];
    const s0 = rng.step(5000, 9000, 500);
    const d1 = rng.step(500, 1500, 250);
    const d2 = rng.step(500, 1500, 250);
    const d3 = rng.step(500, 1500, 250);
    const S = [s0, s0 - d1, s0 - d1 - d2, s0 - d1 - d2 - d3];
    const i = rng.int(0, 3);
    const spec = S[i] as number;
    const backwards = S[3 - i] as number;
    const incomeShare = ((t + p) * Y) / 100;
    const answer = incomeShare + spec;
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} applies the liquidity preference theory to the imaginary economy of ${economy(rng)}. What is the total demand for money? The second table gives speculative balances at each rate of interest.`, [
        table(HEAD, [
          [K.Y, crore(Y)],
          [K.t, `${t}%`],
          [K.p, `${p}%`],
          [K.r, `${rates[i]}%`],
        ]),
        table(['Rate of interest', 'Speculative balances (₹ crore)'], rates.map((r, n) => [`${r}%`, count(S[n] as number)])),
      ]),
      conventions: ['Total demand = transactions balances + precautionary balances + speculative balances.', 'Transactions and precautionary balances are taken as the stated shares of income, whatever the rate of interest.', ILLUSTRATIVE],
      hints: ['Two motives come from income; the third comes from the rate of interest.'],
      working: [
        { title: 'From income', text: `${t + p}% of ${crore(Y)} = ${crore(incomeShare)}` },
        { title: 'Speculative', text: `At ${rates[i]}% the table gives ${crore(spec)}` },
        { title: 'Total', text: `${crore(incomeShare)} + ${crore(spec)} = ${crore(answer)}` },
      ],
      explanation: `Income fixes ${crore(incomeShare)} of transactions and precautionary balances; the rate of ${rates[i]}% adds ${crore(spec)} of speculative balances.`,
      answer,
      errors: [
        err(incomeShare, 'Left speculative balances out.', 'Keynes’s third motive is held on top of the two that depend on income.', true),
        err((t * Y) / 100 + spec, 'Left precautionary balances out.', 'All three motives count towards the total.'),
        err(incomeShare + backwards, 'Read the speculative column from the wrong end.', 'The balance must be read on the row of the current rate.'),
        err(Y + spec, 'Added the whole income, not the shares of it.', 'Only the stated shares of income are held as money.'),
        err(incomeShare + S.reduce((a, b) => a + b, 0), 'Added every row of the speculative column.', 'Only one rate of interest holds at a time.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const r = given(q, K.r);
    const row = q.prompt.tables?.[1]?.rows.find((x) => x[0] === `${r}%`);
    const rest = readNumber(answerText(q)) - readNumber(row?.[1]);
    return near(rest / given(q, K.Y), (given(q, K.t) + given(q, K.p)) / 100, 1e-9);
  },
};

// ---------------------------------------------------------------- c6: speculative balances across holders

export const aggregateSpeculativeTemplate: Template<McqQuestion> = {
  ...mcqMeta('aggregate-speculative', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const rates = rng.shuffle([5, 6, 7, 8, 9, 10, 11, 12]);
    const current = rates[0] as number;
    const names = rng.shuffle([...PEOPLE]).slice(0, 5);
    const holders = names.map((name, n) => ({ name, critical: rates[n + 1] as number, wealth: rng.step(200000, 1500000, 50000) }));
    const inCash = holders.filter((h) => h.critical > current);
    if (inCash.length < 2 || inCash.length > 3) return null;
    const answer = inCash.reduce((a, h) => a + h.wealth, 0);
    const total = holders.reduce((a, h) => a + h.wealth, 0);
    const closest = inCash.reduce((a, h) => (h.critical < a.critical ? h : a));
    const largest = inCash.reduce((a, h) => (h.wealth > a.wealth ? h : a));
    return numericMcq(rng, {
      prompt: rich(`The current rate of interest is ${current}%. ${names[0]} and four other wealth-holders each compare it with their own critical rate, as Keynes describes. How much speculative cash do they hold in all?`, [
        table(['Wealth-holder', 'Wealth', 'Critical rate'], holders.map((h) => [h.name, rs(h.wealth), `${h.critical}%`])),
      ]),
      conventions: ['Each wealth-holder keeps all wealth in one form, cash or bonds, as Keynes’s typical individual does.'],
      hints: ['Who expects the rate of interest to rise from here?'],
      working: [
        { title: 'Rule', text: 'A current rate below the critical rate means a rise in the rate is expected, so wealth is held wholly in cash. A current rate above it means wholly bonds.' },
        { title: 'Add up', text: `Critical rate above ${current}%: ${inCash.map((h) => `${h.name} ${rs(h.wealth)}`).join(', ')}. Total ${rs(answer)}.` },
      ],
      explanation: `Only those whose critical rate is above ${current}% hold cash: ${rs(answer)} in all. Each holder jumps between all cash and all bonds, yet across holders the total falls gradually as the rate rises.`,
      answer,
      errors: [
        err(total - answer, 'Reversed the rule and counted those with a critical rate below the current rate.', 'A current rate above the critical rate leads to bonds, not cash.', true),
        err(total, 'Counted everyone’s wealth as cash.', 'Those whose critical rate is below the current rate hold only bonds.'),
        err(answer - closest.wealth, `Left out ${closest.name}, whose critical rate is the closest above the current rate.`, 'Any critical rate above the current rate leads to cash, however small the difference.'),
        err(largest.wealth, 'Took only the largest cash holder.', 'Aggregate speculative demand is the sum over all holders.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const current = Number(/rate of interest is ([\d.]+)%/.exec(q.prompt.text)?.[1]);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const bonds = rows.filter((r) => readNumber(r[2]) < current).reduce((a, r) => a + readNumber(r[1]), 0);
    const all = rows.reduce((a, r) => a + readNumber(r[1]), 0);
    return near(readNumber(answerText(q)) + bonds, all, 1e-6);
  },
};

// ---------------------------------------------------------------- c7: square root rule

const B = {
  Y: 'Income for the period (Y)',
  b: 'Broker’s fee for each transfer (b)',
  r: 'Interest rate for the period (r)',
  C: 'Cost-minimising withdrawal before the change',
  mY: 'Income is multiplied by',
  mb: 'Broker’s fee is multiplied by',
  mr: 'Interest rate is multiplied by',
} as const;

export const squareRootRuleTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-root-rule', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const C = rng.step(4000, 30000, 1000);
    const b = rng.pick([8, 10, 20, 25, 40, 50]);
    const pct = rng.pick([4, 5, 6, 8, 10, 12]);
    const r = pct / 100;
    const Y = (C * C * pct) / (200 * b);
    if (!Number.isInteger(Y) || Y % 100 !== 0 || Y < 120000 || Y > 5000000) return null;
    const answer = squareRootWithdrawal(b, Y, r);
    const inside = Math.round((200 * b * Y) / pct);
    return numericMcq(rng, {
      prompt: rich(`${person(rng)} moves income out of an interest-earning account in equal cash withdrawals, paying a broker’s fee for each transfer. By the inventory approach, what is the cost-minimising amount of each withdrawal?`, [
        table(HEAD, [
          [B.Y, rs(Y)],
          [B.b, rs(b)],
          [B.r, `${pct}%`],
        ]),
      ]),
      conventions: [SQUARE_ROOT_RULE],
      hints: ['Work out the whole of 2bY ÷ r first, and take the square root last.'],
      working: [
        { title: 'Inside the root', text: `2 × ${b} × ${count(Y)} ÷ ${r} = ${count(inside)}` },
        { title: 'Square root', text: `√${count(inside)} = ${rs(answer)}` },
      ],
      explanation: `The rule balances the fees on many small withdrawals against the interest lost on large ones, and gives ${rs(answer)}.`,
      answer,
      errors: [
        err(Math.sqrt((b * Y) / r), 'Left out the 2 under the root.', 'The rule is the square root of 2bY ÷ r.', true),
        err(Math.sqrt((2 * Y) / r), 'Left the broker’s fee out.', 'The fee is the reason not to make many withdrawals, so it stays in.'),
        err(Math.sqrt(2 * b * Y), 'Left the interest rate out.', 'The interest lost on cash is what limits the size of each withdrawal.'),
        err(Math.sqrt(2 * b * Y) / r, 'Took the square root before dividing by r.', 'r is inside the root with the rest.'),
        err(Math.sqrt((2 * b * Y) / pct), `Used ${pct} for r, not ${r}.`, 'r goes in as a decimal.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const C = readNumber(answerText(q));
    return near((C * C * given(q, B.r)) / 100, 2 * given(q, B.b) * given(q, B.Y), 1e-3);
  },
};

/** Multipliers of Y, b and r, and the multiple of C they lead to. */
const SCALES: [number, number, number, number][] = [
  [4, 1, 1, 2],
  [9, 1, 1, 3],
  [1, 4, 1, 2],
  [1, 9, 1, 3],
  [1, 1, 4, 0.5],
  [2, 2, 1, 2],
  [3, 3, 1, 3],
  [8, 1, 2, 2],
  [2, 1, 8, 0.5],
  [1, 2, 8, 0.5],
];

export const squareRootScaleTemplate: Template<McqQuestion> = {
  ...mcqMeta('square-root-scale', 'c7', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const C = rng.step(6000, 24000, 2000);
    const [mY, mb, mr, factor] = rng.pick(SCALES);
    const answer = C * factor;
    const inside = (mY * mb) / mr;
    return numericMcq(rng, {
      prompt: rich(`Under the square root rule, ${person(rng)} withdraws a cost-minimising amount of cash each time. The factors below change at once. What is the new cost-minimising withdrawal?`, [
        table(HEAD, [
          [B.C, rs(C)],
          [B.mY, String(mY)],
          [B.mb, String(mb)],
          [B.mr, String(mr)],
        ]),
      ]),
      conventions: [SQUARE_ROOT_RULE],
      hints: ['Everything sits under the root, so find what happens inside and then take the root.'],
      working: [
        { title: 'Inside the root', text: `2bY ÷ r is multiplied by ${mY} × ${mb} ÷ ${mr} = ${inside}` },
        { title: 'The withdrawal', text: `C is multiplied by √${inside} = ${factor}, giving ${rs(answer)}` },
      ],
      explanation: `Because of the square root, C changes by the root of the change inside it: ${rs(C)} × ${factor} = ${rs(answer)}.`,
      answer,
      errors: [
        err(C * inside, 'Forgot the square root and scaled C by the full change.', 'C moves by the square root of the change inside the root.', true),
        err(C / factor, 'Moved C the wrong way.', 'Y and b are on top of the fraction and r is below it.'),
        err(C, 'Left the withdrawal unchanged.', 'C depends on income, the fee and the rate of interest.'),
        err(C * Math.sqrt(2 * inside), 'Brought the 2 of the rule in a second time.', 'The 2 is already part of the old C and does not change.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const inside = (given(q, B.mY) * given(q, B.mb)) / given(q, B.mr);
    const ratio = readNumber(answerText(q)) / given(q, B.C);
    return near(ratio * ratio, inside, 1e-9);
  },
};

// ---------------------------------------------------------------- c8: Friedman's wealth

const W = {
  permanent: 'Permanent income',
  current: 'Current income',
  money: 'Return on money',
  bonds: 'Return on bonds',
  equity: 'Return on equity',
  physical: 'Return on physical capital',
  human: 'Return on human capital',
} as const;

export const friedmanWealthTemplate: Template<McqQuestion> = {
  ...mcqMeta('friedman-wealth', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const returns = [rng.int(1, 3), rng.int(6, 9), rng.int(10, 16), rng.int(7, 12), rng.int(8, 14)] as [number, number, number, number, number];
    const sum = returns.reduce((a, b) => a + b, 0);
    if (sum % 5 !== 0) return null;
    const avg = sum / 5;
    const wealth = rng.step(5000000, 20000000, 500000);
    const Yp = (wealth * avg) / 100;
    if (!Number.isInteger(Yp)) return null;
    const Yc = Yp + rng.pick([-1, 1]) * rng.step(50000, 150000, 10000);
    const answer = friedmanWealth(Yp, returns);
    return numericMcq(rng, {
      prompt: rich(`In Friedman’s restatement, total wealth drives the demand for money. Using the figures below for ${person(rng)}, what is total wealth?`, [
        table(HEAD, [
          [W.permanent, rs(Yp)],
          [W.current, rs(Yc)],
          [W.money, `${returns[0]}%`],
          [W.bonds, `${returns[1]}%`],
          [W.equity, `${returns[2]}%`],
          [W.physical, `${returns[3]}%`],
          [W.human, `${returns[4]}%`],
        ]),
      ]),
      conventions: ['Total wealth = permanent income ÷ the discount rate.', 'The discount rate is the simple average of the returns on the five asset classes.'],
      hints: ['Which income does Friedman use, and how is the discount rate formed?'],
      working: [
        { title: 'Discount rate', text: `(${returns.join(' + ')}) ÷ 5 = ${avg}%` },
        { title: 'Total wealth', text: `${rs(Yp)} ÷ ${avg}% = ${rs(answer)}` },
      ],
      explanation: `Friedman capitalises permanent income, not current income: ${rs(Yp)} at a discount rate of ${avg}% gives ${rs(answer)}.`,
      answer,
      errors: [
        err(Yc / (avg / 100), 'Used current income.', 'Friedman’s measure rests on permanent income, unlike the Keynesian use of current income.', true),
        err(Yp / (returns[1] / 100), 'Used the return on bonds alone.', 'The discount rate averages all five asset classes.'),
        err(Yp / (sum / 100), 'Added the returns without dividing by five.', 'The discount rate is the average of the five returns.'),
        err(Yp / (returns[2] / 100), 'Used the return on equity alone.', 'The discount rate averages all five asset classes.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const avg = (given(q, W.money) + given(q, W.bonds) + given(q, W.equity) + given(q, W.physical) + given(q, W.human)) / 5;
    return near((readNumber(answerText(q)) * avg) / 100, given(q, W.permanent), 1e-6);
  },
};
