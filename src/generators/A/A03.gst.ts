/**
 * A03 GST: which tax applies, what the invoice comes to, input and output entries, reversals, the
 * set-off of input credit, and a GST journal as a set. Rates are givens of each question; none is
 * offered as the law.
 */
import type { EntryLine, EntryQuestion, McqQuestion, NumericQuestion, SetQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { readPrompt } from './A03.check';
import * as deal from './A03.deals';
import { partConventions, setItem } from './A03.entries';
import {
  AC,
  GST_RATE,
  WHOLE,
  WHOLE_ANSWER,
  describeLines,
  entryBody,
  entryOk,
  entryTemplate,
  err,
  fullRate,
  line,
  mcqBody,
  mcqOk,
  meta,
  near,
  numericBody,
  pickCast,
  pickTax,
  readAmount,
  rupees,
  sumOf,
  taxOn,
  taxText,
  tfTemplate,
  type Body,
  type Cast,
  type Spec,
  type TfItem,
} from './A03.shared';

function template(id: string, conceptId: string, difficulty: EntryQuestion['difficulty'], hints: string[], make: (rng: Rng, c: Cast) => Spec | null) {
  return entryTemplate({ id, conceptId, difficulty, hints, make, read: readPrompt, fmt: rupees });
}

const value = (rng: Rng) => rng.step(10000, 400000, 1000);

// ---------------------------------------------------------------- which tax?

const STATES = ['Maharashtra', 'Gujarat', 'Karnataka', 'Tamil Nadu', 'Kerala', 'Punjab', 'Rajasthan', 'Delhi'] as const;
const UTS = ['Chandigarh', 'Lakshadweep', 'Ladakh', 'Andaman and Nicobar Islands'] as const;

const C_S = 'CGST and SGST';
const I = 'IGST';
const C_U = 'CGST and UTGST';
const S_I = 'SGST and IGST';

function taxOf(from: string, to: string): string {
  const fromUt = (UTS as readonly string[]).includes(from);
  const toUt = (UTS as readonly string[]).includes(to);
  if (from !== to) return I;
  return fromUt && toUt ? C_U : C_S;
}

export const mcqWhichTaxTemplate: Template<McqQuestion> = {
  ...meta('A03.mcq-which-tax', 'c7', 'mcq', 'easy', 1),
  generate(rng) {
    const { firm } = pickCast(rng);
    const kind = rng.pick(['same-state', 'two-states', 'state-ut', 'same-ut'] as const);
    let from: string = rng.pick(STATES);
    let to: string = from;
    if (kind === 'two-states') to = rng.pick(STATES.filter((s) => s !== from));
    if (kind === 'state-ut') to = rng.pick(UTS);
    if (kind === 'same-ut') { from = rng.pick(UTS); to = from; }
    const correct = taxOf(from, to);
    const why = correct === I ? 'The supplier and the place of supply are in different places, so this is an inter-State supply.' : correct === C_U ? 'This is a supply within a Union Territory without its own legislature, so UTGST takes the place of SGST.' : 'The supplier and the place of supply are in the same State, so this is an intra-State supply.';
    return mcqBody(rng, {
      prompt: rich(`${firm}, located in ${from}, supplies goods. The place of supply is ${to}. Which tax does the firm charge?`),
      conventions: ['Delhi has its own legislature and is treated like a State here.'],
      hints: ['Compare the location of the supplier with the place of supply.'],
      working: [{ title: 'Compare the two places', text: why }],
      explanation: `${correct}. ${why}`,
      correct,
      errors: [
        ...(correct === I ? [err(C_S, 'Treated it as a supply within one State.', 'The two places differ, so IGST applies.', true)] : [err(I, 'Treated it as a supply between States.', 'The two places are the same, so IGST does not apply.', true)]),
        ...(correct === C_S ? [] : [err(C_S, 'Chose CGST and SGST.', 'That pair applies only within one State.')]),
        ...(correct === C_U ? [] : [err(C_U, 'Chose UTGST.', 'UTGST applies only within a Union Territory without its own legislature.')]),
        err(S_I, 'Mixed a State tax with IGST.', 'A supply carries either CGST with SGST or UTGST, or IGST alone.'),
      ],
    });
  },
  verify(q) {
    const m = /located in (.+), supplies goods\. The place of supply is (.+)\. Which/.exec(q.prompt.text);
    if (!m) return false;
    const [, from = '', to = ''] = m;
    const ut = /Chandigarh|Lakshadweep|Ladakh|Andaman/.test(from);
    return mcqOk(q, from !== to ? I : ut ? C_U : C_S);
  },
};

// ---------------------------------------------------------------- true or false on GST

const GST_ITEMS: TfItem[] = [
  { statement: 'GST is levied at each stage on the supply of goods and services, and the final consumer bears it.', answer: true, reason: 'Each seller collects tax and sets off tax already paid, so the burden moves along to the last buyer.', mistake: 'Thought each trader bears the tax.', why: 'A trader recovers tax paid through input credit, so only the consumer is left bearing it.' },
  { statement: 'GST is a destination-based tax.', answer: true, reason: 'It is taxed where the goods or services are consumed, not where they are produced.', mistake: 'Thought GST follows the place of production.', why: 'The State of consumption receives the tax.' },
  { statement: 'Input GST on goods bought for resale is shown as an asset until it is set off.', answer: true, reason: 'The credit can be used against tax payable, so it has value to the business.', mistake: 'Treated input GST as a cost.', why: 'Tax with credit available comes back through set-off.' },
  { statement: 'Output GST charged to customers is a liability of the business.', answer: true, reason: 'The business collects it for the government and must pay it over.', mistake: 'Treated output GST as income.', why: 'The tax is never the seller’s to keep.' },
  { statement: 'IGST applies to a supply from one State to another.', answer: true, reason: 'A supply between two States is an inter-State supply, which carries IGST.', mistake: 'Thought CGST and SGST apply across States.', why: 'That pair applies only within one State.' },
  { statement: 'Input GST with credit available is added to the cost of goods purchased.', answer: false, reason: 'It is kept in input accounts and set off, so it is no part of the cost of the goods.', mistake: 'Added recoverable tax to cost.', why: 'A tax that comes back as credit does not cost the business anything.' },
  { statement: 'Under GST, tax is charged on tax at each stage, so the tax piles up along the chain.', answer: false, reason: 'Credit for tax paid earlier means only the value added at each stage is taxed.', mistake: 'Described the older cascading effect.', why: 'Set-off of input tax removes tax on tax.' },
  { statement: 'Output GST is credited to Sales A/c, as it is part of the amount received from the customer.', answer: false, reason: 'Sales are recorded without GST, and the tax goes to output accounts as a liability.', mistake: 'Counted the tax as income.', why: 'The tax is collected for the government.' },
  { statement: 'CGST credit may be set off against SGST payable.', answer: false, reason: 'CGST credit is used against CGST and then IGST; it can never be used against SGST.', mistake: 'Treated the taxes as one pool of credit.', why: 'CGST goes to the Centre and SGST to the State, so one cannot pay the other.' },
];

export const tfGstTemplate = tfTemplate({
  id: 'A03.tf-gst',
  conceptId: 'c7',
  difficulty: 'easy',
  items: GST_ITEMS,
  hints: ['Input tax is what the business pays; output tax is what it charges.'],
});

// ---------------------------------------------------------------- the invoice

export const numericGstInvoiceTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-gst-invoice', 'c7', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const { firm, customer } = pickCast(rng);
    const list = rng.step(20000, 300000, 10000);
    const pct = rng.pick([0, 5, 10, 20]);
    const t = pickTax(rng);
    const net = (list * (100 - pct)) / 100;
    const tax = taxOn(t, net);
    const answer = net + tax;
    const onList = taxOn(t, list);
    return numericBody({
      prompt: rich(`${firm} invoices ${customer} for goods. Find the total of the invoice.`, [
        table(['List price', 'Trade discount', 'GST'], [[rupees(list), pct === 0 ? 'None' : `${pct}%`, taxText(t)]]),
      ]),
      conventions: [GST_RATE, 'GST is charged on the price after trade discount.', WHOLE_ANSWER],
      hints: ['Take off any trade discount first.', t.intra ? 'Two taxes apply here, so the whole rate is twice the rate shown.' : 'Apply the rate to the price after any discount.'],
      working: [
        { title: 'Price', text: pct === 0 ? `No trade discount: ${rupees(net)}` : `${rupees(list)} less ${pct}% = ${rupees(net)}` },
        { title: 'GST', text: `${rupees(net)} × ${fullRate(t)}% = ${rupees(tax)}` },
        { title: 'Invoice', text: `${rupees(net)} + ${rupees(tax)} = ${rupees(answer)}` },
      ],
      explanation: `GST at ${fullRate(t)}% in all on ${rupees(net)} gives an invoice of ${rupees(answer)}.`,
      answer,
      errors: [
        pct === 0
          ? err(t.intra ? net + tax / 2 : net, t.intra ? 'Charged only one of the two taxes.' : 'Left out the GST.', 'The customer pays the price and all the tax on it.', true)
          : err(net + onList, 'Charged GST on the list price.', 'GST is charged on the price after trade discount.', true),
        err(net, 'Left out the GST.', 'The invoice shows the price and the tax.'),
        err(tax, 'Gave only the GST.', 'The invoice total is the price plus the tax.'),
        err(list + onList, 'Ignored the trade discount.', 'Trade discount comes off before anything else.'),
        ...(t.intra ? [err(net + tax / 2, 'Charged only one of the two taxes.', 'Both CGST and SGST are charged, each at the rate shown.')] : []),
      ],
    });
  },
  verify(q) {
    const r = q.prompt.tables?.[0]?.rows[0] ?? [];
    const list = readAmount(r[0]);
    const pct = r[1] === 'None' ? 0 : readAmount(r[1]);
    const rate = readAmount((r[2] ?? '').replace(/^\D+/, ''));
    const whole = /each/.test(r[2] ?? '') ? rate * 2 : rate;
    return near(q.answer, list * (1 - pct / 100) * (1 + whole / 100));
  },
};

