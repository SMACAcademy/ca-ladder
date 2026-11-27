/**
 * E18 numeric templates: the measures M1 to M4 from their parts, reserve money from its sources,
 * high-powered money, the money multiplier and the money stock it supports, and the effect of an
 * open market operation, a change in the reserve ratio and a change in the public's cash holding.
 * Every wrong option is the exact result of a named slip. Each verify reads the printed table and
 * recomputes by the balance-sheet route (deposits first, then currency and reserves) or by adding
 * the parts afresh, not by the generator's formula.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { formatRupees, roundTo } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { depositsByRounds, highPoweredNeeded, moneyMultiplier, moneySupply, moneySupplyByBalances } from './E18.math';
import {
  CRORE,
  ILLUSTRATIVE,
  MULT,
  MULTIPLIER_RULE,
  MULT_2DP,
  NEAREST_CRORE,
  NO_EXCESS,
  RATIO_MEANING,
  answerText,
  crore,
  economy,
  err,
  mcqMeta,
  numericMcq,
  pc,
  person,
  r2,
  readNumber,
  roundSafe,
  withRetries,
  type McqBody,
  type OptionFormat,
} from './E18.shared';

const RUPEES: OptionFormat = {
  dp: 0,
  text: (n) => formatRupees(n),
  roundingNote: 'Amounts in the options are rounded to the nearest rupee.',
};

const CRORE_HEAD = ['Item', '₹ crore'];
const RATIO_HEAD = ['Ratio', 'Value'];
const FIGURES_IN_CRORE = 'All amounts are in ₹ crore.';

/** The value in the row of the prompt's tables whose first cell is `label`. */
function given(q: McqQuestion, label: string): number {
  for (const t of q.prompt.tables ?? []) {
    const row = t.rows.find((r) => r[0] === label);
    if (row) return readNumber(row[1]);
  }
  return NaN;
}

/** True when the answer option reads exactly as `format` shows `value`. */
const answerIs = (q: McqQuestion, format: OptionFormat, value: number) => Number.isFinite(value) && answerText(q) === format.text(value);

/** A ratio in hundredths, such as 0.15. */
const hundredths = (rng: Rng, lo: number, hi: number) => rng.int(lo, hi) / 100;

const crores = (rng: Rng, lo: number, hi: number, step: number) => rng.step(lo, hi, step);

// ---------------------------------------------------------------- c2: M1 and M2 from their parts

const L = {
  cash: 'Currency with the public',
  demand: 'Demand deposits with banks',
  other: '‘Other’ deposits with the RBI',
  poSavings: 'Savings deposits with post office savings banks',
  time: 'Time deposits with banks',
  poAll: 'Total deposits with post office savings organisations (excluding National Savings Certificates)',
  nsc: 'National Savings Certificates',
} as const;

interface Parts {
  cash: number;
  demand: number;
  other: number;
  poSavings: number;
  time: number;
  poAll: number;
  nsc: number;
}

function drawParts(rng: Rng): Parts {
  const cash = crores(rng, 18000, 60000, 250);
  const demand = crores(rng, 15000, 50000, 250);
  const other = crores(rng, 300, 2500, 50);
  const poSavings = crores(rng, 1500, 6000, 50);
  const time = crores(rng, 60000, 180000, 500);
  const poAll = poSavings + crores(rng, 4000, 15000, 50);
  const nsc = crores(rng, 2000, 9000, 50);
  return { cash, demand, other, poSavings, time, poAll, nsc };
}

/** The parts table, rows in the order given. */
const partsTable = (p: Parts, rows: (keyof Parts)[]) => table(CRORE_HEAD, rows.map((k) => [L[k], count0(p[k])]));
/** An amount in ₹ crore as a bare figure for a table cell: 12450 becomes '12,450'. */
const count0 = (n: number) => crore(n).replace(/^₹ /, '').replace(/ crore$/, '');

export const m1m2Template: Template<McqQuestion> = {
  ...mcqMeta('m1-m2-from-parts', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const p = drawParts(rng);
    const target = rng.pick(['M1', 'M2'] as const);
    const order = rng.shuffle<keyof Parts>(['cash', 'demand', 'other', 'poSavings', 'time']);
    const where = economy(rng);
    const m1 = p.cash + p.demand + p.other;
    const m2 = m1 + p.poSavings;
    const answer = target === 'M1' ? m1 : m2;
    const errors =
      target === 'M1'
        ? [
            err(p.cash + p.demand, 'Left out ‘other’ deposits with the RBI.', 'M1 is currency with the public + demand deposits with banks + ‘other’ deposits with the RBI.', true),
            err(m2, 'Added post office savings deposits, which gives M2.', 'Post office savings deposits enter at M2, not M1.'),
            err(m1 + p.time, 'Added time deposits, which gives M3.', 'Time deposits are less liquid and enter at M3, not M1.'),
            err(p.cash + p.demand + p.time, 'Counted time deposits instead of ‘other’ deposits with the RBI.', 'Only demand deposits and ‘other’ deposits with the RBI join currency in M1.'),
            err(p.cash + p.other, 'Left out demand deposits with banks.', 'Demand deposits are payable on demand and used for payments, so they are part of M1.'),
            err(p.demand + p.other, 'Left out currency with the public.', 'Currency with the public is the first part of every measure of money.'),
          ]
        : [
            err(m1 + p.time, 'Added time deposits with banks, which gives M3.', 'M2 is M1 + savings deposits with post office savings banks; bank time deposits make M3.', true),
            err(p.cash + p.demand + p.poSavings, 'Left out ‘other’ deposits with the RBI.', 'M2 starts from M1, which includes ‘other’ deposits with the RBI.'),
            err(m1, 'Stopped at M1.', 'M2 adds savings deposits with post office savings banks to M1.'),
            err(m1 + p.time + p.poSavings, 'Added both time deposits and post office savings deposits.', 'M2 adds only the post office savings deposits to M1.'),
          ];
    const parts = target === 'M1' ? `${crore(p.cash)} + ${crore(p.demand)} + ${crore(p.other)}` : `M1 ${crore(m1)} + ${crore(p.poSavings)}`;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `The figures below are for the imaginary economy of ${where}, measured as the RBI measures money in India. What is ${target}?`,
          `${person(rng)} is given these money-stock figures for ${where}. Using the RBI’s definitions, what is ${target}?`,
        ]),
        [partsTable(p, order)],
      ),
      conventions: [FIGURES_IN_CRORE],
      hints: [
        'M1 = currency with the public + demand deposits with banks + ‘other’ deposits with the RBI.',
        'M2 = M1 + savings deposits with post office savings banks; M3 = M1 + time deposits with banks.',
      ],
      working: [
        { title: 'M1', text: `${crore(p.cash)} + ${crore(p.demand)} + ${crore(p.other)} = ${crore(m1)}` },
        ...(target === 'M2' ? [{ title: 'M2', text: `${parts} = ${crore(m2)}` }] : []),
      ],
      explanation:
        target === 'M1'
          ? `M1, narrow money, is the most liquid money: currency with the public, demand deposits and ‘other’ deposits with the RBI, ${crore(m1)}. Time deposits and post office deposits come in later measures.`
          : `M2 is M1 plus savings deposits with post office savings banks: ${crore(m2)}. Bank time deposits are added in M3, not M2.`,
      answer,
      errors,
      format: CRORE,
    });
  }),
  verify(q) {
    const target = /what is (M[12])\?/i.exec(q.prompt.text)?.[1];
    const m1 = given(q, L.cash) + given(q, L.demand) + given(q, L.other);
    const value = target === 'M1' ? m1 : target === 'M2' ? m1 + given(q, L.poSavings) : NaN;
    return answerIs(q, CRORE, value);
  },
};

