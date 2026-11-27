/**
 * The transactions of A03: each builder takes the amounts and gives the sentence, the entry, and the
 * named mistakes. The wording of each sentence is matched by the reader in A03.check.ts.
 */
import type { EntryLine } from '@/content/types';
import {
  AC,
  GOODS,
  GST_CREDIT,
  GST_NET,
  GST_RATE,
  ONE_ENTRY,
  WHOLE,
  err,
  fullRate,
  line,
  loanAccount,
  partyAccount,
  reversed,
  rupees,
  taxLines,
  taxOn,
  taxText,
  type Spec,
  type Tax,
} from './A03.shared';

const pair = (dr: string, cr: string, a: number): EntryLine[] => [line(dr, 'dr', a), line(cr, 'cr', a)];
const flip = (lines: EntryLine[]) => err(reversed(lines), 'Reversed the entry.', 'The account that receives or gains is debited, and the one that gives is credited.');
const flipKey = (lines: EntryLine[]) => err(reversed(lines), 'Reversed the entry.', 'The account that receives or gains is debited, and the one that gives is credited.', true);

function spec(p: Omit<Spec, 'conventions' | 'distractors'> & { conventions?: string[]; distractors?: string[] }): Spec {
  return { ...p, conventions: p.conventions ?? [WHOLE], distractors: p.distractors ?? [] };
}

// ---------------------------------------------------------------- opening the business and the bank

export const capitalIn = (a: number) => {
  const answer = pair(AC.bank, AC.capital, a);
  return spec({
    text: `The owner started the business by paying ${rupees(a)} into its bank account.`,
    why: `The bank balance of the business rises, so ${AC.bank} is debited. The business now owes that sum to its owner, so ${AC.capital} is credited.`,
    answer,
    narration: 'Being capital brought in by the owner.',
    errors: [
      flipKey(answer),
      err(pair(AC.cash, AC.capital, a), 'Debited Cash A/c.', 'The money went into the bank account, so Bank A/c is debited.'),
      err(pair(AC.bank, AC.sales, a), 'Treated the money as a sale.', 'Money brought in by the owner is capital, not income from customers.'),
    ],
  });
};

export const cashFromBank = (a: number) => {
  const answer = pair(AC.cash, AC.bank, a);
  return spec({
    text: `Withdrew ${rupees(a)} from the bank for office use.`,
    why: `Cash in hand rises and the bank balance falls by the same sum, so ${AC.cash} is debited and ${AC.bank} is credited. The money stays in the business.`,
    answer,
    narration: 'Being cash withdrawn from the bank for office use.',
    errors: [
      flipKey(answer),
      err(pair(AC.drawings, AC.bank, a), 'Treated it as drawings.', 'Drawings are taken for the owner’s personal use. This cash is for the office.'),
      err(pair(AC.cash, AC.capital, a), 'Credited Capital A/c.', 'The owner brought in nothing new; the money only moved from the bank to the cash box.'),
    ],
  });
};

export const loanIn = (a: number, lender: string) => {
  const loan = loanAccount(lender);
  const answer = pair(AC.bank, loan, a);
  return spec({
    text: `Took a loan of ${rupees(a)} from ${lender} by cheque.`,
    why: `The bank balance rises, so ${AC.bank} is debited. The business owes the lender, so ${loan} is credited.`,
    answer,
    narration: `Being a loan taken from ${lender}.`,
    errors: [
      err(pair(AC.bank, AC.capital, a), 'Credited Capital A/c.', 'A loan must be repaid to an outsider, so it is a liability and not the owner’s capital.', true),
      flip(answer),
      err(pair(AC.cash, loan, a), 'Debited Cash A/c.', 'A cheque goes into the bank, so Bank A/c is debited.'),
    ],
  });
};

// ---------------------------------------------------------------- goods

export const buyCash = (a: number) => {
  const answer = pair(AC.purchases, AC.cash, a);
  return spec({
    text: `Bought goods for resale for ${rupees(a)} in cash.`,
    conventions: [GOODS, WHOLE],
    why: `Goods for resale go to ${AC.purchases}, which is debited. Cash leaves the business, so ${AC.cash} is credited.`,
    answer,
    narration: 'Being goods bought for cash.',
    errors: [
      flipKey(answer),
      err(pair(AC.purchases, AC.bank, a), 'Credited Bank A/c.', 'The goods were paid for in cash, so Cash A/c is credited.'),
      err(pair(AC.cash, AC.sales, a), 'Treated the purchase as a sale.', 'Goods came in and cash went out, which is a purchase.'),
    ],
  });
};

export const buyCredit = (a: number, supplier: string) => {
  const party = partyAccount(supplier);
  const answer = pair(AC.purchases, party, a);
  return spec({
    text: `Bought goods for resale on credit from ${supplier} for ${rupees(a)}.`,
    conventions: [GOODS, WHOLE],
    why: `${AC.purchases} is debited. Nothing has been paid yet and the business owes the supplier, so ${party} is credited.`,
    answer,
    narration: `Being goods bought on credit from ${supplier}.`,
    errors: [
      err(pair(AC.purchases, AC.cash, a), 'Treated the credit purchase as a cash purchase.', 'No money has moved yet; the supplier’s account is credited.', true),
      flip(answer),
      err(pair(AC.purchases, AC.sales, a), 'Credited Sales A/c.', 'Nothing was sold. The supplier gave the goods, so the supplier is credited.'),
    ],
  });
};