// ---------------------------------------------------------------- entries

export const entryGstPurchaseTemplate = template(
  'A03.entry-gst-purchase',
  'c8',
  'medium',
  ['The purchase or expense takes the price without tax.', 'Tax paid goes to input accounts.'],
  (rng, c) => (rng.bool(0.7) ? deal.buyGst(value(rng), pickTax(rng), c.supplier, rng.bool()) : deal.rentWithGst(rng.step(10000, 120000, 1000), pickTax(rng))),
);

export const entryGstSaleTemplate = template(
  'A03.entry-gst-sale',
  'c8',
  'medium',
  ['The sale or income takes the price without tax.', 'Tax charged goes to output accounts.'],
  (rng, c) =>
    rng.pick([
      () => deal.sellGst(value(rng), pickTax(rng), c.customer, rng.bool()),
      () => deal.sellGst(value(rng), pickTax(rng), c.customer, rng.bool()),
      () => deal.commissionWithGst(rng.step(10000, 120000, 1000), pickTax(rng)),
      () => deal.sellCashDiscount(rng.step(40000, 400000, 40000), rng.pick([10, 20]), rng.pick([2, 5]), pickTax(rng)),
    ])(),
);

export const entryGstInclusiveTemplate = template(
  'A03.entry-gst-inclusive',
  'c8',
  'complex',
  ['The amount given already holds the tax.', 'Price = amount × 100 ÷ (100 + whole rate).'],
  (rng, c) => {
    const v = rng.step(20000, 400000, 20000);
    return rng.bool() ? deal.sellGstInclusive(v, pickTax(rng), c.customer) : deal.buyGstInclusive(v, pickTax(rng), c.supplier);
  },
);