// ---------------------------------------------------------------- c2: M3

export const m3Template: Template<McqQuestion> = {
  ...mcqMeta('m3-from-parts', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const p = drawParts(rng);
    const order = rng.shuffle<keyof Parts>(['cash', 'demand', 'other', 'poSavings', 'time', 'poAll']);
    const m1 = p.cash + p.demand + p.other;
    const m3 = m1 + p.time;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `For the imaginary economy of ${economy(rng)}, the money-stock figures are below. Using the RBI’s definitions, what is broad money, M3?`,
          `${person(rng)} has these figures for the imaginary economy of ${economy(rng)}. Measured as the RBI measures money in India, what is M3?`,
        ]),
        [partsTable(p, order)],
      ),
      conventions: [FIGURES_IN_CRORE],
      hints: ['Build M1 first: currency with the public + demand deposits + ‘other’ deposits with the RBI.', 'M3 adds one more item to M1, held with banks.'],
      working: [
        { title: 'M1', text: `${crore(p.cash)} + ${crore(p.demand)} + ${crore(p.other)} = ${crore(m1)}` },
        { title: 'M3', text: `M1 ${crore(m1)} + time deposits ${crore(p.time)} = ${crore(m3)}` },
      ],
      explanation: `M3 is M1 plus time deposits with banks, ${crore(m3)}. Post office deposits belong to M2 and M4, which are built separately from M1 and M3.`,
      answer: m3,
      errors: [
        err(m1 + p.poSavings, 'Added post office savings deposits instead of bank time deposits, which gives M2.', 'M3 = M1 + time deposits with banks; post office savings deposits make M2.', true),
        err(p.cash + p.demand + p.time, 'Left out ‘other’ deposits with the RBI.', 'M3 starts from M1, which includes ‘other’ deposits with the RBI.'),
        err(m3 + p.poAll, 'Added all post office deposits as well, which gives M4.', 'M4 = M3 + post office deposits; M3 itself stops at bank time deposits.'),
        err(m3 + p.poSavings, 'Added post office savings deposits as well as time deposits.', 'M3 has no post office deposits in it.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const value = given(q, L.cash) + given(q, L.demand) + given(q, L.other) + given(q, L.time);
    return answerIs(q, CRORE, value);
  },
};

// ---------------------------------------------------------------- c2: M4

export const m4Template: Template<McqQuestion> = {
  ...mcqMeta('m4-from-parts', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const p = drawParts(rng);
    const order = rng.shuffle<keyof Parts>(['cash', 'demand', 'other', 'time', 'poSavings', 'poAll', 'nsc']);
    const m1 = p.cash + p.demand + p.other;
    const m3 = m1 + p.time;
    const m4 = m3 + p.poAll;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `For the imaginary economy of ${economy(rng)}, the figures below are known. Using the RBI’s definitions, what is M4?`,
          `${person(rng)} is asked to work out M4 for the imaginary economy of ${economy(rng)} from these figures, measured as the RBI measures money in India. What is it?`,
        ]),
        [partsTable(p, order)],
      ),
      conventions: [FIGURES_IN_CRORE],
      hints: ['M4 = M3 + total deposits with post office savings organisations.', 'Check whether every figure given belongs in any measure of money at all.'],
      working: [
        { title: 'M3', text: `${crore(p.cash)} + ${crore(p.demand)} + ${crore(p.other)} + ${crore(p.time)} = ${crore(m3)}` },
        { title: 'M4', text: `M3 ${crore(m3)} + post office deposits ${crore(p.poAll)} = ${crore(m4)}` },
      ],
      explanation: `M4 is M3 plus all deposits with post office savings organisations, ${crore(m4)}. National Savings Certificates are left out of every measure.`,
      answer: m4,
      errors: [
        err(m4 + p.nsc, 'Included National Savings Certificates.', 'Post office deposits in M4 exclude National Savings Certificates.', true),
        err(m1 + p.poAll, 'Left out time deposits with banks.', 'M4 is built on M3, which includes time deposits with banks.'),
        err(m3, 'Stopped at M3.', 'M4 adds post office deposits to M3.'),
        err(m4 + p.poSavings, 'Added post office savings deposits again.', 'They are already inside the total of post office deposits.'),
        err(m3 + p.poAll - p.other, 'Left out ‘other’ deposits with the RBI.', 'M4 includes everything in M1, ‘other’ deposits with the RBI among them.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const value = given(q, L.cash) + given(q, L.demand) + given(q, L.other) + given(q, L.time) + given(q, L.poAll);
    return answerIs(q, CRORE, value);
  },
};

