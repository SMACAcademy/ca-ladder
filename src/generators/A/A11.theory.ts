/**
 * A11 theory templates: true/false with a reason, multiple choice and long answers on where items go,
 * the two effects of each adjustment, closing stock, provisions and reserves, goods withdrawn, samples and
 * abnormal losses, marshalling, and closing entries. Each `verify` judges the question from its text with
 * a separate rule list.
 */
import type { CommonError, Difficulty, LongQuestion, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { mcqFromErrors } from '../errors';
import type { Rng } from '../rng';
import { err, meta, pickTrader, pickYear, roundToUnit, rupees, rupeesIn, sumOf, tfTemplate, yearEnd, type Body, type TfItem, type Trader } from './A11.shared';

const amount = (rng: Rng, lo: number, hi: number, unit = 500) => rng.step(lo, hi, unit);

// ---------------------------------------------------------------- c4: where adjustments are shown

const placementItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const x = rupees(amount(rng, 2000, 20000));
    const ok = rng.bool();
    return {
      statement: `${t.firm} owes salaries of ${x} for March on 31 March. In the Balance Sheet, the ${x} of outstanding salaries is shown as a current ${ok ? 'liability' : 'asset'}.`,
      answer: ok,
      reason: 'Outstanding salaries are an amount the business owes on the balance sheet date, so they are a current liability; the same amount is added to salaries in the Profit and Loss Account.',
      mistake: ok ? 'Treated an amount owed as something the business owns.' : 'Accepted outstanding salaries as an asset.',
      why: 'An expense not yet paid is a debt of the business.',
      working: 'Outstanding expense: added to the expense, and shown as a current liability.',
    };
  },
  (t, rng) => {
    const x = rupees(amount(rng, 1000, 12000));
    const ok = rng.bool();
    return {
      statement: `Insurance of ${x} paid by ${t.firm} covers the months after 31 March. In the Profit and Loss Account, this prepaid ${x} is ${ok ? 'deducted from' : 'added to'} insurance.`,
      answer: ok,
      reason: 'Prepaid insurance belongs to the next year, so it is deducted from this year’s insurance and shown as a current asset.',
      mistake: ok ? 'Thought the prepaid part is still an expense of this year.' : 'Accepted that a payment for next year adds to this year’s expense.',
      why: 'Only the expense of the months in this year is charged.',
      working: 'Prepaid expense: deducted from the expense, and shown as a current asset.',
    };
  },
  (t, rng) => {
    const x = rupees(amount(rng, 1000, 10000));
    const ok = rng.bool();
    return {
      statement: `Commission of ${x} earned by ${t.firm} this year is still to be received. In the Balance Sheet, this accrued commission is shown as a current ${ok ? 'asset' : 'liability'}.`,
      answer: ok,
      reason: 'Accrued income is money due to the business on the balance sheet date, so it is a current asset; it is also added to the income in the Profit and Loss Account.',
      mistake: ok ? 'Took income still to be received as something the business owes.' : 'Accepted accrued income as a liability.',
      why: 'Income earned but not received is owed to the business.',
      working: 'Accrued income: added to the income, and shown as a current asset.',
    };
  },
  (t, rng) => {
    const x = rupees(amount(rng, 2000, 15000));
    const ok = rng.bool();
    return {
      statement: `Rent received by ${t.firm} includes ${x} for the next year. This rent received in advance is ${ok ? 'deducted from rent received in the Profit and Loss Account and shown as a current liability' : 'kept in rent received for this year and shown as a current asset'}.`,
      answer: ok,
      reason: 'Income received in advance has not yet been earned, so it is deducted from this year’s income and shown as a current liability until the service is given.',
      mistake: ok ? 'Thought cash received makes the rent this year’s income.' : 'Accepted that income received for next year is this year’s income.',
      why: 'Income belongs to the year in which it is earned.',
      working: 'Income received in advance: deducted from the income, and shown as a current liability.',
    };
  },
];

function judgePlacement(prompt: string): boolean | undefined {
  if (/outstanding salaries is shown as a current liability/.test(prompt)) return true;
  if (/outstanding salaries is shown as a current asset/.test(prompt)) return false;
  if (/prepaid ₹ [\d,]+ is deducted from insurance/.test(prompt)) return true;
  if (/prepaid ₹ [\d,]+ is added to insurance/.test(prompt)) return false;
  if (/accrued commission is shown as a current asset/.test(prompt)) return true;
  if (/accrued commission is shown as a current liability/.test(prompt)) return false;
  if (/in advance is deducted from rent received .* current liability/.test(prompt)) return true;
  if (/in advance is kept in rent received/.test(prompt)) return false;
  return undefined;
}

export const tfPlacementTemplate = tfTemplate({
  id: 'A11.tf-adjustment-placement',
  conceptId: 'c4',
  difficulty: 'easy',
  items: placementItems,
  hints: ['Is the amount owed by the business, or owed to it?', 'Does it belong to this year or the next?'],
  judge: judgePlacement,
});

// ---------------------------------------------------------------- c1: direct and indirect expenses

const ITEMS: { name: string; trading: boolean }[] = [
  { name: 'Carriage inwards paid on goods bought', trading: true },
  { name: 'Wages of the workers who unload and pack the goods bought', trading: true },
  { name: 'Freight paid to bring goods from the supplier', trading: true },
  { name: 'Customs duty paid on goods imported for sale', trading: true },
  { name: 'Carriage outwards paid on deliveries to customers', trading: false },
  { name: 'Salaries of the office staff', trading: false },
  { name: 'Advertisement in a local newspaper', trading: false },
  { name: 'Rent of the sales office', trading: false },
  { name: 'Discount allowed to customers', trading: false },
];

const directItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const item = rng.pick(ITEMS);
    const toTrading = rng.bool();
    const answer = item.trading === toTrading;
    const where = toTrading ? 'Trading Account' : 'Profit and Loss Account';
    return {
      statement: `${item.name}, ${rupees(amount(rng, 3000, 40000))} in the books of ${t.firm}, is debited to the ${where}.`,
      answer,
      reason: item.trading
        ? 'It is a direct expense of buying goods and bringing them ready for sale, so it is debited to the Trading Account.'
        : 'It is an indirect expense of selling, distribution or running the office, so it is debited to the Profit and Loss Account.',
      mistake: item.trading ? 'Treated a direct cost of goods as a running expense.' : 'Treated a selling or office expense as a cost of the goods.',
      why: 'The Trading Account carries only the cost of goods and the direct expenses of getting them; everything else goes to the Profit and Loss Account.',
      working: `Direct expense (Trading Account) or indirect expense (Profit and Loss Account)? This one is ${item.trading ? 'direct' : 'indirect'}.`,
    };
  },
];

function judgeDirect(prompt: string): boolean | undefined {
  const item = ITEMS.find((i) => prompt.includes(i.name));
  if (item === undefined) return undefined;
  const toTrading = /is debited to the Trading Account\.$/.test(prompt);
  const toPl = /is debited to the Profit and Loss Account\.$/.test(prompt);
  if (!toTrading && !toPl) return undefined;
  return item.trading === toTrading;
}

export const tfDirectTemplate = tfTemplate({
  id: 'A11.tf-direct-or-indirect',
  conceptId: 'c1',
  difficulty: 'easy',
  items: directItems,
  hints: ['Is the expense part of getting the goods ready for sale, or of selling them and running the business?'],
  judge: judgeDirect,
});

// ---------------------------------------------------------------- c1: closing stock

const closingItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const x = rupees(amount(rng, 50000, 400000, 1000));
    const ok = rng.bool();
    return {
      statement: `The closing stock of ${t.firm}, ${x}, is given as an adjustment below the trial balance. It is shown ${ok ? 'on the credit side of the Trading Account and also as a current asset in the Balance Sheet' : 'only as a current asset in the Balance Sheet'}.`,
      answer: ok,
      reason: 'Closing stock outside the trial balance has not yet entered the accounts, so it has two effects: it is credited to the Trading Account and shown as a current asset.',
      mistake: ok ? 'Thought closing stock outside the trial balance needs only one effect.' : 'Forgot the credit to the Trading Account.',
      why: 'Every adjustment outside the trial balance is recorded twice, once in each statement it affects.',
      working: 'Outside the trial balance: Trading Account (credit) and Balance Sheet (asset).',
    };
  },
  (t, rng) => {
    const x = rupees(amount(rng, 50000, 400000, 1000));
    const ok = rng.bool();
    return {
      statement: `In the trial balance of ${t.firm}, purchases have already been reduced by the closing stock and the closing stock of ${x} appears as a debit balance. It is shown ${ok ? 'only as a current asset in the Balance Sheet' : 'on the credit side of the Trading Account and also as a current asset in the Balance Sheet'}.`,
      answer: ok,
      reason: 'When closing stock is already inside the trial balance, purchases have been adjusted for it, so it goes only to the Balance Sheet; crediting the Trading Account as well would count it twice.',
      mistake: ok ? 'Credited the Trading Account although purchases already exclude the closing stock.' : 'Accepted a treatment that counts the closing stock twice.',
      why: 'An item inside the trial balance appears once in the final accounts.',
      working: 'Inside the trial balance (purchases adjusted): Balance Sheet only.',
    };
  },
  (t, rng) => {
    const cost = amount(rng, 60000, 300000, 1000);
    const nrv = cost + (rng.bool() ? 1 : -1) * amount(rng, 2000, 20000, 1000);
    const lower = Math.min(cost, nrv);
    const higher = Math.max(cost, nrv);
    const ok = rng.bool();
    const shown = ok ? lower : higher;
    return {
      statement: `The closing stock of ${t.firm} cost ${rupees(cost)} and could be sold for a net ${rupees(nrv)} after selling costs. It is shown in the final accounts at ${rupees(shown)}.`,
      answer: ok,
      reason: `Stock is valued at the lower of cost and net realisable value, here ${rupees(lower)}, so that profit is not taken before it is earned and any expected loss is recognised.`,
      mistake: ok ? 'Thought stock is valued at the higher figure.' : 'Accepted a value above the lower of cost and net realisable value.',
      why: 'Valuing stock above the lower figure would anticipate a profit not yet made.',
      working: `Lower of ${rupees(cost)} and ${rupees(nrv)} = ${rupees(lower)}.`,
    };
  },
];

function judgeClosing(prompt: string): boolean | undefined {
  if (/given as an adjustment below the trial balance/.test(prompt)) return /credit side of the Trading Account and also/.test(prompt);
  if (/appears as a debit balance/.test(prompt)) return /shown only as a current asset/.test(prompt);
  if (/could be sold for a net/.test(prompt)) {
    const [cost, nrv, shown] = rupeesIn(prompt);
    if (cost === undefined || nrv === undefined || shown === undefined) return undefined;
    return shown === Math.min(cost, nrv);
  }
  return undefined;
}

export const tfClosingStockTemplate = tfTemplate({
  id: 'A11.tf-closing-stock',
  conceptId: 'c1',
  difficulty: 'medium',
  items: closingItems,
  hints: ['Is the closing stock already in the trial balance, or given outside it?', 'Could valuing the stock at this figure take credit for a profit not yet earned?'],
  judge: judgeClosing,
});

// ---------------------------------------------------------------- c5: provisions and reserves

