/**
 * E16 classification templates (c2): revenue and capital receipts and expenditure. The tests are
 * the government's own: a capital receipt creates a liability or reduces an asset; a capital
 * expenditure creates an asset or reduces a liability; anything that does neither is on the
 * revenue account. Wrong options are items people really misclassify, each with its reason.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  CRORE,
  CRORE_YEAR,
  correctText,
  crore,
  err,
  items,
  itemsOf,
  mcqMeta,
  numericMcq,
  readNumber,
  scene,
  shows,
  statementOf,
  sumLine,
  textMcq,
  tfTemplate,
  withRetries,
  type McqBody,
  type TfItem,
} from './E16.shared';

export type Cat = 'RR' | 'CR' | 'RE' | 'CE';
export type Test = 'liability' | 'asset' | 'neither';

export const CAT_NAME: Record<Cat, string> = {
  RR: 'revenue receipt',
  CR: 'capital receipt',
  RE: 'revenue expenditure',
  CE: 'capital expenditure',
};

export interface Item {
  label: string;
  cat: Cat;
  test: Test;
  /** Why the item belongs to its class, in one clause. */
  because: string;
  /** The class it is most often mistaken for, and the misconception. */
  confusedWith?: Cat;
  trap?: string;
}

export const ITEMS: Item[] = [
  // revenue receipts
  { label: 'Income tax collected', cat: 'RR', test: 'neither', because: 'a tax creates no obligation to repay and reduces no asset' },
  { label: 'GST collected', cat: 'RR', test: 'neither', because: 'a tax creates no obligation to repay and reduces no asset' },
  {
    label: 'Interest received on loans given to state governments',
    cat: 'RR',
    test: 'neither',
    because: 'interest is income earned on the loan, while the loan itself stays with the government as an asset',
    confusedWith: 'CR',
    trap: 'Thought interest on a loan is a capital item because it is linked to a loan.',
  },
  {
    label: 'Dividends received from public sector companies',
    cat: 'RR',
    test: 'neither',
    because: 'a dividend is income on the shares, and the government still holds the shares',
    confusedWith: 'CR',
    trap: 'Thought a dividend is a capital receipt because it comes from the government’s investment.',
  },
  { label: 'Fees, fines and penalties collected', cat: 'RR', test: 'neither', because: 'they create no liability and reduce no asset' },
  // capital receipts
  {
    label: 'Recovery of loans from state governments',
    cat: 'CR',
    test: 'asset',
    because: 'the loan was an asset of the government, and getting it back reduces that asset',
    confusedWith: 'RR',
    trap: 'Treated the money coming back as income, like interest.',
  },
  {
    label: 'Proceeds from selling shares of a public sector company',
    cat: 'CR',
    test: 'asset',
    because: 'selling the shares reduces the government’s assets',
    confusedWith: 'RR',
    trap: 'Treated disinvestment proceeds as ordinary income because no repayment is due.',
  },
  { label: 'Market borrowings through government bonds', cat: 'CR', test: 'liability', because: 'the bonds must be repaid, so borrowing creates a liability' },
  {
    label: 'Net collections under small savings schemes',
    cat: 'CR',
    test: 'liability',
    because: 'the government must repay the savers, so the collections create a liability',
    confusedWith: 'RR',
    trap: 'Treated deposits from the public as income because the money comes in every year.',
  },
  { label: 'Loans received from a foreign government', cat: 'CR', test: 'liability', because: 'the loan must be repaid, so it creates a liability' },
  // revenue expenditure
  { label: 'Salaries of government employees', cat: 'RE', test: 'neither', because: 'paying salaries creates no asset and reduces no liability' },
  {
    label: 'Interest paid on public debt',
    cat: 'RE',
    test: 'neither',
    because: 'interest is the cost of using borrowed money; it does not repay any of the debt',
    confusedWith: 'CE',
    trap: 'Thought interest is a capital item because it arises from borrowing.',
  },
  { label: 'Subsidy on fertilisers', cat: 'RE', test: 'neither', because: 'a subsidy creates no asset for the government and reduces no liability' },
  {
    label: 'Grants to state governments for building schools',
    cat: 'RE',
    test: 'neither',
    because: 'the schools belong to the states, so the government giving the grant gets no asset',
    confusedWith: 'CE',
    trap: 'Thought the grant is capital expenditure because buildings are put up with it.',
  },
  { label: 'Pensions paid to retired employees', cat: 'RE', test: 'neither', because: 'pensions create no asset and reduce no liability' },
  {
    label: 'Repairs and maintenance of national highways',
    cat: 'RE',
    test: 'neither',
    because: 'repairs keep an existing asset working but create no new asset',
    confusedWith: 'CE',
    trap: 'Thought spending on an asset must be capital expenditure.',
  },
  // capital expenditure
  { label: 'Construction of a new railway line', cat: 'CE', test: 'asset', because: 'it creates a new physical asset for the government' },
  {
    label: 'Loans given to state governments',
    cat: 'CE',
    test: 'asset',
    because: 'the loan is a claim on the borrower, a financial asset of the government',
    confusedWith: 'RE',
    trap: 'Thought money paid out without buying anything physical must be revenue expenditure.',
  },
  {
    label: 'Repayment of a loan taken earlier',
    cat: 'CE',
    test: 'liability',
    because: 'repaying the loan reduces the government’s liability',
    confusedWith: 'RE',
    trap: 'Treated the repayment as a running cost because no asset is bought.',
  },
  { label: 'Purchase of shares in a public sector company', cat: 'CE', test: 'asset', because: 'the shares are an asset of the government' },
];

