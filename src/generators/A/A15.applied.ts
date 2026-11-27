/**
 * A15 applied templates: journal entries (interest on capital and drawings, a partner's loan, a guarantee,
 * a past adjustment), the Profit and Loss Appropriation Account, partners' capital and current accounts in
 * columnar form, a journal set and the exam-length appropriation case. Each `verify` reads the printed
 * figures back and rebuilds the answer with its own arithmetic, then checks that every side balances.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, FormatRow, Question, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import { interestForMonths, splitFloat } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  APPROPRIATION,
  FIXED,
  FLUCTUATING,
  IOC_ON_OPENING,
  IOD_NO_DATES,
  LOAN_TO_LOAN_ACCOUNT,
  PL,
  TOPIC,
  capitalAc,
  crRow,
  drCrAgree,
  currentAc,
  drRow,
  entryBody,
  entryOk,
  err,
  firmScenario,
  formatBody,
  formatOk,
  givenRow,
  iocRate,
  iodRate,
  line,
  loanAc,
  meta,
  rateIn,
  ratioIn,
  sidesAgree,
  totalRow,
  type Firm,
} from './A15.shared';
import {
  FY_END,
  WHOLE,
  andList,
  firstOf,
  monthIndexIn,
  months,
  near,
  ratioText,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
  yearStart,
} from './partnership.shared';

const IOC_ACCOUNT = 'Interest on Capital A/c';
const IOD_ACCOUNT = 'Interest on Drawings A/c';
const LOAN_INTEREST = 'Interest on Loan A/c';
const VIA_IOC_ACCOUNT = 'Interest on capital is first debited to an Interest on Capital Account, which is later closed to the Profit and Loss Appropriation Account.';
const VIA_IOD_ACCOUNT = 'Interest on drawings is first credited to an Interest on Drawings Account, which is later closed to the Profit and Loss Appropriation Account.';
const DIRECT_APPROPRIATION = 'Each appropriation is passed directly through the Profit and Loss Appropriation Account.';

const tableRows = (q: Question, t = 0) => q.prompt.tables?.[t]?.rows ?? [];
const accountOf = (fixed: boolean) => (fixed ? currentAc : capitalAc);
const credits = (names: string[], amounts: number[], fixed: boolean) => names.map((n, i) => line(accountOf(fixed)(n), 'cr', amounts[i] ?? 0)).filter((l) => l.amount !== 0);
const debits = (names: string[], amounts: number[], fixed: boolean) => names.map((n, i) => line(accountOf(fixed)(n), 'dr', amounts[i] ?? 0)).filter((l) => l.amount !== 0);
const isFixed = (conventions: string[]) => conventions.includes(FIXED);

// ================================================================ c4: interest on capital

export const entryInterestOnCapitalTemplate: Template<EntryQuestion> = {
  ...meta('A15.entry-interest-on-capital', 'c4', 'entry', 'easy', 2),
  generate(rng) {
    const f = firmScenario(rng, 2, { unequal: true });
    const fixed = rng.bool();
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 1000000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const total = sumOf(iocs);
    const answer = [line(IOC_ACCOUNT, 'dr', total), ...credits(f.partners, iocs, fixed)];
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. Their capitals on ${yearStart(f.startYear)} are shown below. Pass the journal entry to allow interest on capital for the year ended ${yearEnd(f.startYear)}.`,
      `The deed of ${f.name} allows interest on capital to its partners, ${andList(f.partners)}, who share profits in the ratio ${ratioText(f.ratio)}. With the capitals below, journalise the interest on capital for the year ended ${yearEnd(f.startYear)}.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text, [table(['Partner', `Capital on ${yearStart(f.startYear)}`], f.partners.map((p, i) => [p, rupees(caps[i] ?? 0)]))]),
      conventions: [iocRate(r), IOC_ON_OPENING, fixed ? FIXED : FLUCTUATING, VIA_IOC_ACCOUNT, FY_END, WHOLE],
      hints: ['Work out the interest on each partner’s own capital.', fixed ? 'With fixed capitals, which account does the interest go to?' : 'With fluctuating capitals, everything goes to the capital account.'],
      working: [
        { title: 'Interest on capital', text: f.partners.map((p, i) => `${p}: ${rupees(caps[i] ?? 0)} × ${r}% = ${rupees(iocs[i] ?? 0)}`).join('; ') },
        { title: 'Entry', text: `Debit ${IOC_ACCOUNT} ${rupees(total)}; credit each partner’s ${fixed ? 'current' : 'capital'} account.` },
      ],
      explanation: `Interest is due to the partners, so their ${fixed ? 'current' : 'capital'} accounts are credited, and ${IOC_ACCOUNT} is debited with the total of ${rupees(total)}.`,
      answer,
      narration: `Being interest on capital at ${r}% a year allowed to the partners.`,
      distractors: [...f.partners.map(accountOf(!fixed)), PL],
      errors: [
        err([line(IOC_ACCOUNT, 'dr', total), ...credits(f.partners, iocs, !fixed)], `Credited the partners’ ${fixed ? 'capital' : 'current'} accounts.`, fixed ? 'With fixed capitals, interest on capital goes to the current accounts; the capital accounts stay unchanged.' : 'With fluctuating capitals there are no current accounts; the interest is credited to the capital accounts.', true),
        err([...debits(f.partners, iocs, fixed), line(IOC_ACCOUNT, 'cr', total)], 'Reversed the entry.', 'Interest on capital is due to the partners, so their accounts are credited.'),
        err([line(IOC_ACCOUNT, 'dr', total), ...credits(f.partners, splitFloat(total, f.ratio), fixed)], 'Shared the total interest in the profit-sharing ratio.', 'Each partner gets interest on that partner’s own capital.'),
        err([line(PL, 'dr', total), ...credits(f.partners, iocs, fixed)], `Debited the ${PL}.`, 'Interest on capital is an appropriation of profit, not an expense of the firm.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'capital');
    const rows = tableRows(q);
    const names = rows.map((row) => row[0] ?? '');
    const iocs = rows.map((row) => (readAmount(row[1]) * r) / 100);
    return entryOk(q, [line(IOC_ACCOUNT, 'dr', sumOf(iocs)), ...credits(names, iocs, isFixed(q.conventions))]);
  },
};

// ================================================================ c5: interest on drawings

export const entryInterestOnDrawingsTemplate: Template<EntryQuestion> = {
  ...meta('A15.entry-interest-on-drawings', 'c5', 'entry', 'medium', 2),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const fixed = rng.bool();
    const r = rng.pick([5, 6, 8, 9, 10, 12]);
    const draws = f.partners.map(() => rng.step(24000, 240000, 1000));
    const iods = draws.map((d) => interestForMonths(d, r, 6));
    const total = sumOf(iods);
    const answer = [...debits(f.partners, iods, fixed), line(IOD_ACCOUNT, 'cr', total)];
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}. Their drawings for the year ended ${yearEnd(f.startYear)} are shown below. Pass the journal entry to charge interest on drawings.`,
      `The partners of ${f.name}, ${andList(f.partners)}, drew the amounts below during the year ended ${yearEnd(f.startYear)}. Journalise the interest on drawings.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text, [table(['Partner', 'Drawings during the year'], f.partners.map((p, i) => [p, rupees(draws[i] ?? 0)]))]),
      conventions: [iodRate(r), IOD_NO_DATES, fixed ? FIXED : FLUCTUATING, VIA_IOD_ACCOUNT, FY_END, WHOLE],
      hints: ['With dates unknown, charge interest on each partner’s drawings for six months.', 'The partners pay this interest, so their accounts are debited.'],
      working: [
        { title: 'Interest on drawings', text: f.partners.map((p, i) => `${p}: ${rupees(draws[i] ?? 0)} × ${r}% × 6/12 = ${rupees(iods[i] ?? 0)}`).join('; ') },
        { title: 'Entry', text: `Debit each partner’s ${fixed ? 'current' : 'capital'} account; credit ${IOD_ACCOUNT} ${rupees(total)}.` },
      ],
      explanation: `Interest on drawings is charged to the partners: their ${fixed ? 'current' : 'capital'} accounts are debited and ${IOD_ACCOUNT} is credited with ${rupees(total)}.`,
      answer,
      narration: `Being interest on drawings at ${r}% a year charged to the partners.`,
      distractors: [...f.partners.map(accountOf(!fixed)), APPROPRIATION],
      errors: [
        err([line(IOD_ACCOUNT, 'dr', total), ...credits(f.partners, iods, fixed)], 'Reversed the entry.', 'The partners pay interest on their drawings, so their accounts are debited.', true),
        err([...debits(f.partners, iods, !fixed), line(IOD_ACCOUNT, 'cr', total)], `Debited the partners’ ${fixed ? 'capital' : 'current'} accounts.`, fixed ? 'With fixed capitals, interest on drawings goes to the current accounts.' : 'With fluctuating capitals, the capital accounts take every adjustment.'),
        err([...debits(f.partners, draws.map((d) => interestForMonths(d, r)), fixed), line(IOD_ACCOUNT, 'cr', interestForMonths(sumOf(draws), r))], 'Charged a full year’s interest.', 'With the dates unknown, the drawings are taken to be out for six months on average.'),
      ],
    });
  },
  verify(q) {
    const r = rateIn(q.conventions, 'drawings');
    const rows = tableRows(q);
    const names = rows.map((row) => row[0] ?? '');
    // Half the drawings for a full year equals all of them for half a year.
    const iods = rows.map((row) => interestForMonths(readAmount(row[1]) / 2, r));
    return entryOk(q, [...debits(names, iods, isFixed(q.conventions)), line(IOD_ACCOUNT, 'cr', sumOf(iods))]);
  },
};

// ================================================================ c2: a partner's loan

export const entryLoanInterestTemplate: Template<EntryQuestion> = {
  ...meta('A15.entry-loan-interest', 'c2', 'entry', 'easy', 2),
  generate(rng) {
    const f = firmScenario(rng, 2);
    const [x = '', y = ''] = f.partners;
    const L = rng.step(50000, 500000, 10000);
    const i = rng.int(0, 9);
    const m = 12 - i;
    const asked = rng.pick([9, 10, 12].filter((a) => isWhole(interestForMonths(L, a, m))));
    const amount = interestForMonths(L, 6, m);
    const date = firstOf(f.startYear, i);
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}; their deed says nothing about interest on partners’ loans. On ${date}, ${x} lent ${rupees(L)} to the firm and asked for interest at ${asked}% a year. Pass the journal entry for interest on the loan for the year ended ${yearEnd(f.startYear)}.`,
      `On ${date}, ${x}, a partner in ${f.name} with ${y}, advanced ${rupees(L)} to the firm as a loan, hoping for ${asked}% interest. The deed is silent on interest on such loans. Journalise the interest on the loan for the year ended ${yearEnd(f.startYear)}.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [LOAN_TO_LOAN_ACCOUNT, 'Interest is counted in complete months from the date of the loan.', FY_END, WHOLE],
      hints: ['With no agreement, the Act fixes the rate on a partner’s loan.', 'Interest on a loan is a charge, an expense of the firm.'],
      working: [
        { title: 'Interest', text: `${rupees(L)} × 6% × ${m}/12 = ${rupees(amount)}` },
        { title: 'Entry', text: `Debit ${LOAN_INTEREST}; credit ${loanAc(x)}.` },
      ],
      explanation: `The Act gives 6% a year on a partner’s loan when the deed is silent: ${rupees(amount)} for ${months(m)}. It is an expense, debited to ${LOAN_INTEREST}, and credited to ${loanAc(x)}.`,
      answer: [line(LOAN_INTEREST, 'dr', amount), line(loanAc(x), 'cr', amount)],
      narration: `Being interest at 6% a year on ${x}’s loan for ${months(m)}.`,
      distractors: [APPROPRIATION, capitalAc(x)],
      errors: [
        err([line(LOAN_INTEREST, 'dr', interestForMonths(L, asked, m)), line(loanAc(x), 'cr', interestForMonths(L, asked, m))], `Allowed the ${asked}% the partner asked for.`, 'With no agreement on the rate, the Act allows 6% a year.', true),
        err([line(APPROPRIATION, 'dr', amount), line(loanAc(x), 'cr', amount)], `Debited the ${APPROPRIATION}.`, 'Interest on a partner’s loan is a charge against profit, not an appropriation of it.'),
        err([line(LOAN_INTEREST, 'dr', amount), line(capitalAc(x), 'cr', amount)], `Credited ${capitalAc(x)}.`, 'The convention credits loan interest to the partner’s loan account.'),
      ],
    });
  },
  verify(q) {
    const L = rupeesIn(q.prompt.text)[0] ?? NaN;
    const date = /On (\d+ \w+ \d{4})/.exec(q.prompt.text)?.[1] ?? '';
    const i = monthIndexIn(date);
    const lender = /On \d+ \w+ \d{4}, (\w+)/.exec(q.prompt.text)?.[1] ?? '';
    let amount = 0;
    for (let m = i; m < 12; m++) amount += (L * 6) / 1200;
    return i >= 0 && entryOk(q, [line(LOAN_INTEREST, 'dr', amount), line(loanAc(lender), 'cr', amount)]);
  },
};

// ================================================================ c7: guarantee of minimum profit

export const entryGuaranteeTemplate: Template<EntryQuestion> = {
  ...meta('A15.entry-guarantee', 'c7', 'entry', 'medium', 2, 2),
  generate(rng) {
    const f = firmScenario(rng, 3);
    const [x = '', y = '', z = ''] = f.partners;
    const [a = 0, b = 0, c = 0] = f.ratio;
    const sum = a + b + c;
    const both = rng.bool();
    const split = both ? rng.pick([[1, 1], [2, 1], [3, 2], [1, 2]].filter(([p = 0, q = 0]) => p * b !== q * a)) : [1, 0];
    const P = rng.step(sum * 20000, sum * 150000, sum * 1000);
    const zs = (P * c) / sum;
    // A multiple of the guarantors' own ratio total as well, so the key slip (sharing a:b) is whole too.
    const unit = (both ? sumOf(split) : 1) * (a + b) * 1000;
    const def = rng.step(unit, Math.max(unit, Math.floor(zs / 2 / unit) * unit), unit);
    const G = zs + def;
    const cut = splitFloat(def, split);
    const answer = [...debits([x, y], cut, false), line(capitalAc(z), 'cr', def)];
    const how = both ? `${x} and ${y} bear any deficiency in the ratio ${ratioText(split)}` : `${x} alone bears any deficiency`;
    const text = `${x}, ${y} and ${z} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. ${z} is guaranteed a minimum profit of ${rupees(G)} a year; ${how}. The profit for the year ended ${yearEnd(f.startYear)}, already shared in the ratio ${ratioText(f.ratio)}, is ${rupees(P)}. Pass the journal entry to make good the deficiency.`;
    return entryBody(rng, {
      prompt: rich(text),
      conventions: [FLUCTUATING, WHOLE],
      hints: [`Find ${z}’s share and how far it falls short of ${rupees(G)}.`, both ? `Split the shortfall ${ratioText(split)} between ${x} and ${y}.` : `${x} alone bears the shortfall.`],
      working: [
        { title: `${z}’s share`, text: `${rupees(P)} × ${c}/${sum} = ${rupees(zs)}` },
        { title: 'Deficiency', text: `${rupees(G)} - ${rupees(zs)} = ${rupees(def)}` },
        { title: 'Entry', text: both ? `Debit ${capitalAc(x)} ${rupees(cut[0] ?? 0)} and ${capitalAc(y)} ${rupees(cut[1] ?? 0)}; credit ${capitalAc(z)} ${rupees(def)}.` : `Debit ${capitalAc(x)}; credit ${capitalAc(z)} with ${rupees(def)}.` },
      ],
      explanation: `The guarantor${both ? 's' : ''} give${both ? '' : 's'} up ${rupees(def)} of profit to ${z}, so the guarantor${both ? 's’' : '’s'} capital ${both ? 'accounts are' : 'account is'} debited and ${capitalAc(z)} is credited.`,
      answer,
      narration: `Being the deficiency on ${z}’s guaranteed profit made good by ${both ? `${x} and ${y}` : x}.`,
      distractors: [APPROPRIATION, ...(both ? [] : [capitalAc(y)])],
      errors: [
        both
          ? err([...debits([x, y], splitFloat(def, [a, b]), false), line(capitalAc(z), 'cr', def)], `Shared the deficiency in the profit-sharing ratio ${a}:${b}.`, `The guarantors agreed to bear it ${ratioText(split)}.`, true)
          : err([...debits([x, y], splitFloat(def, [a, b]), false), line(capitalAc(z), 'cr', def)], `Shared the deficiency between ${x} and ${y} in their profit-sharing ratio.`, `${x} alone gave the guarantee, so ${y}’s share is not touched.`, true),
        err([line(capitalAc(z), 'dr', def), ...credits([x, y], cut, false)], 'Reversed the entry.', `${z} receives the deficiency, so ${capitalAc(z)} is credited.`),
        err([line(APPROPRIATION, 'dr', def), line(capitalAc(z), 'cr', def)], `Debited the ${APPROPRIATION}.`, 'The profit has already been shared; the deficiency comes out of the guarantors’ shares, not out of the firm.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const names = /^(\w+), (\w+) and (\w+) are partners/.exec(t)?.slice(1) ?? [];
    const [G, P] = rupeesIn(t);
    const stated = /deficiency in the ratio (\d+):(\d+)/.exec(t);
    const split = /alone bears/.test(t) ? [1, 0] : stated ? [Number(stated[1]), Number(stated[2])] : [];
    if (ratio === null || names.length !== 3 || G === undefined || P === undefined || split.length !== 2) return false;
    const zs = (P * (ratio[2] ?? 0)) / sumOf(ratio);
    const def = G - zs;
    const lines = [0, 1].map((k) => line(capitalAc(names[k] ?? ''), 'dr', (def * (split[k] ?? 0)) / ((split[0] ?? 0) + (split[1] ?? 0)))).filter((l) => l.amount > 0);
    return def > 0 && entryOk(q, [...lines, line(capitalAc(names[2] ?? ''), 'cr', def)]);
  },
};

// ================================================================ c8: past adjustment

export const entryPastAdjustmentTemplate: Template<EntryQuestion> = {
  ...meta('A15.entry-past-adjustment', 'c8', 'entry', 'complex', 4),
  generate(rng) {
    const n = rng.bool() ? 2 : 3;
    const f = firmScenario(rng, n, { unequal: true });
    const sum = sumOf(f.ratio);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const unit = 10000 * sum;
    const caps = f.partners.map(() => unit * rng.int(Math.ceil(200000 / unit), Math.floor(900000 / unit)));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const total = sumOf(iocs);
    const back = splitFloat(total, f.ratio);
    const net = iocs.map((v, i) => v - (back[i] ?? 0));
    if (net.every((v) => v === 0)) return null;
    const plus = net.map((v) => Math.max(v, 0));
    const minus = net.map((v) => Math.max(-v, 0));
    const answer = [...debits(f.partners, minus, true), ...credits(f.partners, plus, true)];
    const text = rng.pick([
      `${andList(f.partners)} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}. After the accounts for the year ended ${yearEnd(f.startYear)} were closed, it was found that interest on capital at ${r}% a year had been left out, although the deed provides for it. Their fixed capitals are shown below. Pass the single adjustment entry.`,
      `The closed accounts of ${f.name} for the year ended ${yearEnd(f.startYear)} omitted interest on capital at ${r}% a year. The partners, ${andList(f.partners)}, share profits in the ratio ${ratioText(f.ratio)} and have the fixed capitals below. Journalise the one entry that puts this right.`,
    ]);
    return entryBody(rng, {
      prompt: rich(text, [table(['Partner', 'Fixed capital'], f.partners.map((p, i) => [p, rupees(caps[i] ?? 0)]))]),
      conventions: ['Interest on capital is calculated on the fixed capitals for the whole year.', 'The error is corrected by one adjustment entry through the partners’ current accounts; the closed accounts are not redrawn.', FIXED, WHOLE],
      hints: ['Find the interest each partner should have received.', `Take back the same total from the partners in the ratio ${ratioText(f.ratio)}.`, 'Debit the partners who lose on the net and credit those who gain.'],
      working: [
        { title: 'Interest due', text: f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join('; ') + `; total ${rupees(total)}` },
        { title: 'Profit to take back', text: f.partners.map((p, i) => `${p} ${rupees(back[i] ?? 0)}`).join('; ') },
        { title: 'Net effect', text: f.partners.map((p, i) => `${p}: ${(net[i] ?? 0) >= 0 ? 'credit' : 'debit'} ${rupees(Math.abs(net[i] ?? 0))}`).join('; ') },
      ],
      explanation: 'Each partner should have had interest on capital, and the same total was wrongly shared as profit. Only the net difference for each partner is adjusted, through the current accounts.',
      answer,
      narration: 'Being the adjustment for interest on capital omitted last year.',
      distractors: [...f.partners.map(capitalAc), APPROPRIATION],
      errors: [
        err([...debits(f.partners, plus, true), ...credits(f.partners, minus, true)], 'Reversed the adjustment.', 'Partners who should have received more than the profit taken back are credited, not debited.', true),
        err([line(APPROPRIATION, 'dr', total), ...credits(f.partners, iocs, true)], 'Credited the full interest and debited the appropriation account.', 'The year is closed and its profit was already shared; the interest now allowed must be taken back from the partners in the profit ratio.'),
        err([...debits(f.partners, minus, false), ...credits(f.partners, plus, false)], 'Used the capital accounts.', 'With fixed capitals, adjustments of this kind go through the current accounts.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const r = Number(/interest on capital at (\d+)%/.exec(t)?.[1] ?? NaN);
    const rows = tableRows(q);
    if (ratio === null || ratio.length !== rows.length) return false;
    const names = rows.map((row) => row[0] ?? '');
    const due = rows.map((row) => (readAmount(row[1]) * r) / 100);
    const pool = sumOf(due);
    const net = due.map((d, i) => d - (pool * (ratio[i] ?? 0)) / sumOf(ratio));
    const want = [...debits(names, net.map((v) => Math.max(-v, 0)), true), ...credits(names, net.map((v) => Math.max(v, 0)), true)];
    return near(sumOf(net), 0) && entryOk(q, want);
  },
};

// ================================================================ the appropriation case

/** Every figure behind one year's Profit and Loss Appropriation Account, all in whole rupees. */
interface Case {
  f: Firm;
  caps: number[];
  /** Opening current-account balances (fixed capitals only); positive is a credit. */
  currents: number[];
  fixed: boolean;
  r: number;
  r2: number;
  draws: number[];
  iods: number[];
  iocs: number[];
  salaried: number;
  salary: number;
  commissioned: number;
  c: number;
  commission: number;
  P: number;
  divisible: number;
  profit: number[];
}

