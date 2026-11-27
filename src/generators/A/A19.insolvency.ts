/**
 * A19 templates (part 2): the insolvency of a partner (c5, the capital-ratio rule) and of all the partners
 * (c6). Each `verify` reads the printed figures back and recomputes the deficiency and its division; the
 * exam-length set also proves itself through the bank account.
 */
import type { EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, SetQuestion, Table } from '@/content/types';
import { rich, table } from '@/content/rich';
import { lcm } from '@/engine/accounting/partnership';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { entryBody, entryOk, line, near, numericBody, sumOf } from '../shared/accountsBody';
import {
  BRING_LOSS,
  BY_BANK,
  DR_CR,
  FIXED_CAPITALS,
  FLUCTUATING,
  GARNER,
  NO_FURTHER,
  PL_RATIO,
  amount,
  capAc,
  columnarBalances,
  crRow,
  drRow,
  err,
  factAmount,
  factsTable,
  firm,
  firm4,
  firmFrom,
  firmSentence,
  formatItem,
  given,
  ledgerBody,
  ledgerOk,
  meta,
  partOf,
  ratioSum,
  tfTemplate,
  totalRow,
  twoSidedBalances,
  type Firm,
  type TfEntry,
} from './A19.shared';
import { WHOLE, WHOLE_RUPEES, near as closeTo, ratioText, readAmount, rupees, rupeesIn, yearEnd } from './partnership.shared';

const NUM_MARKS = { easy: 2, medium: 3, complex: 4 } as const;

/** Capital ratios of the two solvent partners. */
const PAIRS: readonly [number, number][] = [[3, 2], [2, 1], [1, 1], [4, 3], [5, 2], [3, 1], [5, 3], [1, 2], [2, 3], [1, 3]];

/** A capital ratio for two partners that differs from their profit-sharing ratio. */
const pairUnlike = (rng: Rng, r1: number, r2: number) => rng.pick(PAIRS.filter(([x, y]) => x * r2 !== y * r1));

const insolventOf = (text: string) => /(\p{L}+) (?:is|becomes) insolvent/u.exec(text)?.[1];

// ---------------------------------------------------------------- c5: sharing the deficiency

