/**
 * The independent reader for A03 entries: it takes the printed sentence of a transaction and rebuilds
 * the entry from the words and figures alone, without seeing what the builder chose. Every `verify`
 * goes through it.
 */
import type { EntryLine } from '@/content/types';
import { AC, line, loanAccount, partyAccount, type Tax, taxLines } from './A03.shared';

const R = '₹ ([\\d,]+)';
const N = '(.+?)';
const P = '([\\d.]+)';
const T = '(CGST and SGST at [\\d.]+% each|IGST at [\\d.]+%)';

const num = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const pair = (dr: string, cr: string, a: number): EntryLine[] => [line(dr, 'dr', a), line(cr, 'cr', a)];

function taxOf(s: string | undefined): Tax | null {
  const m = /^CGST and SGST at ([\d.]+)% each$|^IGST at ([\d.]+)%$/.exec(s ?? '');
  if (!m) return null;
  return m[1] !== undefined ? { intra: true, rate: Number(m[1]) } : { intra: false, rate: Number(m[2]) };
}
const whole = (t: Tax) => (t.intra ? 2 : 1) * t.rate;

const expenseAccount: Record<string, string> = {
  rent: AC.rent,
  salaries: AC.salaries,
  wages: AC.wages,
  'advertisement charges': AC.advertisement,
  'repair charges': AC.repairs,
};
const payOf = (how: string | undefined) => (how === 'cheque' ? AC.bank : AC.cash);

type Reader = (m: RegExpExecArray) => EntryLine[] | null;