const PROVISION_FACTS: { text: string; answer: boolean; reason: string }[] = [
  { text: 'is a charge against profit, and must be made whether the year ends in a profit or a loss', answer: true, reason: 'A provision meets a known liability or a fall in an asset’s value, so it is charged before the profit is found, profit or no profit.' },
  { text: 'is an appropriation of profit, and can be made only when there is a profit', answer: false, reason: 'A provision is a charge against profit made for a known liability or loss, so it is made even in a year of loss; it is a reserve that is an appropriation.' },
  { text: 'is shown in the Balance Sheet as a deduction from sundry debtors', answer: true, reason: 'A provision for doubtful debts reduces the debtors to the amount expected to be collected, so it is deducted from them on the assets side.' },
  { text: 'is shown on the liabilities side of the Balance Sheet as a reserve of the proprietor', answer: false, reason: 'A provision for doubtful debts is not part of the proprietor’s funds; it is deducted from sundry debtors on the assets side.' },
];

const RESERVE_FACTS: { text: string; answer: boolean; reason: string }[] = [
  { text: 'is an appropriation of profit, set aside only out of profits to strengthen the business', answer: true, reason: 'A reserve is made after the net profit is found, out of that profit, and is not meant for any known liability.' },
  { text: 'is a charge against profit, made to meet a known liability whose amount cannot be found exactly', answer: false, reason: 'Meeting a known liability of uncertain amount is the purpose of a provision; a reserve is an appropriation of profit with no known liability behind it.' },
];

const reserveItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const f = rng.pick(PROVISION_FACTS);
    return {
      statement: `${t.firm} keeps a provision for doubtful debts of ${rupees(amount(rng, 2000, 20000, 100))}. Such a provision ${f.text}.`,
      answer: f.answer,
      reason: f.reason,
      mistake: f.answer ? 'Mixed up a provision with a reserve.' : 'Accepted a description that fits a reserve, not a provision.',
      why: 'A provision is a charge against profit for a known liability or loss; a reserve is an appropriation of profit.',
      working: 'Provision: charge against profit, made even in a loss year, deducted from the asset it relates to.',
    };
  },
  (t, rng) => {
    const f = rng.pick(RESERVE_FACTS);
    return {
      statement: `${t.owner} transfers ${rupees(amount(rng, 10000, 100000, 1000))} of the year’s profit of ${t.firm} to a general reserve. A general reserve ${f.text}.`,
      answer: f.answer,
      reason: f.reason,
      mistake: f.answer ? 'Mixed up a reserve with a provision.' : 'Accepted a description that fits a provision, not a reserve.',
      why: 'A reserve comes out of profit after it is found and is not tied to any known liability.',
      working: 'Reserve: appropriation of profit, made only out of profits, not for a known liability.',
    };
  },
];

function judgeReserve(prompt: string): boolean | undefined {
  if (/Such a provision/.test(prompt)) {
    if (/charge against profit, and must be made whether/.test(prompt) || /deduction from sundry debtors/.test(prompt)) return true;
    if (/appropriation of profit/.test(prompt) || /liabilities side .* as a reserve/.test(prompt)) return false;
  }
  if (/A general reserve/.test(prompt)) {
    if (/is an appropriation of profit/.test(prompt)) return true;
    if (/is a charge against profit/.test(prompt)) return false;
  }
  return undefined;
}

export const tfProvisionReserveTemplate = tfTemplate({
  id: 'A11.tf-provision-or-reserve',
  conceptId: 'c5',
  difficulty: 'medium',
  items: reserveItems,
  hints: ['Is it made before the profit is found, or out of the profit?', 'Is there a known liability or loss behind it?'],
  judge: judgeReserve,
});

// ---------------------------------------------------------------- c6: goods withdrawn, samples, interest on capital

const proprietorItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const cost = amount(rng, 2000, 15000);
    const price = roundToUnit((cost * 1.25) / 100, 1) * 100;
    const ok = rng.bool();
    return {
      statement: `${t.owner} took goods costing ${rupees(cost)} (selling price ${rupees(price)}) from ${t.firm} for personal use. The goods are ${ok ? `credited to Purchases at ${rupees(cost)} and added to drawings` : `credited to Sales at ${rupees(price)} and added to drawings`}.`,
      answer: ok,
      reason: 'The goods were not sold, so they are taken out of purchases at cost and added to the proprietor’s drawings.',
      mistake: ok ? 'Treated the goods as sold to the proprietor.' : 'Accepted that goods taken for personal use are a sale.',
      why: 'No sale took place; the business only lost goods at their cost.',
      working: 'Goods withdrawn: Drawings Dr, Purchases Cr, at cost.',
    };
  },
  (t, rng) => {
    const cost = rupees(amount(rng, 2000, 10000));
    const ok = rng.bool();
    return {
      statement: `${t.firm} gave away goods costing ${cost} as free samples. The ${cost} is ${ok ? 'deducted from purchases and added to advertisement' : 'deducted from purchases and added to the proprietor’s drawings'}.`,
      answer: ok,
      reason: 'Free samples are given to promote sales, so they are an advertising expense of the business; their cost is taken out of purchases.',
      mistake: ok ? 'Treated samples as goods taken by the proprietor.' : 'Accepted that samples are the proprietor’s drawings.',
      why: 'Samples serve the business, not the proprietor.',
      working: 'Free samples: Advertisement Dr, Purchases Cr, at cost.',
    };
  },
  (t, rng) => {
    const rate = rng.pick([5, 6, 8, 10]);
    const ok = rng.bool();
    return {
      statement: `${t.firm} allows interest on capital at ${rate}% a year. This interest is ${ok ? 'debited to the Profit and Loss Account and credited to the proprietor’s capital' : 'credited to the Profit and Loss Account as an income of the business'}.`,
      answer: ok,
      reason: 'Interest on capital is a cost to the business of using the proprietor’s money, so it is debited to the Profit and Loss Account and credited to the capital.',
      mistake: ok ? 'Took interest on capital as an income.' : 'Accepted interest on capital as an income of the business.',
      why: 'The business pays this interest to the proprietor; it does not earn it.',
      working: 'Interest on capital: Profit and Loss A/c Dr (expense), Capital A/c Cr.',
    };
  },
];