export const deficiencyFixedTemplate: Template<NumericQuestion> = {
  ...meta('A19.deficiency-fixed', 'c5', 'numeric', 'easy', NUM_MARKS.easy),
  generate(rng) {
    const f = firm(rng);
    const [x, a, b] = rng.shuffle([0, 1, 2]) as [number, number, number];
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const [ta, tb] = pairUnlike(rng, ra, rb);
    const unit = amount(rng, 40000, 160000, 10000);
    const capX = amount(rng, 50000, 200000, 10000);
    const d = amount(rng, 12000, 180000, lcm(1000, ta + tb));
    if (unit === null || capX === null || d === null) return null;
    const [X, A, B] = [f.partners[x] ?? '', f.partners[a] ?? '', f.partners[b] ?? ''];
    const [capA, capB] = [unit * ta, unit * tb];
    const answer = (d * ta) / (ta + tb);
    return numericBody({
      prompt: rich(`${firmSentence(f)} On dissolution, ${X} is insolvent and the deficiency on ${X}’s capital account is ${rupees(d)}. Find the part of it borne by ${A}.`, [
        factsTable(f.partners.map((n, i) => [`${n}’s fixed capital`, rupees(i === x ? capX : i === a ? capA : capB)])),
      ]),
      conventions: [GARNER, FIXED_CAPITALS, WHOLE_RUPEES],
      hints: ['Only the solvent partners bear it.', `Divide in the ratio of ${A}’s and ${B}’s fixed capitals.`],
      working: [
        { title: 'Capital ratio', text: `${rupees(capA)} : ${rupees(capB)} = ${ta}:${tb}` },
        { title: `${A}’s part`, text: `${rupees(d)} × ${ta}/${ta + tb} = ${rupees(answer)}` },
      ],
      explanation: `The solvent partners bear the deficiency in the ratio of their capitals, ${ta}:${tb}, so ${A} bears ${rupees(answer)}.`,
      answer,
      errors: [
        err((d * ra) / (ra + rb), 'Used the profit-sharing ratio.', 'A loss from a partner’s insolvency is borne in the capital ratio, not the profit-sharing ratio.', true),
        err(d / 2, 'Shared the deficiency equally.', 'The solvent partners bear it in the ratio of their capitals.'),
        err(d, 'Charged the whole deficiency.', 'Both solvent partners bear a part of it.'),
        err((d * capA) / (capA + capB + capX), 'Included the insolvent partner’s capital.', 'Only the solvent partners’ capitals form the ratio.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const X = insolventOf(q.prompt.text);
    const A = /borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1];
    const d = rupeesIn(q.prompt.text)[0];
    if (f === null || X === undefined || A === undefined || d === undefined) return false;
    const solvent = f.partners.filter((n) => n !== X).map((n) => factAmount(q, `${n}’s fixed capital`));
    return closeTo(q.answer, (d / sumOf(solvent)) * factAmount(q, `${A}’s fixed capital`));
  },
};

export const fluctuatingRatioTemplate: Template<NumericQuestion> = {
  ...meta('A19.fluctuating-ratio', 'c5', 'numeric', 'complex', NUM_MARKS.complex),
  generate(rng) {
    const f = firm(rng);
    const s = ratioSum(f);
    const [x, a, b] = rng.shuffle([0, 1, 2]) as [number, number, number];
    const [ra, rb, rx] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0, f.ratio[x] ?? 0];
    const [ta, tb] = pairUnlike(rng, ra, rb);
    const reserve = amount(rng, 30000, 150000, lcm(1000, s));
    const unit = amount(rng, 60000, 200000, 10000);
    const baseX = (ta + tb) * 1000 * rng.int(4, 20);
    if (reserve === null || unit === null) return null;
    const g = lcm(1000, s * (ta + tb));
    const loss = g * Math.ceil(((baseX * s) / rx + 5000) / g) + g * rng.int(1, 8);
    const baseA = unit * ta;
    const baseB = unit * tb;
    const draws = [0, 1, 2].map(() => amount(rng, 10000, 60000, 1000) ?? 0);
    const caps = [0, 1, 2].map((i) => (i === x ? baseX : i === a ? baseA : baseB) - partOf(reserve, f.ratio, i) + (draws[i] ?? 0));
    if (caps.some((c) => c <= 0)) return null;
    const d = (loss * rx) / s - baseX;
    const lossA = (loss * ra) / s;
    const lossB = (loss * rb) / s;
    if (d <= 0 || baseA - lossA <= 0 || baseB - lossB <= 0) return null;
    const [X, A, B] = [f.partners[x] ?? '', f.partners[a] ?? '', f.partners[b] ?? ''];
    const answer = (d * ta) / (ta + tb);
    const openA = caps[a] ?? 0;
    const openB = caps[b] ?? 0;
    return numericBody({
      prompt: rich(`${firmSentence(f)} The firm is dissolved. ${X} is insolvent, and ${X}’s estate pays nothing. Using the figures below, find the part of ${X}’s deficiency borne by ${A}.`, [
        table(
          ['Item', ...f.partners],
          [
            ['Capital account, credit balance', ...caps.map((c) => rupees(c))],
            ['Drawings, not yet closed to capital', ...draws.map((c) => rupees(c))],
          ],
        ),
        factsTable([['General Reserve', rupees(reserve)], ['Loss on realisation', rupees(loss)]]),
      ]),
      conventions: [GARNER, FLUCTUATING, PL_RATIO, NO_FURTHER, WHOLE_RUPEES],
      hints: ['Add each partner’s share of the reserve and deduct drawings to reach the capitals for the ratio.', 'Do not deduct the loss on realisation before finding the ratio.', `${X}’s deficiency is the loss share less ${X}’s adjusted capital.`],
      working: [
        { title: 'Adjusted capitals', text: `${A} ${rupees(baseA)}; ${B} ${rupees(baseB)}; ${X} ${rupees(baseX)}` },
        { title: `${X}’s deficiency`, text: `${rupees((loss * rx) / s)} − ${rupees(baseX)} = ${rupees(d)}` },
        { title: `${A}’s part`, text: `${rupees(d)} × ${ta}/${ta + tb} = ${rupees(answer)}` },
      ],
      explanation: `With fluctuating capitals the ratio comes from the capitals after the reserve and drawings, ${ta}:${tb}, so ${A} bears ${rupees(answer)} of the ${rupees(d)}.`,
      answer,
      errors: [
        err((d * ra) / (ra + rb), 'Used the profit-sharing ratio.', 'The deficiency follows the capital ratio.', true),
        err((d * (baseA - lossA)) / (baseA - lossA + baseB - lossB), 'Took the capitals after the loss on realisation.', 'The capital ratio is fixed before the result on realisation.'),
        err((d * openA) / (openA + openB), 'Used the capital balances without adjusting them.', 'The reserve and the drawings must be brought in first.'),
        err(d, 'Charged the whole deficiency.', 'Both solvent partners bear a part of it.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const X = insolventOf(q.prompt.text);
    const A = /borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1];
    const t = q.prompt.tables?.[0];
    if (f === null || X === undefined || A === undefined || t === undefined) return false;
    const reserve = factAmount(q, 'General Reserve');
    const loss = factAmount(q, 'Loss on realisation');
    const s = sumOf(f.ratio);
    const adj = f.partners.map((_, i) => readAmount(t.rows[0]?.[i + 1]) - readAmount(t.rows[1]?.[i + 1]) + (reserve * (f.ratio[i] ?? 0)) / s);
    const ix = f.partners.indexOf(X);
    const d = (loss * (f.ratio[ix] ?? 0)) / s - (adj[ix] ?? 0);
    const solvent = adj.reduce((acc, c, i) => acc + (i === ix ? 0 : c), 0);
    return closeTo(q.answer, (d * (adj[f.partners.indexOf(A)] ?? 0)) / solvent);
  },
};

export const debitExcludedTemplate: Template<NumericQuestion> = {
  ...meta('A19.debit-excluded', 'c5', 'numeric', 'complex', NUM_MARKS.complex),
  generate(rng) {
    const f = firm4(rng);
    const s = sumOf(f.ratio);
    const [a, b, c, x] = rng.shuffle([0, 1, 2, 3]) as [number, number, number, number];
    const r = (i: number) => f.ratio[i] ?? 0;
    const [ta, tb] = pairUnlike(rng, r(a), r(b));
    const unit = amount(rng, 60000, 180000, 10000);
    const capC = amount(rng, 5000, 30000, 1000);
    const capX = (ta + tb) * 1000 * rng.int(2, 10);
    const loss = amount(rng, 60000, 300000, lcm(1000, s * (ta + tb)));
    if (unit === null || capC === null || loss === null) return null;
    const [capA, capB] = [unit * ta, unit * tb];
    const d = capX + (loss * r(x)) / s;
    const debitC = capC + (loss * r(c)) / s;
    if (capA - (loss * r(a)) / s <= 0 || capB - (loss * r(b)) / s <= 0) return null;
    const [A, B, C, X] = [f.partners[a] ?? '', f.partners[b] ?? '', f.partners[c] ?? '', f.partners[x] ?? ''];
    const answer = (d * ta) / (ta + tb);
    return numericBody({
      prompt: rich(`${firmSentence(f)} The firm is dissolved with a loss on realisation of ${rupees(loss)}. ${X} is insolvent, and ${X}’s estate pays nothing. ${C} is solvent and pays what ${C} owes. Find the part of ${X}’s deficiency borne by ${A}.`, [
        factsTable(
          f.partners.map((n, i) => [`${n}’s capital before the loss on realisation`, i === a ? rupees(capA) : i === b ? rupees(capB) : `(Dr) ${rupees(i === c ? capC : capX)}`]),
        ),
      ]),
      conventions: [GARNER, 'A solvent partner with a debit balance before the loss on realisation has no capital to bear the deficiency.', PL_RATIO, NO_FURTHER, WHOLE_RUPEES],
      hints: ['Who has a credit capital to bear the loss?', `${X}’s deficiency is the debit balance plus ${X}’s share of the loss on realisation.`],
      working: [
        { title: `${X}’s deficiency`, text: `${rupees(capX)} + ${rupees((loss * r(x)) / s)} = ${rupees(d)}` },
        { title: 'Who bears it', text: `Only ${A} and ${B} have credit capitals, in the ratio ${ta}:${tb}.` },
        { title: `${A}’s part`, text: `${rupees(d)} × ${ta}/${ta + tb} = ${rupees(answer)}` },
      ],
      explanation: `${C} has a debit balance, so ${C} simply pays what ${C} owes and bears no part of the deficiency. ${A} and ${B} bear it ${ta}:${tb}.`,
      answer,
      errors: [
        err((d * r(a)) / (r(a) + r(b) + r(c)), `Brought ${C} in, using the profit-sharing ratio.`, 'A solvent partner with a debit balance is not called on to bear the deficiency, and the division is by capitals.', true),
        err((d * r(a)) / (r(a) + r(b)), 'Used the profit-sharing ratio.', 'The deficiency follows the capital ratio.'),
        err(((d + debitC) * ta) / (ta + tb), `Added ${C}’s debit balance to the deficiency.`, `${C} is solvent and pays that amount in cash.`),
        err(d, 'Charged the whole deficiency.', 'Both partners with credit capitals bear a part of it.'),
      ],
    });
  },
  verify(q) {
    const f = firmFrom(q.prompt.text);
    const X = insolventOf(q.prompt.text);
    const A = /borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1];
    const loss = rupeesIn(q.prompt.text)[0];
    if (f === null || X === undefined || A === undefined || loss === undefined) return false;
    const caps = f.partners.map((n) => factAmount(q, `${n}’s capital before`));
    const ix = f.partners.indexOf(X);
    const d = -(caps[ix] ?? 0) + (loss * (f.ratio[ix] ?? 0)) / sumOf(f.ratio);
    const credit = caps.filter((c) => c > 0).reduce((t, c) => t + c, 0);
    return closeTo(q.answer, (d * (caps[f.partners.indexOf(A)] ?? 0)) / credit);
  },
};

export const entryDeficiencyTemplate: Template<EntryQuestion> = {
  ...meta('A19.entry-deficiency', 'c5', 'entry', 'medium', 3),
  generate(rng) {
    const f = firm(rng);
    const [x, a, b] = rng.shuffle([0, 1, 2]) as [number, number, number];
    const [ra, rb] = [f.ratio[a] ?? 0, f.ratio[b] ?? 0];
    const [ta, tb] = pairUnlike(rng, ra, rb);
    const unit = amount(rng, 50000, 150000, 10000);
    const d = amount(rng, 12000, 150000, lcm(1000, ta + tb, ra + rb));
    if (unit === null || d === null) return null;
    const [X, A, B] = [f.partners[x] ?? '', f.partners[a] ?? '', f.partners[b] ?? ''];
    const [da, db] = [(d * ta) / (ta + tb), (d * tb) / (ta + tb)];
    const answer = [line(capAc(A), 'dr', da), line(capAc(B), 'dr', db), line(capAc(X), 'cr', d)];
    return entryBody(rng, {
      prompt: rich(`${firmSentence(f)} On dissolution, ${X} is insolvent, and ${rupees(d)} of ${X}’s debit balance cannot be recovered. The fixed capitals are ${A} ${rupees(unit * ta)} and ${B} ${rupees(unit * tb)}. Pass the journal entry to close ${X}’s capital account.`),
      conventions: [GARNER, FIXED_CAPITALS, WHOLE],
      hints: ['Close the insolvent partner’s account by a credit.', 'The solvent partners are debited in their capital ratio.'],
      working: [{ title: 'Shares', text: `${rupees(d)} in the ratio ${ta}:${tb}: ${A} ${rupees(da)}, ${B} ${rupees(db)}` }],
      explanation: `${X}’s debit balance is closed by crediting ${capAc(X)}; ${A} and ${B} take the loss ${ta}:${tb}.`,
      answer,
      narration: `Being the deficiency of ${X} borne by the solvent partners in their capital ratio.`,
      distractors: ['Realisation A/c', 'Profit and Loss A/c'],
      errors: [
        err([line(capAc(A), 'dr', (d * ra) / (ra + rb)), line(capAc(B), 'dr', (d * rb) / (ra + rb)), line(capAc(X), 'cr', d)], 'Used the profit-sharing ratio.', 'A loss from insolvency is borne in the capital ratio.', true),
        err([line('Realisation A/c', 'dr', d), line(capAc(X), 'cr', d)], 'Treated the deficiency as a loss on realisation.', 'It is a personal loss caused by one partner, not a loss on realising the assets.'),
        err([line(capAc(X), 'dr', d), line(capAc(A), 'cr', da), line(capAc(B), 'cr', db)], 'Reversed the entry.', 'A debit balance is closed by a credit.'),
      ],
    });
  },
  verify(q) {
    const X = insolventOf(q.prompt.text);
    const m = /fixed capitals are (\p{L}+) ₹ ([\d,]+) and (\p{L}+) ₹ ([\d,]+)\./u.exec(q.prompt.text);
    const d = rupeesIn(q.prompt.text)[0];
    if (X === undefined || !m || d === undefined) return false;
    const [A, ca, B, cb] = [m[1] ?? '', readAmount(`₹ ${m[2]}`), m[3] ?? '', readAmount(`₹ ${m[4]}`)];
    return entryOk(q, [line(capAc(A), 'dr', (d / (ca + cb)) * ca), line(capAc(B), 'dr', (d / (ca + cb)) * cb), line(capAc(X), 'cr', d)]);
  },
};

const INSOLVENCY_TF: TfEntry[] = [
  { text: 'The loss on realisation of {firm} is shared by all the partners, including the insolvent partner, in the profit-sharing ratio.', answer: true, reason: 'The normal loss on realisation is borne by all the partners in the profit-sharing ratio; only the loss due to insolvency is borne by the solvent partners in the capital ratio.', mistake: 'Left the insolvent partner out of the realisation loss.', why: 'The insolvent partner is charged first, and that is what creates the deficiency.' },
  { text: 'A solvent partner of {firm} whose capital account has a debit balance bears a share of the insolvent partner’s deficiency.', answer: false, reason: 'A solvent partner with a debit balance has no capital in the firm, so that partner does not bear the loss on the insolvency of another.', mistake: 'Charged every solvent partner.', why: 'The deficiency falls on capitals in credit.' },
  { text: 'If the deed of {firm} lays down how an insolvent partner’s deficiency is to be shared, the deed is followed.', answer: true, reason: 'Where the partnership deed gives a specific method, the provisions of the deed apply.', mistake: 'Thought the capital-ratio rule overrides the deed.', why: 'The partners’ agreement comes first.' },
  { text: 'When {firm} has fixed capitals, the deficiency is shared in the ratio of the fixed capitals, and the current accounts are left out.', answer: true, reason: 'Fixed capitals stay unchanged by current account entries, so the deficiency is shared in the ratio of the fixed capitals.', mistake: 'Adjusted the capitals for current accounts.', why: 'The ratio comes from the fixed capitals.' },
  { text: 'When {firm} has fluctuating capitals, the capital ratio for the deficiency is taken after the loss on realisation.', answer: false, reason: 'The ratio is taken after reserves, drawings and interest to the date of dissolution, but before the profit or loss on realisation.', mistake: 'Took the capitals after the realisation entries.', why: 'The result on realisation is left out of the ratio.' },
  { text: 'In a firm of two partners, the rule of sharing a deficiency in the capital ratio makes no difference to the result.', answer: true, reason: 'With two partners, the one solvent partner bears the whole deficiency, so there is nothing to divide.', mistake: 'Thought a ratio is still needed.', why: 'One partner cannot share a loss with anyone.' },
  { text: 'Under the rule in Garner vs. Murray, an insolvent partner’s deficiency in {firm} is borne by the solvent partners in the profit-sharing ratio.', answer: false, reason: 'Under the rule, the loss arising from a partner’s insolvency is borne by the solvent partners in the capital ratio.', mistake: 'Used the profit-sharing ratio.', why: 'This is the point the capital-ratio rule decides.' },
  { text: 'When a partner of {firm} is adjudicated insolvent, that partner ceases to be a partner from the date of the order.', answer: true, reason: 'The partner ceases to be a partner on the date of the order of adjudication, and the estate is not liable for later acts of the firm.', mistake: 'Thought the partner stays on until the accounts are settled.', why: 'The order takes effect from its own date.' },
];

export const tfInsolvencyTemplate = tfTemplate({
  id: 'A19.tf-insolvency',
  version: 2,
  conceptId: 'c5',
  difficulty: 'medium',
  pool: INSOLVENCY_TF,
  hints: ['Separate the loss on realisation from the loss caused by insolvency.', 'Which ratio goes with each?'],
});

// ---------------------------------------------------------------- c6: all partners insolvent

interface AllInsolvent {
  f: Firm;
  caps: number[];
  estates: number[];
  book: number;
  bank: number;
  creditors: number;
  realised: number;
  expenses: number;
  loss: number;
}

function allInsolvent(rng: Rng): AllInsolvent | null {
  const f = firm(rng);
  const s = ratioSum(f);
  const v = amount(rng, 20000, 60000, 1000);
  if (v === null) return null;
  const pick = (lo: number, hi: number) => f.ratio.map((r) => Math.max(1000, Math.round((v * r * rng.int(lo, hi)) / 100 / 1000) * 1000));
  const caps = pick(20, 50);
  const estates = pick(5, 25);
  const loss = v * s;
  const expenses = amount(rng, 3000, 15000, 1000);
  const margin = amount(rng, 20000, 200000, 1000);
  const bank = amount(rng, 2000, 15000, 1000);
  if (expenses === null || margin === null || bank === null) return null;
  const realised = margin;
  const book = realised + loss - expenses;
  const creditors = book + bank - sumOf(caps);
  if (book <= 0 || creditors <= 0 || caps.some((c, i) => (loss * (f.ratio[i] ?? 0)) / s - c - (estates[i] ?? 0) <= 0)) return null;
  return { f, caps, estates, book, bank, creditors, realised, expenses, loss };
}

const allInsolventFacts = (c: AllInsolvent): Table[] => [
  table(
    ['Item', ...c.f.partners],
    [
      ['Capital, credit balance', ...c.caps.map((x) => rupees(x))],
      ['Received from the private estate', ...c.estates.map((x) => rupees(x))],
    ],
  ),
  factsTable([
    ['Assets at book value', rupees(c.book)],
    ['Realised from the assets', rupees(c.realised)],
    ['Bank balance', rupees(c.bank)],
    ['Realisation expenses', rupees(c.expenses)],
    ['Creditors', rupees(c.creditors)],
  ]),
];

function readAllInsolvent(q: { prompt: { text: string; tables?: Table[] } }): AllInsolvent | null {
  const ff = firmFrom(q.prompt.text);
  const t = q.prompt.tables?.[0];
  if (ff === null || t === undefined) return null;
  const col = (r: number) => ff.partners.map((_, i) => readAmount(t.rows[r]?.[i + 1]));
  const [book, realised, expenses] = [factAmount(q, 'Assets at book value'), factAmount(q, 'Realised from'), factAmount(q, 'Realisation expenses')];
  return {
    f: { name: '', partners: ff.partners as Firm['partners'], ratio: ff.ratio as Firm['ratio'], startYear: 0 },
    caps: col(0),
    estates: col(1),
    book,
    bank: factAmount(q, 'Bank balance'),
    creditors: factAmount(q, 'Creditors'),
    realised,
    expenses,
    loss: book + expenses - realised,
  };
}

const unpaidTo = (c: AllInsolvent) => c.creditors - (c.bank + c.realised - c.expenses + sumOf(c.estates));
const ALL_BALANCING = 'Each capital account is closed to the Deficiency Account by its own balancing figure.';
const ALL_CONVENTION = 'The creditors are kept out of the Realisation Account, and what cannot be paid to them is transferred to a Deficiency Account.';

export const allInsolventShortfallTemplate: Template<NumericQuestion> = {
  ...meta('A19.all-insolvent-shortfall', 'c6', 'numeric', 'medium', NUM_MARKS.medium),
  generate(rng) {
    const c = allInsolvent(rng);
    if (c === null) return null;
    const unpaid = unpaidTo(c);
    const estates = sumOf(c.estates);
    const cash = c.bank + c.realised - c.expenses + estates;
    return numericBody({
      prompt: rich(`${firmSentence(c.f)} The firm is dissolved, and the assets of the firm and of all the partners are not enough to pay the creditors. Find the amount of the creditors’ claim that remains unpaid.`, allInsolventFacts(c)),
      conventions: [ALL_CONVENTION, WHOLE_RUPEES],
      hints: ['Add up everything that can reach the creditors.', 'Expenses are paid out first.'],
      working: [
        { title: 'Cash for creditors', text: `${rupees(c.bank)} + ${rupees(c.realised)} − ${rupees(c.expenses)} + ${rupees(estates)} = ${rupees(cash)}` },
        { title: 'Unpaid', text: `${rupees(c.creditors)} − ${rupees(cash)} = ${rupees(unpaid)}` },
      ],
      explanation: `Only ${rupees(cash)} reaches the creditors, so ${rupees(unpaid)} is transferred to the Deficiency Account.`,
      answer: unpaid,
      errors: [
        err(unpaid + estates, 'Left out the amounts from the private estates.', 'Whatever the partners’ estates pay goes to the creditors.', true),
        err(unpaid - c.expenses, 'Did not pay the expenses first.', 'Expenses reduce the cash that reaches the creditors.'),
        err(unpaid + c.bank, 'Left out the bank balance.', 'The opening bank balance is available too.'),
        err(c.creditors - c.realised, 'Set only the realised amount against the creditors.', 'The bank balance and the estates also go to the creditors, after the expenses.'),
      ],
    });
  },
  verify(q) {
    const c = readAllInsolvent(q);
    // Balance sheet route: the deficiency is the loss not covered by capitals and estates.
    return c !== null && closeTo(q.answer, c.loss - sumOf(c.caps) - sumOf(c.estates));
  },
};

function allInsolventRows(c: AllInsolvent): FormatRow[] {
  const shares = c.f.partners.map((_, i) => partOf(c.loss, c.f.ratio, i));
  return [
    { label: 'To Realisation A/c (loss)', cells: shares },
    given({ label: 'By Balance b/d', cells: c.caps }),
    { label: 'By Bank A/c (from the private estate)', cells: c.estates },
    { label: 'By Deficiency A/c', cells: shares.map((x, i) => x - (c.caps[i] ?? 0) - (c.estates[i] ?? 0)) },
    totalRow(shares),
  ];
}

export const formatAllInsolventTemplate: Template<FormatQuestion> = {
  ...meta('A19.format-all-insolvent', 'c6', 'format', 'complex', 5, 2),
  generate(rng) {
    const c = allInsolvent(rng);
    if (c === null) return null;
    const answer = allInsolventRows(c);
    return ledgerBody(rng, {
      prompt: rich(`${firmSentence(c.f)} The firm is dissolved, and all the partners are insolvent. Prepare the partners’ capital accounts in columnar form, closing them to the Deficiency Account.`, allInsolventFacts(c)),
      conventions: [ALL_CONVENTION, ALL_BALANCING, PL_RATIO, WHOLE],
      hints: ['The loss on realisation here leaves out the creditors.', 'Each capital account closes with a balancing figure to the Deficiency Account.', 'Those balancing figures add up to what the creditors have lost.'],
      working: [
        { title: 'Loss on realisation', text: `${rupees(c.book)} + ${rupees(c.expenses)} − ${rupees(c.realised)} = ${rupees(c.loss)}` },
        { title: 'Unpaid creditors', text: `${rupees(unpaidTo(c))} goes to the Deficiency Account.` },
      ],
      explanation: `The capitals cannot absorb the loss of ${rupees(c.loss)}. After the estates pay, the unpaid ${rupees(unpaidTo(c))} of the creditors closes the capital accounts.`,
      title: 'Partners’ Capital Accounts',
      columns: c.f.partners.map((n) => `${n} ₹`),
      answer,
      errors: [
        err('By Deficiency A/c', 'Shared the creditors’ shortfall in the profit-sharing ratio without regard to each balance.', 'Each capital account is closed by its own balancing figure.', true),
        err('By Bank A/c (from the private estate)', 'Left out what the estates paid.', 'What the estates pay is credited to the capital accounts.'),
      ],
      distractors: ['To Creditors A/c', 'By Realisation A/c (profit)', 'To Bank A/c', 'By Creditors A/c'],
      check: (rows) => columnarBalances(rows, 3),
    });
  },
  verify(q) {
    const c = readAllInsolvent(q);
    if (c === null) return false;
    const def = q.answer.find((r) => r.label === 'By Deficiency A/c')?.cells ?? [];
    return near(sumOf(def.map((x) => x ?? 0)), unpaidTo(c)) && columnarBalances(q.answer, 3) && ledgerOk(q, allInsolventRows(c));
  },
};

// ---------------------------------------------------------------- set: a full dissolution with an insolvent partner

const SET_FULL = 'A19.set-full-insolvency';
const SET_FULL_VERSION = 1;

interface Full {
  f: Firm;
  x: number;
  date: string;
  caps: number[];
  reserve: number;
  creditors: number;
  machinery: number;
  stock: number;
  debtors: number;
  bank: number;
  soldMachinery: number;
  soldStock: number;
  soldDebtors: number;
  creditorsPaid: number;
  expenses: number;
  recovered: number;
}

function buildFull(rng: Rng): Full | null {
  const f = firm(rng);
  const s = ratioSum(f);
  const [x, a, b] = rng.shuffle([0, 1, 2]) as [number, number, number];
  const [ta, tb] = pairUnlike(rng, f.ratio[a] ?? 0, f.ratio[b] ?? 0);
  const g = lcm(1000, s * (ta + tb));
  const unit = amount(rng, 120000, 300000, 10000);
  const reserve = amount(rng, 30000, 120000, g);
  const creditors = amount(rng, 80000, 300000, g);
  if (unit === null || reserve === null || creditors === null) return null;
  const baseX = partOf(reserve, f.ratio, x) + (ta + tb) * 1000 * rng.int(3, 12);
  const recovered = (ta + tb) * 1000 * rng.int(1, 3);
  const bases = [0, 1, 2].map((i) => (i === x ? baseX : i === a ? unit * ta : unit * tb));
  const caps = bases.map((v, i) => v - partOf(reserve, f.ratio, i));
  if (caps.some((c) => c <= 0)) return null;
  const rx = f.ratio[x] ?? 1;
  const least = g * Math.ceil(((baseX + recovered) * s) / rx / g) + g * rng.int(1, 4);
  const total = sumOf(caps) + reserve + creditors;
  const bank = Math.round((total * rng.int(5, 9)) / 100 / g) * g + g;
  const stock = Math.round((total * rng.int(15, 22)) / 100 / g) * g;
  const debtors = Math.round((total * rng.int(12, 18)) / 100 / g) * g;
  const machinery = total - bank - stock - debtors;
  if (machinery < 60000) return null;
  const discount = g;
  const expenses = g;
  const soldStock = Math.round((stock * rng.int(70, 90)) / 100 / g) * g;
  const soldDebtors = Math.round((debtors * rng.int(75, 92)) / 100 / g) * g;
  const before = machinery + stock + debtors - discount + expenses - soldStock - soldDebtors;
  // Machinery fetches no more than 95% of book, which sets how large the loss must be.
  const loss = Math.max(least, g * Math.ceil((before - machinery * 0.95) / g));
  const realised = before + soldStock + soldDebtors - loss;
  const soldMachinery = realised - soldStock - soldDebtors;
  if (soldMachinery <= 0 || soldMachinery > machinery * 1.2) return null;
  const c: Full = { f, x, date: yearEnd(f.startYear), caps, reserve, creditors, machinery, stock, debtors, bank, soldMachinery, soldStock, soldDebtors, creditorsPaid: creditors - discount, expenses, recovered };
  const w = workFull(c);
  if (w.deficiency <= 0 || w.pay.some((p, i) => i !== x && p <= 0)) return null;
  return c;
}

interface FullWork {
  loss: number;
  lossShares: number[];
  reserveShares: number[];
  deficiency: number;
  /** Part of the deficiency borne by each partner (zero for the insolvent one). */
  borne: number[];
  /** Paid to each solvent partner at the end. */
  pay: number[];
}

function workFull(c: Full): FullWork {
  const loss = c.machinery + c.stock + c.debtors + c.creditorsPaid + c.expenses - c.creditors - c.soldMachinery - c.soldStock - c.soldDebtors;
  const lossShares = c.caps.map((_, i) => partOf(loss, c.f.ratio, i));
  const reserveShares = c.caps.map((_, i) => partOf(c.reserve, c.f.ratio, i));
  const adjusted = c.caps.map((k, i) => k + (reserveShares[i] ?? 0));
  const deficiency = (lossShares[c.x] ?? 0) - (adjusted[c.x] ?? 0) - c.recovered;
  const solvent = sumOf(adjusted.filter((_, i) => i !== c.x));
  const borne = adjusted.map((k, i) => (i === c.x ? 0 : (deficiency * k) / solvent));
  const pay = adjusted.map((k, i) => (i === c.x ? 0 : k - (borne[i] ?? 0)));
  return { loss, lossShares, reserveShares, deficiency, borne, pay };
}

function fullTables(c: Full): Table[] {
  const L: [string, number][] = [['Creditors', c.creditors], ['General Reserve', c.reserve], ...c.f.partners.map((n, i) => [`${n}’s Capital`, c.caps[i] ?? 0] as [string, number])];
  const A: [string, number][] = [['Machinery', c.machinery], ['Stock', c.stock], ['Debtors', c.debtors], ['Bank', c.bank]];
  const total = sumOf(L.map(([, v]) => v));
  const rows = L.map(([l, v], i) => [l, rupees(v), A[i]?.[0] ?? '—', A[i] === undefined ? '—' : rupees(A[i][1])]);
  rows.push(['Total', rupees(total), 'Total', rupees(total)]);
  const X = c.f.partners[c.x] ?? '';
  return [
    table(['Liabilities', '₹', 'Assets', '₹'], rows, `Balance sheet on ${c.date}`),
    factsTable([
      ['Machinery realised', rupees(c.soldMachinery)],
      ['Stock realised', rupees(c.soldStock)],
      ['Debtors realised', rupees(c.soldDebtors)],
      ['Creditors settled for', rupees(c.creditorsPaid)],
      ['Realisation expenses paid', rupees(c.expenses)],
      [`Received from ${X}’s estate`, rupees(c.recovered)],
    ]),
  ];
}

function readFull(q: { prompt: { text: string; tables?: Table[] } }): Full | null {
  const ff = firmFrom(q.prompt.text);
  const X = insolventOf(q.prompt.text);
  const bs = q.prompt.tables?.[0]?.rows ?? [];
  if (ff === null || X === undefined) return null;
  const liab = (l: string) => readAmount(bs.find((r) => r[0] === l)?.[1]);
  const asset = (l: string) => readAmount(bs.find((r) => r[2] === l)?.[3]);
  return {
    f: { name: '', partners: ff.partners as Firm['partners'], ratio: ff.ratio as Firm['ratio'], startYear: 0 },
    x: ff.partners.indexOf(X),
    date: '',
    caps: ff.partners.map((n) => liab(`${n}’s Capital`)),
    reserve: liab('General Reserve'),
    creditors: liab('Creditors'),
    machinery: asset('Machinery'),
    stock: asset('Stock'),
    debtors: asset('Debtors'),
    bank: asset('Bank'),
    soldMachinery: factAmount(q, 'Machinery realised'),
    soldStock: factAmount(q, 'Stock realised'),
    soldDebtors: factAmount(q, 'Debtors realised'),
    creditorsPaid: factAmount(q, 'Creditors settled for'),
    expenses: factAmount(q, 'Realisation expenses paid'),
    recovered: factAmount(q, `Received from ${X}’s estate`),
  };
}

function fullRealisationRows(c: Full): FormatRow[] {
  const w = workFull(c);
  const rows: FormatRow[] = [
    given(drRow('To Machinery A/c', c.machinery)),
    drRow('To Stock A/c', c.stock),
    drRow('To Debtors A/c', c.debtors),
    drRow('To Bank A/c (creditors paid)', c.creditorsPaid),
    drRow('To Bank A/c (expenses)', c.expenses),
    crRow('By Creditors A/c', c.creditors),
    crRow('By Bank A/c (assets realised)', c.soldMachinery + c.soldStock + c.soldDebtors),
    ...c.f.partners.map((n, i) => crRow(`By ${capAc(n)} (loss)`, w.lossShares[i] ?? 0)),
  ];
  const side = sumOf(rows.map((r) => r.cells[0] ?? 0));
  return [...rows, totalRow([side, side])];
}

function fullCapitalRows(c: Full): FormatRow[] {
  const w = workFull(c);
  const X = c.f.partners[c.x] ?? '';
  const solvent = (values: number[]) => values.map((v, i) => (i === c.x ? null : v));
  const onlyX = (v: number) => c.caps.map((_, i) => (i === c.x ? v : null));
  const total = c.caps.map((k, i) => (i === c.x ? (w.lossShares[i] ?? 0) : k + (w.reserveShares[i] ?? 0) + (w.lossShares[i] ?? 0)));
  return [
    { label: 'To Realisation A/c (loss)', cells: w.lossShares },
    { label: `To ${capAc(X)} (deficiency)`, cells: solvent(w.borne) },
    { label: 'To Bank A/c', cells: solvent(w.pay) },
    given({ label: 'By Balance b/d', cells: c.caps }),
    { label: 'By General Reserve A/c', cells: w.reserveShares },
    { label: 'By Bank A/c (realisation loss)', cells: solvent(w.lossShares) },
    { label: 'By Bank A/c (from the estate)', cells: onlyX(c.recovered) },
    { label: 'By solvent partners’ Capital A/cs (deficiency)', cells: onlyX(w.deficiency) },
    totalRow(total),
  ];
}

function fullBankRows(c: Full): FormatRow[] {
  const w = workFull(c);
  const X = c.f.partners[c.x] ?? '';
  const solvent = c.f.partners.flatMap((n, i) => (i === c.x ? [] : [{ n, i }]));
  const rows: FormatRow[] = [
    given(drRow('To Balance b/d', c.bank)),
    drRow('To Realisation A/c (assets realised)', c.soldMachinery + c.soldStock + c.soldDebtors),
    ...solvent.map(({ n, i }) => drRow(`To ${capAc(n)} (realisation loss)`, w.lossShares[i] ?? 0)),
    drRow(`To ${capAc(X)} (from the estate)`, c.recovered),
    crRow('By Realisation A/c (creditors paid)', c.creditorsPaid),
    crRow('By Realisation A/c (expenses)', c.expenses),
    ...solvent.map(({ n, i }) => crRow(`By ${capAc(n)}`, w.pay[i] ?? 0)),
  ];
  const side = sumOf(rows.map((r) => r.cells[0] ?? 0));
  return [...rows, totalRow([side, side])];
}

const fullConventions = [GARNER, FLUCTUATING, BRING_LOSS, NO_FURTHER, BY_BANK, WHOLE];

export const setFullInsolvencyTemplate: Template<SetQuestion> = {
  ...meta(SET_FULL, 'c5', 'set', 'complex', 10, SET_FULL_VERSION),
  generate(rng, ctx) {
    const c = buildFull(rng);
    if (c === null) return null;
    const w = workFull(c);
    const X = c.f.partners[c.x] ?? '';
    const r1 = fullRealisationRows(c);
    const r2 = fullCapitalRows(c);
    const r3 = fullBankRows(c);
    const a = ledgerBody(rng, {
      prompt: rich('(a) Prepare the Realisation Account.'),
      conventions: [PL_RATIO, 'Show each partner’s share of the loss as a separate row.', WHOLE],
      hints: [],
      working: [],
      explanation: `The loss on realisation is ${rupees(w.loss)}, shared in the ratio ${ratioText(c.f.ratio)}.`,
      title: 'Realisation A/c',
      columns: DR_CR,
      answer: r1,
      errors: [err(`By ${capAc(X)} (loss)`, `Left ${X} out of the realisation loss.`, 'All the partners share the loss on realisation, the insolvent one too.', true)],
      distractors: ['To General Reserve A/c', 'By General Reserve A/c', 'To Bank A/c (balance)'],
      check: twoSidedBalances,
    });
    const b = ledgerBody(rng, {
      prompt: rich('(b) Prepare the partners’ capital accounts in columnar form.'),
      conventions: fullConventions,
      hints: [],
      working: [],
      explanation: `${X}’s deficiency of ${rupees(w.deficiency)} is borne by the solvent partners in the ratio of their capitals after the reserve.`,
      title: 'Partners’ Capital Accounts',
      columns: c.f.partners.map((n) => `${n} ₹`),
      answer: r2,
      errors: [
        err(`To ${capAc(X)} (deficiency)`, 'Shared the deficiency in the profit-sharing ratio.', 'A loss from insolvency follows the capital ratio.', true),
        err('By Bank A/c (realisation loss)', 'Left out the cash brought in for the realisation loss.', 'The solvent partners make good their shares of that loss.'),
      ],
      distractors: ['By Realisation A/c (profit)', 'To General Reserve A/c', 'By Bank A/c'],
      check: (rows) => columnarBalances(rows, 3),
    });
    const d = ledgerBody(rng, {
      prompt: rich('(c) Prepare the Bank Account.'),
      conventions: [BRING_LOSS, BY_BANK, WHOLE],
      hints: [],
      working: [],
      explanation: 'The Bank Account closes at nil: everything received is paid out.',
      title: 'Bank A/c',
      columns: DR_CR,
      answer: r3,
      errors: [err(`To ${capAc(X)} (from the estate)`, 'Left out what the estate paid.', 'Any amount recovered from the estate reduces the deficiency and comes into the bank.', true)],
      distractors: ['By General Reserve A/c', 'To Creditors A/c', 'By Balance c/d'],
      check: twoSidedBalances,
    });
    if (a === null || b === null || d === null) return null;
    return {
      prompt: rich(`${firmSentence(c.f)} Their balance sheet is given below. They dissolve the firm on ${c.date}. ${X} is insolvent, and ${X}’s estate pays only the amount shown. Answer parts (a) to (c).`, fullTables(c)),
      conventions: fullConventions,
      hints: ['Close the Realisation Account first: all three partners share its loss.', `${X}’s deficiency is what is left in ${X}’s account after the reserve, the loss and the estate’s payment.`, 'The capital ratio comes from the capitals after the reserve, before the loss on realisation.'],
      working: [
        { title: 'Loss on realisation', text: rupees(w.loss) },
        { title: `${X}’s deficiency`, text: rupees(w.deficiency) },
        { title: 'Paid to the solvent partners', text: c.f.partners.flatMap((n, i) => (i === c.x ? [] : [`${n} ${rupees(w.pay[i] ?? 0)}`])).join('; ') },
      ],
      explanation: `The loss of ${rupees(w.loss)} is shared by all three; ${X}’s unrecovered ${rupees(w.deficiency)} is then borne by the solvent partners in their capital ratio, and the bank closes at nil.`,
      items: [formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 1, 'c3', 3, a), formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 2, 'c5', 4, b), formatItem(SET_FULL, SET_FULL_VERSION, ctx.seed, 3, 'c4', 3, d)],
    };
  },
  verify(q) {
    const c = readFull(q);
    if (c === null || q.items.length !== 3) return false;
    const [a, b, d] = q.items as FormatQuestion[];
    if (a === undefined || b === undefined || d === undefined) return false;
    // Bank route: what is left after outsiders and the deficiency funds the solvent partners exactly.
    const w = workFull(c);
    const inflow = c.bank + c.soldMachinery + c.soldStock + c.soldDebtors + c.recovered + sumOf(w.lossShares.filter((_, i) => i !== c.x));
    const outflow = c.creditorsPaid + c.expenses + sumOf(w.pay);
    return (
      near(inflow, outflow) &&
      ledgerOk(a, fullRealisationRows(c)) &&
      ledgerOk(b, fullCapitalRows(c)) &&
      ledgerOk(d, fullBankRows(c)) &&
      twoSidedBalances(a.answer) &&
      columnarBalances(b.answer, 3) &&
      twoSidedBalances(d.answer) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const insolvencyTemplates: Template[] = [
  deficiencyFixedTemplate,
  fluctuatingRatioTemplate,
  debitExcludedTemplate,
  entryDeficiencyTemplate,
  tfInsolvencyTemplate,
  setFullInsolvencyTemplate,
  allInsolventShortfallTemplate,
  formatAllInsolventTemplate,
] as Template[];