// ---------------------------------------------------------------- c1: reserve money from its sources

const S = {
  govt: 'Net RBI credit to the Government',
  banks: 'RBI credit to banks',
  commercial: 'RBI credit to the commercial sector',
  forex: 'Net foreign exchange assets of the RBI',
  coins: 'Government’s currency liabilities to the public',
  nnml: 'Net non-monetary liabilities of the RBI',
} as const;

export const reserveMoneyTemplate: Template<McqQuestion> = {
  ...mcqMeta('reserve-money-sources', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const v = {
      govt: crores(rng, 20000, 60000, 250),
      banks: crores(rng, 2000, 9000, 100),
      commercial: crores(rng, 500, 3000, 50),
      forex: crores(rng, 40000, 90000, 250),
      coins: crores(rng, 600, 2500, 50),
      nnml: crores(rng, 8000, 25000, 250),
    };
    const order = rng.shuffle<keyof typeof S>(['govt', 'banks', 'commercial', 'forex', 'coins', 'nnml']);
    const plus = v.govt + v.banks + v.commercial + v.forex + v.coins;
    const m0 = plus - v.nnml;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `The RBI-side figures for the imaginary economy of ${economy(rng)} are below. What is reserve money (M0)?`,
          `${person(rng)} has to find reserve money (M0) for the imaginary economy of ${economy(rng)} from its sources, given below. What is it?`,
        ]),
        [table(CRORE_HEAD, order.map((k) => [S[k], count0(v[k])]))],
      ),
      conventions: [FIGURES_IN_CRORE],
      hints: [
        'Reserve money is created when the RBI acquires assets: credit to the Government, banks and the commercial sector, and foreign exchange.',
        'Add the Government’s currency (coins) and take off what the RBI owes that is not money.',
      ],
      working: [
        { title: 'Sources', text: `${crore(v.govt)} + ${crore(v.banks)} + ${crore(v.commercial)} + ${crore(v.forex)} + ${crore(v.coins)} = ${crore(plus)}` },
        { title: 'Reserve money', text: `${crore(plus)} − ${crore(v.nnml)} = ${crore(m0)}` },
      ],
      explanation: `Every rupee of reserve money is matched by an asset the RBI acquired or by coins the Government issued, less the RBI’s non-monetary liabilities: ${crore(m0)}.`,
      answer: m0,
      errors: [
        err(plus + v.nnml, 'Added the net non-monetary liabilities instead of taking them off.', 'Non-monetary liabilities (such as the RBI’s own capital and reserves) are not money, so they are deducted.', true),
        err(plus, 'Ignored the net non-monetary liabilities.', 'Reserve money is the sources less the RBI’s net non-monetary liabilities.'),
        err(m0 - v.forex, 'Left out the net foreign exchange assets.', 'When the RBI buys foreign exchange it pays in rupees, which adds to reserve money.'),
        err(m0 - v.coins, 'Left out the Government’s currency liabilities.', 'Coins issued by the Government are part of reserve money too.'),
        err(m0 - v.banks, 'Left out RBI credit to banks.', 'Lending to banks puts reserves in their hands, which adds to reserve money.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const value = given(q, S.govt) + given(q, S.banks) + given(q, S.commercial) + given(q, S.forex) + given(q, S.coins) - given(q, S.nnml);
    return answerIs(q, CRORE, value);
  },
};

// ---------------------------------------------------------------- c4: high-powered money

const B = {
  cash: 'Currency held by the public',
  deposits: 'Deposits with banks',
  reserves: 'Reserves of banks (cash in hand and deposits with the RBI)',
} as const;

export const highPoweredTemplate: Template<McqQuestion> = {
  ...mcqMeta('high-powered-money', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const cash = crores(rng, 8000, 40000, 250);
    const deposits = roundTo(cash * rng.int(30, 60) / 10 / 250, 0) * 250;
    const reserves = roundTo(deposits * rng.int(6, 15) / 100 / 50, 0) * 50;
    const h = cash + reserves;
    const order = rng.shuffle<keyof typeof B>(['cash', 'deposits', 'reserves']);
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `In the imaginary economy of ${economy(rng)}, the figures below are known. What is the stock of high-powered money?`,
          `${person(rng)} is given these figures for the imaginary economy of ${economy(rng)} and asked for high-powered money (reserve money). What is it?`,
        ]),
        [table(CRORE_HEAD, order.map((k) => [B[k], count0({ cash, deposits, reserves }[k])]))],
      ),
      conventions: [FIGURES_IN_CRORE],
      hints: ['High-powered money is the money the RBI and the Government create directly.', 'It is held either by the public as currency or by banks as reserves.'],
      working: [{ title: 'High-powered money', text: `H = currency with the public + bank reserves = ${crore(cash)} + ${crore(reserves)} = ${crore(h)}` }],
      explanation: `High-powered money is currency held by the public plus the reserves of banks, ${crore(h)}. Deposits are money the banks create on this base, so they are part of money supply, not of H.`,
      answer: h,
      errors: [
        err(reserves, 'Took bank reserves alone as high-powered money.', 'Reserves are only part of H; currency held by the public is the other part.', true),
        err(cash + deposits, 'Gave money supply (currency + deposits) instead.', 'Currency plus deposits is the money stock built on H, not H itself.'),
        err(cash + deposits + reserves, 'Added deposits as well.', 'Deposits are created by banks on the base of their reserves; they are not high-powered money.'),
        err(deposits + reserves, 'Used deposits instead of currency with the public.', 'H = currency with the public + bank reserves.'),
        err(cash, 'Took currency with the public alone as high-powered money.', 'Bank reserves are high-powered money too: H = currency with the public + bank reserves.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    return answerIs(q, CRORE, given(q, B.cash) + given(q, B.reserves));
  },
};