function judgeProprietor(prompt: string): boolean | undefined {
  if (/for personal use/.test(prompt)) {
    if (/credited to Purchases at/.test(prompt)) return true;
    if (/credited to Sales at/.test(prompt)) return false;
  }
  if (/as free samples/.test(prompt)) {
    if (/added to advertisement/.test(prompt)) return true;
    if (/added to the proprietor’s drawings/.test(prompt)) return false;
  }
  if (/interest on capital/.test(prompt)) {
    if (/debited to the Profit and Loss Account and credited to the proprietor’s capital/.test(prompt)) return true;
    if (/credited to the Profit and Loss Account as an income/.test(prompt)) return false;
  }
  return undefined;
}

export const tfProprietorTemplate = tfTemplate({
  id: 'A11.tf-goods-withdrawn-and-samples',
  conceptId: 'c6',
  difficulty: 'medium',
  items: proprietorItems,
  hints: ['Was anything sold?', 'Who benefits: the business or the proprietor?'],
  conventions: ['Goods taken out of the business without a sale are recorded at cost.'],
  judge: judgeProprietor,
});

// ---------------------------------------------------------------- c7: abnormal loss

const lossItems: ((t: Trader, rng: Rng) => TfItem)[] = [
  (t, rng) => {
    const cost = amount(rng, 20000, 100000, 1000);
    const claim = roundToUnit((cost * rng.int(40, 80)) / 100, 1000);
    const ok = rng.bool();
    return {
      statement: `Goods costing ${rupees(cost)} were destroyed by fire at ${t.firm}, and the insurer admitted a claim of ${rupees(claim)}. The amount charged to the Profit and Loss Account as the loss is ${rupees(ok ? cost - claim : cost)}.`,
      answer: ok,
      reason: `Only the part of the cost the insurer will not pay is a loss to the business, here ${rupees(cost - claim)}; the claim of ${rupees(claim)} is a current asset.`,
      mistake: ok ? 'Charged the whole cost and ignored the claim.' : 'Accepted the whole cost as the loss although part is covered.',
      why: 'The claim admitted will be received, so that part is not lost.',
      working: `Loss = ${rupees(cost)} - ${rupees(claim)} = ${rupees(cost - claim)}.`,
    };
  },
  (t, rng) => {
    const ok = rng.bool();
    const kind = rng.pick(['evaporation of oil in storage', 'the usual breakage of a few items in handling', 'drying and shrinkage of goods kept for sale']);
    return {
      statement: `${t.firm} loses a small, expected quantity of goods every year through ${kind}. This normal loss is ${ok ? 'absorbed in the cost of the remaining goods and not shown separately' : 'credited to the Trading Account and debited to the Profit and Loss Account as an abnormal loss'}.`,
      answer: ok,
      reason: 'A normal loss is part of the ordinary cost of holding goods, so it stays in the cost of the goods; only an unexpected, abnormal loss is shown separately.',
      mistake: ok ? 'Treated an expected loss as abnormal.' : 'Accepted an expected loss as an abnormal one.',
      why: 'Only losses outside the normal course of trade, such as fire or theft, are taken out of the Trading Account.',
      working: 'Normal loss: stays in cost. Abnormal loss: credited to the Trading Account at cost, the part not covered charged to the Profit and Loss Account.',
    };
  },
];

function judgeLoss(prompt: string): boolean | undefined {
  if (/destroyed by fire/.test(prompt)) {
    const [cost, claim, charged] = rupeesIn(prompt);
    if (cost === undefined || claim === undefined || charged === undefined) return undefined;
    return charged === cost - claim;
  }
  if (/This normal loss is/.test(prompt)) {
    if (/absorbed in the cost/.test(prompt)) return true;
    if (/as an abnormal loss/.test(prompt)) return false;
  }
  return undefined;
}

export const tfAbnormalLossTemplate = tfTemplate({
  id: 'A11.tf-abnormal-loss',
  conceptId: 'c7',
  difficulty: 'medium',
  items: lossItems,
  hints: ['Was the loss expected in the normal course of trade?', 'How much of it will the insurer pay?'],
  judge: judgeLoss,
});

// ---------------------------------------------------------------- multiple choice

type McqBody = Body<McqQuestion>;

function mcqBody(
  rng: Rng,
  p: Omit<McqBody, 'options' | 'answer' | 'errors'> & { correct: string; errors: CommonError<string>[] },
): McqBody | null {
  try {
    const { options, answer, errors } = mcqFromErrors(rng, p.correct, p.errors);
    return { prompt: p.prompt, conventions: p.conventions, hints: p.hints, working: p.working, explanation: p.explanation, options, answer, errors };
  } catch {
    return null;
  }
}

const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

// ---------------------------------------------------------------- c4: the two effects of an adjustment

interface Effect {
  key: string;
  ask: (t: Trader, x: string) => string;
  right: string;
  wrong: [string, string, string][];
}