/**
 * Build a case whose every share is whole: capitals in multiples of ₹ 10,000 x the ratio total, drawings in
 * multiples of ₹ 1,000 x the ratio total, a monthly salary in multiples of ₹ 1,000 x the ratio total and a
 * net profit in multiples of ₹ 20,000 x the ratio total, so commission at 5% or 10% is whole too.
 */
function buildCase(rng: Rng, n: 2 | 3, opts: { fixed: boolean; openings: boolean }): Case | null {
  const f = firmScenario(rng, n, { unequal: true });
  const sum = sumOf(f.ratio);
  const r = rng.pick([5, 6, 8, 10, 12]);
  const r2 = rng.pick([6, 8, 10, 12]);
  const capUnit = 10000 * sum;
  const caps = f.partners.map(() => capUnit * rng.int(Math.ceil(200000 / capUnit), Math.floor(1000000 / capUnit)));
  const drawUnit = 1000 * sum;
  const draws = f.partners.map(() => drawUnit * rng.int(Math.ceil(24000 / drawUnit), Math.floor(180000 / drawUnit)));
  const iods = draws.map((d) => interestForMonths(d, r2, 6));
  const iocs = caps.map((c) => interestForMonths(c, r));
  const salaried = rng.int(0, n - 1);
  const salary = 1000 * sum * rng.int(Math.ceil(4 / sum), Math.max(Math.ceil(4 / sum), Math.floor(25 / sum)));
  const commissioned = rng.pick([...Array(n).keys()].filter((k) => k !== salaried));
  const c = rng.pick([5, 10]);
  const pUnit = 20000 * sum;
  // A believable year: net profit between 40% and 120% of the partners' total capital.
  const lo = Math.ceil((0.4 * sumOf(caps)) / pUnit);
  const hi = Math.floor((1.2 * sumOf(caps)) / pUnit);
  if (lo > hi) return null;
  const P = pUnit * rng.int(lo, hi);
  const commission = (P * c) / 100;
  const divisible = P + sumOf(iods) - sumOf(iocs) - 12 * salary - commission;
  if (divisible < P * 0.2 || !isWhole(divisible / sum)) return null;
  const profit = splitFloat(divisible, f.ratio);
  const currents = opts.openings ? f.partners.map(() => rng.step(-30000, 60000, 1000)) : f.partners.map(() => 0);
  if (opts.openings && currents.some((v) => v === 0)) return null;
  return { f, caps, currents, fixed: opts.fixed, r, r2, draws, iods, iocs, salaried, salary, commissioned, c, commission, P, divisible, profit };
}