export const sellCheque = (a: number) => {
  const answer = pair(AC.bank, AC.sales, a);
  return spec({
    text: `Sold goods for ${rupees(a)} and received a cheque.`,
    conventions: [GOODS, WHOLE],
    why: `The bank balance rises, so ${AC.bank} is debited. ${AC.sales} is income and is credited.`,
    answer,
    narration: 'Being goods sold and a cheque received.',
    errors: [
      flipKey(answer),
      err(pair(AC.bank, AC.purchases, a), 'Credited Purchases A/c.', 'Goods sold are credited to Sales A/c, at the selling price.'),
      err(pair(AC.cash, AC.sales, a), 'Debited Cash A/c.', 'A cheque goes into the bank, so Bank A/c is debited.'),
    ],
  });
};

export const sellCredit = (a: number, customer: string) => {
  const party = partyAccount(customer);
  const answer = pair(party, AC.sales, a);
  return spec({
    text: `Sold goods on credit to ${customer} for ${rupees(a)}.`,
    conventions: [GOODS, WHOLE],
    why: `The customer now owes the business, so ${party} is debited. ${AC.sales} is credited.`,
    answer,
    narration: `Being goods sold on credit to ${customer}.`,
    errors: [
      err(pair(AC.cash, AC.sales, a), 'Treated the credit sale as a cash sale.', 'No money has come in; the customer owes the amount, so the customer’s account is debited.', true),
      flip(answer),
      err(pair(party, AC.purchases, a), 'Credited Purchases A/c.', 'Goods sold are credited to Sales A/c.'),
    ],
  });
};

// ---------------------------------------------------------------- expenses, incomes, settling up

const EXPENSES = { rent: AC.rent, salaries: AC.salaries, wages: AC.wages, 'advertisement charges': AC.advertisement, 'repair charges': AC.repairs } as const;
export type ExpenseName = keyof typeof EXPENSES;
export const EXPENSE_NAMES = Object.keys(EXPENSES) as ExpenseName[];

export const payExpense = (head: ExpenseName, a: number, cheque: boolean) => {
  const account = EXPENSES[head];
  const pay = cheque ? AC.bank : AC.cash;
  const other = cheque ? AC.cash : AC.bank;
  const answer = pair(account, pay, a);
  return spec({
    text: `Paid ${head} of ${rupees(a)} by ${cheque ? 'cheque' : 'cash'}.`,
    why: `An expense is debited, so ${account} is debited. The money leaves, so ${pay} is credited.`,
    answer,
    narration: `Being ${head} paid.`,
    errors: [
      flipKey(answer),
      err(pair(account, other, a), `Credited ${other}.`, `The payment was made by ${cheque ? 'cheque' : 'cash'}, so ${pay} is credited.`),
      err(pair(AC.drawings, pay, a), 'Debited Drawings A/c.', 'This is a cost of running the business, not money taken by the owner.'),
    ],
  });
};

export const receiveIncome = (kind: 'interest' | 'commission', a: number, cheque: boolean) => {
  const account = kind === 'interest' ? AC.interestReceived : AC.commissionReceived;
  const pay = cheque ? AC.bank : AC.cash;
  const other = cheque ? AC.cash : AC.bank;
  const answer = pair(pay, account, a);
  return spec({
    text: `Received ${kind} of ${rupees(a)} by ${cheque ? 'cheque' : 'cash'}.`,
    why: `Money comes in, so ${pay} is debited. It is income that need not be repaid, so ${account} is credited.`,
    answer,
    narration: `Being ${kind} received.`,
    errors: [
      flipKey(answer),
      err(pair(other, account, a), `Debited ${other}.`, `The money came by ${cheque ? 'cheque' : 'cash'}, so ${pay} is debited.`),
      err(pair(pay, AC.capital, a), 'Credited Capital A/c.', 'The owner brought in nothing. Income has its own account.'),
    ],
  });
};

export const receiveFromCustomer = (a: number, customer: string) => {
  const party = partyAccount(customer);
  const answer = pair(AC.bank, party, a);
  return spec({
    text: `Received ${rupees(a)} by cheque from ${customer}, a credit customer.`,
    why: `The bank balance rises and ${customer} now owes less, so ${AC.bank} is debited and ${party} is credited.`,
    answer,
    narration: `Being a cheque received from ${customer}.`,
    errors: [
      err(pair(AC.bank, AC.sales, a), 'Credited Sales A/c again.', 'The sale was recorded when it was made. This receipt only settles what the customer owes.', true),
      flip(answer),
      err(pair(AC.cash, party, a), 'Debited Cash A/c.', 'A cheque goes into the bank, so Bank A/c is debited.'),
    ],
  });
};

export const payToSupplier = (a: number, supplier: string) => {
  const party = partyAccount(supplier);
  const answer = pair(party, AC.bank, a);
  return spec({
    text: `Paid ${rupees(a)} by cheque to ${supplier}, a supplier.`,
    why: `The business owes the supplier less, so ${party} is debited. The bank balance falls, so ${AC.bank} is credited.`,
    answer,
    narration: `Being a cheque paid to ${supplier}.`,
    errors: [
      err(pair(AC.purchases, AC.bank, a), 'Debited Purchases A/c again.', 'The purchase was recorded when it was made. This payment only settles what is owed.', true),
      flip(answer),
      err(pair(party, AC.cash, a), 'Credited Cash A/c.', 'The payment was by cheque, so Bank A/c is credited.'),
    ],
  });
};

export const buyFurniture = (a: number) => {
  const answer = pair(AC.furniture, AC.bank, a);
  return spec({
    text: `Bought furniture for office use for ${rupees(a)} by cheque.`,
    conventions: [GOODS, WHOLE],
    why: `Furniture for use is an asset, so ${AC.furniture} is debited, and ${AC.bank} is credited.`,
    answer,
    narration: 'Being furniture bought for office use.',
    errors: [
      err(pair(AC.purchases, AC.bank, a), 'Debited Purchases A/c.', 'Purchases A/c is for goods bought for resale. Furniture for the office is an asset.', true),
      flip(answer),
      err(pair(AC.furniture, AC.cash, a), 'Credited Cash A/c.', 'The payment was by cheque, so Bank A/c is credited.'),
    ],
  });
};