// ---------------------------------------------------------------- c4: the money multiplier from c and r

const RATIO_C = 'Currency–deposit ratio (c)';
const RATIO_R = 'Reserve–deposit ratio (r)';
const ratioTable = (c: number, r: number) => table(RATIO_HEAD, [[RATIO_C, r2(c)], [RATIO_R, r2(r)]]);

export const multiplierTemplate: Template<McqQuestion> = {
  ...mcqMeta('money-multiplier', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = hundredths(rng, 10, 40);
    const r = hundredths(rng, 4, 20);
    const m = roundSafe(moneyMultiplier(c, r), 2);
    if (m === null) return null;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `In the imaginary economy of ${economy(rng)}, the public and the banks behave as below. What is the money multiplier?`,
          `${person(rng)} is told the ratios below for the imaginary economy of ${economy(rng)}. What is the money multiplier?`,
        ]),
        [ratioTable(c, r)],
      ),
      conventions: [RATIO_MEANING, ILLUSTRATIVE, MULT_2DP],
      hints: ['m = (1 + c) ÷ (c + r).', 'Currency that the public holds is a leak: it is not redeposited, so it shrinks the multiplier.'],
      working: [{ title: 'Money multiplier', text: `(1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r)}) = ${r2(1 + c)} ÷ ${r2(c + r)} = ${MULT.text(m)}` }],
      explanation: `Each rupee of high-powered money supports (1 + c) ÷ (c + r) = ${MULT.text(m)} rupees of money, because it is shared between the public’s currency and the banks’ reserves.`,
      answer: m,
      errors: [
        err(1 / r, 'Used 1 ÷ r, the simple deposit multiplier.', '1 ÷ r assumes no currency leaks out of the banks; here the public holds currency, so m = (1 + c) ÷ (c + r).', true),
        err(1 / (c + r), 'Left the 1 + c out of the top.', 'Money supply counts currency as well as deposits, so the top is 1 + c.'),
        err((1 + c) / r, 'Left the currency ratio out of the bottom.', 'Currency held by the public is part of H, so c belongs in the bottom too.'),
        err((1 + r) / (c + r), 'Put r instead of c on the top.', 'The top is 1 + c: deposits plus the currency held against them.'),
      ],
      format: MULT,
    });
  }),
  verify(q) {
    const c = given(q, RATIO_C);
    const r = given(q, RATIO_R);
    // Money supply per rupee of H, from the balance sheet.
    return answerIs(q, MULT, moneySupplyByBalances(1, c, r));
  },
};

// ---------------------------------------------------------------- c4: deposits created with no currency drain

export const depositMultiplierTemplate: Template<McqQuestion> = {
  ...mcqMeta('deposit-multiplier', 'c4', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const r = rng.pick([0.1, 0.125, 0.16, 0.2, 0.25]);
    const x = rng.step(20000, 500000, 1000);
    const total = x / r;
    const who = person(rng);
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `${who} deposits ${formatRupees(x)} in cash in a bank. Every bank keeps ${pc(r)} of each deposit as reserves and lends the rest, and every loan comes back to some bank as a new deposit. What is the largest total of deposits this can lead to?`,
          `A fresh cash deposit of ${formatRupees(x)} reaches the banking system. Banks hold reserves of ${pc(r)} of deposits and lend out the rest; all of it is redeposited. What is the maximum total of deposits?`,
        ]),
      ),
      conventions: ['The public holds no extra currency: every loan is redeposited in full.', NO_EXCESS, ILLUSTRATIVE],
      hints: ['With no currency leak, the deposit multiplier is 1 ÷ r.', 'Total deposits include the first deposit.'],
      working: [
        { title: 'Deposit multiplier', text: `1 ÷ ${pc(r)} = 1 ÷ ${roundTo(r, 4)} = ${roundTo(1 / r, 4)}` },
        { title: 'Total deposits', text: `${formatRupees(x)} × ${roundTo(1 / r, 4)} = ${formatRupees(total)}` },
      ],
      explanation: `Each round of lending is redeposited, less the reserves kept, so the deposits add up to ${formatRupees(x)} ÷ ${roundTo(r, 4)} = ${formatRupees(total)}, including the first deposit.`,
      answer: total,
      errors: [
        err(total - x, 'Gave the new deposits created and left out the first deposit.', 'The largest total of deposits includes the first cash deposit.', true),
        err(x + x * (1 - r), 'Stopped after one round of lending.', 'Each loan comes back as a deposit and is lent again, round after round.'),
        err(x / (1 - r), 'Divided by the share lent instead of the share kept.', 'The deposit multiplier is 1 ÷ r, where r is the share kept as reserves.'),
        err(total + x, 'Took first deposit ÷ r as the new deposits only and added the first deposit again.', 'First deposit ÷ r is already the total, first deposit included.'),
        err(x, 'Took the deposits to stay at the first deposit.', 'Banks lend out all but the reserves, and each loan returns as a new deposit, so deposits multiply.'),
      ],
      format: RUPEES,
    });
  }),
  verify(q) {
    const x = readNumber(/₹ ([\d,]+)/.exec(q.prompt.text)?.[1]);
    const r = Number(/([\d.]+)% of (each deposit|deposits)/.exec(q.prompt.text)?.[1]) / 100;
    return answerIs(q, RUPEES, depositsByRounds(x, r));
  },
};

