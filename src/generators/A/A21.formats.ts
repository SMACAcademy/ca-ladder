/**
 * A21 format templates: the Discount on Issue of Debentures Account for the first year, the Debenture
 * Holders Account for a year's interest, and the long-term borrowings note with collateral debentures
 * left out of the total. Each `verify` rebuilds every row from the prompt's figures.
 */
import type { FormatQuestion, FormatRow } from '@/content/types';
import { rich } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { err, near } from '../shared/accountsBody';
import {
  DISCOUNT_RULE,
  GROSS_RULE,
  METHOD_ONE,
  ON_FACE,
  PAR,
  TDS_PCT,
  TDS_RULE,
  WHOLE,
  atDiscount,
  debenturesAc,
  factOf,
  factRows,
  factsTable,
  gap,
  grouped,
  meta,
  pickCompany,
  pickCount,
  pickFace,
  pickRate,
  pickYear,
  readIssue,
  rupees,
  type Issue,
} from './A21.shared';

type FormatBody = Omit<FormatQuestion, 'id' | 'templateId' | 'topicId' | 'conceptId' | 'kind' | 'difficulty' | 'marks'>;

const row = (label: string, cells: (number | null)[], extra: { subtotal?: boolean } = {}): FormatRow => ({ label, cells, ...extra });

function formatBody(rng: Rng, p: Omit<FormatBody, 'labels'> & { distractors: string[] }): FormatBody | null {
  if (p.answer.some((r) => r.cells.some((c) => c !== null && (!isWhole(c) || c <= 0)))) return null;
  const { distractors, ...rest } = p;
  return { ...rest, labels: rng.shuffle([...new Set([...p.answer.map((r) => r.label), ...distractors])]) };
}

function formatOk(q: FormatQuestion, expected: FormatRow[]): boolean {
  return (
    q.answer.length === expected.length &&
    q.answer.every((r, i) => {
      const w = expected[i];
      return (
        w !== undefined &&
        r.label === w.label &&
        r.subtotal === w.subtotal &&
        r.cells.length === q.columns.length &&
        r.cells.every((c, j) => (c === null ? w.cells[j] === null : near(c, w.cells[j] ?? NaN))) &&
        q.labels.includes(r.label)
      );
    })
  );
}

// ---------------------------------------------------------------- c8: discount account

const D = { pl: 'By Profit and Loss A/c', cd: 'By Balance c/d', total: 'Totals', bd: 'To Balance b/d' } as const;

function discountRows(rate: number, total: number, life: number): FormatRow[] {
  const yearly = total / life;
  return [
    row(`To ${debenturesAc(rate)}`, [total, null]),
    row(D.pl, [null, yearly]),
    row(D.cd, [null, total - yearly]),
    row(D.total, [total, total], { subtotal: true }),
    row(D.bd, [total - yearly, null]),
  ];
}