// ---------------------------------------------------------------- which account?

export const erectionWages = (a: number) =>
  spec({
    text: `Paid wages of ${rupees(a)} by cheque for installing a new machine.`,
    why: `Wages paid to install a machine are part of what it cost to bring it into use, so ${AC.machinery} is debited, not ${AC.wages}.`,
    answer: pair(AC.machinery, AC.bank, a),
    narration: 'Being wages paid for installing a new machine.',
    errors: [
      err(pair(AC.wages, AC.bank, a), 'Debited Wages A/c.', 'The name of the payment does not decide the account; its purpose does. These wages add to the cost of the machine.', true),
      err(pair(AC.repairs, AC.bank, a), 'Debited Repairs A/c.', 'Nothing was repaired; a new machine was installed.'),
    ],
  });

export const ownerTax = (a: number) =>
  spec({
    text: `Paid the owner’s personal income tax of ${rupees(a)} by cheque from the business.`,
    conventions: [WHOLE, 'The income tax is on the owner’s own income, so it is not an expense of the business.'],
    why: `The owner’s personal bill paid with business money is a withdrawal, so ${AC.drawings} is debited.`,
    answer: pair(AC.drawings, AC.bank, a),
    narration: 'Being the owner’s personal income tax paid from the business.',
    errors: [
      err(pair(AC.salaries, AC.bank, a), 'Treated it as a business expense.', 'The business and its owner are separate; this bill belongs to the owner.', true),
      err(pair(AC.capital, AC.cash, a), 'Debited Capital A/c and credited Cash A/c.', 'A withdrawal goes through Drawings A/c, and the payment was by cheque.'),
    ],
  });

export const routineRepairs = (a: number) =>
  spec({
    text: `Paid ${rupees(a)} by cheque for routine repairs to a machine in use.`,
    why: `Routine repairs only keep the machine running, so they are an expense and ${AC.repairs} is debited.`,
    answer: pair(AC.repairs, AC.bank, a),
    narration: 'Being routine repairs paid.',
    errors: [
      err(pair(AC.machinery, AC.bank, a), 'Debited Machinery A/c.', 'Routine repairs add nothing to the machine, so they do not go to the asset account.', true),
      err(pair(AC.wages, AC.bank, a), 'Debited Wages A/c.', 'The payment is for repairs, and it has its own account.'),
    ],
  });

export const buyComputer = (a: number) =>
  spec({
    text: `Bought a computer for use in the office for ${rupees(a)} by cheque.`,
    why: `The computer is kept for use, so it is an asset and ${AC.office} is debited.`,
    answer: pair(AC.office, AC.bank, a),
    narration: 'Being a computer bought for office use.',
    errors: [
      err(pair(AC.purchases, AC.bank, a), 'Debited Purchases A/c.', 'Purchases A/c is for goods bought for resale. This computer is kept for use.', true),
      err(pair(AC.repairs, AC.bank, a), 'Debited Repairs A/c.', 'A new asset was bought; nothing was repaired.'),
    ],
  });

export const tablesForResale = (a: number) =>
  spec({
    text: `The business deals in furniture and bought tables for resale for ${rupees(a)} by cheque.`,
    conventions: [GOODS, WHOLE],
    why: `For a furniture dealer, tables are goods to sell, so ${AC.purchases} is debited.`,
    answer: pair(AC.purchases, AC.bank, a),
    narration: 'Being goods bought for resale.',
    errors: [
      err(pair(AC.furniture, AC.bank, a), 'Debited Furniture A/c.', 'What matters is why the item was bought. These tables are stock for sale, not furniture for use.', true),
      err(pair(AC.office, AC.bank, a), 'Debited Office Equipment A/c.', 'The tables are for resale, not for use in the office.'),
    ],
  });

// ---------------------------------------------------------------- compound entries

export const rentAndSalaries = (rent: number, salaries: number) => {
  const total = rent + salaries;
  return spec({
    text: `Paid rent of ${rupees(rent)} and salaries of ${rupees(salaries)} by cheque on the same day.`,
    conventions: [ONE_ENTRY, WHOLE],
    why: `Two expenses paid on one day can share one entry: both are debited and ${AC.bank} is credited with the total of ${rupees(total)}.`,
    answer: [line(AC.rent, 'dr', rent), line(AC.salaries, 'dr', salaries), line(AC.bank, 'cr', total)],
    narration: 'Being rent and salaries paid.',
    errors: [
      err([line(AC.salaries, 'dr', total), line(AC.bank, 'cr', total)], 'Debited the whole amount to one expense.', 'Each expense keeps its own account.', true),
      err([line(AC.bank, 'dr', total), line(AC.rent, 'cr', rent), line(AC.salaries, 'cr', salaries)], 'Reversed the entry.', 'Expenses are debited and the bank is credited.'),
    ],
  });
};

export const salariesPartPaid = (total: number, paid: number) => {
  const left = total - paid;
  return spec({
    text: `Salaries for the month came to ${rupees(total)}; ${rupees(paid)} was paid by cheque and the rest is still unpaid.`,
    conventions: [ONE_ENTRY, 'The accounts are kept on the accrual basis.', WHOLE],
    why: `The full cost of the month is an expense whether paid or not. ${AC.bank} is credited with what was paid, and ${AC.outstandingSalary} with the ${rupees(left)} still owed.`,
    answer: [line(AC.salaries, 'dr', total), line(AC.bank, 'cr', paid), line(AC.outstandingSalary, 'cr', left)],
    narration: 'Being salaries for the month, part paid and the rest outstanding.',
    errors: [
      err(pair(AC.salaries, AC.bank, paid), 'Recorded only the amount paid.', `The staff earned ${rupees(total)} this month, so that is the expense; the unpaid part is a liability.`, true),
      err(pair(AC.salaries, AC.bank, total), 'Credited the bank with the whole amount.', `Only ${rupees(paid)} left the bank.`),
    ],
  });
};