export const entryGstReturnTemplate = template(
  'A03.entry-gst-return',
  'c8',
  'medium',
  ['A return undoes the tax as well as the price.', 'The party’s account takes the price and the tax together.'],
  (rng, c) => {
    const v = rng.step(5000, 100000, 1000);
    return rng.pick([
      () => deal.returnToSupplier(v, pickTax(rng), c.supplier),
      () => deal.returnFromCustomer(v, pickTax(rng), c.customer),
      () => deal.rebateDefective(v, pickTax(rng), c.customer),
    ])();
  },
);

export const entryGstReversalTemplate = template(
  'A03.entry-gst-reversal',
  'c8',
  'complex',
  ['These goods will never be sold onward, so the credit on them is given up.', 'The account debited takes the cost and the tax.'],
  (rng) => deal.inputReversal(rng.pick(['drawn', 'samples', 'fire'] as const), rng.step(5000, 80000, 1000), pickTax(rng)),
);

// ---------------------------------------------------------------- set-off

interface Ledger {
  outC: number;
  outS: number;
  outI: number;
  inC: number;
  inS: number;
  inI: number;
}

const SET_OFF_RULES = [
  'IGST credit is used first against IGST.',
  'CGST credit is used first against CGST and then against IGST; it cannot be used against SGST.',
  'SGST credit is used first against SGST and then against IGST; it cannot be used against CGST.',
  'In this question, IGST credit is used up before any CGST or SGST credit goes towards IGST.',
];

