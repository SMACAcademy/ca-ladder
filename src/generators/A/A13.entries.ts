/**
 * A13 entry and ledger templates: the year-end subscription adjustments, capital receipts and special-fund
 * items as journal entries, the Subscriptions Account as a ledger format, and a set that takes one
 * organisation's subscriptions from the figures to the income and both adjusting entries. Each `verify`
 * reads the figures back from the prompt and rebuilds the answer from the rule.
 */
import type { CommonError, EntryLine, EntryQuestion, FormatQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { alternativesFor } from './A13.case';
import {
  ENTRANCE_CAPITAL,
  ENTRANCE_REVENUE,
  FUND_RULE,
  FY_END,
  LIFE_RULE,
  LEGACY_RULE,
  TOPIC,
  WHOLE,
  WHOLE_ANSWER,
  entryBody,
  entryOk,
  err,
  formatBody,
  formatOk,
  line,
  meta,
  near,
  numericBody,
  pickOrg,
  pickYear,
  readAmount,
  rupees,
  rupeesIn,
  sumOf,
  yearEnd,
  yearLabel,
  yearStart,
  type Body,
  type Org,
} from './A13.shared';
import { fundFor } from './A13.case';

const BANK = 'Bank A/c';
const IE = 'Income and Expenditure A/c';
const CAPITAL_FUND = 'Capital Fund A/c';
const SUBS = 'Subscriptions A/c';
const SUBS_OUT = 'Subscriptions Outstanding A/c';
const SUBS_ADV = 'Subscriptions Received in Advance A/c';

// ---------------------------------------------------------------- c2: subscription adjustments

type SubKind = 'outstanding' | 'advance';

function subscriptionEntry(kind: SubKind, x: number): EntryLine[] {
  return kind === 'outstanding' ? [line(SUBS_OUT, 'dr', x), line(SUBS, 'cr', x)] : [line(SUBS, 'dr', x), line(SUBS_ADV, 'cr', x)];
}

function subscriptionEntryErrors(kind: SubKind, x: number): CommonError<EntryLine[]>[] {
  const right = subscriptionEntry(kind, x);
  const reversed = right.map((l) => ({ ...l, side: l.side === 'dr' ? ('cr' as const) : ('dr' as const) }));
  return kind === 'outstanding'
    ? [
        err(reversed, 'Reversed the entry.', 'Subscriptions due but unpaid are an asset (debit) and add to this year’s income (credit to Subscriptions A/c).', true),
        err([line(SUBS_ADV, 'dr', x), line(SUBS, 'cr', x)], 'Treated the unpaid subscriptions as received in advance.', 'Amounts still due from members are outstanding, not advances.'),
        err([line(BANK, 'dr', x), line(SUBS, 'cr', x)], 'Debited the bank as if the money had come in.', 'Nothing has been received yet.'),
      ]
    : [
        err(reversed, 'Reversed the entry.', 'Subscriptions received for next year reduce this year’s income (debit Subscriptions A/c) and are a liability (credit).', true),
        err([line(SUBS, 'dr', x), line(SUBS_OUT, 'cr', x)], 'Treated the advance as outstanding.', 'An amount paid early by members is received in advance, a liability.'),
        err([line(SUBS, 'dr', x), line(IE, 'cr', x)], 'Credited the Income and Expenditure Account.', 'The advance is not income of this year; it is owed as service next year.'),
      ];
}

const SUB_DISTRACTORS = [BANK, IE, SUBS_OUT, SUBS_ADV];

const subText = (o: Org, y: number, kind: SubKind, x: number) =>
  kind === 'outstanding'
    ? `On ${yearEnd(y)}, ${o.payers} of ${o.name} still owe subscriptions of ${rupees(x)} for ${yearLabel(y)}.`
    : `Subscriptions received by ${o.name} during ${yearLabel(y)} include ${rupees(x)} paid in advance for next year.`;

export const entrySubscriptionTemplate: Template<EntryQuestion> = {
  ...meta('A13.entry-subscription-adjustment', 'c2', 'entry', 'easy', 2),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const kind: SubKind = rng.bool() ? 'outstanding' : 'advance';
    const x = rng.step(2000, 25000, 500);
    const ask = rng.pick(['Pass the adjusting entry on 31 March.', 'Journalise the adjustment at the year end.']);
    return entryBody(rng, {
      prompt: rich(`${subText(o, y, kind, x)} ${ask}`),
      conventions: [FY_END, WHOLE, 'All subscriptions received were credited to Subscriptions A/c.'],
      hints: ['Does the amount belong to this year or the next?', 'Is it owed to the organisation, or owed by it?'],
      working: [{ title: 'Entry', text: subscriptionEntry(kind, x).map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; ') }],
      explanation:
        kind === 'outstanding'
          ? `The unpaid ${rupees(x)} is income of this year (Subscriptions A/c credited) and an asset on 31 March (Subscriptions Outstanding A/c debited).`
          : `The ${rupees(x)} belongs to next year, so it comes out of this year’s income (Subscriptions A/c debited) and is a liability (Subscriptions Received in Advance A/c credited).`,
      answer: subscriptionEntry(kind, x),
      narration: kind === 'outstanding' ? 'Being subscriptions outstanding for the year.' : 'Being subscriptions received in advance for next year.',
      distractors: SUB_DISTRACTORS,
      errors: subscriptionEntryErrors(kind, x),
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    if (x === undefined) return false;
    if (/still owe subscriptions/.test(q.prompt.text)) return entryOk(q, [line(SUBS_OUT, 'dr', x), line(SUBS, 'cr', x)]);
    if (/paid in advance for next year/.test(q.prompt.text)) return entryOk(q, [line(SUBS, 'dr', x), line(SUBS_ADV, 'cr', x)]);
    return false;
  },
};

// ---------------------------------------------------------------- c4: special receipts

interface Receipt {
  key: string;
  text: (o: Org, x: string) => string;
  credit: string;
  rule: string;
  /** The tempting wrong credit and why it is wrong. */
  wrong: [string, string, string];
}

const RECEIPTS: Receipt[] = [
  {
    key: 'legacy',
    text: (o, x) => `${o.name} received a legacy of ${x} under the will of a former member, by cheque.`,
    credit: CAPITAL_FUND,
    rule: LEGACY_RULE,
    wrong: [IE, 'Credited the legacy as income of the year.', 'A legacy is a non-recurring capital receipt, added to the capital fund.'],
  },
  {
    key: 'building',
    text: (o, x) => `${o.name} received a donation of ${x} by cheque, given specifically for its new building.`,
    credit: 'Building Fund A/c',
    rule: 'A donation for a stated purpose is credited to a fund for that purpose.',
    wrong: [IE, 'Credited the donation for the building as income.', 'A donation given for a stated purpose is a capital receipt, kept in a fund for that purpose.'],
  },
  {
    key: 'life',
    text: (o, x) => `${o.name} received life membership fees of ${x} by cheque from new life members.`,
    credit: CAPITAL_FUND,
    rule: LIFE_RULE,
    wrong: [IE, 'Credited the life membership fees as income of the year.', 'Life membership fees are paid once for the whole life of the membership, a capital receipt.'],
  },
  {
    key: 'entrance-capital',
    text: (o, x) => `${o.name} received entrance fees of ${x} by cheque from new members. Entrance fees are capitalised.`,
    credit: CAPITAL_FUND,
    rule: ENTRANCE_CAPITAL,
    wrong: ['Entrance Fees A/c', 'Credited the entrance fees as income.', 'This organisation capitalises entrance fees, so they go to the capital fund.'],
  },
  {
    key: 'entrance-revenue',
    text: (o, x) => `${o.name} received entrance fees of ${x} by cheque from new members. Entrance fees are treated as revenue.`,
    credit: 'Entrance Fees A/c',
    rule: ENTRANCE_REVENUE,
    wrong: [CAPITAL_FUND, 'Capitalised the entrance fees.', 'This organisation treats entrance fees as income of the year.'],
  },
];

export const entryReceiptTemplate: Template<EntryQuestion> = {
  ...meta('A13.entry-special-receipt', 'c4', 'entry', 'medium', 2),
  generate(rng) {
    const o = pickOrg(rng);
    const r = rng.pick(RECEIPTS);
    const x = rng.step(10000, 150000, 1000);
    const [wrongAc, mistake, why] = r.wrong;
    return entryBody(rng, {
      prompt: rich(`${r.text(o, rupees(x))} Pass one journal entry that records the receipt in the account where it finally belongs.`),
      conventions: [FY_END, WHOLE, r.rule],
      hints: ['Is the receipt recurring income of the year, or a capital receipt?', 'Capital receipts go to the capital fund or to a fund for their purpose.'],
      working: [{ title: 'Entry', text: `${BANK} Dr ${rupees(x)}; ${r.credit} Cr ${rupees(x)}` }],
      explanation: `The cheque increases the bank balance; the receipt is credited to ${r.credit} because ${r.rule.charAt(0).toLowerCase()}${r.rule.slice(1)}`,
      answer: [line(BANK, 'dr', x), line(r.credit, 'cr', x)],
      narration: 'Being the amount received and credited where it belongs.',
      distractors: [IE, CAPITAL_FUND, 'Building Fund A/c', 'Entrance Fees A/c', 'Donations A/c'],
      errors: [
        err([line(BANK, 'dr', x), line(wrongAc, 'cr', x)], mistake, why, true),
        err([line(r.credit, 'dr', x), line(BANK, 'cr', x)], 'Reversed the entry.', 'Money received is debited to the bank.'),
        err([line(BANK, 'dr', x), line('Donations A/c', 'cr', x)], 'Credited a donations account kept for general donations.', 'Only general donations are income; this receipt belongs elsewhere.'),
      ],
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    if (x === undefined) return false;
    const t = q.prompt.text;
    const credit = /legacy/.test(t)
      ? q.conventions.includes(LEGACY_RULE) && CAPITAL_FUND
      : /specifically for its new building/.test(t)
        ? 'Building Fund A/c'
        : /life membership fees/.test(t)
          ? q.conventions.includes(LIFE_RULE) && CAPITAL_FUND
          : /Entrance fees are capitalised/.test(t)
            ? CAPITAL_FUND
            : /Entrance fees are treated as revenue/.test(t)
              ? 'Entrance Fees A/c'
              : false;
    return typeof credit === 'string' && entryOk(q, [line(BANK, 'dr', x), line(credit, 'cr', x)]);
  },
};

// ---------------------------------------------------------------- c6: special funds

type FundEvent = 'interest' | 'spent' | 'donation';

export const entryFundTemplate: Template<EntryQuestion> = {
  ...meta('A13.entry-special-fund', 'c6', 'entry', 'medium', 2),
  generate(rng) {
    const o = pickOrg(rng);
    const f = fundFor(o);
    const fund = `${f.name} A/c`;
    const ev: FundEvent = rng.pick(['interest', 'spent', 'donation'] as const);
    const x = rng.step(3000, 40000, 500);
    const text =
      ev === 'interest'
        ? `${o.name} received interest of ${rupees(x)} by cheque on the investments of its ${f.name}.`
        : ev === 'spent'
          ? `${o.name} paid ${rupees(x)} by cheque for ${f.spentHead.toLowerCase()}, the purpose of its ${f.name}.`
          : `${o.name} received donations of ${rupees(x)} by cheque for its ${f.name}.`;
    const answer = ev === 'spent' ? [line(fund, 'dr', x), line(BANK, 'cr', x)] : [line(BANK, 'dr', x), line(fund, 'cr', x)];
    const errors: CommonError<EntryLine[]>[] =
      ev === 'spent'
        ? [
            err([line(IE, 'dr', x), line(BANK, 'cr', x)], 'Charged the spending to the Income and Expenditure Account.', 'Spending on the purpose of a special fund is met out of that fund.', true),
            err([line(BANK, 'dr', x), line(fund, 'cr', x)], 'Reversed the entry.', 'Money paid out is credited to the bank.'),
            err([line(CAPITAL_FUND, 'dr', x), line(BANK, 'cr', x)], 'Charged the spending to the capital fund.', 'The special fund was set aside for this purpose.'),
          ]
        : [
            err([line(BANK, 'dr', x), line(IE, 'cr', x)], ev === 'interest' ? 'Credited the interest as income of the year.' : 'Credited the donations as income of the year.', 'Income and donations of a special fund are added to the fund itself.', true),
            err([line(fund, 'dr', x), line(BANK, 'cr', x)], 'Reversed the entry.', 'Money received is debited to the bank.'),
            err([line(BANK, 'dr', x), line(CAPITAL_FUND, 'cr', x)], 'Credited the capital fund.', 'The amount belongs to the special fund, kept separate from the capital fund.'),
          ];
    return entryBody(rng, {
      prompt: rich(`${text} Pass the journal entry.`),
      conventions: [FY_END, WHOLE, FUND_RULE],
      hints: ['Does the amount belong to the special fund?', 'What happens to the bank balance?'],
      working: [{ title: 'Entry', text: answer.map((l) => `${l.account} ${l.side === 'dr' ? 'Dr' : 'Cr'} ${rupees(l.amount)}`).join('; ') }],
      explanation:
        ev === 'spent'
          ? `The ${f.name} meets the spending: ${fund} is debited and the bank credited with ${rupees(x)}.`
          : `The amount is added to the ${f.name}: the bank is debited and ${fund} credited with ${rupees(x)}.`,
      answer,
      narration: ev === 'spent' ? `Being ${f.spentHead.toLowerCase()} met out of the fund.` : 'Being the amount received and added to the fund.',
      distractors: [IE, CAPITAL_FUND],
      errors,
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    const fundName = /its (.+? Fund)\.$/.exec(q.prompt.text.replace(' Pass the journal entry.', ''))?.[1];
    if (x === undefined || fundName === undefined || !q.conventions.includes(FUND_RULE)) return false;
    const fund = `${fundName} A/c`;
    const out = / paid ₹ [\d,]+ by cheque for /.test(q.prompt.text);
    return entryOk(q, out ? [line(fund, 'dr', x), line(BANK, 'cr', x)] : [line(BANK, 'dr', x), line(fund, 'cr', x)]);
  },
};

// ---------------------------------------------------------------- c2: the Subscriptions Account

const SA = {
  out1: 'To Balance b/d (outstanding)',
  ie: 'To Income and Expenditure A/c',
  adv2: 'To Balance c/d (in advance)',
  adv1: 'By Balance b/d (in advance)',
  bank: 'By Bank A/c',
  out2: 'By Balance c/d (outstanding)',
} as const;

interface SubFigures {
  recv: number;
  out1: number;
  adv1: number;
  out2: number;
  adv2: number;
}

function subFigures(rng: Rng): SubFigures | null {
  const f = { recv: rng.step(100000, 400000, 1000), out1: rng.step(3000, 20000, 500), adv1: rng.step(2000, 12000, 500), out2: rng.step(3000, 20000, 500), adv2: rng.step(2000, 12000, 500) };
  return new Set([f.out1, f.adv1, f.out2, f.adv2]).size < 4 ? null : f;
}

const income = (f: SubFigures) => f.recv - f.out1 + f.out2 + f.adv1 - f.adv2;

function subTable(y: number, f: SubFigures) {
  return table(
    ['Item', 'Amount'],
    [
      ['Subscriptions received during the year', rupees(f.recv)],
      [`Subscriptions outstanding on ${yearStart(y)}`, rupees(f.out1)],
      [`Subscriptions received in advance on ${yearStart(y)}`, rupees(f.adv1)],
      [`Subscriptions outstanding on ${yearEnd(y)}`, rupees(f.out2)],
      [`Subscriptions received in advance on ${yearEnd(y)}`, rupees(f.adv2)],
    ],
  );
}

function readSub(rows: string[][] | undefined): SubFigures {
  const v = (re: RegExp) => readAmount(rows?.find((r) => re.test(r[0] ?? ''))?.[1]);
  return {
    recv: v(/^Subscriptions received during/),
    out1: v(/^Subscriptions outstanding on 1 April/),
    adv1: v(/^Subscriptions received in advance on 1 April/),
    out2: v(/^Subscriptions outstanding on 31 March/),
    adv2: v(/^Subscriptions received in advance on 31 March/),
  };
}

export const formatSubscriptionsAccountTemplate: Template<FormatQuestion> = {
  ...meta('A13.format-subscriptions-account', 'c2', 'format', 'medium', 4),
  generate(rng) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const f = subFigures(rng);
    if (f === null) return null;
    const inc = income(f);
    const total = f.out1 + inc + f.adv2;
    const body = formatBody(rng, {
      prompt: rich(
        rng.pick([
          `Prepare the Subscriptions Account of ${o.name} for the year ended ${yearEnd(y)} from the figures below, and find the subscriptions transferred to the Income and Expenditure Account.`,
          `The treasurer of ${o.name}, ${o.city}, keeps a Subscriptions Account. Complete it for ${yearLabel(y)} from the figures given.`,
        ]),
        [subTable(y, f)],
      ),
      conventions: [FY_END, WHOLE, 'Subscriptions outstanding on 31 March include any arrears of earlier years still unpaid.', 'The opening balances and the cash received are filled in.'],
      hints: ['Outstanding subscriptions are a debit balance (an asset); subscriptions in advance a credit balance (a liability).', 'The closing balances are carried down on the side opposite to where they will be brought down.', 'The transfer to the Income and Expenditure Account balances the account.'],
      working: [{ title: 'Transfer to income', text: `${rupees(f.adv1)} + ${rupees(f.recv)} + ${rupees(f.out2)} - ${rupees(f.out1)} - ${rupees(f.adv2)} = ${rupees(inc)}` }],
      explanation: `The credit side (opening advance, cash, closing outstanding) exceeds the opening outstanding and the closing advance by ${rupees(inc)}, the subscription income of the year.`,
      title: `Subscriptions Account for the year ended ${yearEnd(y)}`,
      columns: ['Dr ₹', 'Cr ₹'],
      answer: [
        { label: SA.out1, cells: [f.out1, null], given: true },
        { label: SA.ie, cells: [inc, null] },
        { label: SA.adv2, cells: [f.adv2, null] },
        { label: SA.adv1, cells: [null, f.adv1], given: true },
        { label: SA.bank, cells: [null, f.recv], given: true },
        { label: SA.out2, cells: [null, f.out2] },
        { label: 'Total', cells: [total, total], subtotal: true },
      ],
      distractors: ['To Balance c/d (outstanding)', 'By Balance c/d (in advance)', 'By Income and Expenditure A/c'],
      errors: [
        err(SA.ie, 'Transferred the cash received as the income.', 'The transfer is the balancing figure after all four balances.', true),
        err(SA.out2, 'Carried the closing outstanding down on the debit side.', 'A debit balance to be brought down is carried down on the credit side.'),
        err(SA.adv2, 'Carried the closing advance down on the credit side.', 'A credit balance to be brought down is carried down on the debit side.'),
      ],
    });
    return body === null ? null : { ...body, alternatives: alternativesFor(body.answer) };
  },
  verify(q) {
    const f = readSub(q.prompt.tables?.[0]?.rows);
    if (Object.values(f).some((n) => !Number.isFinite(n))) return false;
    // The credit side less the other debits is the transfer.
    const inc = f.adv1 + f.recv + f.out2 - f.out1 - f.adv2;
    const total = f.adv1 + f.recv + f.out2;
    return (
      formatOk(q, [
        { label: SA.out1, cells: [f.out1, null], given: true },
        { label: SA.ie, cells: [inc, null] },
        { label: SA.adv2, cells: [f.adv2, null] },
        { label: SA.adv1, cells: [null, f.adv1], given: true },
        { label: SA.bank, cells: [null, f.recv], given: true },
        { label: SA.out2, cells: [null, f.out2] },
        { label: 'Total', cells: [total, total], subtotal: true },
      ]) && q.errors.some((e) => e.key === true)
    );
  },
};

// ---------------------------------------------------------------- c2: a set on one organisation's subscriptions

const ID = 'A13.set-subscriptions';

export const setSubscriptionsTemplate: Template<SetQuestion> = {
  ...meta(ID, 'c2', 'set', 'medium', 6),
  generate(rng, ctx) {
    const o = pickOrg(rng);
    const y = pickYear(rng);
    const f = subFigures(rng);
    if (f === null) return null;
    const inc = income(f);
    const conventions = [FY_END, WHOLE, 'All subscriptions received were credited to Subscriptions A/c.'];
    const num = numericBody({
      prompt: rich(`(a) Find the subscription income of ${yearLabel(y)}.`),
      conventions: [...conventions, WHOLE_ANSWER],
      hints: ['h'],
      working: [{ title: 'w', text: 'w' }],
      explanation: `${rupees(f.recv)} - ${rupees(f.out1)} + ${rupees(f.out2)} + ${rupees(f.adv1)} - ${rupees(f.adv2)} = ${rupees(inc)}.`,
      answer: inc,
      errors: [
        err(f.recv, 'Took the cash received as the income.', 'The four balances adjust the cash to the income of the year.', true),
        err(f.recv + f.out1 + f.out2 - f.adv1 - f.adv2, 'Added last year’s arrears and deducted last year’s advance.', 'Arrears received were last year’s income; last year’s advance is this year’s.'),
        err(f.recv + f.out2 - f.adv2, 'Ignored the opening balances.', 'The balances on 1 April also change what belongs to this year.'),
      ],
    });
    const out = entryBody(rng, {
      prompt: rich(`(b) Pass the adjusting entry for the subscriptions outstanding on ${yearEnd(y)}.`),
      conventions,
      hints: ['h'],
      working: [{ title: 'w', text: 'w' }],
      explanation: `${SUBS_OUT} Dr, ${SUBS} Cr ${rupees(f.out2)}.`,
      answer: subscriptionEntry('outstanding', f.out2),
      narration: 'Being subscriptions outstanding for the year.',
      distractors: SUB_DISTRACTORS,
      errors: subscriptionEntryErrors('outstanding', f.out2),
    });
    const adv = entryBody(rng, {
      prompt: rich(`(c) Pass the adjusting entry for the subscriptions received in advance on ${yearEnd(y)}.`),
      conventions,
      hints: ['h'],
      working: [{ title: 'w', text: 'w' }],
      explanation: `${SUBS} Dr, ${SUBS_ADV} Cr ${rupees(f.adv2)}.`,
      answer: subscriptionEntry('advance', f.adv2),
      narration: 'Being subscriptions received in advance for next year.',
      distractors: SUB_DISTRACTORS,
      errors: subscriptionEntryErrors('advance', f.adv2),
    });
    if (num === null || out === null || adv === null) return null;
    const head = (i: number, kind: 'numeric' | 'entry', marks: number) => ({
      id: `gen:${ID}:1:${ctx.seed}#${i}`,
      templateId: ID,
      topicId: TOPIC,
      conceptId: 'c2',
      kind,
      difficulty: 'medium' as const,
      marks,
      hints: [],
      working: [],
    });
    const items: SetQuestion['items'] = [
      { ...(num as Body<NumericQuestion>), ...head(1, 'numeric', 2), kind: 'numeric' },
      { ...(out as Body<EntryQuestion>), ...head(2, 'entry', 2), kind: 'entry' },
      { ...(adv as Body<EntryQuestion>), ...head(3, 'entry', 2), kind: 'entry' },
    ];
    return {
      prompt: rich(
        rng.pick([
          `The subscription figures of ${o.name}, ${o.city}, for the year ended ${yearEnd(y)} are given below. Answer each part.`,
          `${o.name} collects annual subscriptions from its ${o.payers}. Using the figures for ${yearLabel(y)} below, answer the parts that follow.`,
        ]),
        [subTable(y, f)],
      ),
      conventions,
      hints: ['Income: cash received less last year’s arrears and next year’s advance, plus this year’s dues and last year’s advance.', 'Outstanding: an asset; received in advance: a liability.'],
      working: [
        { title: 'Subscription income', text: `${rupees(f.recv)} - ${rupees(f.out1)} + ${rupees(f.out2)} + ${rupees(f.adv1)} - ${rupees(f.adv2)} = ${rupees(inc)}` },
        { title: 'Entries', text: `${SUBS_OUT} Dr, ${SUBS} Cr ${rupees(f.out2)}; ${SUBS} Dr, ${SUBS_ADV} Cr ${rupees(f.adv2)}` },
      ],
      explanation: `The income of the year is ${rupees(inc)}; the closing outstanding of ${rupees(f.out2)} is an asset and the advance of ${rupees(f.adv2)} a liability, each recorded by an adjusting entry.`,
      items,
    };
  },
  verify(q) {
    const f = readSub(q.prompt.tables?.[0]?.rows);
    if (Object.values(f).some((n) => !Number.isFinite(n))) return false;
    const [a, b, c] = q.items;
    return (
      q.items.length === 3 &&
      a?.kind === 'numeric' &&
      near(a.answer, f.adv1 + f.recv + f.out2 - f.out1 - f.adv2) &&
      a.errors.some((e) => e.key === true) &&
      a.errors.every((e) => !near(e.value, a.answer)) &&
      b?.kind === 'entry' &&
      entryOk(b, [line(SUBS_OUT, 'dr', f.out2), line(SUBS, 'cr', f.out2)]) &&
      c?.kind === 'entry' &&
      entryOk(c, [line(SUBS, 'dr', f.adv2), line(SUBS_ADV, 'cr', f.adv2)]) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const entryTemplates: Template[] = [
  entrySubscriptionTemplate,
  entryReceiptTemplate,
  entryFundTemplate,
  formatSubscriptionsAccountTemplate,
  setSubscriptionsTemplate,
];