export const customerSettles = (owed: number, paid: number, customer: string) => {
  const party = partyAccount(customer);
  const disc = owed - paid;
  return spec({
    text: `${customer}, who owed ${rupees(owed)}, paid ${rupees(paid)} by cheque in full settlement.`,
    conventions: [ONE_ENTRY, WHOLE],
    why: `The customer’s whole debt of ${rupees(owed)} is cleared. The ${rupees(disc)} given up is a loss to the business, so ${AC.discountAllowed} is debited.`,
    answer: [line(AC.bank, 'dr', paid), line(AC.discountAllowed, 'dr', disc), line(party, 'cr', owed)],
    narration: `Being a cheque received from ${customer} in full settlement and discount allowed.`,
    errors: [
      err(pair(AC.bank, party, paid), 'Credited the customer with the cheque only.', `That would leave ${rupees(disc)} still owing, but the debt is settled in full.`, true),
      err([line(AC.bank, 'dr', paid), line(AC.discountReceived, 'dr', disc), line(party, 'cr', owed)], 'Used Discount Received A/c.', 'A discount given to a customer is Discount Allowed, a loss to the business.'),
    ],
  });
};

export const supplierSettled = (owed: number, paid: number, supplier: string) => {
  const party = partyAccount(supplier);
  const disc = owed - paid;
  return spec({
    text: `Paid ${rupees(paid)} by cheque to ${supplier} in full settlement of ${rupees(owed)} owed.`,
    conventions: [ONE_ENTRY, WHOLE],
    why: `The whole ${rupees(owed)} owed is cleared. The ${rupees(disc)} not paid is a gain, so ${AC.discountReceived} is credited.`,
    answer: [line(party, 'dr', owed), line(AC.bank, 'cr', paid), line(AC.discountReceived, 'cr', disc)],
    narration: `Being a cheque paid to ${supplier} in full settlement and discount received.`,
    errors: [
      err(pair(party, AC.bank, paid), 'Debited the supplier with the cheque only.', `That would leave ${rupees(disc)} still owed, but the debt is settled in full.`, true),
      err([line(party, 'dr', owed), line(AC.bank, 'cr', paid), line(AC.discountAllowed, 'cr', disc)], 'Used Discount Allowed A/c.', 'A discount given by a supplier is Discount Received, a gain to the business.'),
    ],
  });
};

// ---------------------------------------------------------------- trade discount

export const buyAtTradeDiscount = (list: number, pct: number, supplier: string) => {
  const party = partyAccount(supplier);
  const net = (list * (100 - pct)) / 100;
  const off = list - net;
  return spec({
    text: `Bought goods on credit from ${supplier} at a list price of ${rupees(list)} less ${pct}% trade discount.`,
    conventions: [GOODS, WHOLE],
    why: `Trade discount is taken off before anything is recorded, so the entry is for ${rupees(net)} and no discount account appears.`,
    answer: pair(AC.purchases, party, net),
    narration: `Being goods bought on credit from ${supplier} after trade discount.`,
    errors: [
      err(pair(AC.purchases, party, list), 'Recorded the list price.', 'The price actually agreed is the list price less trade discount.', true),
      err([line(AC.purchases, 'dr', list), line(party, 'cr', net), line(AC.discountReceived, 'cr', off)], 'Recorded the trade discount as discount received.', 'Trade discount never enters the books. Only cash discount has an account.'),
    ],
  });
};

export const sellAtTradeDiscount = (list: number, pct: number, customer: string) => {
  const party = partyAccount(customer);
  const net = (list * (100 - pct)) / 100;
  const off = list - net;
  return spec({
    text: `Sold goods on credit to ${customer} at a list price of ${rupees(list)} less ${pct}% trade discount.`,
    conventions: [GOODS, WHOLE],
    why: `Trade discount is taken off before anything is recorded, so the entry is for ${rupees(net)} and no discount account appears.`,
    answer: pair(party, AC.sales, net),
    narration: `Being goods sold on credit to ${customer} after trade discount.`,
    errors: [
      err(pair(party, AC.sales, list), 'Recorded the list price.', 'The customer owes only the price after trade discount.', true),
      err([line(party, 'dr', net), line(AC.discountAllowed, 'dr', off), line(AC.sales, 'cr', list)], 'Recorded the trade discount as discount allowed.', 'Trade discount never enters the books. Only cash discount has an account.'),
    ],
  });
};

export const buyBothDiscounts = (list: number, pct: number, cashDisc: number) => {
  const net = (list * (100 - pct)) / 100;
  return spec({
    text: `Bought goods at a list price of ${rupees(list)} less ${pct}% trade discount, and paid at once by cheque after a further cash discount of ${rupees(cashDisc)}.`,
    conventions: [GOODS, ONE_ENTRY, WHOLE],
    why: `Purchases go in at ${rupees(net)}, after trade discount. The cash discount is for prompt payment, so it is recorded: ${AC.discountReceived} is credited with ${rupees(cashDisc)} and ${AC.bank} with ${rupees(net - cashDisc)}.`,
    answer: [line(AC.purchases, 'dr', net), line(AC.bank, 'cr', net - cashDisc), line(AC.discountReceived, 'cr', cashDisc)],
    narration: 'Being goods bought after trade discount and paid for at once after cash discount.',
    errors: [
      err(pair(AC.purchases, AC.bank, net - cashDisc), 'Took the cash discount off the purchase.', 'Cash discount is a separate gain for paying early, so the purchase stays at the price after trade discount.', true),
      err([line(AC.purchases, 'dr', list), line(AC.bank, 'cr', net - cashDisc), line(AC.discountReceived, 'cr', list - net + cashDisc)], 'Recorded both discounts.', 'Trade discount never enters the books; only the cash discount does.'),
    ],
  });
};