export const itemByLabel = (label: string) => ITEMS.find((i) => i.label === label);

/** Items whose label is a plural noun, so they take 'are' and a plural class. */
const PLURAL = new Set([
  'Dividends received from public sector companies',
  'Fees, fines and penalties collected',
  'Proceeds from selling shares of a public sector company',
  'Market borrowings through government bonds',
  'Net collections under small savings schemes',
  'Loans received from a foreign government',
  'Salaries of government employees',
  'Grants to state governments for building schools',
  'Pensions paid to retired employees',
  'Repairs and maintenance of national highways',
  'Loans given to state governments',
]);

const PLURAL_PHRASE: Record<Cat, string> = {
  RR: 'revenue receipts',
  CR: 'capital receipts',
  RE: 'revenue expenditure',
  CE: 'capital expenditure',
};

/** 'X is a capital receipt' or 'X are capital receipts'. */
export function claim(label: string, cat: Cat): string {
  return PLURAL.has(label) ? `${label} are ${PLURAL_PHRASE[cat]}` : `${label} is ${CAT_PHRASE[cat]}`;
}

/** A label inside a sentence: first letter lower-cased unless it starts an acronym such as GST. */
const inSentence = (label: string) => (/^[A-Z][a-z]/.test(label) ? label.charAt(0).toLowerCase() + label.slice(1) : label);

/** 'it is a capital receipt' or 'they are capital receipts'. */
const itIs = (label: string, cat: Cat) => (PLURAL.has(label) ? `they are ${PLURAL_PHRASE[cat]}` : `it is ${CAT_PHRASE[cat]}`);
const ItIs = (label: string, cat: Cat) => {
  const t = itIs(label, cat);
  return t.charAt(0).toUpperCase() + t.slice(1);
};

/** The class as it reads in a sentence: 'a revenue receipt', 'capital expenditure'. */
export const CAT_PHRASE: Record<Cat, string> = {
  RR: 'a revenue receipt',
  CR: 'a capital receipt',
  RE: 'revenue expenditure',
  CE: 'capital expenditure',
};
const CATS: Cat[] = ['RR', 'CR', 'RE', 'CE'];

// ---------------------------------------------------------------- easy: which item is in a class