const EFFECTS: Effect[] = [
  {
    key: 'outstanding wages',
    ask: (t, x) => `Wages of ${x} for March are unpaid when ${t.firm} closes its books. How is this adjustment shown in the final accounts?`,
    right: 'Added to wages in the Trading Account, and shown as a current liability',
    wrong: [
      ['Deducted from wages in the Trading Account, and shown as a current asset', 'Treated the unpaid wages as paid in advance.', 'Unpaid wages are an extra expense of the year and a debt.'],
      ['Added to wages in the Trading Account, and shown as a current asset', 'Took an amount owed as something owned.', 'The business owes the wages on 31 March.'],
      ['Added to salaries in the Profit and Loss Account, and shown as a current liability', 'Charged wages of the goods handling staff as an indirect expense.', 'Wages are a direct expense of the Trading Account.'],
    ],
  },
  {
    key: 'prepaid insurance',
    ask: (t, x) => `${x} of the insurance paid by ${t.firm} covers the next year. How is this adjustment shown?`,
    right: 'Deducted from insurance in the Profit and Loss Account, and shown as a current asset',
    wrong: [
      ['Added to insurance in the Profit and Loss Account, and shown as a current liability', 'Treated the payment in advance as an unpaid expense.', 'The insurance has been paid for a period still to come.'],
      ['Deducted from insurance in the Profit and Loss Account, and shown as a current liability', 'Took money paid in advance as a debt.', 'A benefit still to come is an asset.'],
      ['Charged in full this year, and not shown in the Balance Sheet', 'Ignored the part that belongs to next year.', 'Only this year’s share of the insurance is an expense of this year.'],
    ],
  },
  {
    key: 'accrued commission',
    ask: (t, x) => `Commission of ${x} earned by ${t.firm} this year has not been received. How is this adjustment shown?`,
    right: 'Added to commission received in the Profit and Loss Account, and shown as a current asset',
    wrong: [
      ['Deducted from commission received in the Profit and Loss Account, and shown as a current liability', 'Treated income still to be received as income received in advance.', 'The income was earned this year and is due to the business.'],
      ['Added to commission received in the Profit and Loss Account, and shown as a current liability', 'Took money due to the business as money it owes.', 'An amount receivable is an asset.'],
      ['Not shown until it is received', 'Waited for the cash.', 'Income is taken in the year it is earned.'],
    ],
  },
  {
    key: 'depreciation',
    ask: (t, x) => `${t.firm} is to charge depreciation of ${x} on its furniture. How is this adjustment shown?`,
    right: 'Debited to the Profit and Loss Account, and deducted from furniture in the Balance Sheet',
    wrong: [
      ['Debited to the Trading Account, and deducted from furniture in the Balance Sheet', 'Charged depreciation on furniture as a cost of the goods.', 'Depreciation on office and shop assets is an indirect expense.'],
      ['Debited to the Profit and Loss Account, and shown as a current liability', 'Treated depreciation as an amount owed.', 'Depreciation reduces the asset; nothing is owed to anyone.'],
      ['Debited to the Profit and Loss Account, and furniture left at the trial balance figure', 'Forgot the second effect.', 'The asset is shown at its value after this year’s depreciation.'],
    ],
  },
  {
    key: 'interest on drawings',
    ask: (t, x) => `Interest on the proprietor’s drawings from ${t.firm} is ${x}. How is this adjustment shown?`,
    right: 'Credited to the Profit and Loss Account, and added to drawings (deducted from capital)',
    wrong: [
      ['Debited to the Profit and Loss Account, and added to capital', 'Gave the treatment of interest on capital.', 'Interest on drawings is charged to the proprietor; it is an income of the business.'],
      ['Credited to the Profit and Loss Account, and added to capital', 'Took interest charged to the proprietor as an addition to capital.', 'It is charged to the proprietor, so it reduces the capital.'],
      ['Debited to the Profit and Loss Account, and added to drawings (deducted from capital)', 'Treated the interest as an expense of the business.', 'The business earns this interest from the proprietor.'],
    ],
  },
  {
    key: 'goods withdrawn',
    ask: (t, x) => `The proprietor of ${t.firm} took goods costing ${x} for personal use, with no entry made. How is this adjustment shown?`,
    right: 'Deducted from purchases in the Trading Account, and added to drawings (deducted from capital)',
    wrong: [
      ['Added to sales in the Trading Account, and added to drawings (deducted from capital)', 'Treated the goods as sold.', 'Nothing was sold, so the goods leave purchases at cost.'],
      ['Debited to the Profit and Loss Account as an expense, and added to drawings (deducted from capital)', 'Treated the goods as a business expense.', 'Goods for personal use are drawings, not an expense.'],
      ['Deducted from purchases in the Trading Account, and shown as a current asset', 'Showed goods that have left the business as an asset.', 'The goods went to the proprietor.'],
    ],
  },
];

/** For verify: what the right answer must say about each effect, in words independent of the generator's text. */
const RIGHT_WORDS: Record<string, RegExp[]> = {
  'outstanding wages': [/^Added to wages/, /Trading Account/, /current liability$/],
  'prepaid insurance': [/^Deducted from insurance/, /Profit and Loss/, /current asset$/],
  'accrued commission': [/^Added to commission/, /Profit and Loss/, /current asset$/],
  depreciation: [/^Debited to the Profit and Loss/, /deducted from furniture/],
  'interest on drawings': [/^Credited to the Profit and Loss/, /added to drawings/],
  'goods withdrawn': [/^Deducted from purchases/, /added to drawings/],
};

const ASK_KEY: [RegExp, string][] = [
  [/^Wages of .* are unpaid/, 'outstanding wages'],
  [/of the insurance paid .* covers the next year/, 'prepaid insurance'],
  [/^Commission of .* has not been received/, 'accrued commission'],
  [/to charge depreciation of/, 'depreciation'],
  [/^Interest on the proprietor’s drawings/, 'interest on drawings'],
  [/took goods costing .* for personal use/, 'goods withdrawn'],
];