// ---------------------------------------------------------------- goods that are not sold

export const goodsDrawn = (a: number) =>
  spec({
    text: `The owner took goods costing ${rupees(a)} for personal use.`,
    conventions: [GOODS, WHOLE],
    why: `This is a withdrawal, so ${AC.drawings} is debited. The goods leave at cost and were never sold, so ${AC.purchases} is credited.`,
    answer: pair(AC.drawings, AC.purchases, a),
    narration: 'Being goods taken by the owner for personal use.',
    errors: [
      err(pair(AC.drawings, AC.sales, a), 'Credited Sales A/c.', 'Nothing was sold; a sale needs a customer. The purchases are reduced at cost.', true),
      err(pair(AC.drawings, AC.cash, a), 'Credited Cash A/c.', 'Goods left the business, not cash.'),
    ],
  });

export const freeSamples = (a: number) =>
  spec({
    text: `Goods costing ${rupees(a)} were given away as free samples.`,
    conventions: [GOODS, WHOLE],
    why: `Free samples are a way of advertising, so ${AC.advertisement} is debited. The goods leave at cost, so ${AC.purchases} is credited.`,
    answer: pair(AC.advertisement, AC.purchases, a),
    narration: 'Being goods given away as free samples.',
    errors: [
      err(pair(AC.advertisement, AC.sales, a), 'Credited Sales A/c.', 'Nothing was sold, so there is no sale to record.', true),
      err(pair(AC.drawings, AC.purchases, a), 'Debited Drawings A/c.', 'The goods went to possible customers, not to the owner.'),
    ],
  });

export const cashDrawn = (a: number) =>
  spec({
    text: `The owner withdrew ${rupees(a)} in cash for personal use.`,
    why: `Money taken for the owner’s own use goes to ${AC.drawings}, and ${AC.cash} is credited.`,
    answer: pair(AC.drawings, AC.cash, a),
    narration: 'Being cash withdrawn by the owner for personal use.',
    errors: [
      err(pair(AC.salaries, AC.cash, a), 'Treated it as an expense.', 'Money the owner takes is not a cost of earning profit; it is a withdrawal of capital.', true),
      err(pair(AC.cash, AC.drawings, a), 'Reversed the entry.', 'Cash left the business, so Cash A/c is credited.'),
    ],
  });

// ---------------------------------------------------------------- bad debts

export const debtLost = (owed: number, customer: string) => {
  const party = partyAccount(customer);
  return spec({
    text: `${customer}, who owed ${rupees(owed)}, is declared insolvent and nothing can be recovered.`,
    why: `The debt is a loss, so ${AC.badDebts} is debited. The customer owes nothing now, so ${party} is credited.`,
    answer: pair(AC.badDebts, party, owed),
    narration: `Being the amount due from ${customer} written off as bad.`,
    errors: [
      err(pair(party, AC.badDebts, owed), 'Reversed the entry.', 'A loss is debited, and the customer’s debit balance is cleared by a credit.', true),
      err(pair(AC.discountAllowed, party, owed), 'Debited Discount Allowed A/c.', 'Discount is agreed for settling a debt. This debt simply cannot be collected.'),
    ],
  });
};

export const debtPartLost = (owed: number, paid: number, customer: string) => {
  const party = partyAccount(customer);
  const lost = owed - paid;
  return spec({
    text: `${customer}, who owed ${rupees(owed)}, is declared insolvent and paid ${rupees(paid)} by cheque as a final payment; the rest is written off.`,
    conventions: [ONE_ENTRY, WHOLE],
    why: `The cheque goes to ${AC.bank}, the ${rupees(lost)} lost goes to ${AC.badDebts}, and ${party} is credited with the whole ${rupees(owed)}.`,
    answer: [line(AC.bank, 'dr', paid), line(AC.badDebts, 'dr', lost), line(party, 'cr', owed)],
    narration: `Being a final payment received from ${customer} and the rest written off as bad.`,
    errors: [
      err(pair(AC.bank, party, paid), 'Left out the bad debt.', `The remaining ${rupees(lost)} will never come, so it must be written off.`, true),
      err([line(AC.bank, 'dr', paid), line(AC.discountAllowed, 'dr', lost), line(party, 'cr', owed)], 'Debited Discount Allowed A/c.', 'A debt lost through insolvency is a bad debt, not a discount.'),
    ],
  });
};

export const debtRecovered = (written: number, got: number, customer: string) => {
  const party = partyAccount(customer);
  return spec({
    text: `A debt of ${rupees(written)} from ${customer} was written off last year; ${customer} has now paid ${rupees(got)} by cheque.`,
    why: `The personal account was closed when the debt was written off, so the receipt is a gain: ${AC.bank} is debited and ${AC.badDebtsRecovered} is credited.`,
    answer: pair(AC.bank, AC.badDebtsRecovered, got),
    narration: 'Being a bad debt written off earlier now recovered.',
    errors: [
      err(pair(AC.bank, party, got), 'Credited the customer’s account.', 'That account was closed when the debt was written off, so nothing stands against it now.', true),
      err(pair(AC.bank, AC.sales, got), 'Credited Sales A/c.', 'No new sale took place; this is a gain from an old debt.'),
    ],
  });
};