/**
 * Input CGST covers output CGST and the IGST short of its own credit, with some left over; SGST credit
 * falls short of SGST by more than that left-over, so setting one total against the other misleads.
 */
function drawLedger(rng: Rng): Ledger {
  const outC = rng.step(10000, 60000, 500);
  const outS = outC;
  const inS = outS - rng.step(7000, 9500, 500);
  const outI = rng.step(4000, 40000, 500);
  const inI = rng.step(1000, outI - 1000, 500);
  const inC = outC + (outI - inI) + rng.step(1000, 6000, 500);
  return { outC, outS, outI, inC, inS, inI };
}

/** How the credit is used. Independent of the printed answer: each tax is walked in the order of the rules. */
function creditWalk(l: Ledger) {
  const igstFromIgst = Math.min(l.inI, l.outI);
  const cgstFromCgst = Math.min(l.inC, l.outC);
  const sgstFromSgst = Math.min(l.inS, l.outS);
  const igstLeft = l.outI - igstFromIgst;
  const igstFromCgst = Math.min(l.inC - cgstFromCgst, igstLeft);
  const cgstCarried = l.inC - cgstFromCgst - igstFromCgst;
  return {
    igstFromIgst,
    cgstFromCgst,
    sgstFromSgst,
    igstFromCgst,
    cgstCarried,
    cashCgst: l.outC - cgstFromCgst,
    cashSgst: l.outS - sgstFromSgst,
    cashIgst: igstLeft - igstFromCgst,
  };
}

const ledgerRows = (l: Ledger) => [
  ['CGST', rupees(l.outC), rupees(l.inC)],
  ['SGST', rupees(l.outS), rupees(l.inS)],
  ['IGST', rupees(l.outI), rupees(l.inI)],
];

function ledgerOf(rows: string[][] | undefined): Ledger {
  const v = (r: number, c: number) => readAmount(rows?.[r]?.[c]);
  return { outC: v(0, 1), inC: v(0, 2), outS: v(1, 1), inS: v(1, 2), outI: v(2, 1), inI: v(2, 2) };
}

export const numericGstCashTemplate: Template<NumericQuestion> = {
  ...meta('A03.numeric-gst-cash', 'c9', 'numeric', 'complex', 3),
  generate(rng): Body<NumericQuestion> | null {
    const { firm } = pickCast(rng);
    const l = drawLedger(rng);
    const u = creditWalk(l);
    const answer = u.cashCgst + u.cashSgst + u.cashIgst;
    const pooled = l.outC + l.outS + l.outI - (l.inC + l.inS + l.inI);
    const netEach = l.outS - l.inS + (l.outI - l.inI);
    return numericBody({
      prompt: rich(`The GST balances of ${firm} for a month are below. Find the total to be paid in cash after using the input credit as far as the rules allow.`, [table(['Tax', 'Output tax', 'Input credit'], ledgerRows(l))]),
      conventions: [...SET_OFF_RULES, WHOLE_ANSWER],
      hints: ['Set each credit against its own tax first.', 'Spare CGST credit can go to IGST but never to SGST.'],
      working: [
        { title: 'CGST', text: `Credit ${rupees(l.inC)} clears ${rupees(l.outC)}, leaving ${rupees(l.inC - l.outC)} spare.` },
        { title: 'IGST', text: `${rupees(l.outI)} − ${rupees(l.inI)} = ${rupees(l.outI - l.inI)}, all covered by spare CGST credit.` },
        { title: 'SGST', text: `${rupees(l.outS)} − ${rupees(l.inS)} = ${rupees(u.cashSgst)} in cash.` },
      ],
      explanation: `Cash paid is ${rupees(answer)}. Spare CGST credit of ${rupees(u.cgstCarried)} is carried forward, because it cannot pay SGST.`,
      answer,
      errors: [
        err(pooled, 'Set the total credit against the total tax.', 'Each credit has its own uses; CGST credit cannot pay SGST.', true),
        err(netEach, 'Did not use the spare CGST credit against IGST.', 'CGST credit left after CGST goes to IGST.'),
        err(l.outC + l.outS + l.outI, 'Ignored the input credit.', 'Only what the credit cannot cover is paid in cash.'),
      ],
    });
  },
  verify(q) {
    const l = ledgerOf(q.prompt.tables?.[0]?.rows);
    const spare = Math.max(l.inC - l.outC, 0);
    const igst = Math.max(l.outI - l.inI - spare, 0);
    const sgst = Math.max(l.outS - l.inS, 0);
    const cgst = Math.max(l.outC - l.inC, 0);
    return near(q.answer, igst + sgst + cgst);
  },
};