export const whichItemTemplate: Template<McqQuestion> = {
  ...mcqMeta('which-item-is-in-class', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const target = rng.pick(CATS);
    const right = rng.pick(ITEMS.filter((i) => i.cat === target));
    const traps = ITEMS.filter((i) => i.confusedWith === target);
    const key = rng.pick(traps);
    const plain = rng.shuffle(ITEMS.filter((i) => i.cat !== target && i.label !== key.label));
    // Two more wrong items, from two different classes where possible.
    const chosen: typeof ITEMS = [];
    for (const i of plain) {
      if (chosen.length === 2) break;
      if (!chosen.some((c) => c.cat === i.cat)) chosen.push(i);
    }
    if (chosen.length < 2) return null;
    return textMcq(rng, {
      prompt: rich(`Which of these is ${CAT_PHRASE[target]} of the government?`),
      conventions: [],
      hints: ['A capital receipt creates a liability or reduces an asset; a capital expenditure creates an asset or reduces a liability. Anything that does neither is on the revenue account.'],
      working: [{ title: 'Classify', text: `${right.label}: ${right.because}, so ${itIs(right.label, target)}.` }],
      explanation: `${claim(right.label, target)}: ${right.because}.`,
      correct: right.label,
      errors: [
        err(key.label, key.trap ?? `Classed ${inSentence(key.label)} as ${CAT_PHRASE[target]}.`, `${ItIs(key.label, key.cat)}: ${key.because}.`, true),
        ...chosen.map((i) => err(i.label, `Classed ${inSentence(i.label)} as ${CAT_PHRASE[target]}.`, `${ItIs(i.label, i.cat)}: ${i.because}.`)),
      ],
    });
  }),
  verify(q) {
    const target = CATS.find((c) => q.prompt.text.endsWith(` ${CAT_PHRASE[c]} of the government?`));
    if (target === undefined) return false;
    const shown = q.options.map((o) => itemByLabel(o.text));
    if (shown.some((i) => i === undefined)) return false;
    const inTarget = shown.filter((i) => i?.cat === target);
    return inTarget.length === 1 && inTarget[0]?.label === correctText(q);
  },
};

// ---------------------------------------------------------------- medium: class and reason

const REASON = {
  CR_liability: 'Capital receipt, because it creates a liability for the government',
  CR_asset: 'Capital receipt, because it reduces the government’s assets',
  RR_neither: 'Revenue receipt, because it neither creates a liability nor reduces an asset',
  RR_regular: 'Revenue receipt, because it comes in regularly every year',
  CR_large: 'Capital receipt, because it is a large, one-time amount',
  CE_asset: 'Capital expenditure, because it creates an asset for the government',
  CE_liability: 'Capital expenditure, because it reduces the government’s liabilities',
  RE_neither: 'Revenue expenditure, because it neither creates an asset nor reduces a liability',
  RE_regular: 'Revenue expenditure, because it is spent every year',
  CE_large: 'Capital expenditure, because it is a large, one-time amount',
} as const;

/** The right class-and-reason option for an item. */
export function rightReason(i: Item): string {
  if (i.cat === 'RR') return REASON.RR_neither;
  if (i.cat === 'RE') return REASON.RE_neither;
  if (i.cat === 'CR') return i.test === 'liability' ? REASON.CR_liability : REASON.CR_asset;
  return i.test === 'liability' ? REASON.CE_liability : REASON.CE_asset;
}

const SIZE_WHY = 'The class does not depend on how large the amount is or how often it recurs; it depends on whether a liability or an asset changes.';