// ---------------------------------------------------------------- GST

const GST_CONV = [GST_NET, GST_RATE, GST_CREDIT, WHOLE];
const gstWord = (t: Tax) => (t.intra ? 'CGST and SGST' : 'IGST');

/** The same value carried in the other kind of tax. */
const otherTax = (t: Tax): Tax => (t.intra ? { intra: false, rate: t.rate * 2 } : { intra: true, rate: t.rate / 2 });

export const buyGst = (v: number, t: Tax, supplier: string, credit: boolean) => {
  const party = partyAccount(supplier);
  const tax = taxOn(t, v);
  const gross = v + tax;
  const payee = credit ? party : AC.bank;
  return spec({
    text: `Bought goods for resale from ${supplier} for ${rupees(v)} plus ${taxText(t)}, ${credit ? 'on credit' : 'paying by cheque'}.`,
    conventions: [GOODS, ...GST_CONV],
    why: `${AC.purchases} takes the price without tax. The ${rupees(tax)} of ${gstWord(t)} can be set off later, so it goes to input accounts as an asset. ${payee} is credited with the full ${rupees(gross)}.`,
    answer: [line(AC.purchases, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(payee, 'cr', gross)],
    narration: `Being goods bought from ${supplier} with ${gstWord(t)} paid on them.`,
    errors: [
      err(pair(AC.purchases, payee, gross), 'Added the GST to the purchases.', 'GST with input credit is recoverable, so it is no part of the cost of the goods.', true),
      err([line(AC.purchases, 'dr', v), ...taxLines(otherTax(t), v, 'input', 'dr'), line(payee, 'cr', gross)], t.intra ? 'Used IGST where the supplier charged CGST and SGST.' : 'Used CGST and SGST where the supplier charged IGST.', 'Each tax has its own input account, so use the tax actually charged.'),
      err([line(AC.purchases, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(payee, 'cr', gross)], 'Debited the output accounts.', 'Tax paid on a purchase is input tax; output tax is what the business charges on its own sales.'),
    ],
  });
};

export const sellGst = (v: number, t: Tax, customer: string, credit: boolean) => {
  const party = partyAccount(customer);
  const tax = taxOn(t, v);
  const gross = v + tax;
  const payer = credit ? party : AC.bank;
  return spec({
    text: `Sold goods to ${customer} for ${rupees(v)} plus ${taxText(t)}, ${credit ? 'on credit' : 'receiving a cheque'}.`,
    conventions: [GOODS, ...GST_CONV],
    why: `${AC.sales} takes the price without tax. The ${rupees(tax)} of ${gstWord(t)} is collected for the government, so it goes to output accounts as a liability. ${payer} is debited with the full ${rupees(gross)}.`,
    answer: [line(payer, 'dr', gross), line(AC.sales, 'cr', v), ...taxLines(t, v, 'output', 'cr')],
    narration: `Being goods sold to ${customer} with ${gstWord(t)} charged.`,
    errors: [
      err(pair(payer, AC.sales, gross), 'Credited the GST to Sales A/c.', 'GST collected belongs to the government. It is a liability, not income.', true),
      err([line(payer, 'dr', gross), line(AC.sales, 'cr', v), ...taxLines(otherTax(t), v, 'output', 'cr')], t.intra ? 'Used IGST where the invoice shows CGST and SGST.' : 'Used CGST and SGST where the invoice shows IGST.', 'Each tax has its own output account, so use the tax actually charged.'),
      err([line(payer, 'dr', gross), line(AC.sales, 'cr', v), ...taxLines(t, v, 'input', 'cr')], 'Credited the input accounts.', 'Tax charged on a sale is output tax, a liability of the business.'),
    ],
  });
};

export const sellGstInclusive = (v: number, t: Tax, customer: string) => {
  const party = partyAccount(customer);
  const gross = v + taxOn(t, v);
  const wrongTax = (gross * fullRate(t)) / 100;
  const part = (x: number) => (t.intra ? x / 2 : x);
  const outs = t.intra ? [AC.outputCgst, AC.outputSgst] : [AC.outputIgst];
  return spec({
    text: `Sold goods to ${customer} for ${rupees(gross)} including ${taxText(t)}, on credit.`,
    conventions: [GOODS, ...GST_CONV],
    why: `${rupees(gross)} is 100 + ${fullRate(t)} parts, so the price is ${rupees(gross)} × 100 ÷ ${100 + fullRate(t)} = ${rupees(v)} and the tax is ${rupees(gross - v)}.`,
    answer: [line(party, 'dr', gross), line(AC.sales, 'cr', v), ...taxLines(t, v, 'output', 'cr')],
    narration: `Being goods sold to ${customer} at a price including GST.`,
    errors: [
      err([line(party, 'dr', gross), line(AC.sales, 'cr', gross - wrongTax), ...outs.map((a) => line(a, 'cr', part(wrongTax)))], 'Worked out the tax on the amount that already includes it.', `The rate applies to the price before tax, so divide by ${100 + fullRate(t)} and multiply by 100.`, true),
      err(pair(party, AC.sales, gross), 'Credited the whole amount to Sales A/c.', 'The amount includes tax, which must be shown separately.'),
    ],
  });
};

export const buyGstInclusive = (v: number, t: Tax, supplier: string) => {
  const party = partyAccount(supplier);
  const gross = v + taxOn(t, v);
  const wrongTax = (gross * fullRate(t)) / 100;
  const part = (x: number) => (t.intra ? x / 2 : x);
  const ins = t.intra ? [AC.inputCgst, AC.inputSgst] : [AC.inputIgst];
  return spec({
    text: `Bought goods for resale from ${supplier} for ${rupees(gross)} including ${taxText(t)}, on credit.`,
    conventions: [GOODS, ...GST_CONV],
    why: `${rupees(gross)} is 100 + ${fullRate(t)} parts, so the price is ${rupees(gross)} × 100 ÷ ${100 + fullRate(t)} = ${rupees(v)} and the tax is ${rupees(gross - v)}.`,
    answer: [line(AC.purchases, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(party, 'cr', gross)],
    narration: `Being goods bought from ${supplier} at a price including GST.`,
    errors: [
      err([line(AC.purchases, 'dr', gross - wrongTax), ...ins.map((a) => line(a, 'dr', part(wrongTax))), line(party, 'cr', gross)], 'Worked out the tax on the amount that already includes it.', `The rate applies to the price before tax, so divide by ${100 + fullRate(t)} and multiply by 100.`, true),
      err(pair(AC.purchases, party, gross), 'Debited the whole amount to Purchases A/c.', 'GST with input credit is recoverable, so it is no part of the cost of the goods.'),
    ],
  });
};

export const returnToSupplier = (v: number, t: Tax, supplier: string) => {
  const party = partyAccount(supplier);
  const gross = v + taxOn(t, v);
  return spec({
    text: `Returned goods valued at ${rupees(v)} to ${supplier}; they had been bought with ${taxText(t)} on credit and the amount is still owed.`,
    conventions: [GOODS, ...GST_CONV, 'Returns are credited to Purchases Returns A/c.'],
    why: `The goods will not be sold, so the input credit taken on them is reversed. ${party} is debited with the price and the tax together, ${rupees(gross)}.`,
    answer: [line(party, 'dr', gross), line(AC.purchasesReturns, 'cr', v), ...taxLines(t, v, 'input', 'cr')],
    narration: `Being goods returned to ${supplier} and input tax reversed.`,
    errors: [
      err(pair(party, AC.purchasesReturns, v), 'Did not reverse the input tax.', 'Credit stays only on goods the business keeps; the supplier also owes back the tax.', true),
      err(pair(party, AC.purchasesReturns, gross), 'Credited the tax to Purchases Returns A/c.', 'The price and the tax are kept apart; the tax goes back through the input accounts.'),
    ],
  });
};

export const returnFromCustomer = (v: number, t: Tax, customer: string) => {
  const party = partyAccount(customer);
  const gross = v + taxOn(t, v);
  return spec({
    text: `${customer} returned goods valued at ${rupees(v)}; they had been sold with ${taxText(t)} on credit and the amount is still unpaid.`,
    conventions: [GOODS, ...GST_CONV, 'Returns are debited to Sales Returns A/c.'],
    why: `The sale is undone, so the output tax charged on it is reversed. ${party} is credited with the price and the tax together, ${rupees(gross)}.`,
    answer: [line(AC.salesReturns, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(party, 'cr', gross)],
    narration: `Being goods returned by ${customer} and output tax reversed.`,
    errors: [
      err(pair(AC.salesReturns, party, v), 'Did not reverse the output tax.', 'The customer was charged tax on these goods and no longer owes it.', true),
      err(pair(AC.salesReturns, party, gross), 'Debited the tax to Sales Returns A/c.', 'The price and the tax are kept apart; the tax goes back through the output accounts.'),
    ],
  });
};

export const rebateDefective = (v: number, t: Tax, customer: string) => {
  const party = partyAccount(customer);
  const gross = v + taxOn(t, v);
  return spec({
    text: `${customer} was allowed a rebate of ${rupees(v)} because goods supplied were defective; they had been sold with ${taxText(t)} on credit and the amount is still unpaid.`,
    conventions: [...GST_CONV, 'A rebate is debited to Rebate A/c, and on defective goods the output tax on it is reversed.'],
    why: `A rebate for defective goods works like a sales return, so the output tax on it is reversed. ${party} is credited with the rebate and the tax together, ${rupees(gross)}.`,
    answer: [line(AC.rebate, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(party, 'cr', gross)],
    narration: `Being a rebate allowed to ${customer} on defective goods and output tax reversed.`,
    errors: [
      err(pair(AC.rebate, party, v), 'Did not reverse the output tax.', 'The customer was charged tax on this amount and no longer owes it.', true),
      err(pair(AC.rebate, party, gross), 'Debited the tax to Rebate A/c.', 'The rebate and the tax are kept apart; the tax goes back through the output accounts.'),
    ],
  });
};

export const sellCashDiscount = (list: number, pct: number, cashPct: number, t: Tax) => {
  const net = (list * (100 - pct)) / 100;
  const disc = (net * cashPct) / 100;
  const tax = taxOn(t, net);
  const lower = net - disc;
  return spec({
    text: `Sold goods at a list price of ${rupees(list)} less ${pct}% trade discount and ${cashPct}% cash discount, plus ${taxText(t)}, and received a cheque at once.`,
    conventions: [GOODS, GST_RATE, ONE_ENTRY, 'GST is charged on the price after trade discount; the cash discount does not reduce it.', 'The cash discount is worked out on the price after trade discount, before GST.', WHOLE],
    why: `Sales go in at ${rupees(net)}, after trade discount, and GST of ${rupees(tax)} is charged on that price. The cash discount of ${rupees(disc)} is for prompt payment, so it goes to ${AC.discountAllowed}, and ${AC.bank} takes the ${rupees(net + tax - disc)} received.`,
    answer: [line(AC.bank, 'dr', net + tax - disc), line(AC.discountAllowed, 'dr', disc), line(AC.sales, 'cr', net), ...taxLines(t, net, 'output', 'cr')],
    narration: 'Being goods sold after trade discount, with GST charged and cash discount allowed.',
    errors: [
      err([line(AC.bank, 'dr', lower + taxOn(t, lower)), line(AC.sales, 'cr', lower), ...taxLines(t, lower, 'output', 'cr')], 'Took the cash discount off before charging GST.', 'Under the stated basis GST is charged on the price after trade discount only, and cash discount has its own account.', true),
      err([line(AC.bank, 'dr', net + tax - disc), line(AC.discountAllowed, 'dr', list - lower), line(AC.sales, 'cr', list), ...taxLines(t, net, 'output', 'cr')], 'Recorded the trade discount as discount allowed.', 'Trade discount never enters the books. Only cash discount has an account.'),
    ],
  });
};

export type LostGoods = 'drawn' | 'samples' | 'fire';

export const inputReversal = (kind: LostGoods, v: number, t: Tax) => {
  const gross = v + taxOn(t, v);
  const head = kind === 'drawn' ? AC.drawings : kind === 'samples' ? AC.advertisement : AC.lossByFire;
  const opening =
    kind === 'drawn'
      ? `The owner took goods costing ${rupees(v)} for personal use`
      : kind === 'samples'
        ? `Goods costing ${rupees(v)} were given away as free samples`
        : `Goods costing ${rupees(v)} were lost in a fire and are not insured`;
  const word = kind === 'drawn' ? 'a withdrawal' : kind === 'samples' ? 'an advertising cost' : 'a loss';
  return spec({
    text: `${opening}; they had been bought with ${taxText(t)}.`,
    conventions: [GOODS, GST_RATE, 'Input tax credit was taken when the goods were bought, and it must be reversed on these goods.', 'The tax reversed is added to the account debited for the goods.', WHOLE],
    why: `The goods will never be sold, so the input credit on them is given up. ${head} is debited with the cost and the tax, ${rupees(gross)}, because the tax is now part of ${word}.`,
    answer: [line(head, 'dr', gross), line(AC.purchases, 'cr', v), ...taxLines(t, v, 'input', 'cr')],
    narration: 'Being goods taken out of the business and input tax reversed.',
    errors: [
      err(pair(head, AC.purchases, v), 'Did not reverse the input tax.', 'Credit stays only on goods sold onward; these goods are not.', true),
      err([line(head, 'dr', gross), line(AC.sales, 'cr', v), ...taxLines(t, v, 'output', 'cr')], 'Treated it as a sale with output tax.', 'Nothing was sold, so no output tax arises; the input credit is reversed.'),
    ],
  });
};

export const rentWithGst = (v: number, t: Tax) => {
  const gross = v + taxOn(t, v);
  return spec({
    text: `Paid rent of ${rupees(v)} plus ${taxText(t)} by cheque.`,
    conventions: GST_CONV,
    why: `Tax on a service bought is input tax too, so ${AC.rent} takes the rent alone and the tax goes to the input accounts.`,
    answer: [line(AC.rent, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(AC.bank, 'cr', gross)],
    narration: 'Being rent paid with GST.',
    errors: [
      err(pair(AC.rent, AC.bank, gross), 'Added the GST to the rent.', 'GST with input credit is recoverable, so it is no part of the expense.', true),
      err([line(AC.rent, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(AC.bank, 'cr', gross)], 'Debited the output accounts.', 'Tax paid on something bought is input tax.'),
    ],
  });
};

export const commissionWithGst = (v: number, t: Tax) => {
  const gross = v + taxOn(t, v);
  return spec({
    text: `Received commission of ${rupees(v)} plus ${taxText(t)} by cheque.`,
    conventions: GST_CONV,
    why: `Commission is a service supplied, so the tax charged on it is output tax. ${AC.commissionReceived} takes the commission alone.`,
    answer: [line(AC.bank, 'dr', gross), line(AC.commissionReceived, 'cr', v), ...taxLines(t, v, 'output', 'cr')],
    narration: 'Being commission received with GST charged.',
    errors: [
      err(pair(AC.bank, AC.commissionReceived, gross), 'Credited the GST to the commission.', 'GST collected belongs to the government, not to the business.', true),
      err([line(AC.bank, 'dr', gross), line(AC.commissionReceived, 'cr', v), ...taxLines(t, v, 'input', 'cr')], 'Credited the input accounts.', 'Tax charged by the business is output tax, a liability.'),
    ],
  });
};

export const machineWithGst = (v: number, t: Tax, paid: number, supplier: string) => {
  const party = partyAccount(supplier);
  const gross = v + taxOn(t, v);
  return spec({
    text: `Bought a machine from ${supplier} for ${rupees(v)} plus ${taxText(t)}; paid ${rupees(paid)} by cheque and the rest is due later.`,
    conventions: [ONE_ENTRY, ...GST_CONV],
    why: `The machine goes in without tax and the tax goes to input accounts. ${AC.bank} is credited with ${rupees(paid)}, and ${party} with the rest of the ${rupees(gross)}, ${rupees(gross - paid)}.`,
    answer: [line(AC.machinery, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(AC.bank, 'cr', paid), line(party, 'cr', gross - paid)],
    narration: `Being a machine bought from ${supplier}, part paid by cheque, with GST.`,
    errors: [
      err([line(AC.machinery, 'dr', gross), line(AC.bank, 'cr', paid), line(party, 'cr', gross - paid)], 'Added the GST to the machine.', 'GST with input credit is recoverable, so it is no part of the cost of the machine.', true),
      err([line(AC.machinery, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(AC.bank, 'cr', gross)], 'Credited the bank with the whole amount.', `Only ${rupees(paid)} left the bank; the rest is owed to the supplier.`),
    ],
  });
};