// ---------------------------------------------------------------- c4: money supply from H

const H_ROW = 'High-powered money (H)';

export const moneySupplyTemplate: Template<McqQuestion> = {
  ...mcqMeta('money-supply-from-h', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const h = crores(rng, 20000, 90000, 500);
    const c = hundredths(rng, 10, 40);
    const r = hundredths(rng, 4, 20);
    const m = roundSafe(moneySupply(h, c, r), 0);
    if (m === null) return null;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `In the imaginary economy of ${economy(rng)}, high-powered money and the two behaviour ratios are below. What money supply can this base support?`,
          `${person(rng)} has these figures for the imaginary economy of ${economy(rng)}. What is the money supply?`,
        ]),
        [table(['Figure', 'Value'], [[H_ROW, crore(h)], [RATIO_C, r2(c)], [RATIO_R, r2(r)]])],
      ),
      conventions: [MULTIPLIER_RULE, RATIO_MEANING, ILLUSTRATIVE, NEAREST_CRORE],
      hints: ['Find the multiplier (1 + c) ÷ (c + r) first.', 'Money supply = multiplier × H.'],
      working: [
        { title: 'Money multiplier', text: `(1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r)}) = ${roundTo(moneyMultiplier(c, r), 4)}` },
        { title: 'Money supply', text: `${crore(h)} × ${roundTo(moneyMultiplier(c, r), 4)} = ${crore(m)}` },
      ],
      explanation: `Money supply is the multiplier times high-powered money: ${crore(m)}, made up of deposits of ${crore(h / (c + r))} and currency of ${crore((c * h) / (c + r))}.`,
      answer: m,
      errors: [
        err(h / r, 'Used 1 ÷ r instead of (1 + c) ÷ (c + r).', 'Currency held by the public leaks out of the banks, so the multiplier is (1 + c) ÷ (c + r), not 1 ÷ r.', true),
        err(h / (c + r), 'Gave deposits only, leaving out currency with the public.', 'H ÷ (c + r) is deposits; money supply adds the currency, c times deposits.'),
        err((h * (1 + c)) / r, 'Left the currency ratio out of the bottom of the multiplier.', 'Part of H is held as currency, so the bottom is c + r, not r.'),
        err(h * (1 + c), 'Multiplied H by (1 + c) only.', 'The multiplier is (1 + c) ÷ (c + r); the division was left out.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    return answerIs(q, CRORE, moneySupplyByBalances(given(q, H_ROW), given(q, RATIO_C), given(q, RATIO_R)));
  },
};

// ---------------------------------------------------------------- c4: the multiplier from the balances

export const multiplierFromBalancesTemplate: Template<McqQuestion> = {
  ...mcqMeta('multiplier-from-balances', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const cash = crores(rng, 10000, 40000, 250);
    const deposits = roundTo((cash * rng.int(25, 80)) / 10 / 250, 0) * 250;
    const reserves = roundTo((deposits * rng.int(5, 18)) / 100 / 50, 0) * 50;
    const m = roundSafe((cash + deposits) / (cash + reserves), 2);
    if (m === null) return null;
    const order = rng.shuffle<keyof typeof B>(['cash', 'deposits', 'reserves']);
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `The figures below are for the imaginary economy of ${economy(rng)}. What is the money multiplier, the ratio of money supply to high-powered money?`,
          `${person(rng)} has these balances for the imaginary economy of ${economy(rng)}. What is the money multiplier (money supply ÷ high-powered money)?`,
        ]),
        [table(CRORE_HEAD, order.map((k) => [B[k], count0({ cash, deposits, reserves }[k])]))],
      ),
      conventions: [FIGURES_IN_CRORE, 'Money supply here is currency held by the public + deposits with banks.', MULT_2DP],
      hints: ['Money supply = currency with the public + deposits.', 'High-powered money = currency with the public + bank reserves.'],
      working: [
        { title: 'Money supply', text: `${crore(cash)} + ${crore(deposits)} = ${crore(cash + deposits)}` },
        { title: 'High-powered money', text: `${crore(cash)} + ${crore(reserves)} = ${crore(cash + reserves)}` },
        { title: 'Multiplier', text: `${crore(cash + deposits)} ÷ ${crore(cash + reserves)} = ${MULT.text(m)}` },
      ],
      explanation: `The money multiplier is money supply ÷ high-powered money = ${MULT.text(m)}. High-powered money includes the currency the public holds, not just bank reserves.`,
      answer: m,
      errors: [
        err((cash + deposits) / reserves, 'Divided by bank reserves, confusing reserves with high-powered money.', 'High-powered money is currency with the public + bank reserves.', true),
        err(deposits / reserves, 'Gave deposits ÷ reserves, the simple deposit multiplier 1 ÷ r.', 'The money multiplier compares the whole money supply with the whole of H.'),
        err(deposits / (cash + reserves), 'Left currency out of money supply.', 'Currency held by the public is money, so it belongs on the top.'),
        err((cash + deposits + reserves) / (cash + reserves), 'Added bank reserves to money supply.', 'Reserves held by banks are not money in the hands of the public.'),
      ],
      format: MULT,
    });
  }),
  verify(q) {
    const cash = given(q, B.cash);
    const deposits = given(q, B.deposits);
    const reserves = given(q, B.reserves);
    // The same ratio through c and r.
    return answerIs(q, MULT, moneyMultiplier(cash / deposits, reserves / deposits));
  },
};

// ---------------------------------------------------------------- c4: change in money supply after an OMO