const AP = {
  ioc: (x: string) => `To Interest on Capital: ${x}`,
  salary: (x: string) => `To Salary: ${x}`,
  commission: (x: string) => `To Commission: ${x}`,
  share: (x: string) => `To Share of Profit: ${x}`,
  pl: 'By Profit and Loss A/c',
  iod: (x: string) => `By Interest on Drawings: ${x}`,
};

/** The appropriation account rows: debits (interest, salary, commission, shares), then credits, then the total. */
function appropriationRows(k: Pick<Case, 'f' | 'iocs' | 'iods' | 'salaried' | 'salary' | 'commissioned' | 'commission' | 'P' | 'profit'>, givenProfit: boolean): FormatRow[] {
  const names = k.f.partners;
  const plRow = crRow(AP.pl, k.P);
  const rows = [
    ...names.map((x, i) => drRow(AP.ioc(x), k.iocs[i] ?? 0)),
    drRow(AP.salary(names[k.salaried] ?? ''), 12 * k.salary),
    drRow(AP.commission(names[k.commissioned] ?? ''), k.commission),
    ...names.map((x, i) => drRow(AP.share(x), k.profit[i] ?? 0)),
    givenProfit ? givenRow(plRow) : plRow,
    ...names.map((x, i) => crRow(AP.iod(x), k.iods[i] ?? 0)),
  ];
  const side = sumOf(rows.map((row) => row.cells[1] ?? 0));
  return [...rows, totalRow([side, side])];
}