function setOffLines(l: Ledger, u: ReturnType<typeof creditWalk>): EntryLine[] {
  const creditC = u.cgstFromCgst + u.igstFromCgst;
  return [
    line(AC.outputCgst, 'dr', u.cgstFromCgst),
    line(AC.outputSgst, 'dr', u.sgstFromSgst),
    line(AC.outputIgst, 'dr', u.igstFromIgst + u.igstFromCgst),
    line(AC.inputCgst, 'cr', creditC),
    line(AC.inputSgst, 'cr', u.sgstFromSgst),
    line(AC.inputIgst, 'cr', l.inI),
  ];
}

export const entryGstSetOffTemplate: Template<EntryQuestion> = {
  ...meta('A03.entry-gst-set-off', 'c9', 'entry', 'complex', 3),
  generate(rng): Body<EntryQuestion> | null {
    const { firm } = pickCast(rng);
    const l = drawLedger(rng);
    const u = creditWalk(l);
    const answer = setOffLines(l, u);
    const pooledCgst = u.cgstFromCgst + u.igstFromCgst + u.cgstCarried;
    return entryBody(rng, {
      prompt: rich(`The GST balances of ${firm} for a month are below. Pass the journal entry for using the input credit against the output tax, as far as the rules allow.`, [table(['Tax', 'Output tax', 'Input credit'], ledgerRows(l))]),
      conventions: [...SET_OFF_RULES, 'Record only the use of the credit, not the later payment in cash.', WHOLE],
      hints: ['Debit the output accounts with the tax cleared.', 'Credit the input accounts with the credit used.'],
      working: [
        { title: 'Credit used', text: `CGST ${rupees(u.cgstFromCgst)} against CGST and ${rupees(u.igstFromCgst)} against IGST; SGST ${rupees(u.sgstFromSgst)}; IGST ${rupees(u.igstFromIgst)}.` },
        { title: 'Entry', text: describeLines(answer, rupees) },
      ],
      explanation: `Output accounts fall as the liability is cleared and input accounts fall as the credit is used. ${rupees(u.cgstCarried)} of CGST credit stays unused, because it cannot pay SGST.`,
      answer,
      narration: 'Being input tax credit used against output tax.',
      distractors: [AC.bank],
      errors: [
        err(
          [
            line(AC.outputCgst, 'dr', u.cgstFromCgst),
            line(AC.outputSgst, 'dr', u.sgstFromSgst + Math.min(u.cgstCarried, u.cashSgst)),
            line(AC.outputIgst, 'dr', u.igstFromIgst + u.igstFromCgst),
            line(AC.inputCgst, 'cr', pooledCgst - (u.cgstCarried - Math.min(u.cgstCarried, u.cashSgst))),
            line(AC.inputSgst, 'cr', u.sgstFromSgst),
            line(AC.inputIgst, 'cr', l.inI),
          ],
          'Used spare CGST credit against SGST.',
          'CGST goes to the Centre and SGST to the State, so CGST credit cannot pay SGST.',
          true,
        ),
        err(
          [
            line(AC.outputCgst, 'dr', u.cgstFromCgst),
            line(AC.outputSgst, 'dr', u.sgstFromSgst),
            line(AC.outputIgst, 'dr', l.inI),
            line(AC.inputCgst, 'cr', u.cgstFromCgst),
            line(AC.inputSgst, 'cr', u.sgstFromSgst),
            line(AC.inputIgst, 'cr', l.inI),
          ],
          'Did not use the spare CGST credit against IGST.',
          'CGST credit left after CGST goes towards IGST.',
        ),
      ],
    });
  },
  verify(q) {
    const l = ledgerOf(q.prompt.tables?.[0]?.rows);
    const spare = l.inC - l.outC;
    const toIgst = Math.min(spare, l.outI - l.inI);
    return entryOk(q, [
      line(AC.outputCgst, 'dr', l.outC),
      line(AC.outputSgst, 'dr', l.inS),
      line(AC.outputIgst, 'dr', l.inI + toIgst),
      line(AC.inputCgst, 'cr', l.outC + toIgst),
      line(AC.inputSgst, 'cr', l.inS),
      line(AC.inputIgst, 'cr', l.inI),
    ]);
  },
};