const RULES: [RegExp, Reader][] = [
  [new RegExp(`^The owner started the business by paying ${R} into its bank account\\.$`), (m) => pair(AC.bank, AC.capital, num(m[1]))],
  [new RegExp(`^Withdrew ${R} from the bank for office use\\.$`), (m) => pair(AC.cash, AC.bank, num(m[1]))],
  [new RegExp(`^Took a loan of ${R} from ${N} by cheque\\.$`), (m) => pair(AC.bank, loanAccount(m[2] ?? ''), num(m[1]))],
  [new RegExp(`^Bought goods for resale for ${R} in cash\\.$`), (m) => pair(AC.purchases, AC.cash, num(m[1]))],
  [new RegExp(`^Bought goods for resale on credit from ${N} for ${R}\\.$`), (m) => pair(AC.purchases, partyAccount(m[1] ?? ''), num(m[2]))],
  [new RegExp(`^Sold goods for ${R} and received a cheque\\.$`), (m) => pair(AC.bank, AC.sales, num(m[1]))],
  [new RegExp(`^Sold goods on credit to ${N} for ${R}\\.$`), (m) => pair(partyAccount(m[1] ?? ''), AC.sales, num(m[2]))],
  [new RegExp(`^Paid (rent|salaries|wages|advertisement charges|repair charges) of ${R} by (cheque|cash)\\.$`), (m) => pair(expenseAccount[m[1] ?? ''] ?? '', payOf(m[3]), num(m[2]))],
  [new RegExp(`^Received (interest|commission) of ${R} by (cheque|cash)\\.$`), (m) => pair(payOf(m[3]), m[1] === 'interest' ? AC.interestReceived : AC.commissionReceived, num(m[2]))],
  [new RegExp(`^Received ${R} by cheque from ${N}, a credit customer\\.$`), (m) => pair(AC.bank, partyAccount(m[2] ?? ''), num(m[1]))],
  [new RegExp(`^Paid ${R} by cheque to ${N}, a supplier\\.$`), (m) => pair(partyAccount(m[2] ?? ''), AC.bank, num(m[1]))],
  [new RegExp(`^Bought furniture for office use for ${R} by cheque\\.$`), (m) => pair(AC.furniture, AC.bank, num(m[1]))],
  [new RegExp(`^Paid wages of ${R} by cheque for installing a new machine\\.$`), (m) => pair(AC.machinery, AC.bank, num(m[1]))],
  [new RegExp(`^Paid the owner’s personal income tax of ${R} by cheque from the business\\.$`), (m) => pair(AC.drawings, AC.bank, num(m[1]))],
  [new RegExp(`^Paid ${R} by cheque for routine repairs to a machine in use\\.$`), (m) => pair(AC.repairs, AC.bank, num(m[1]))],
  [new RegExp(`^Bought a computer for use in the office for ${R} by cheque\\.$`), (m) => pair(AC.office, AC.bank, num(m[1]))],
  [new RegExp(`^The business deals in furniture and bought tables for resale for ${R} by cheque\\.$`), (m) => pair(AC.purchases, AC.bank, num(m[1]))],
  [new RegExp(`^Paid rent of ${R} and salaries of ${R} by cheque on the same day\\.$`), (m) => [line(AC.rent, 'dr', num(m[1])), line(AC.salaries, 'dr', num(m[2])), line(AC.bank, 'cr', num(m[1]) + num(m[2]))]],
  [new RegExp(`^Salaries for the month came to ${R}; ${R} was paid by cheque and the rest is still unpaid\\.$`), (m) => [line(AC.salaries, 'dr', num(m[1])), line(AC.bank, 'cr', num(m[2])), line(AC.outstandingSalary, 'cr', num(m[1]) - num(m[2]))]],
  [new RegExp(`^${N}, who owed ${R}, paid ${R} by cheque in full settlement\\.$`), (m) => [line(AC.bank, 'dr', num(m[3])), line(AC.discountAllowed, 'dr', num(m[2]) - num(m[3])), line(partyAccount(m[1] ?? ''), 'cr', num(m[2]))]],
  [new RegExp(`^Paid ${R} by cheque to ${N} in full settlement of ${R} owed\\.$`), (m) => [line(partyAccount(m[2] ?? ''), 'dr', num(m[3])), line(AC.bank, 'cr', num(m[1])), line(AC.discountReceived, 'cr', num(m[3]) - num(m[1]))]],
  [new RegExp(`^Bought goods on credit from ${N} at a list price of ${R} less ${P}% trade discount\\.$`), (m) => pair(AC.purchases, partyAccount(m[1] ?? ''), (num(m[2]) * (100 - num(m[3]))) / 100)],
  [new RegExp(`^Sold goods on credit to ${N} at a list price of ${R} less ${P}% trade discount\\.$`), (m) => pair(partyAccount(m[1] ?? ''), AC.sales, (num(m[2]) * (100 - num(m[3]))) / 100)],
  [
    new RegExp(`^Bought goods at a list price of ${R} less ${P}% trade discount, and paid at once by cheque after a further cash discount of ${R}\\.$`),
    (m) => {
      const net = (num(m[1]) * (100 - num(m[2]))) / 100;
      return [line(AC.purchases, 'dr', net), line(AC.bank, 'cr', net - num(m[3])), line(AC.discountReceived, 'cr', num(m[3]))];
    },
  ],
  [new RegExp(`^The owner took goods costing ${R} for personal use\\.$`), (m) => pair(AC.drawings, AC.purchases, num(m[1]))],
  [new RegExp(`^Goods costing ${R} were given away as free samples\\.$`), (m) => pair(AC.advertisement, AC.purchases, num(m[1]))],
  [new RegExp(`^The owner withdrew ${R} in cash for personal use\\.$`), (m) => pair(AC.drawings, AC.cash, num(m[1]))],
  [new RegExp(`^${N}, who owed ${R}, is declared insolvent and nothing can be recovered\\.$`), (m) => pair(AC.badDebts, partyAccount(m[1] ?? ''), num(m[2]))],
  [new RegExp(`^${N}, who owed ${R}, is declared insolvent and paid ${R} by cheque as a final payment; the rest is written off\\.$`), (m) => [line(AC.bank, 'dr', num(m[3])), line(AC.badDebts, 'dr', num(m[2]) - num(m[3])), line(partyAccount(m[1] ?? ''), 'cr', num(m[2]))]],
  [new RegExp(`^A debt of ${R} from ${N} was written off last year; ${N} has now paid ${R} by cheque\\.$`), (m) => pair(AC.bank, AC.badDebtsRecovered, num(m[4]))],

  // GST
  [new RegExp(`^Bought goods for resale from ${N} for ${R} plus ${T}, (on credit|paying by cheque)\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[2]);
    return [line(AC.purchases, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(m[4] === 'on credit' ? partyAccount(m[1] ?? '') : AC.bank, 'cr', v + (v * whole(t)) / 100)];
  }],
  [new RegExp(`^Sold goods to ${N} for ${R} plus ${T}, (on credit|receiving a cheque)\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[2]);
    return [line(m[4] === 'on credit' ? partyAccount(m[1] ?? '') : AC.bank, 'dr', v + (v * whole(t)) / 100), line(AC.sales, 'cr', v), ...taxLines(t, v, 'output', 'cr')];
  }],
  [new RegExp(`^Sold goods to ${N} for ${R} including ${T}, on credit\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const g = num(m[2]);
    const v = (g * 100) / (100 + whole(t));
    return [line(partyAccount(m[1] ?? ''), 'dr', g), line(AC.sales, 'cr', v), ...taxLines(t, v, 'output', 'cr')];
  }],
  [new RegExp(`^Bought goods for resale from ${N} for ${R} including ${T}, on credit\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const g = num(m[2]);
    const v = (g * 100) / (100 + whole(t));
    return [line(AC.purchases, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(partyAccount(m[1] ?? ''), 'cr', g)];
  }],
  [new RegExp(`^Returned goods valued at ${R} to ${N}; they had been bought with ${T} on credit and the amount is still owed\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[1]);
    return [line(partyAccount(m[2] ?? ''), 'dr', v + (v * whole(t)) / 100), line(AC.purchasesReturns, 'cr', v), ...taxLines(t, v, 'input', 'cr')];
  }],
  [new RegExp(`^${N} returned goods valued at ${R}; they had been sold with ${T} on credit and the amount is still unpaid\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[2]);
    return [line(AC.salesReturns, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(partyAccount(m[1] ?? ''), 'cr', v + (v * whole(t)) / 100)];
  }],
  [new RegExp(`^${N} was allowed a rebate of ${R} because goods supplied were defective; they had been sold with ${T} on credit and the amount is still unpaid\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[2]);
    return [line(AC.rebate, 'dr', v), ...taxLines(t, v, 'output', 'dr'), line(partyAccount(m[1] ?? ''), 'cr', v + (v * whole(t)) / 100)];
  }],
  [new RegExp(`^Sold goods at a list price of ${R} less ${P}% trade discount and ${P}% cash discount, plus ${T}, and received a cheque at once\\.$`), (m) => {
    const t = taxOf(m[4]);
    if (!t) return null;
    const net = (num(m[1]) * (100 - num(m[2]))) / 100;
    const disc = (net * num(m[3])) / 100;
    return [line(AC.bank, 'dr', net + (net * whole(t)) / 100 - disc), line(AC.discountAllowed, 'dr', disc), line(AC.sales, 'cr', net), ...taxLines(t, net, 'output', 'cr')];
  }],
  [new RegExp(`^(The owner took goods costing ${R} for personal use|Goods costing ${R} were given away as free samples|Goods costing ${R} were lost in a fire and are not insured); they had been bought with ${T}\\.$`), (m) => {
    const t = taxOf(m[5]);
    if (!t) return null;
    const v = num(m[2] ?? m[3] ?? m[4]);
    const head = (m[1] ?? '').startsWith('The owner') ? AC.drawings : (m[1] ?? '').includes('samples') ? AC.advertisement : AC.lossByFire;
    return [line(head, 'dr', v + (v * whole(t)) / 100), line(AC.purchases, 'cr', v), ...taxLines(t, v, 'input', 'cr')];
  }],
  [new RegExp(`^Paid rent of ${R} plus ${T} by cheque\\.$`), (m) => {
    const t = taxOf(m[2]);
    if (!t) return null;
    const v = num(m[1]);
    return [line(AC.rent, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(AC.bank, 'cr', v + (v * whole(t)) / 100)];
  }],
  [new RegExp(`^Received commission of ${R} plus ${T} by cheque\\.$`), (m) => {
    const t = taxOf(m[2]);
    if (!t) return null;
    const v = num(m[1]);
    return [line(AC.bank, 'dr', v + (v * whole(t)) / 100), line(AC.commissionReceived, 'cr', v), ...taxLines(t, v, 'output', 'cr')];
  }],
  [new RegExp(`^Bought a machine from ${N} for ${R} plus ${T}; paid ${R} by cheque and the rest is due later\\.$`), (m) => {
    const t = taxOf(m[3]);
    if (!t) return null;
    const v = num(m[2]);
    const paid = num(m[4]);
    return [line(AC.machinery, 'dr', v), ...taxLines(t, v, 'input', 'dr'), line(AC.bank, 'cr', paid), line(partyAccount(m[1] ?? ''), 'cr', v + (v * whole(t)) / 100 - paid)];
  }],
];

/** The entry a transaction sentence calls for, or null when no rule reads it. */
export function readSentence(sentence: string): EntryLine[] | null {
  for (const [re, read] of RULES) {
    const m = re.exec(sentence);
    if (m) return read(m);
  }
  return null;
}

/** The first line of a prompt, without a leading '(a) 3 April: ' part label. */
export function sentenceOf(text: string): string {
  return (text.split('\n')[0] ?? '').replace(/^\([a-z]\) \d+ [A-Z][a-z]+: /, '');
}

export const readPrompt = (text: string) => readSentence(sentenceOf(text));