function appropriationAlternatives(names: string[]): Record<string, string[]> {
  const out: Record<string, string[]> = { [AP.pl]: ['By Net Profit', 'By Profit and Loss Account'], Total: ['Totals'] };
  for (const x of names) {
    out[AP.ioc(x)] = [`To Interest on Capital A/c: ${x}`, `To ${x}’s Interest on Capital`];
    out[AP.salary(x)] = [`To Salary to ${x}`, `To ${x}’s Salary`];
    out[AP.commission(x)] = [`To Commission to ${x}`, `To ${x}’s Commission`];
    out[AP.share(x)] = [`To Profit transferred to ${x}`, `To ${x}’s Share of Profit`];
    out[AP.iod(x)] = [`By Interest on Drawings A/c: ${x}`, `By ${x}’s Interest on Drawings`];
  }
  return out;
}

const appropriationDistractors = (names: string[]) => names.flatMap((x) => [`To Interest on Drawings: ${x}`, `By Interest on Capital: ${x}`]).concat([`To Drawings: ${names[0] ?? ''}`, `By Salary: ${names[1] ?? ''}`]);

/** Rebuild the appropriation rows from figures read back from a prompt, with the account's own arithmetic. */
function appropriationFromFigures(p: {
  names: string[];
  ratio: number[];
  caps: number[];
  iods: number[];
  r: number;
  P: number;
  salaried: string;
  salary: number;
  commissioned: string;
  c: number;
}): FormatRow[] {
  const iocs = p.caps.map((c) => (c * p.r) / 100);
  const commission = (p.P * p.c) / 100;
  const creditSide = p.P + sumOf(p.iods);
  const left = creditSide - sumOf(iocs) - 12 * p.salary - commission;
  return appropriationRows(
    {
      f: { name: '', partners: p.names, ratio: p.ratio, startYear: 0 },
      iocs,
      iods: p.iods,
      salaried: p.names.indexOf(p.salaried),
      salary: p.salary,
      commissioned: p.names.indexOf(p.commissioned),
      commission,
      P: p.P,
      profit: p.ratio.map((x) => (left * x) / sumOf(p.ratio)),
    },
    true,
  );
}

const appropriationTitle = (y: number) => `Profit and Loss Appropriation Account for the year ended ${yearEnd(y)}`;

const appropriationErrors = (k: Case): CommonError<string>[] => {
  const names = k.f.partners;
  return [
    err(AP.share(names[0] ?? ''), 'Shared the profit before adding interest on drawings.', 'Interest on drawings is credited to the appropriation account, so it adds to the profit shared.', true),
    err(AP.salary(names[k.salaried] ?? ''), 'Entered one month’s salary.', `The salary is ${rupees(k.salary)} a month: ${rupees(12 * k.salary)} for the year.`),
    err(AP.ioc(names[0] ?? ''), 'Worked out interest on capital on the total capital.', 'Each partner’s interest is on that partner’s own capital.'),
    err(AP.commission(names[k.commissioned] ?? ''), 'Took the commission on the profit left after the other appropriations.', `The commission is ${k.c}% of the net profit of ${rupees(k.P)}.`),
  ];
};

// ---------------------------------------------------------------- c6: the appropriation account