export const formatDiscountAccountTemplate: Template<FormatQuestion> = {
  ...meta('A21.format-discount-account', 'c8', 'format', 'complex', 4),
  generate(rng) {
    const face = pickFace(rng);
    const y = pickYear(rng);
    const life = rng.pick([3, 4, 5]);
    const i: Issue = { n: pickCount(rng, face, 12, 8), face, rate: pickRate(rng), issue: atDiscount(rng), redeem: PAR };
    const total = i.n * gap(face, i.issue);
    const yearly = total / life;
    const deb = `To ${debenturesAc(i.rate)}`;
    return formatBody(rng, {
      prompt: rich(`On 1 April ${y}, ${pickCompany(rng)} issued debentures on the terms below, all redeemable together after ${life} years. Prepare the Discount on Issue of Debentures Account for the year ended 31 March ${y + 1}.`, [factsTable(factRows(i))]),
      conventions: [DISCOUNT_RULE, 'The discount is written off in equal amounts over the life of the debentures, by charging the Profit and Loss Account.', 'Close the account for the year and bring down the balance.', WHOLE],
      hints: ['The discount is debited when the debentures are issued.', 'Credit one year’s share to the Profit and Loss Account.', 'What is left is carried down.'],
      working: [
        { title: 'Discount', text: `${grouped(i.n)} × ${rupees(gap(face, i.issue))} = ${rupees(total)}` },
        { title: 'Written off', text: `${rupees(total)} ÷ ${life} = ${rupees(yearly)}` },
        { title: 'Carried down', text: `${rupees(total)} - ${rupees(yearly)} = ${rupees(total - yearly)}` },
      ],
      explanation: `The account opens with the ${rupees(total)} discount, ${rupees(yearly)} goes to the Profit and Loss Account and ${rupees(total - yearly)} is carried down for the later years.`,
      title: 'Discount on Issue of Debentures Account',
      columns: ['Dr ₹', 'Cr ₹'],
      answer: discountRows(i.rate, total, life),
      alternatives: {
        [deb]: ['To Debentures A/c'],
        [D.pl]: ['By Statement of Profit and Loss', 'By P&L A/c'],
        [D.cd]: ['By Balance carried down', 'By Closing Balance c/d'],
        [D.total]: ['Total'],
        [D.bd]: ['To Balance brought down', 'To Opening Balance b/d'],
      },
      distractors: ['To Bank A/c', 'By Securities Premium A/c', 'To Profit and Loss A/c', 'By Bank A/c'],
      errors: [
        err(D.pl, 'Wrote the whole discount off in the first year.', 'It is spread over the life of the debentures.', true),
        err(D.cd, 'Carried down the whole discount.', 'One year’s share leaves the account first.'),
        err(`To ${debenturesAc(i.rate)}`, 'Debited the cash received.', 'The account takes only the discount.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(q.prompt.tables?.[0]);
    const life = Number(/after (\d) years/.exec(q.prompt.text)?.[1]);
    if (i === null || i.issue.kind !== 'discount') return false;
    return formatOk(q, discountRows(i.rate, (i.n * i.face * i.issue.pct) / 100, life));
  },
};

// ---------------------------------------------------------------- c9: holders' account

const H = { bank: 'To Bank A/c', tds: 'To TDS Payable A/c', interest: 'By Debenture Interest A/c', total: 'Totals' } as const;

function holdersRows(gross: number): FormatRow[] {
  const tds = (gross * TDS_PCT) / 100;
  return [row(H.bank, [gross - tds, null]), row(H.tds, [tds, null]), row(H.interest, [null, gross]), row(H.total, [gross, gross], { subtotal: true })];
}

export const formatHoldersAccountTemplate: Template<FormatQuestion> = {
  ...meta('A21.format-holders-account', 'c9', 'format', 'medium', 3),
  generate(rng) {
    const face = pickFace(rng);
    const y = pickYear(rng);
    const i: Issue = { n: pickCount(rng, face), face, rate: pickRate(rng), issue: PAR, redeem: PAR };
    const gross = (i.n * face * i.rate) / 100;
    const tds = (gross * TDS_PCT) / 100;
    return formatBody(rng, {
      prompt: rich(`${pickCompany(rng)} had the debentures below outstanding throughout the year ended 31 March ${y + 1}. The year’s interest fell due and was paid on 31 March ${y + 1}. Prepare the Debenture Holders Account for the year.`, [factsTable(factRows(i))]),
      conventions: [ON_FACE, GROSS_RULE, TDS_RULE, WHOLE],
      hints: ['The account is credited with the full interest due.', 'It is cleared by what the holders get and what is deducted for tax.'],
      working: [
        { title: 'Interest', text: `${rupees(i.n * face)} × ${i.rate}% = ${rupees(gross)}` },
        { title: 'Tax deducted', text: `${TDS_PCT}% of ${rupees(gross)} = ${rupees(tds)}` },
        { title: 'Paid', text: `${rupees(gross)} - ${rupees(tds)} = ${rupees(gross - tds)}` },
      ],
      explanation: `The holders are credited with ${rupees(gross)}; they are paid ${rupees(gross - tds)} and ${rupees(tds)} is deducted, which clears the account.`,
      title: 'Debenture Holders Account',
      columns: ['Dr ₹', 'Cr ₹'],
      answer: holdersRows(gross),
      alternatives: {
        [H.bank]: ['To Cash A/c'],
        [H.tds]: ['To Tax Deducted at Source A/c', 'To TDS A/c'],
        [H.interest]: ['By Interest A/c', 'By Interest on Debentures A/c'],
        [H.total]: ['Total'],
      },
      distractors: ['By Bank A/c', 'To Profit and Loss A/c', 'By TDS Payable A/c', 'To Balance c/d'],
      errors: [
        err(H.bank, 'Paid the holders the full interest.', 'The tax deducted is held back from them.', true),
        err(H.tds, 'Worked the tax on the face value.', 'The tax here is a percentage of the interest.'),
        err(H.interest, 'Credited only the net interest.', 'The full interest is due to the holders before the tax is taken out.'),
      ],
    });
  },
  verify(q) {
    const i = readIssue(q.prompt.tables?.[0]);
    return i !== null && formatOk(q, holdersRows((i.n * i.face * i.rate) / 100));
  },
};

// ---------------------------------------------------------------- c6: borrowings note

const N = { cash: 'Debentures issued for cash', vendor: 'Debentures issued to a vendor', loan: 'Bank loan (collaterally secured)', total: 'Total long-term borrowings' } as const;

const noteRows = (cash: number, vendor: number, loan: number): FormatRow[] => [row(N.cash, [cash]), row(N.vendor, [vendor]), row(N.loan, [loan]), row(N.total, [cash + vendor + loan], { subtotal: true })];

const LABEL = {
  cash: 'Debentures sold for cash, at nominal value',
  vendor: 'Debentures issued to a vendor, at nominal value',
  cashIn: 'Cash received on the debentures sold',
  loan: 'Bank loan outstanding',
  collateral: 'Debentures lodged with the bank as collateral, at nominal value',
} as const;

export const formatBorrowingsNoteTemplate: Template<FormatQuestion> = {
  ...meta('A21.format-borrowings-note', 'c6', 'format', 'complex', 4),
  generate(rng) {
    const y = pickYear(rng);
    const lakh = 100000;
    const cash = lakh * 10 * rng.int(2, 20);
    const pct = rng.pick([4, 5, 10]);
    const vendor = lakh * rng.int(5, 30);
    const loan = lakh * rng.int(10, 40);
    const collateral = loan + lakh * rng.int(2, 10);
    const total = cash + vendor + loan;
    const cashIn = (cash * (100 - pct)) / 100;
    return formatBody(rng, {
      prompt: rich(`Prepare the long-term borrowings note of ${pickCompany(rng)} as at 31 March ${y + 1} from the details below. All the amounts are repayable after more than twelve months.`, [
        factsTable([
          [LABEL.cash, rupees(cash)],
          [LABEL.cashIn, rupees(cashIn)],
          [LABEL.vendor, rupees(vendor)],
          [LABEL.loan, rupees(loan)],
          [LABEL.collateral, rupees(collateral)],
        ]),
      ]),
      conventions: [METHOD_ONE, 'Debentures are shown at their nominal value; any discount is kept in its own account.', WHOLE],
      hints: ['Debentures are shown at nominal value, whatever cash came in.', 'Would adding the collateral debentures count the same borrowing twice?'],
      working: [
        { title: 'Borrowings', text: `${rupees(cash)} + ${rupees(vendor)} + ${rupees(loan)} = ${rupees(total)}` },
        { title: 'Collateral debentures', text: `${rupees(collateral)} is only mentioned under the bank loan; it is not added.` },
      ],
      explanation: `The company owes ${rupees(total)}. The debentures held by the bank only back the loan, so they appear as a remark and never in the total.`,
      title: 'Note: Long-term borrowings',
      columns: ['₹'],
      answer: noteRows(cash, vendor, loan),
      alternatives: {
        [N.loan]: ['Bank loan', 'Secured bank loan'],
        [N.total]: ['Total'],
      },
      distractors: ['Debentures held as collateral', 'Debentures Suspense A/c', 'Discount on Issue of Debentures'],
      errors: [
        err(N.total, 'Added the collateral debentures.', 'They secure the loan already in the note, so adding them counts one debt twice.', true),
        err(N.cash, 'Took the cash received instead of nominal value.', 'Debentures stand at nominal value.'),
        err(N.loan, 'Replaced the loan with the collateral debentures.', 'The debt is the loan; the debentures are only its security.'),
      ],
    });
  },
  verify(q) {
    const f = q.prompt.tables?.[0];
    const cash = factOf(f, LABEL.cash);
    const vendor = factOf(f, LABEL.vendor);
    const loan = factOf(f, LABEL.loan);
    return factOf(f, LABEL.collateral) > loan && factOf(f, LABEL.cashIn) < cash && formatOk(q, noteRows(cash, vendor, loan));
  },
};

export const formatTemplates: Template[] = [formatDiscountAccountTemplate, formatHoldersAccountTemplate, formatBorrowingsNoteTemplate];