export const classAndReasonTemplate: Template<McqQuestion> = {
  ...mcqMeta('class-and-reason', 'c2', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const item = rng.pick(ITEMS.filter((i) => i.confusedWith !== undefined || i.test !== 'neither'));
    const receipt = item.cat === 'RR' || item.cat === 'CR';
    const correct = rightReason(item);
    // A size or regularity reason is offered only with the wrong class: revenue items are often
    // described as recurring and capital items as non-recurring, so pairing such a reason with the
    // right class would give a second defensible option.
    const sameClass = (r: string) => r.startsWith(correct.split(',')[0] ?? '');
    const pool = (
      receipt
        ? [REASON.CR_liability, REASON.CR_asset, REASON.RR_neither, REASON.RR_regular, REASON.CR_large]
        : [REASON.CE_asset, REASON.CE_liability, REASON.RE_neither, REASON.RE_regular, REASON.CE_large]
    ).filter((r) => !(sameClass(r) && /regularly|every year|large/.test(r)));
    const sameClassOther = pool.find((r) => r !== correct && r.startsWith(correct.split(',')[0] ?? '') && !/regularly|every year|large/.test(r));
    const flipped =
      item.cat === 'RR' ? REASON.CR_asset : item.cat === 'CR' ? REASON.RR_neither : item.cat === 'RE' ? (item.label.startsWith('Interest') ? REASON.CE_liability : REASON.CE_asset) : REASON.RE_neither;
    const errors = pool
      .filter((r) => r !== correct)
      .map((r) => {
        if (r === flipped) {
          return err(r, item.trap ?? `Put ${inSentence(item.label)} on the wrong account.`, `${ItIs(item.label, item.cat)}: ${item.because}.`, true);
        }
        if (r === sameClassOther) return err(r, 'Gave the right class for the wrong reason.', `The class is right, but the reason is not: ${item.because}.`);
        if (/regularly|every year|large/.test(r)) return err(r, 'Classified by how large or regular the amount is.', SIZE_WHY);
        return err(r, `Chose the class “${r.split(',')[0] ?? ''}”.`, `${ItIs(item.label, item.cat)}: ${item.because}.`);
      });
    return textMcq(rng, {
      prompt: rich(`How is this item classified in the government’s budget, and why?\n\n${item.label}`),
      conventions: [],
      hints: ['Ask what happens to the government’s liabilities and assets because of the item.'],
      working: [{ title: 'Test', text: `${item.label}: ${item.because}.` }],
      explanation: `${claim(item.label, item.cat)}: ${item.because}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const label = q.prompt.text.split('\n\n')[1] ?? '';
    const item = itemByLabel(label);
    return item !== undefined && correctText(q) === rightReason(item) && q.errors.filter((e) => e.key === true).length === 1;
  },
};

// ---------------------------------------------------------------- medium: total revenue expenditure

export const revenueExpenditureTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('revenue-expenditure-total', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const salaries = rng.step(30000, 60000, 500);
    const interest = rng.step(25000, 60000, 500);
    const subsidy = rng.step(8000, 20000, 500);
    const grants = rng.step(6000, 15000, 500);
    const railway = rng.step(10000, 30000, 500);
    const loans = rng.step(4000, 12000, 500);
    const repay = rng.step(5000, 15000, 500);
    const rows: [string, number][] = rng.shuffle([
      ['Salaries of government employees', salaries],
      ['Interest paid on public debt', interest],
      ['Subsidy on fertilisers', subsidy],
      ['Grants to state governments for building schools', grants],
      ['Construction of a new railway line', railway],
      ['Loans given to state governments', loans],
      ['Repayment of a loan taken earlier', repay],
    ]);
    const total = salaries + interest + subsidy + grants;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What is the total revenue expenditure?`, [items(rows)]),
      conventions: [CRORE_YEAR],
      hints: ['Revenue expenditure neither creates an asset nor reduces a liability of the government.'],
      working: [
        { title: 'Revenue expenditure', text: `Salaries, interest, the subsidy and the grants: ${sumLine([['+', salaries], ['+', interest], ['+', subsidy], ['+', grants]], total)}` },
        { title: 'Capital expenditure', text: 'The railway line and the loans given create assets; the repayment reduces a liability. All three are capital expenditure.' },
      ],
      explanation: `Revenue expenditure is ${crore(total)}. The grants count here because the schools belong to the states, and interest counts because it repays none of the debt.`,
      answer: total,
      errors: [
        err(total - grants, 'Treated the grants for building schools as capital expenditure.', 'The schools belong to the states, so the government giving the grant gets no asset; the grant is its revenue expenditure.', true),
        err(total - interest, 'Treated interest on public debt as capital expenditure.', 'Interest is the cost of using borrowed money; it does not reduce the debt.'),
        err(total + repay, 'Counted the repayment of a loan as revenue expenditure.', 'Repaying a loan reduces a liability, so it is capital expenditure.'),
        err(total + loans, 'Counted the loans given as revenue expenditure.', 'A loan given is a claim on the borrower, an asset, so it is capital expenditure.'),
        err(total + railway, 'Counted the new railway line as revenue expenditure.', 'Building a railway line creates an asset, so it is capital expenditure.'),
        err(total - grants - interest, 'Treated both the grants and the interest as capital expenditure.', 'Neither creates an asset for the government nor reduces its debt, so both are revenue expenditure.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    let total = 0;
    for (const [label, value] of m) {
      if (itemByLabel(label)?.cat === 'RE') total += value;
    }
    return shows(q, total);
  },
};

// ---------------------------------------------------------------- complex: total capital receipts

export const capitalReceiptsTotalTemplate: Template<McqQuestion> = {
  ...mcqMeta('capital-receipts-total', 'c2', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const tax = rng.step(120000, 200000, 500);
    const interestRecv = rng.step(3000, 9000, 100);
    const dividends = rng.step(4000, 12000, 100);
    const rec = rng.step(2000, 7000, 100);
    const dis = rng.step(4000, 15000, 100);
    const mb = rng.step(40000, 90000, 500);
    const small = rng.step(10000, 25000, 500);
    const rows: [string, number][] = rng.shuffle([
      ['Income tax collected', tax],
      ['Interest received on loans given to state governments', interestRecv],
      ['Dividends received from public sector companies', dividends],
      ['Recovery of loans from state governments', rec],
      ['Proceeds from selling shares of a public sector company', dis],
      ['Market borrowings through government bonds', mb],
      ['Net collections under small savings schemes', small],
    ]);
    const total = rec + dis + mb + small;
    return numericMcq(rng, {
      prompt: rich(`${scene(rng)} What are the total capital receipts?`, [items(rows)]),
      conventions: [CRORE_YEAR],
      hints: ['A capital receipt either creates a liability (borrowing of any kind) or reduces an asset (loans recovered, shares sold).', 'Interest and dividends are income earned on assets the government still holds.'],
      working: [
        { title: 'Capital receipts', text: `Recovery of loans, disinvestment, market borrowings and small savings: ${sumLine([['+', rec], ['+', dis], ['+', mb], ['+', small]], total)}` },
        { title: 'Revenue receipts left out', text: 'Income tax, interest received and dividends create no liability and reduce no asset.' },
      ],
      explanation: `Capital receipts total ${crore(total)}: borrowings create liabilities, while the loan recovery and the share sale reduce assets.`,
      answer: total,
      errors: [
        err(total - rec, 'Classed the recovery of loans as a revenue receipt.', 'Getting a loan back reduces the government’s assets, so it is a capital receipt.', true),
        err(total + interestRecv, 'Counted interest received as a capital receipt.', 'Interest is income on the loan; the loan itself stays as an asset.'),
        err(total + dividends, 'Counted dividends as a capital receipt.', 'A dividend is income on shares the government still holds.'),
        err(rec + dis, 'Left out the borrowings.', 'Borrowing creates a liability, so market loans and small savings are capital receipts too.'),
        err(total - small, 'Left out small savings collections.', 'Small savings must be repaid to the savers, so they create a liability.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const m = itemsOf(q);
    let total = 0;
    for (const [label, value] of m) {
      if (itemByLabel(label)?.cat === 'CR') total += value;
    }
    return shows(q, total) && readNumber(q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text) === total - (m.get('Recovery of loans from state governments') ?? NaN);
  },
};

// ---------------------------------------------------------------- easy: true or false on classification

function classifyStatement(rng: Rng): TfItem {
  const item = rng.pick(ITEMS);
  const truthful = rng.bool();
  const claimed: Cat = truthful ? item.cat : (item.confusedWith ?? rng.pick(CATS.filter((c) => c !== item.cat && (c === 'RR' || c === 'CR') === (item.cat === 'RR' || item.cat === 'CR'))));
  const reason = `${claim(item.label, item.cat)}: ${item.because}.`;
  return {
    statement: `${claim(item.label, claimed)}.`,
    answer: truthful,
    reason,
    mistake: truthful ? `Put ${inSentence(item.label)} in the wrong class.` : (item.trap ?? `Accepted ${inSentence(item.label)} as ${CAT_PHRASE[claimed]}.`),
    why: truthful ? reason : `${item.because.charAt(0).toUpperCase()}${item.because.slice(1)}, so ${itIs(item.label, item.cat)}.`,
    working: reason,
  };
}

export const tfClassifyTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-classification',
  conceptId: 'c2',
  difficulty: 'easy',
  items: [classifyStatement],
  hints: ['Ask whether the item creates or reduces a liability or an asset of the government.'],
  judge(q) {
    const s = statementOf(q);
    const found = ITEMS.flatMap((i) => CATS.filter((c) => s === `${claim(i.label, c)}.`).map((c) => i.cat === c));
    return found.length === 1 ? found[0] : undefined;
  },
});