// ---------------------------------------------------------------- a GST journal

const SET_ID = 'A03.set-journalise-gst';

export const setJournaliseGstTemplate: Template<SetQuestion> = {
  ...meta(SET_ID, 'c8', 'set', 'complex', 16),
  generate(rng, ctx): Body<SetQuestion> | null {
    const c = pickCast(rng);
    const bought = rng.step(50000, 300000, 1000);
    const buyTax = pickTax(rng, true);
    const returned = rng.step(2000, Math.floor(bought / 5000) * 1000, 1000);
    const sellTax = pickTax(rng, false);
    const machine = rng.step(100000, 500000, 10000);
    const machineTax = pickTax(rng, true);
    const machinePaid = rng.step(50000, Math.floor(machine / 20000) * 10000, 10000);
    const specs: [number, Spec][] = [
      [2, deal.buyGst(bought, buyTax, c.supplier, true)],
      [5, deal.returnToSupplier(returned, buyTax, c.supplier)],
      [8, deal.sellGst(rng.step(50000, 300000, 1000), sellTax, c.customer, true)],
      [11, deal.rentWithGst(rng.step(10000, 60000, 1000), pickTax(rng, true))],
      [14, deal.commissionWithGst(rng.step(10000, 60000, 1000), pickTax(rng, true))],
      [18, deal.inputReversal('drawn', rng.step(2000, 20000, 1000), buyTax)],
      [22, deal.machineWithGst(machine, machineTax, machinePaid, c.supplier)],
      [27, deal.sellGstInclusive(rng.step(20000, 200000, 20000), pickTax(rng, true), c.customer)],
    ];
    const items = specs.map(([day, s], i) => setItem(rng, SET_ID, ctx.seed, i + 1, s, `${day} May`, 'complex', 'c8'));
    if (items.some((x) => x === null)) return null;
    return {
      prompt: rich(`Journalise the following transactions of ${c.firm}.`),
      conventions: partConventions(specs.map(([, x]) => x)),
      hints: ['Keep the price and the tax apart in every part.', 'Buying gives input tax and selling gives output tax; returns and goods taken out reverse them.'],
      working: [{ title: 'Method', text: 'Find the price without tax, work out the tax, then decide whether it is input or output, and whether it arises or reverses.' }],
      explanation: 'The party or the bank always takes the full amount; the price and the tax are shown apart.',
      items: items as EntryQuestion[],
    };
  },
  verify(q) {
    return (
      q.items.length === 8 &&
      q.items.every((it) => {
        if (it.kind !== 'entry') return false;
        const expected = readPrompt(it.prompt.text);
        return expected !== null && entryOk(it, expected);
      }) &&
      sumOf(q.items.map((i) => i.marks)) === q.marks
    );
  },
};

export const gstTemplates: Template[] = [
  mcqWhichTaxTemplate,
  tfGstTemplate,
  numericGstInvoiceTemplate,
  entryGstPurchaseTemplate,
  entryGstSaleTemplate,
  entryGstReturnTemplate,
  entryGstInclusiveTemplate,
  entryGstReversalTemplate,
  numericGstCashTemplate,
  entryGstSetOffTemplate,
  setJournaliseGstTemplate,
];