export const mcqTwoEffectsTemplate: Template<McqQuestion> = {
  ...meta('A11.mcq-two-effects', 'c4', 'mcq', 'easy', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const e = rng.pick(EFFECTS);
    const x = rupees(amount(rng, 1000, 20000));
    const [key, ...rest] = e.wrong;
    if (key === undefined) return null;
    return mcqBody(rng, {
      prompt: rich(e.ask(t, x)),
      conventions: [],
      hints: ['Every adjustment outside the trial balance is shown twice.', 'Find the statement for the profit effect, then the Balance Sheet effect.'],
      working: [{ title: 'Two effects', text: e.right }],
      explanation: `${e.right}: an adjustment made after the trial balance affects the profit and the Balance Sheet.`,
      correct: e.right,
      errors: [err(key[0], key[1], key[2], true), ...rest.map(([v, m, w]) => err(v, m, w))],
    });
  },
  verify(q) {
    const key = ASK_KEY.find(([re]) => re.test(q.prompt.text))?.[1];
    const words = key === undefined ? undefined : RIGHT_WORDS[key];
    if (words === undefined) return false;
    const fits = (s: string) => words.every((re) => re.test(s));
    return fits(textOf(q, q.answer)) && q.options.filter((o) => fits(o.text)).length === 1 && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c1: which account an item goes to

export const mcqTradingOrPlTemplate: Template<McqQuestion> = {
  ...meta('A11.mcq-trading-or-profit-and-loss', 'c1', 'mcq', 'easy', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const askTrading = rng.bool();
    const right = rng.pick(ITEMS.filter((i) => i.trading === askTrading));
    const wrong = rng.shuffle(ITEMS.filter((i) => i.trading !== askTrading)).slice(0, 3);
    const where = askTrading ? 'Trading Account' : 'Profit and Loss Account';
    return mcqBody(rng, {
      prompt: rich(`Which of these expenses of ${t.firm} is debited to the ${where}?`),
      conventions: [],
      hints: ['Direct expenses get the goods ready for sale; indirect expenses sell them and run the business.'],
      working: [{ title: 'Classify', text: `${right.name}: ${askTrading ? 'direct' : 'indirect'} expense.` }],
      explanation: `${right.name} is ${askTrading ? 'a direct expense, so it goes to the Trading Account' : 'an indirect expense, so it goes to the Profit and Loss Account'}; the others are ${askTrading ? 'indirect' : 'direct'} expenses.`,
      correct: right.name,
      errors: wrong.map((w, i) =>
        err(
          w.name,
          askTrading ? 'Chose a selling or office expense.' : 'Chose a direct cost of the goods.',
          askTrading ? `${w.name} is an indirect expense of the Profit and Loss Account.` : `${w.name} is a direct expense of the Trading Account.`,
          i === 0 ? true : undefined,
        ),
      ),
    });
  },
  verify(q) {
    const askTrading = /debited to the Trading Account\?$/.test(q.prompt.text);
    const isTrading = (s: string) => /^(Carriage inwards|Wages of the workers|Freight paid to bring|Customs duty)/.test(s);
    return (
      isTrading(textOf(q, q.answer)) === askTrading &&
      q.options.filter((o) => isTrading(o.text) === askTrading).length === 1 &&
      q.errors.some((e) => e.key === true)
    );
  },
};

// ---------------------------------------------------------------- c3: marshalling

const PERMANENCE = ['Goodwill', 'Land and Buildings', 'Plant and Machinery', 'Furniture and Fittings', 'Closing Stock', 'Sundry Debtors', 'Cash at Bank', 'Cash in Hand'];

export const mcqMarshallingTemplate: Template<McqQuestion> = {
  ...meta('A11.mcq-marshalling', 'c3', 'mcq', 'medium', 1, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const liquidity = rng.bool();
    // Four assets; the one that comes first is at least two places clear of the next, so it is beyond doubt.
    const lead = liquidity ? rng.int(4, 7) : rng.int(0, 3);
    const pool = liquidity ? [0, 1, 2, 3, 4, 5].filter((i) => i <= lead - 2) : [2, 3, 4, 5, 6, 7].filter((i) => i >= lead + 2);
    if (pool.length < 3) return null;
    const picks = [lead, ...rng.shuffle(pool).slice(0, 3)].sort((a, b) => a - b);
    const names = picks.map((i) => PERMANENCE[i] ?? '');
    const first = liquidity ? names[names.length - 1] : names[0];
    if (first === undefined) return null;
    const order = liquidity ? 'liquidity (the most easily turned into cash first)' : 'permanence (the most lasting first)';
    return mcqBody(rng, {
      prompt: rich(`${t.firm} arranges the assets side of its Balance Sheet in the order of ${order}. Which of these assets comes first?`),
      conventions: [],
      hints: ['Ask how quickly each asset becomes cash.', liquidity ? 'Cash itself is the most liquid.' : 'Assets meant to be kept for years come before those turned over in trade.'],
      working: [{ title: 'Order', text: (liquidity ? [...names].reverse() : names).join(', ') }],
      explanation: `In the order of ${liquidity ? 'liquidity' : 'permanence'}, ${first} comes first among these assets.`,
      correct: first,
      // Only the asset that heads the other order is the result of using that order; the rest are misjudged ranks.
      errors: names
        .filter((n) => n !== first)
        .map((n, i) => {
          const otherOrder = i === (liquidity ? 0 : 2);
          const mistake = otherOrder
            ? liquidity
              ? 'Used the order of permanence.'
              : 'Used the order of liquidity.'
            : liquidity
              ? `Ranked ${n} as nearer to cash than ${first}.`
              : `Ranked ${n} as more lasting than ${first}.`;
          return err(n, mistake, liquidity ? `${n} takes longer to turn into cash than ${first}.` : `${n} is less lasting than ${first}.`, otherOrder ? true : undefined);
        }),
    });
  },
  verify(q) {
    const liquidity = /order of liquidity/.test(q.prompt.text);
    const rank = (s: string) => PERMANENCE.indexOf(s);
    const ranks = q.options.map((o) => rank(o.text));
    if (ranks.some((r) => r < 0)) return false;
    const best = liquidity ? Math.max(...ranks) : Math.min(...ranks);
    return rank(textOf(q, q.answer)) === best && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c2: effect of leaving an adjustment out

interface Omission {
  ask: (t: Trader, x: string) => string;
  /** Sign of the net profit error when the adjustment is left out: +1 overstated, -1 understated. */
  sign: 1 | -1;
  what: string;
}

const OMISSIONS: Omission[] = [
  { ask: (t, x) => `${t.firm} forgot to record salaries of ${x} outstanding on 31 March.`, sign: 1, what: 'An unpaid expense left out makes the expenses too low.' },
  { ask: (t, x) => `${t.firm} did not adjust for insurance of ${x} paid for the next year.`, sign: -1, what: 'A prepaid expense left in makes the expenses too high.' },
  { ask: (t, x) => `${t.firm} did not record commission of ${x} earned but not yet received.`, sign: -1, what: 'Income earned but left out makes the income too low.' },
  { ask: (t, x) => `${t.firm} did not adjust for rent of ${x} received in advance for the next year.`, sign: 1, what: 'Income of next year left in makes the income too high.' },
  { ask: (t, x) => `${t.firm} forgot to charge depreciation of ${x} on its delivery van.`, sign: 1, what: 'An expense left out makes the profit too high.' },
];

const verdict = (sign: number, x: string) => (sign > 0 ? `Overstated by ${x}` : `Understated by ${x}`);

export const mcqOmissionTemplate: Template<McqQuestion> = {
  ...meta('A11.mcq-effect-of-omission', 'c2', 'mcq', 'medium', 1),
  generate(rng) {
    const t = pickTrader(rng);
    const o = rng.pick(OMISSIONS);
    const n = amount(rng, 1000, 20000);
    const x = rupees(n);
    return mcqBody(rng, {
      prompt: rich(`${o.ask(t, x)} What is the effect on the net profit for the year ended ${yearEnd(pickYear(rng))}?`),
      conventions: [],
      hints: ['Would making the adjustment raise or lower the profit?', 'Leaving it out has the opposite effect.'],
      working: [{ title: 'Effect', text: o.what }],
      explanation: `${o.what} So the net profit is ${o.sign > 0 ? 'overstated' : 'understated'} by ${x}.`,
      correct: verdict(o.sign, x),
      errors: [
        err(verdict(-o.sign, x), 'Read the effect the wrong way round.', o.what, true),
        err(verdict(o.sign, rupees(2 * n)), 'Doubled the amount.', 'Leaving out one adjustment moves the profit by its amount once.'),
        err('No effect on the net profit', 'Thought only the Balance Sheet is affected.', 'Every one of these adjustments changes an expense or an income.'),
      ],
    });
  },
  verify(q) {
    const [x] = rupeesIn(q.prompt.text);
    if (x === undefined) return false;
    const s = q.prompt.text;
    // Expense left out or income left in: profit too high. Prepaid left in or income left out: too low.
    const over = /forgot to (record salaries|charge depreciation)|received in advance/.test(s);
    const under = /paid for the next year|earned but not yet received/.test(s);
    if (over === under) return false;
    return textOf(q, q.answer) === `${over ? 'Overstated' : 'Understated'} by ${rupees(x)}` && q.errors.some((e) => e.key === true);
  },
};

// ---------------------------------------------------------------- c5: provision or reserve

const PROVISIONS = ['Provision for doubtful debts', 'Provision for depreciation', 'Provision for discount on debtors'];
const RESERVES = ['General reserve', 'Reserve set aside out of profit to expand the shop', 'Reserve set aside out of profit to replace old machinery'];

export const mcqProvisionReserveTemplate: Template<McqQuestion> = {
  ...meta('A11.mcq-provision-or-reserve', 'c5', 'mcq', 'easy', 1, 2),
  generate(rng) {
    const t = pickTrader(rng);
    const askProvision = rng.bool();
    const right = rng.pick(askProvision ? PROVISIONS : RESERVES);
    const wrong = rng.shuffle(askProvision ? RESERVES : PROVISIONS);
    return mcqBody(rng, {
      prompt: rich(`Which of these items in the books of ${t.firm} is ${askProvision ? 'a charge against profit (a provision)' : 'an appropriation of profit (a reserve)'}?`),
      conventions: [],
      hints: ['A provision is made for a known liability or a fall in value of an asset.', 'A reserve is set aside out of profit with no known liability behind it.'],
      working: [{ title: 'Classify', text: `${right}: ${askProvision ? 'provision' : 'reserve'}.` }],
      explanation: askProvision
        ? `${right} meets a known loss or fall in value, so it is charged before the profit is found.`
        : `${right} is set aside out of profit after it is found, so it is an appropriation.`,
      correct: right,
      errors: wrong.map((w, i) => err(w, askProvision ? 'Chose a reserve.' : 'Chose a provision.', askProvision ? `${w} is an appropriation of profit.` : `${w} is a charge against profit for a known loss.`, i === 0 ? true : undefined)),
    });
  },
  verify(q) {
    const askProvision = /\(a provision\)\?$/.test(q.prompt.text);
    const isProvision = (s: string) => /^Provision for /.test(s);
    return (
      isProvision(textOf(q, q.answer)) === askProvision &&
      q.options.filter((o) => isProvision(o.text) === askProvision).length === 1 &&
      q.errors.some((e) => e.key === true)
    );
  },
};

// ---------------------------------------------------------------- long answers

interface LongSpec {
  id: string;
  conceptId: string;
  difficulty: Difficulty;
  prompts: ((t: Trader) => string)[];
  steps: string[];
  /** One pattern per step: verify checks each step says what its mark is for. */
  checks: RegExp[];
  hints: string[];
  working: string;
  explanation: string;
}

function longTemplate(p: LongSpec): Template<LongQuestion> {
  return {
    ...meta(p.id, p.conceptId, 'long', p.difficulty, p.steps.length),
    generate(rng): Body<LongQuestion> {
      const t = pickTrader(rng);
      return {
        prompt: rich(rng.pick(p.prompts)(t)),
        conventions: [],
        hints: p.hints,
        working: [{ title: 'Plan the answer', text: p.working }],
        explanation: p.explanation,
        steps: p.steps.map((text) => ({ text, marks: 1 })),
      };
    },
    verify(q) {
      return (
        q.steps.length === p.checks.length &&
        q.steps.every((s, i) => s.marks === 1 && (p.checks[i]?.test(s.text) ?? false)) &&
        sumOf(q.steps.map((s) => s.marks)) === q.marks
      );
    },
  };
}

export const longProvisionReserveTemplate = longTemplate({
  id: 'A11.long-provision-vs-reserve',
  conceptId: 'c5',
  difficulty: 'medium',
  prompts: [
    (t) => `${t.owner} keeps a provision for doubtful debts in ${t.firm} and is thinking of building up a general reserve. Distinguish between a provision and a reserve.`,
    (t) => `The accountant of ${t.firm} must explain to ${t.owner} how a provision differs from a reserve. Give five points of difference.`,
    (t) => `Explain the difference between provisions and reserves, with an example of each from the books of ${t.firm}.`,
  ],
  steps: [
    'Meaning: a provision is an amount set aside to meet a known liability or a fall in the value of an asset whose amount cannot be found exactly; a reserve is an amount set aside out of profit with no known liability in view.',
    'Nature: a provision is a charge against profit, made before the net profit is found; a reserve is an appropriation of profit, made after it is found.',
    'Profit or loss: a provision must be made even when the year ends in a loss; a reserve can be made only when there is a profit.',
    'Balance Sheet: a provision is deducted from the asset it relates to (or shown as a liability); a reserve is added to the proprietor’s capital or shown with it.',
    'Examples: provision for doubtful debts and provision for depreciation are provisions; a general reserve set aside to strengthen the business is a reserve.',
  ],
  checks: [/^Meaning: .*known liability.*no known liability/, /^Nature: .*charge against profit.*appropriation of profit/, /^Profit or loss: .*loss.*only when there is a profit/, /^Balance Sheet: .*deducted from the asset.*capital/, /^Examples: .*doubtful debts.*general reserve/],
  hints: ['Take each head in turn: meaning, nature, effect of a loss, Balance Sheet, examples.'],
  working: 'Five points, each giving the provision side and the reserve side.',
  explanation: 'A provision is a charge against profit for a known liability or loss, made profit or no profit; a reserve is an appropriation of profit with no known liability behind it.',
});

export const longTradingVsPlTemplate = longTemplate({
  id: 'A11.long-trading-vs-profit-and-loss',
  conceptId: 'c2',
  difficulty: 'easy',
  prompts: [
    (t) => `${t.owner} asks why the final accounts of ${t.firm} have both a Trading Account and a Profit and Loss Account. Distinguish between the two.`,
    (t) => `Explain how the Trading Account of ${t.firm} differs from its Profit and Loss Account.`,
  ],
  steps: [
    'Purpose: the Trading Account finds the gross profit or gross loss on buying and selling goods; the Profit and Loss Account finds the net profit or net loss of the business as a whole.',
    'Items: the Trading Account carries opening and closing stock, net purchases, net sales and direct expenses such as wages and carriage inwards; the Profit and Loss Account carries indirect expenses, losses and other incomes.',
    'Link: the gross profit is carried down from the Trading Account to the credit side of the Profit and Loss Account, which starts from it.',
    'Result: the net profit of the Profit and Loss Account is transferred to the proprietor’s capital, while the gross profit only shows how well the trading itself has done.',
  ],
  checks: [/^Purpose: .*gross profit.*net profit/, /^Items: .*direct expenses.*indirect expenses/, /^Link: .*carried down/, /^Result: .*capital/],
  hints: ['Think of what each account finds, what goes into it, and how the two are linked.'],
  working: 'Four points: purpose, items, link, result.',
  explanation: 'The Trading Account finds the gross profit from trading in goods; the Profit and Loss Account starts from it and finds the net profit, which goes to the capital.',
});

export const longClosingEntriesTemplate = longTemplate({
  id: 'A11.long-closing-entries',
  conceptId: 'c8',
  difficulty: 'medium',
  prompts: [
    (t) => `The accountant of ${t.firm} passes closing entries on 31 March. Explain what closing entries are and describe the main ones.`,
    (t) => `What are closing entries? Explain the closing entries ${t.firm} passes at the end of the year.`,
  ],
  steps: [
    'Meaning: closing entries transfer the balances of the nominal accounts (expenses, losses, incomes and gains) to the Trading Account or the Profit and Loss Account at the year end, so that those accounts start the next year at nil.',
    'Trading items: the Trading Account is debited with opening stock, net purchases and direct expenses, and credited with net sales and the closing stock brought into the books.',
    'Profit and Loss items: the gross profit is transferred to the Profit and Loss Account, which is then debited with indirect expenses and losses and credited with other incomes.',
    'Capital: the net profit (or loss) is transferred to the capital account, and the drawings account is closed by debiting the capital account.',
  ],
  checks: [/^Meaning: .*nominal accounts.*nil/, /^Trading items: .*closing stock/, /^Profit and Loss items: .*gross profit/, /^Capital: .*net profit.*drawings/],
  hints: ['Which accounts are closed, and to where? Follow the order: Trading Account, Profit and Loss Account, capital.'],
  working: 'Four points: meaning, trading items, profit and loss items, transfer to capital.',
  explanation: 'Closing entries empty the nominal accounts into the Trading Account and the Profit and Loss Account, carry the profit to the capital, and close the drawings to the capital.',
});

export const theoryTemplates: Template[] = [
  tfPlacementTemplate,
  tfDirectTemplate,
  tfClosingStockTemplate,
  tfProvisionReserveTemplate,
  tfProprietorTemplate,
  tfAbnormalLossTemplate,
  mcqTwoEffectsTemplate,
  mcqTradingOrPlTemplate,
  mcqMarshallingTemplate,
  mcqOmissionTemplate,
  mcqProvisionReserveTemplate,
  longProvisionReserveTemplate,
  longTradingVsPlTemplate,
  longClosingEntriesTemplate,
];