export const formatAppropriationTemplate: Template<FormatQuestion> = {
  ...meta('A15.format-appropriation-account', 'c6', 'format', 'medium', 5),
  generate(rng) {
    const k = buildCase(rng, rng.bool(0.6) ? 2 : 3, { fixed: false, openings: false });
    if (k === null) return null;
    const names = k.f.partners;
    const sName = names[k.salaried] ?? '';
    const cName = names[k.commissioned] ?? '';
    const answer = appropriationRows(k, true);
    const text = rng.pick([
      `${andList(names)} are partners in ${k.f.name}, sharing profits in the ratio ${ratioText(k.f.ratio)}. The net profit for the year ended ${yearEnd(k.f.startYear)}, before any appropriation, is ${rupees(k.P)}. The deed provides for interest on capital at ${k.r}% a year, a salary of ${rupees(k.salary)} a month to ${sName} and a commission to ${cName} of ${k.c}% of that net profit. Interest on drawings has been worked out as shown. Prepare the Profit and Loss Appropriation Account for the year ended ${yearEnd(k.f.startYear)}.`,
      `The Profit and Loss Account of ${k.f.name} for the year ended ${yearEnd(k.f.startYear)} shows a net profit of ${rupees(k.P)}. Its partners, ${andList(names)}, share profits in the ratio ${ratioText(k.f.ratio)}. Under the deed, capital earns interest at ${k.r}% a year, ${sName} draws a salary of ${rupees(k.salary)} a month and ${cName} gets a commission of ${k.c}% of the net profit before appropriations. Using the figures below, prepare the Profit and Loss Appropriation Account for the year ended ${yearEnd(k.f.startYear)}.`,
    ]);
    return formatBody(rng, {
      prompt: rich(text, [table(['Partner', `Capital on ${yearStart(k.f.startYear)}`, 'Interest on drawings'], names.map((x, i) => [x, rupees(k.caps[i] ?? 0), rupees(k.iods[i] ?? 0)]))]),
      conventions: [iocRate(k.r), IOC_ON_OPENING, 'The commission is worked out on the net profit before any appropriation.', 'Show one row for each partner’s interest, interest on drawings and share of profit.', FY_END, WHOLE],
      hints: ['Credit side: the net profit and the interest on drawings.', 'Debit side: interest on capital, salary for twelve months, commission, then the shares of the balance.', `Share the balance in the ratio ${ratioText(k.f.ratio)}.`],
      working: [
        { title: 'Interest on capital', text: names.map((x, i) => `${x} ${rupees(k.iocs[i] ?? 0)}`).join('; ') },
        { title: 'Salary and commission', text: `${sName}: ${rupees(k.salary)} × 12 = ${rupees(12 * k.salary)}; ${cName}: ${rupees(k.P)} × ${k.c}% = ${rupees(k.commission)}` },
        {
          title: 'Profit to share',
          text: `${rupees(k.P)} + ${rupees(sumOf(k.iods))} - ${rupees(sumOf(k.iocs))} - ${rupees(12 * k.salary)} - ${rupees(k.commission)} = ${rupees(k.divisible)}; ${names.map((x, i) => `${x} ${rupees(k.profit[i] ?? 0)}`).join(', ')}`,
        },
      ],
      explanation: `The appropriation account starts from the net profit, adds interest on drawings, allows interest on capital, salary and commission, and shares the remaining ${rupees(k.divisible)} in the ratio ${ratioText(k.f.ratio)}.`,
      title: appropriationTitle(k.f.startYear),
      columns: ['Dr ₹', 'Cr ₹'],
      answer,
      alternatives: appropriationAlternatives(names),
      needed: answer.filter((row) => !row.given).map((row) => row.label),
      distractors: appropriationDistractors(names),
      errors: appropriationErrors(k),
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const rows = tableRows(q);
    const [P = NaN, salary = NaN] = rupeesIn(t);
    const sName = /salary of ₹ [\d,]+ a month to (\w+)|(\w+) draws a salary/.exec(t);
    const cName = /commission to (\w+) of|(\w+) gets a commission/.exec(t);
    const c = Number(/(\d+)% of (?:that|the) net profit/.exec(t)?.[1] ?? NaN);
    const r = rateIn(q.conventions, 'capital');
    if (ratio === null || sName === null || cName === null) return false;
    const want = appropriationFromFigures({
      names: rows.map((row) => row[0] ?? ''),
      ratio,
      caps: rows.map((row) => readAmount(row[1])),
      iods: rows.map((row) => readAmount(row[2])),
      r,
      P,
      salaried: sName[1] ?? sName[2] ?? '',
      salary,
      commissioned: cName[1] ?? cName[2] ?? '',
      c,
    });
    return formatOk(q, want) && drCrAgree(q.answer) && q.answer.every((row) => row.cells[0] === null || row.cells[1] === null || row.subtotal === true);
  },
};

// ---------------------------------------------------------------- c3: partners' accounts in columnar form

const CA = {
  drawings: 'To Drawings A/c',
  iod: 'To Interest on Drawings A/c',
  bdDr: 'To Balance b/d',
  cdCr: 'To Balance c/d',
  bdCr: 'By Balance b/d',
  ioc: 'By Interest on Capital A/c',
  salary: 'By Salary A/c',
  commission: 'By Commission A/c',
  share: 'By Profit and Loss Appropriation A/c',
  cdDr: 'By Balance c/d',
};

const CA_ALTERNATIVES: Record<string, string[]> = {
  [CA.drawings]: ['To Drawings'],
  [CA.iod]: ['To Interest on Drawings'],
  [CA.bdDr]: ['To Balance brought down'],
  [CA.cdCr]: ['To Balance carried down'],
  [CA.bdCr]: ['By Balance brought down'],
  [CA.ioc]: ['By Interest on Capital'],
  [CA.salary]: ['By Salary'],
  [CA.commission]: ['By Commission'],
  [CA.share]: ['By Profit and Loss Appropriation', 'By Share of Profit', 'By P&L Appropriation A/c'],
  [CA.cdDr]: ['By Balance carried down'],
  Total: ['Totals'],
};

const CA_DISTRACTORS = ['To Interest on Capital A/c', 'By Drawings A/c', 'By Interest on Drawings A/c', 'To Salary A/c', 'To Profit and Loss Appropriation A/c'];

const blankIfZero = (xs: number[]) => xs.map((v) => (v === 0 ? null : v));

/**
 * Columnar partners' accounts for the year: one column per partner. `opening` holds signed opening balances
 * (credit positive); debits are drawings and interest on them; credits are interest on capital, salary,
 * commission and the share of profit. Rows that would be blank in every column are left out.
 */
function partnerAccountRows(p: {
  opening: number[];
  givenOpening: boolean;
  draws: number[];
  iods: number[];
  iocs: number[];
  salary: number[];
  commission: number[];
  profit: number[];
}): FormatRow[] {
  const n = p.opening.length;
  const closing = p.opening.map((o, i) => o + (p.iocs[i] ?? 0) + (p.salary[i] ?? 0) + (p.commission[i] ?? 0) + (p.profit[i] ?? 0) - (p.draws[i] ?? 0) - (p.iods[i] ?? 0));
  const row = (label: string, cells: number[], given = false): FormatRow | null => {
    if (cells.every((v) => v === 0)) return null;
    const r: FormatRow = { label, cells: blankIfZero(cells) };
    return given ? givenRow(r) : r;
  };
  const rows = [
    row(CA.bdDr, p.opening.map((o) => Math.max(-o, 0)), p.givenOpening),
    row(CA.drawings, p.draws),
    row(CA.iod, p.iods),
    row(CA.cdCr, closing.map((k) => Math.max(k, 0))),
    row(CA.bdCr, p.opening.map((o) => Math.max(o, 0)), p.givenOpening),
    row(CA.ioc, p.iocs),
    row(CA.salary, p.salary),
    row(CA.commission, p.commission),
    row(CA.share, p.profit),
    row(CA.cdDr, closing.map((k) => Math.max(-k, 0))),
  ].filter((r): r is FormatRow => r !== null);
  const totals = [...Array(n).keys()].map((j) => sumOf(rows.filter((r) => r.label.startsWith('To ')).map((r) => r.cells[j] ?? 0)));
  return [...rows, totalRow(totals)];
}

const neededLabels = (rows: FormatRow[]) => rows.filter((r) => !r.given).map((r) => r.label);

export const formatCapitalAccountsTemplate: Template<FormatQuestion> = {
  ...meta('A15.format-capital-accounts-fluctuating', 'c3', 'format', 'medium', 5),
  generate(rng) {
    const f = firmScenario(rng, 2, { unequal: true });
    const [x = '', y = ''] = f.partners;
    const sum = sumOf(f.ratio);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 900000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    const salaried = rng.int(0, 1);
    const s = rng.step(4000, 20000, 1000);
    const salary = [0, 1].map((i) => (i === salaried ? 12 * s : 0));
    const D = rng.step(sum * 10000, sum * 80000, sum * 1000);
    const profit = splitFloat(D, f.ratio);
    const draws = f.partners.map(() => rng.step(20000, 150000, 1000));
    const iods = f.partners.map(() => rng.step(500, 5000, 50));
    const answer = partnerAccountRows({ opening: caps, givenOpening: true, draws, iods, iocs, salary, commission: [0, 0], profit });
    if (answer.some((row) => row.label === CA.cdDr)) return null;
    const sName = f.partners[salaried] ?? '';
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name}, sharing profits in the ratio ${ratioText(f.ratio)}, with fluctuating capitals. For the year ended ${yearEnd(f.startYear)}, interest on capital is allowed at ${r}% a year and ${sName} gets a salary of ${rupees(s)} a month. The profit left after interest on capital and salary, to be shared, is ${rupees(D)}. Prepare the partners’ capital accounts from the details below.`,
      `The capitals of ${x} and ${y} in ${f.name} are fluctuating; profits are shared in the ratio ${ratioText(f.ratio)}. In the year ended ${yearEnd(f.startYear)}, capital earned interest at ${r}% a year, ${sName} was paid a salary of ${rupees(s)} a month, and ${rupees(D)} of profit remained to be shared after those items. Prepare the partners’ capital accounts using the details below.`,
    ]);
    return formatBody(rng, {
      prompt: rich(text, [
        table(['Partner', `Capital on ${yearStart(f.startYear)}`, 'Drawings', 'Interest on drawings'], f.partners.map((p, i) => [p, rupees(caps[i] ?? 0), rupees(draws[i] ?? 0), rupees(iods[i] ?? 0)])),
      ]),
      conventions: [iocRate(r), IOC_ON_OPENING, FLUCTUATING, 'Prepare the accounts in columnar form, one column for each partner; leave a cell blank where an item does not apply.', FY_END, WHOLE],
      hints: ['The opening capitals are printed for you on the credit side.', 'Credit interest on capital, salary for twelve months and each share of profit; debit drawings and interest on drawings.', 'The balance carried down makes the two sides of each column equal.'],
      working: [
        { title: 'Interest on capital', text: f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join('; ') },
        { title: 'Salary and shares of profit', text: `${sName} ${rupees(12 * s)}; profit ${rupees(D)} shared ${ratioText(f.ratio)}: ${f.partners.map((p, i) => `${p} ${rupees(profit[i] ?? 0)}`).join(', ')}` },
        { title: 'Balances carried down', text: f.partners.map((p, i) => `${p} ${rupees((answer.find((row) => row.label === CA.cdCr)?.cells[i] ?? 0) as number)}`).join('; ') },
      ],
      explanation: 'With fluctuating capitals, each capital account takes the opening capital, the credits for interest, salary and profit, and the debits for drawings and interest on drawings; the closing balance is carried down.',
      title: 'Partners’ Capital Accounts',
      columns: [`${x} ₹`, `${y} ₹`],
      answer,
      alternatives: CA_ALTERNATIVES,
      needed: neededLabels(answer),
      distractors: CA_DISTRACTORS,
      errors: [
        err(CA.iod, 'Credited the interest on drawings.', 'Interest on drawings is charged to the partner, a debit in the capital account.', true),
        err(CA.salary, 'Entered one month’s salary.', `The salary is ${rupees(s)} a month: ${rupees(12 * s)} for the year.`),
        err(CA.share, 'Shared the profit equally.', `The partners share profits in the ratio ${ratioText(f.ratio)}.`),
        err(CA.cdCr, 'Carried down the balance before the year’s adjustments.', 'The closing balance comes after every credit and debit of the year.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const r = rateIn(q.conventions, 'capital');
    const rows = tableRows(q);
    const [s = NaN, D = NaN] = rupeesIn(t);
    const sName = /(\w+) gets a salary|(\w+) was paid a salary/.exec(t);
    if (ratio === null || sName === null) return false;
    const names = rows.map((row) => row[0] ?? '');
    const salaried = names.indexOf(sName[1] ?? sName[2] ?? '');
    const want = partnerAccountRows({
      opening: rows.map((row) => readAmount(row[1])),
      givenOpening: true,
      draws: rows.map((row) => readAmount(row[2])),
      iods: rows.map((row) => readAmount(row[3])),
      iocs: rows.map((row) => (readAmount(row[1]) * r) / 100),
      salary: names.map((_, i) => (i === salaried ? 12 * s : 0)),
      commission: names.map(() => 0),
      profit: ratio.map((x) => (D * x) / sumOf(ratio)),
    });
    return salaried >= 0 && formatOk(q, want) && sidesAgree(q.answer, 2);
  },
};

export const formatCurrentAccountsTemplate: Template<FormatQuestion> = {
  ...meta('A15.format-current-accounts-fixed', 'c3', 'format', 'complex', 6),
  generate(rng) {
    const f = firmScenario(rng, 2, { unequal: true });
    const [x = '', y = ''] = f.partners;
    const sum = sumOf(f.ratio);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const r2 = rng.pick([6, 8, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 900000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    // One partner starts with a debit balance on the current account, the other with a credit.
    const debtor = rng.int(0, 1);
    const opening = f.partners.map((_, i) => (i === debtor ? -rng.step(2000, 30000, 1000) : rng.step(5000, 60000, 1000)));
    const salaried = rng.int(0, 1);
    const s = rng.step(3000, 15000, 1000);
    const salary = [0, 1].map((i) => (i === salaried ? 12 * s : 0));
    const D = rng.step(sum * 8000, sum * 60000, sum * 1000);
    const profit = splitFloat(D, f.ratio);
    const draws = f.partners.map(() => rng.step(24000, 200000, 1000));
    const iods = draws.map((d) => interestForMonths(d, r2, 6));
    const answer = partnerAccountRows({ opening, givenOpening: true, draws, iods, iocs, salary, commission: [0, 0], profit });
    const sName = f.partners[salaried] ?? '';
    const balanceCell = (v: number) => `${v > 0 ? 'Credit' : 'Debit'} ${rupees(Math.abs(v))}`;
    const text = rng.pick([
      `${x} and ${y} are partners in ${f.name} with fixed capitals, sharing profits in the ratio ${ratioText(f.ratio)}. For the year ended ${yearEnd(f.startYear)}, the deed allows interest on capital at ${r}% a year and a salary of ${rupees(s)} a month to ${sName}, and charges interest on drawings at ${r2}% a year. The profit left to be shared after interest on capital and salary is ${rupees(D)}. Prepare the partners’ current accounts.`,
      `${f.name} keeps fixed capitals for its partners, ${x} and ${y}, who share profits in the ratio ${ratioText(f.ratio)}. In the year ended ${yearEnd(f.startYear)}, capital earned interest at ${r}% a year, ${sName} was entitled to a salary of ${rupees(s)} a month, and drawings bore interest at ${r2}% a year. After interest on capital and salary, ${rupees(D)} of profit was left to share. Prepare the partners’ current accounts.`,
    ]);
    return formatBody(rng, {
      prompt: rich(text, [
        table(
          ['Partner', 'Fixed capital', `Current account on ${yearStart(f.startYear)}`, 'Drawings during the year'],
          f.partners.map((p, i) => [p, rupees(caps[i] ?? 0), balanceCell(opening[i] ?? 0), rupees(draws[i] ?? 0)]),
        ),
      ]),
      conventions: [iocRate(r), 'Interest on capital is calculated on the fixed capitals.', IOD_NO_DATES, FIXED, 'Prepare the accounts in columnar form, one column for each partner; leave a cell blank where an item does not apply.', FY_END, WHOLE],
      hints: ['A debit opening balance goes on the debit side, a credit one on the credit side; both are printed for you.', 'Interest on drawings: six months on each partner’s drawings.', 'A column whose debits exceed its credits closes with a balance carried down on the credit side.'],
      working: [
        { title: 'Interest on capital', text: f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join('; ') },
        { title: 'Interest on drawings', text: f.partners.map((p, i) => `${p}: ${rupees(draws[i] ?? 0)} × ${r2}% × 6/12 = ${rupees(iods[i] ?? 0)}`).join('; ') },
        { title: 'Shares of profit', text: `${rupees(D)} shared ${ratioText(f.ratio)}: ${f.partners.map((p, i) => `${p} ${rupees(profit[i] ?? 0)}`).join(', ')}` },
      ],
      explanation: 'With fixed capitals, the current accounts take every routine item: interest, salary and profit on the credit side, drawings and interest on drawings on the debit side, starting from each opening balance. A partner whose debits are larger ends with a debit balance carried down.',
      title: 'Partners’ Current Accounts',
      columns: [`${x} ₹`, `${y} ₹`],
      answer,
      alternatives: CA_ALTERNATIVES,
      needed: neededLabels(answer),
      distractors: [...CA_DISTRACTORS, ...[CA.cdCr, CA.cdDr].filter((l) => !answer.some((row) => row.label === l))],
      errors: [
        err(CA.iod, 'Charged a full year’s interest on drawings.', 'With the dates unknown, drawings are out for six months on average.', true),
        err(CA.ioc, 'Worked out interest on the current account balance.', 'Interest on capital is on the fixed capital.'),
        err(CA.bdDr, 'Put a debit opening balance on the credit side.', 'A debit balance means the partner owes the firm; it starts the debit side.'),
        err(CA.share, 'Shared the profit equally.', `The partners share profits in the ratio ${ratioText(f.ratio)}.`),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const r = rateIn(q.conventions, 'capital');
    const r2 = Number(/interest on drawings at (\d+)%|drawings bore interest at (\d+)%/.exec(t)?.slice(1).find((v) => v !== undefined) ?? NaN);
    const rows = tableRows(q);
    const [s = NaN, D = NaN] = rupeesIn(t);
    const sName = /month to (\w+), and|(\w+) was entitled to a salary/.exec(t);
    if (ratio === null || sName === null) return false;
    const names = rows.map((row) => row[0] ?? '');
    const salaried = names.indexOf(sName[1] ?? sName[2] ?? '');
    const signed = (cell: string | undefined) => (/^Debit/.test(cell ?? '') ? -1 : 1) * readAmount(cell);
    const want = partnerAccountRows({
      opening: rows.map((row) => signed(row[2])),
      givenOpening: true,
      draws: rows.map((row) => readAmount(row[3])),
      iods: rows.map((row) => interestForMonths(readAmount(row[3]) / 2, r2)),
      iocs: rows.map((row) => (readAmount(row[1]) * r) / 100),
      salary: names.map((_, i) => (i === salaried ? 12 * s : 0)),
      commission: names.map(() => 0),
      profit: ratio.map((x) => (D * x) / sumOf(ratio)),
    });
    return salaried >= 0 && formatOk(q, want) && sidesAgree(q.answer, 2);
  },
};

// ================================================================ sets

/** Turn an entry or format body into a set item with its own id and marks. */
function setItem<B extends object>(id: string, version: number, seed: number, n: number, conceptId: string, kind: 'entry' | 'format', difficulty: Template['difficulty'], marks: number, body: B) {
  return { id: `gen:${id}:${version}:${seed}#${n}`, templateId: id, topicId: TOPIC, conceptId, kind, difficulty, marks, ...body } as unknown as Exclude<Question, SetQuestion>;
}

const SET_JOURNAL_ID = 'A15.set-journalise-appropriations';
const SET_JOURNAL_VERSION = 1;

export const setJournalAppropriationsTemplate: Template<SetQuestion> = {
  ...meta(SET_JOURNAL_ID, 'c6', 'set', 'medium', 8, SET_JOURNAL_VERSION),
  generate(rng, ctx) {
    const f = firmScenario(rng, 2, { unequal: true });
    const [x = '', y = ''] = f.partners;
    const sum = sumOf(f.ratio);
    const r = rng.pick([5, 6, 8, 10, 12]);
    const r2 = rng.pick([6, 8, 10, 12]);
    const caps = f.partners.map(() => rng.step(200000, 900000, 10000));
    const iocs = caps.map((c) => interestForMonths(c, r));
    // Drawings in multiples of ₹ 1,000 x the ratio total keep every share of the key slip whole.
    const draws = f.partners.map(() => 1000 * sum * rng.int(Math.ceil(24 / sum), Math.floor(180 / sum)));
    const iods = draws.map((d) => interestForMonths(d, r2, 6));
    const s = rng.step(4000, 20000, 1000);
    const D = rng.step(sum * 10000, sum * 80000, sum * 1000);
    const P = D - sumOf(iods) + sumOf(iocs) + 12 * s;
    const profit = splitFloat(D, f.ratio);
    let n = 0;
    const part = (p: { text: string; explanation: string; answer: EntryLine[]; narration: string; distractors: string[]; errors: CommonError<EntryLine[]>[] }) => {
      n += 1;
      const body = entryBody(rng, { prompt: rich(p.text), conventions: [FIXED, DIRECT_APPROPRIATION], hints: [], working: [], explanation: p.explanation, answer: p.answer, narration: p.narration, distractors: p.distractors, errors: p.errors });
      return body === null ? null : setItem(SET_JOURNAL_ID, SET_JOURNAL_VERSION, ctx.seed, n, 'c6', 'entry', 'medium', 2, body);
    };
    const toCurrent = (amounts: number[]) => credits(f.partners, amounts, true);
    const items = [
      part({
        text: '(a) Journalise the interest on capital.',
        explanation: `Interest on capital, ${f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join(' and ')}, is debited to the ${APPROPRIATION} and credited to the current accounts.`,
        answer: [line(APPROPRIATION, 'dr', sumOf(iocs)), ...toCurrent(iocs)],
        narration: 'Being interest on capital allowed to the partners.',
        distractors: [capitalAc(x), capitalAc(y), PL],
        errors: [
          err([line(APPROPRIATION, 'dr', sumOf(iocs)), ...credits(f.partners, iocs, false)], 'Credited the capital accounts.', 'With fixed capitals, interest on capital goes to the current accounts.', true),
          err([...debits(f.partners, iocs, true), line(APPROPRIATION, 'cr', sumOf(iocs))], 'Reversed the entry.', 'Interest on capital is due to the partners, so their accounts are credited.'),
        ],
      }),
      part({
        text: '(b) Journalise the interest on drawings.',
        explanation: `Interest on drawings for six months, ${f.partners.map((p, i) => `${p} ${rupees(iods[i] ?? 0)}`).join(' and ')}, is debited to the current accounts and credited to the ${APPROPRIATION}.`,
        answer: [...debits(f.partners, iods, true), line(APPROPRIATION, 'cr', sumOf(iods))],
        narration: 'Being interest on drawings charged to the partners.',
        distractors: [capitalAc(x), capitalAc(y), IOD_ACCOUNT],
        errors: [
          err([line(APPROPRIATION, 'dr', sumOf(iods)), ...toCurrent(iods)], 'Reversed the entry.', 'The partners pay interest on drawings, so their accounts are debited.', true),
          err([...debits(f.partners, draws.map((d) => interestForMonths(d, r2)), true), line(APPROPRIATION, 'cr', interestForMonths(sumOf(draws), r2))], 'Charged a full year’s interest.', 'With the dates unknown, the drawings are out for six months on average.'),
        ],
      }),
      part({
        text: `(c) Journalise ${y}’s salary for the year.`,
        explanation: `${y}’s salary of ${rupees(s)} a month, ${rupees(12 * s)} for the year, is an appropriation credited to ${currentAc(y)}.`,
        answer: [line(APPROPRIATION, 'dr', 12 * s), line(currentAc(y), 'cr', 12 * s)],
        narration: `Being salary for the year credited to ${y}.`,
        distractors: [PL, capitalAc(y)],
        errors: [
          err([line(PL, 'dr', 12 * s), line(currentAc(y), 'cr', 12 * s)], `Debited the ${PL}.`, 'A partner’s salary is an appropriation of profit, not an expense.', true),
          err([line(APPROPRIATION, 'dr', s), line(currentAc(y), 'cr', s)], 'Recorded one month’s salary.', `The salary is ${rupees(s)} a month: ${rupees(12 * s)} for the year.`),
        ],
      }),
      part({
        text: '(d) Journalise the transfer of the remaining profit to the partners.',
        explanation: `The remaining ${rupees(D)} is shared ${ratioText(f.ratio)}: ${f.partners.map((p, i) => `${p} ${rupees(profit[i] ?? 0)}`).join(' and ')}.`,
        answer: [line(APPROPRIATION, 'dr', D), ...toCurrent(profit)],
        narration: 'Being the balance of profit transferred to the partners’ current accounts.',
        distractors: [capitalAc(x), capitalAc(y)],
        errors: [
          err([line(APPROPRIATION, 'dr', D - sumOf(iods)), ...toCurrent(splitFloat(D - sumOf(iods), f.ratio))], 'Shared the profit without the interest on drawings.', 'Interest on drawings is credited to the appropriation account and adds to the profit shared.', true),
          err([line(APPROPRIATION, 'dr', D), ...toCurrent([D / 2, D / 2])], 'Shared the profit equally.', `The partners share in the ratio ${ratioText(f.ratio)}.`),
          err([line(APPROPRIATION, 'dr', D), ...credits(f.partners, profit, false)], 'Credited the capital accounts.', 'With fixed capitals, shares of profit go to the current accounts.'),
        ],
      }),
    ];
    if (items.some((i) => i === null)) return null;
    const text = `${x} and ${y} are partners in ${f.name} with fixed capitals, sharing profits in the ratio ${ratioText(f.ratio)}. The net profit for the year ended ${yearEnd(f.startYear)} is ${rupees(P)}. The deed allows interest on capital at ${r}% a year, charges interest on drawings at ${r2}% a year and gives ${y} a salary of ${rupees(s)} a month. Using the figures below, journalise the four appropriations.`;
    return {
      prompt: rich(text, [table(['Partner', 'Fixed capital', 'Drawings during the year'], f.partners.map((p, i) => [p, rupees(caps[i] ?? 0), rupees(draws[i] ?? 0)]))]),
      conventions: [iocRate(r), IOC_ON_OPENING, iodRate(r2), IOD_NO_DATES, FIXED, DIRECT_APPROPRIATION, FY_END, WHOLE],
      hints: ['Interest on capital and salary are credited to the partners; interest on drawings is debited to them.', 'Profit to share = net profit + interest on drawings - interest on capital - salary.'],
      working: [
        { title: 'Interest on capital', text: f.partners.map((p, i) => `${p} ${rupees(iocs[i] ?? 0)}`).join('; ') },
        { title: 'Interest on drawings', text: f.partners.map((p, i) => `${p}: ${rupees(draws[i] ?? 0)} × ${r2}% × 6/12 = ${rupees(iods[i] ?? 0)}`).join('; ') },
        { title: 'Profit to share', text: `${rupees(P)} + ${rupees(sumOf(iods))} - ${rupees(sumOf(iocs))} - ${rupees(12 * s)} = ${rupees(D)}` },
      ],
      explanation: 'Every appropriation runs through the Profit and Loss Appropriation Account and, with fixed capitals, into the partners’ current accounts.',
      items: items as Exclude<Question, SetQuestion>[],
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const r = rateIn(q.conventions, 'capital');
    const r2 = rateIn(q.conventions, 'drawings');
    const [P = NaN, s = NaN] = rupeesIn(t);
    const rows = tableRows(q);
    const names = rows.map((row) => row[0] ?? '');
    const y = /gives (\w+) a salary/.exec(t)?.[1] ?? '';
    if (ratio === null || names.length !== 2) return false;
    const iocs = rows.map((row) => (readAmount(row[1]) * r) / 100);
    const iods = rows.map((row) => interestForMonths(readAmount(row[2]) / 2, r2));
    const D = P + sumOf(iods) - sumOf(iocs) - 12 * s;
    const want: EntryLine[][] = [
      [line(APPROPRIATION, 'dr', sumOf(iocs)), ...credits(names, iocs, true)],
      [...debits(names, iods, true), line(APPROPRIATION, 'cr', sumOf(iods))],
      [line(APPROPRIATION, 'dr', 12 * s), line(currentAc(y), 'cr', 12 * s)],
      [line(APPROPRIATION, 'dr', D), ...credits(names, ratio.map((x) => (D * x) / sumOf(ratio)), true)],
    ];
    return (
      q.items.length === 4 &&
      q.items.every((item, i) => item.kind === 'entry' && entryOk(item, want[i] ?? [])) &&
      sumOf(q.items.map((item) => item.marks)) === q.marks
    );
  },
};

const SET_CASE_ID = 'A15.set-appropriation-and-partners-accounts';
const SET_CASE_VERSION = 1;

export const setAppropriationCaseTemplate: Template<SetQuestion> = {
  ...meta(SET_CASE_ID, 'c6', 'set', 'complex', 10, SET_CASE_VERSION),
  generate(rng, ctx) {
    const fixed = rng.bool();
    const k = buildCase(rng, rng.bool(0.6) ? 2 : 3, { fixed, openings: fixed });
    if (k === null) return null;
    const names = k.f.partners;
    const sName = names[k.salaried] ?? '';
    const cName = names[k.commissioned] ?? '';
    const appropriation = appropriationRows(k, false);
    const salary = names.map((_, i) => (i === k.salaried ? 12 * k.salary : 0));
    const commission = names.map((_, i) => (i === k.commissioned ? k.commission : 0));
    const accounts = partnerAccountRows({ opening: fixed ? k.currents : k.caps, givenOpening: true, draws: k.draws, iods: k.iods, iocs: k.iocs, salary, commission, profit: k.profit });
    const kindName = fixed ? 'current' : 'capital';
    const a = formatBody(rng, {
      prompt: rich(`(a) Prepare the Profit and Loss Appropriation Account for the year ended ${yearEnd(k.f.startYear)}.`),
      conventions: ['Show one row for each partner’s interest, interest on drawings and share of profit.'],
      hints: [],
      working: [],
      explanation: `Net profit ${rupees(k.P)} plus interest on drawings, less interest on capital, salary and commission, leaves ${rupees(k.divisible)} to share ${ratioText(k.f.ratio)}.`,
      title: appropriationTitle(k.f.startYear),
      columns: ['Dr ₹', 'Cr ₹'],
      answer: appropriation,
      alternatives: appropriationAlternatives(names),
      needed: neededLabels(appropriation),
      distractors: appropriationDistractors(names),
      errors: appropriationErrors(k),
    });
    const b = formatBody(rng, {
      prompt: rich(`(b) Prepare the partners’ ${kindName} accounts in columnar form.`),
      conventions: ['Leave a cell blank where an item does not apply.'],
      hints: [],
      working: [],
      explanation: `Each ${kindName} account takes the opening balance, the credits from the appropriation account and the debits for drawings and interest on drawings.`,
      title: `Partners’ ${fixed ? 'Current' : 'Capital'} Accounts`,
      columns: names.map((x) => `${x} ₹`),
      answer: accounts,
      alternatives: CA_ALTERNATIVES,
      needed: neededLabels(accounts),
      distractors: [...CA_DISTRACTORS, ...[CA.cdCr, CA.cdDr].filter((l) => !accounts.some((row) => row.label === l))],
      errors: [
        err(CA.iod, 'Credited the interest on drawings.', 'Interest on drawings is charged to the partner, a debit.', true),
        err(CA.commission, 'Left out the commission.', `${cName}’s commission is credited to ${cName}’s ${kindName} account.`),
        err(CA.share, 'Used the profit before appropriations.', 'Only the balance left after interest, salary and commission is shared.'),
      ],
    });
    if (a === null || b === null) return null;
    const items = [setItem(SET_CASE_ID, SET_CASE_VERSION, ctx.seed, 1, 'c6', 'format', 'complex', 5, a), setItem(SET_CASE_ID, SET_CASE_VERSION, ctx.seed, 2, 'c3', 'format', 'complex', 5, b)];
    const balanceCell = (v: number) => `${v > 0 ? 'Credit' : 'Debit'} ${rupees(Math.abs(v))}`;
    const head = fixed
      ? ['Partner', 'Fixed capital', `Current account on ${yearStart(k.f.startYear)}`, 'Drawings during the year']
      : ['Partner', `Capital on ${yearStart(k.f.startYear)}`, 'Drawings during the year'];
    const rows = names.map((x, i) => (fixed ? [x, rupees(k.caps[i] ?? 0), balanceCell(k.currents[i] ?? 0), rupees(k.draws[i] ?? 0)] : [x, rupees(k.caps[i] ?? 0), rupees(k.draws[i] ?? 0)]));
    const text = `${andList(names)} are partners in ${k.f.name} with ${fixed ? 'fixed' : 'fluctuating'} capitals, sharing profits in the ratio ${ratioText(k.f.ratio)}. The net profit for the year ended ${yearEnd(k.f.startYear)}, before any appropriation, is ${rupees(k.P)}. The deed provides: interest on capital at ${k.r}% a year; interest on drawings at ${k.r2}% a year; a salary of ${rupees(k.salary)} a month to ${sName}; and a commission to ${cName} of ${k.c}% of the net profit before any appropriation. Answer both parts from the details below.`;
    return {
      prompt: rich(text, [table(head, rows)]),
      conventions: [iocRate(k.r), fixed ? 'Interest on capital is calculated on the fixed capitals.' : IOC_ON_OPENING, iodRate(k.r2), IOD_NO_DATES, fixed ? FIXED : FLUCTUATING, FY_END, WHOLE],
      hints: [
        'Work out interest on capital, interest on drawings (six months), the salary for twelve months and the commission first.',
        'Profit to share = net profit + interest on drawings - interest on capital - salary - commission.',
        `Carry every appropriation into the partners’ ${kindName} accounts.`,
      ],
      working: [
        { title: 'Interest on capital', text: names.map((x, i) => `${x} ${rupees(k.iocs[i] ?? 0)}`).join('; ') },
        { title: 'Interest on drawings', text: names.map((x, i) => `${x}: ${rupees(k.draws[i] ?? 0)} × ${k.r2}% × 6/12 = ${rupees(k.iods[i] ?? 0)}`).join('; ') },
        {
          title: 'Profit to share',
          text: `${rupees(k.P)} + ${rupees(sumOf(k.iods))} - ${rupees(sumOf(k.iocs))} - ${rupees(12 * k.salary)} - ${rupees(k.commission)} = ${rupees(k.divisible)}; ${names.map((x, i) => `${x} ${rupees(k.profit[i] ?? 0)}`).join(', ')}`,
        },
      ],
      explanation: `The appropriation account shares out the year’s profit, and each item it gives to or takes from a partner is posted to that partner’s ${kindName} account.`,
      items,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const ratio = ratioIn(t);
    const fixed = q.conventions.includes(FIXED);
    const r = rateIn(q.conventions, 'capital');
    const r2 = rateIn(q.conventions, 'drawings');
    const [P = NaN, salary = NaN] = rupeesIn(t);
    const sName = /a month to (\w+);/.exec(t)?.[1] ?? '';
    const cName = /commission to (\w+) of/.exec(t)?.[1] ?? '';
    const c = Number(/of (\d+)% of the net profit/.exec(t)?.[1] ?? NaN);
    const rows = tableRows(q);
    const [a, b] = q.items;
    if (ratio === null || a?.kind !== 'format' || b?.kind !== 'format') return false;
    const names = rows.map((row) => row[0] ?? '');
    const caps = rows.map((row) => readAmount(row[1]));
    const draws = rows.map((row) => readAmount(row[fixed ? 3 : 2]));
    const iods = draws.map((d) => interestForMonths(d / 2, r2));
    const want = appropriationFromFigures({ names, ratio, caps, iods, r, P, salaried: sName, salary, commissioned: cName, c });
    const wantA = want.map((row) => (row.label === AP.pl ? { label: row.label, cells: row.cells } : row));
    const shareOf = (x: string) => want.find((row) => row.label === AP.share(x))?.cells[0] ?? NaN;
    const signed = (cell: string | undefined) => (/^Debit/.test(cell ?? '') ? -1 : 1) * readAmount(cell);
    const wantB = partnerAccountRows({
      opening: fixed ? rows.map((row) => signed(row[2])) : caps,
      givenOpening: true,
      draws,
      iods,
      iocs: caps.map((cap) => (cap * r) / 100),
      salary: names.map((x) => (x === sName ? 12 * salary : 0)),
      commission: names.map((x) => (x === cName ? (P * c) / 100 : 0)),
      profit: names.map(shareOf),
    });
    return (
      formatOk(a, wantA) &&
      formatOk(b, wantB) &&
      drCrAgree(a.answer) &&
      sidesAgree(b.answer, names.length) &&
      q.items.length === 2 &&
      sumOf(q.items.map((item) => item.marks)) === q.marks
    );
  },
};

export const appliedTemplates: Template[] = [
  entryInterestOnCapitalTemplate,
  entryInterestOnDrawingsTemplate,
  entryLoanInterestTemplate,
  entryGuaranteeTemplate,
  entryPastAdjustmentTemplate,
  formatAppropriationTemplate,
  formatCapitalAccountsTemplate,
  formatCurrentAccountsTemplate,
  setJournalAppropriationsTemplate,
  setAppropriationCaseTemplate,
] as Template[];