export const omoChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('omo-money-change', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const x = crores(rng, 1000, 15000, 250);
    const c = hundredths(rng, 10, 40);
    const r = hundredths(rng, 5, 20);
    const buy = rng.bool();
    const change = roundSafe(moneySupply(x, c, r), 0);
    if (change === null) return null;
    const act = buy ? `buys government securities worth ${crore(x)} from banks and the public` : `sells government securities worth ${crore(x)} to banks and the public`;
    const dir = buy ? 'rise' : 'fall';
    return numericMcq(rng, {
      prompt: rich(
        `In the imaginary economy of ${economy(rng)}, the central bank ${act} in an open market operation. The behaviour ratios stay as below. By how much will money supply ${dir} once the multiplier has fully worked?`,
        [ratioTable(c, r)],
      ),
      conventions: [MULTIPLIER_RULE, RATIO_MEANING, ILLUSTRATIVE, NEAREST_CRORE],
      hints: [
        `A purchase pays out new high-powered money; a sale takes it in. Either way H changes by ${crore(x)}.`,
        'Change in money supply = multiplier × change in H.',
      ],
      working: [
        { title: 'Change in H', text: `${buy ? 'Up' : 'Down'} by ${crore(x)}` },
        { title: 'Money multiplier', text: `(1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r)}) = ${roundTo(moneyMultiplier(c, r), 4)}` },
        { title: 'Change in money supply', text: `${crore(x)} × ${roundTo(moneyMultiplier(c, r), 4)} = ${crore(change)}` },
      ],
      explanation: `The ${buy ? 'purchase injects' : 'sale absorbs'} ${crore(x)} of high-powered money, and the multiplier turns that into a ${dir} of ${crore(change)} in money supply.`,
      answer: change,
      errors: [
        err(x / r, 'Used 1 ÷ r instead of (1 + c) ÷ (c + r).', 'Some of the new money stays with the public as currency and is not redeposited, so the multiplier is (1 + c) ÷ (c + r).', true),
        err(x, 'Took the change in money supply to equal the operation itself.', 'The change in H is multiplied as banks lend and the loans come back as deposits.'),
        err((x * (1 + c)) / r, 'Left the currency ratio out of the bottom of the multiplier.', 'Currency held by the public uses up part of H, so the bottom is c + r.'),
        err(x / (c + r), 'Gave the change in deposits only.', 'Money supply also changes by the currency held against those deposits, c times them.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const x = readNumber(/worth ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1]);
    return answerIs(q, CRORE, moneySupplyByBalances(x, given(q, RATIO_C), given(q, RATIO_R)));
  },
};

// ---------------------------------------------------------------- c4: change in the reserve ratio

export const reserveRatioChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('reserve-ratio-change', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const h = crores(rng, 20000, 80000, 500);
    const c = hundredths(rng, 15, 35);
    const raise = rng.bool();
    const lo = hundredths(rng, 8, 16);
    const hi = lo + hundredths(rng, 1, 3);
    const [r1, r2v] = raise ? [lo, hi] : [hi, lo];
    const before = moneySupply(h, c, r1);
    const after = moneySupply(h, c, r2v);
    const change = roundSafe(Math.abs(before - after), 0);
    if (change === null) return null;
    const dir = raise ? 'fall' : 'rise';
    return numericMcq(rng, {
      prompt: rich(
        `In the imaginary economy of ${economy(rng)}, the central bank ${raise ? 'raises' : 'lowers'} the required reserve ratio from ${r2(r1)} to ${r2(r2v)} of deposits. High-powered money stays at ${crore(h)} and the public’s currency–deposit ratio stays at ${r2(c)}. By how much does money supply ${dir}?`,
      ),
      conventions: [MULTIPLIER_RULE, RATIO_MEANING, NO_EXCESS, ILLUSTRATIVE, NEAREST_CRORE],
      hints: ['Work out money supply before and after with m = (1 + c) ÷ (c + r).', 'The answer is the difference between the two.'],
      working: [
        { title: 'Before', text: `${crore(h)} × (1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r1)}) = ${crore(before)}` },
        { title: 'After', text: `${crore(h)} × (1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r2v)}) = ${crore(after)}` },
        { title: 'Change', text: `${crore(Math.max(before, after))} − ${crore(Math.min(before, after))} = ${crore(change)} (worked unrounded)` },
      ],
      explanation: `A ${raise ? 'higher' : 'lower'} reserve ratio means banks must lock up ${raise ? 'more' : 'less'} of each deposit with the central bank, so they can lend ${raise ? 'less' : 'more'}; the multiplier ${raise ? 'falls' : 'rises'} and money supply ${raise ? 'falls' : 'rises'} by ${crore(change)}.`,
      answer: change,
      errors: [
        err(Math.abs(h / r1 - h / r2v), 'Used 1 ÷ r for both multipliers.', 'With currency held by the public the multiplier is (1 + c) ÷ (c + r), which changes far less than 1 ÷ r.', true),
        err(Math.abs(before - after) / (1 + c), 'Worked out the change in deposits only.', 'Currency held against deposits changes too, so the change in money supply is (1 + c) times the change in deposits.'),
        err(Math.abs((h * (1 + c)) / r1 - (h * (1 + c)) / r2v), 'Left the currency ratio out of the bottom of the multiplier.', 'The bottom of the multiplier is c + r, not r.'),
        err(after, 'Gave the new money supply instead of the change.', 'The question asks by how much money supply moves.'),
        err((Math.abs(r2v - r1) * h) / (c + r1), 'Gave only the change in reserves banks must hold on the old deposits.', 'That change in reserves is multiplied: deposits and the currency held against them both adjust until H is used up again.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = /from (0\.\d+) to (0\.\d+) of deposits/.exec(q.prompt.text);
    const h = readNumber(/stays at ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1]);
    const c = Number(/ratio stays at (0\.\d+)/.exec(q.prompt.text)?.[1]);
    const a = moneySupplyByBalances(h, c, Number(m?.[1]));
    const b = moneySupplyByBalances(h, c, Number(m?.[2]));
    return answerIs(q, CRORE, Math.abs(a - b));
  },
};

// ---------------------------------------------------------------- c4: excess reserves in the multiplier

const RATIO_RR = 'Required reserve ratio';
const RATIO_E = 'Excess reserve ratio (reserves kept above the requirement)';

export const excessReservesTemplate: Template<McqQuestion> = {
  ...mcqMeta('excess-reserves-multiplier', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const c = hundredths(rng, 10, 35);
    const rr = hundredths(rng, 4, 12);
    const e = hundredths(rng, 1, 5);
    const m = roundSafe(moneyMultiplier(c, rr + e), 2);
    if (m === null) return null;
    return numericMcq(rng, {
      prompt: rich(
        rng.pick([
          `In the imaginary economy of ${economy(rng)}, banks keep some reserves beyond the legal requirement, as below. What is the money multiplier?`,
          `${person(rng)} studies the imaginary economy of ${economy(rng)}, where banks hold cautious extra reserves. From the ratios below, what is the money multiplier?`,
        ]),
        [table(RATIO_HEAD, [[RATIO_C, r2(c)], [RATIO_RR, r2(rr)], [RATIO_E, r2(e)]])],
      ),
      conventions: ['The money multiplier m = (1 + c) ÷ (c + r), where r is the whole reserve–deposit ratio.', 'All ratios are to bank deposits.', ILLUSTRATIVE, MULT_2DP],
      hints: ['r counts every rupee banks keep back, required or not.', 'r = required ratio + excess ratio.'],
      working: [
        { title: 'Reserve ratio', text: `${r2(rr)} + ${r2(e)} = ${r2(rr + e)}` },
        { title: 'Money multiplier', text: `(1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(rr + e)}) = ${MULT.text(m)}` },
      ],
      explanation: `Excess reserves are kept back from lending just like required ones, so r = ${r2(rr + e)} and the multiplier is ${MULT.text(m)}, lower than with required reserves alone.`,
      answer: m,
      errors: [
        err(moneyMultiplier(c, rr), 'Left out the excess reserves.', 'Reserves banks choose to keep are not lent either, so they belong in r.', true),
        err(1 / (rr + e), 'Used 1 ÷ r, leaving out currency with the public.', 'With a currency leak the multiplier is (1 + c) ÷ (c + r).'),
        err(1 / rr, 'Used 1 ÷ required ratio only.', 'This leaves out both the currency leak and the excess reserves.'),
        err((1 + c) / (rr + e), 'Left the currency ratio out of the bottom.', 'Currency held by the public is part of H, so c belongs in the bottom.'),
        err(1 / (c + rr + e), 'Left the 1 + c out of the top.', 'Money supply counts currency as well as deposits, so the top is 1 + c.'),
      ],
      format: MULT,
    });
  }),
  verify(q) {
    const r = given(q, RATIO_RR) + given(q, RATIO_E);
    return answerIs(q, MULT, moneySupplyByBalances(1, given(q, RATIO_C), r));
  },
};

// ---------------------------------------------------------------- c4: the H needed for a target money supply

export const highPoweredNeededTemplate: Template<McqQuestion> = {
  ...mcqMeta('h-for-target-money', 'c4', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const target = crores(rng, 100000, 600000, 5000);
    const c = hundredths(rng, 10, 40);
    const r = hundredths(rng, 5, 20);
    const h = roundSafe(highPoweredNeeded(target, c, r), 0);
    if (h === null) return null;
    return numericMcq(rng, {
      prompt: rich(
        `The central bank of the imaginary economy of ${economy(rng)} wants money supply to reach ${crore(target)}. With the behaviour ratios below, how much high-powered money is needed?`,
        [ratioTable(c, r)],
      ),
      conventions: [MULTIPLIER_RULE, RATIO_MEANING, ILLUSTRATIVE, NEAREST_CRORE],
      hints: ['H = money supply ÷ multiplier.', 'Multiplier = (1 + c) ÷ (c + r).'],
      working: [
        { title: 'Money multiplier', text: `(1 + ${r2(c)}) ÷ (${r2(c)} + ${r2(r)}) = ${roundTo(moneyMultiplier(c, r), 4)}` },
        { title: 'High-powered money', text: `${crore(target)} ÷ ${roundTo(moneyMultiplier(c, r), 4)} = ${crore(h)}` },
      ],
      explanation: `Dividing the target by the multiplier gives the base needed: ${crore(h)} of high-powered money supports ${crore(target)} of money.`,
      answer: h,
      errors: [
        err(target * r, 'Used 1 ÷ r as the multiplier.', 'With a currency leak the multiplier is (1 + c) ÷ (c + r), so H = M × (c + r) ÷ (1 + c).', true),
        err(target * (c + r), 'Left out the 1 + c.', 'H = M × (c + r) ÷ (1 + c); the division by 1 + c was missed.'),
        err((target * r) / (1 + c), 'Left the currency ratio out of the bottom of the multiplier.', 'The multiplier’s bottom is c + r, so H = M × (c + r) ÷ (1 + c).'),
        err(target * moneyMultiplier(c, r), 'Multiplied money supply by the multiplier instead of dividing by it.', 'H is the base that the multiplier enlarges, so H = money supply ÷ multiplier, which is smaller than money supply.'),
        err(target / (1 + c), 'Divided money supply by 1 + c and left out the c + r.', 'H = M × (c + r) ÷ (1 + c); the multiplication by c + r was missed.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const target = readNumber(/reach ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1]);
    const c = given(q, RATIO_C);
    const r = given(q, RATIO_R);
    // H is money supply over the money one rupee of H supports, built from the balance sheet.
    return answerIs(q, CRORE, target / moneySupplyByBalances(1, c, r));
  },
};

// ---------------------------------------------------------------- c3: the currency ratio from balances

export const currencyRatioTemplate: Template<McqQuestion> = {
  ...mcqMeta('currency-ratio-from-balances', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const deposits = crores(rng, 80000, 300000, 1000);
    const cash = roundTo((deposits * rng.int(10, 40)) / 100 / 250, 0) * 250;
    const r = hundredths(rng, 5, 15);
    const c = cash / deposits;
    const m = roundSafe(moneyMultiplier(c, r), 2);
    if (m === null) return null;
    const share = cash / (cash + deposits);
    return numericMcq(rng, {
      prompt: rich(
        `In the imaginary economy of ${economy(rng)}, the public holds ${crore(cash)} of currency and ${crore(deposits)} of bank deposits. Banks keep reserves of ${r2(r)} of deposits. What is the money multiplier?`,
      ),
      conventions: [MULTIPLIER_RULE, 'c and r are both ratios to bank deposits.', ILLUSTRATIVE, MULT_2DP],
      hints: ['The currency–deposit ratio c is currency ÷ deposits.', 'Then m = (1 + c) ÷ (c + r).'],
      working: [
        { title: 'Currency–deposit ratio', text: `c = ${crore(cash)} ÷ ${crore(deposits)} = ${roundTo(c, 4)}` },
        { title: 'Money multiplier', text: `(1 + ${roundTo(c, 4)}) ÷ (${roundTo(c, 4)} + ${r2(r)}) = ${MULT.text(m)}` },
      ],
      explanation: `The public’s habit of holding ${roundTo(c, 4)} rupees of currency per rupee of deposits, with reserves of ${r2(r)}, gives a multiplier of ${MULT.text(m)}.`,
      answer: m,
      errors: [
        err(moneyMultiplier(share, r), 'Took c as currency ÷ (currency + deposits).', 'The currency–deposit ratio is currency ÷ deposits, not currency’s share of money supply.', true),
        err(1 / r, 'Used 1 ÷ r, leaving out the currency leak.', 'Currency held by the public is not redeposited, so the multiplier is (1 + c) ÷ (c + r).'),
        err((1 + c) / r, 'Left the currency ratio out of the bottom.', 'Currency held by the public is part of H, so c belongs in the bottom.'),
        err(1 / (c + r), 'Left the 1 + c out of the top.', 'Money supply counts currency as well as deposits, so the top is 1 + c.'),
      ],
      format: MULT,
    });
  }),
  verify(q) {
    const [cash, deposits] = [...q.prompt.text.matchAll(/₹ ([\d,]+) crore/g)].map((m) => readNumber(m[1]));
    const r = Number(/reserves of (0\.\d+)/.exec(q.prompt.text)?.[1]);
    if (cash === undefined || deposits === undefined) return false;
    return answerIs(q, MULT, moneySupplyByBalances(1, cash / deposits, r));
  },
};

// ---------------------------------------------------------------- c3: a change in the currency ratio

export const currencyRatioChangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('currency-ratio-change', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const h = crores(rng, 20000, 80000, 500);
    const r = hundredths(rng, 5, 15);
    const up = rng.bool();
    const lo = hundredths(rng, 10, 25);
    const hi = lo + hundredths(rng, 5, 15);
    const [c1, c2] = up ? [lo, hi] : [hi, lo];
    const after = roundSafe(moneySupply(h, c2, r), 0);
    if (after === null) return null;
    const why = up
      ? rng.pick(['a festival season in which people keep more cash at home', 'worry about the safety of bank deposits', 'a rush to hold cash before a long holiday'])
      : rng.pick(['the spread of digital payments', 'more bank branches opening in villages', 'people moving savings from cash into bank accounts']);
    return numericMcq(rng, {
      prompt: rich(
        `In the imaginary economy of ${economy(rng)}, high-powered money is ${crore(h)} and banks keep reserves of ${r2(r)} of deposits. Because of ${why}, the public’s currency–deposit ratio moves from ${r2(c1)} to ${r2(c2)}. What is the new money supply?`,
      ),
      conventions: [MULTIPLIER_RULE, RATIO_MEANING, 'High-powered money and the reserve ratio do not change.', ILLUSTRATIVE, NEAREST_CRORE],
      hints: ['Only the currency–deposit ratio changes; use the new one.', 'm = (1 + c) ÷ (c + r).'],
      working: [
        { title: 'New multiplier', text: `(1 + ${r2(c2)}) ÷ (${r2(c2)} + ${r2(r)}) = ${roundTo(moneyMultiplier(c2, r), 4)}` },
        { title: 'New money supply', text: `${crore(h)} × ${roundTo(moneyMultiplier(c2, r), 4)} = ${crore(after)}` },
      ],
      explanation: up
        ? `More currency in hand means less redeposited, so the multiplier falls and money supply falls to ${crore(after)}.`
        : `Less currency in hand means more redeposited and lent, so the multiplier rises and money supply rises to ${crore(after)}.`,
      answer: after,
      errors: [
        err(h / r, 'Used 1 ÷ r, which leaves the currency ratio out altogether.', 'The currency the public holds leaks out of the banks; m = (1 + c) ÷ (c + r) changes when c changes.', true),
        err(moneySupply(h, c1, r), 'Used the old currency–deposit ratio.', 'The new ratio sets the new multiplier.'),
        err((h * (1 + c2)) / r, 'Left the currency ratio out of the bottom of the multiplier.', 'The bottom of the multiplier is c + r.'),
        err(h / (c2 + r), 'Gave deposits only, leaving out currency with the public.', 'Money supply = deposits + currency, which is (1 + c) times deposits.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const h = readNumber(/money is ₹ ([\d,]+) crore/.exec(q.prompt.text)?.[1]);
    const r = Number(/reserves of (0\.\d+)/.exec(q.prompt.text)?.[1]);
    const c2 = Number(/to (0\.\d+)\. What/.exec(q.prompt.text)?.[1]);
    return answerIs(q, CRORE, moneySupplyByBalances(h, c2, r));
  },
};
