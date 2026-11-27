/**
 * L14 tax changes after the contract (concept c7, Section 64A). The tax rates in these questions are
 * assumed figures that belong to each scenario; none of them states a rate in force, so none comes
 * from the facts module.
 */
import type { NumericQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ACT, WHOLE, bankMcq, err, meta, numericBody, pickVars, rupees, rupeesIn, type Body, type McqScenario } from './L14.shared';

export const TAX_ASSUMED = 'The tax rates are assumed figures for this question.';
export const TAX_APPLIES = 'The contract shows no different intention, and the change in the tax applies to this sale.';

/** Assumed [old, new] rate pairs in percent, the rise or the fall. */
const RATES: readonly [number, number][] = [
  [6, 10],
  [8, 12],
  [5, 9],
  [10, 14],
  [4, 7],
];

export const numTaxChangeTemplate: Template<NumericQuestion> = {
  ...meta('L14.num-tax-change', 'c7', 'numeric', 'medium', 2),
  generate(rng): Body<NumericQuestion> | null {
    const v = pickVars(rng);
    const value = rng.step(2, 20, 1) * 100000;
    const [low, high] = rng.pick(RATES);
    const variant = rng.pick(['rise', 'fall', 'imposed', 'remitted'] as const);
    const conventions = [ACT, TAX_APPLIES, TAX_ASSUMED, WHOLE];
    const hints = ['Section 64A: an imposed or increased tax is added to the price; a decreased or remitted tax is taken off it.', 'Move the price only by the change in the tax, measured on the value before tax.'];
    if (variant === 'rise' || variant === 'fall') {
      const [was, now] = variant === 'rise' ? [low, high] : [high, low];
      const oldTax = (value * was) / 100;
      const price = value + oldTax;
      const newTax = (value * now) / 100;
      const change = Math.abs(newTax - oldTax);
      const answer = value + newTax;
      const word = variant === 'rise' ? 'raised' : 'cut';
      const sign = variant === 'rise' ? '+' : '−';
      return numericBody({
        prompt: rich(
          `${v.S} agreed to sell ${v.G} to ${v.B} tax-paid, at a contract price of ${rupees(price)}: a value of ${rupees(value)} and a tax on the sale of goods of ${was}% on that value, which was chargeable at the time. Before delivery, the tax on these goods was ${word} to ${now}%. How much must ${v.B} pay ${v.S}?`,
        ),
        conventions,
        hints,
        working: [
          { title: 'The tax now', text: `${now}% of ${rupees(value)} = ${rupees(newTax)}` },
          { title: 'The change in the tax', text: `${rupees(Math.max(newTax, oldTax))} − ${rupees(Math.min(newTax, oldTax))} = ${rupees(change)}` },
          { title: 'Adjust the contract price', text: `${rupees(price)} ${sign} ${rupees(change)} = ${rupees(answer)}` },
        ],
        explanation: `Under Section 64A(1), ${variant === 'rise' ? `${v.S} may add` : `${v.B} may deduct`} an amount equal to the change in the tax: ${rupees(answer)}.`,
        answer,
        errors: [
          err(variant === 'rise' ? price + (price * (now - was)) / 100 : price - (price * (was - now)) / 100, 'Applied the change in the rate to the tax-paid price.', 'The tax is charged on the value before tax, so the change in the rate applies to that value.', true),
          err(price, 'Left the contract price alone.', 'Section 64A(1) moves a tax-paid price by the change in the tax, unless the contract shows a different intention.'),
          err(variant === 'rise' ? price - change : price + change, 'Moved the price the wrong way.', 'A rise in the tax is added to the price, and a fall is taken off it.'),
          err(price + newTax, 'Added the whole of the new tax.', 'The contract price already carries the old tax, so only the change is adjusted.'),
        ],
      });
    }
    if (variant === 'imposed') {
      const price = value;
      const tax = (price * high) / 100;
      const answer = price + tax;
      return numericBody({
        prompt: rich(
          `${v.S} agreed to sell ${v.G} to ${v.B} for ${rupees(price)}, without any stipulation as to the payment of tax. No tax was chargeable on these goods at the time. Before delivery, a new tax on the sale of these goods was imposed at ${high}% of the contract price. How much must ${v.B} pay ${v.S}?`,
        ),
        conventions,
        hints,
        working: [
          { title: 'The new tax', text: `${high}% of ${rupees(price)} = ${rupees(tax)}` },
          { title: 'Add it to the contract price', text: `${rupees(price)} + ${rupees(tax)} = ${rupees(answer)}` },
        ],
        explanation: `Under Section 64A(1), ${v.S} may add the new tax to the contract price and recover it: ${rupees(answer)}.`,
        answer,
        errors: [
          err(price, 'Left the contract price alone.', 'Section 64A(1) lets the seller add a tax imposed after the contract, unless the contract shows a different intention.', true),
          err(price - tax, 'Moved the price the wrong way.', 'An imposed tax is added to the price.'),
          err(price + (price * high) / (100 + high), 'Treated the contract price as including the tax.', 'No tax was chargeable when the contract was made, so the price carries none.'),
        ],
      });
    }
    const tax = (value * high) / 100;
    const price = value + tax;
    return numericBody({
      prompt: rich(
        `${v.S} agreed to sell ${v.G} to ${v.B} tax-paid, at a contract price of ${rupees(price)}: a value of ${rupees(value)} and a tax on the sale of goods of ${high}% on that value, which was chargeable at the time. Before delivery, the tax on these goods was remitted in full. How much must ${v.B} pay ${v.S}?`,
      ),
      conventions,
      hints,
      working: [
        { title: 'The tax remitted', text: `${high}% of ${rupees(value)} = ${rupees(tax)}` },
        { title: 'Deduct it from the contract price', text: `${rupees(price)} − ${rupees(tax)} = ${rupees(value)}` },
      ],
      explanation: `Under Section 64A(1), ${v.B} may deduct the remitted tax from the contract price: ${rupees(value)}.`,
      answer: value,
      errors: [
        err(price, 'Left the contract price alone.', 'Section 64A(1) lets the buyer deduct a tax remitted after the contract, unless the contract shows a different intention.', true),
        err(price - (price * high) / 100, 'Applied the rate to the tax-paid price.', 'The tax was charged on the value before tax, so that is the amount to take off.'),
        err(price + tax, 'Moved the price the wrong way.', 'A remitted tax is taken off the price.'),
      ],
    });
  },
  verify(q) {
    const t = q.prompt.text;
    const rs = [...t.matchAll(/(\d+)%/g)].map((m) => Number(m[1]));
    const amounts = rupeesIn(t);
    if (/without any stipulation/.test(t)) {
      const [price] = amounts;
      const [rate] = rs;
      return price !== undefined && rate !== undefined && /No tax was chargeable/.test(t) && Math.abs(q.answer - (price * (100 + rate)) / 100) < 1e-6;
    }
    const [price, value] = amounts;
    const [was, now] = rs;
    if (price === undefined || value === undefined || was === undefined) return false;
    if (Math.abs(price - (value * (100 + was)) / 100) > 1e-6) return false;
    if (/remitted in full/.test(t)) return Math.abs(q.answer - value) < 1e-6;
    if (now === undefined) return false;
    // By the adjustment: the contract price moved by the change in the tax.
    const moved = price + (value * (now - was)) / 100;
    return (/raised/.test(t) ? now > was : /cut/.test(t) && now < was) && Math.abs(q.answer - moved) < 1e-6;
  },
};

export const TAX_ASK = 'What is the effect on the contract price?';

export const TAX_KEY: Record<string, string> = {
  rise: '{S} may add the increase in the tax to the price and recover it',
  fall: '{B} may deduct the decrease in the tax from the price',
  imposed: '{S} may add the new tax to the price and recover it',
  remitted: '{B} may deduct the remitted tax from the price',
  firm: 'No adjustment, because the contract shows a different intention',
  income: 'No adjustment, because Section 64A does not cover a tax on income',
  before: 'No adjustment, because the change came before the contract was made',
};

const SALE_TAX = 'a tax on the sale of these goods';

export const TAX_SCENARIOS: McqScenario[] = [
  {
    id: 'rise',
    text: `{S} agreed to sell {G} to {B} at {P}, tax-paid, when ${SALE_TAX} was chargeable. Before delivery the rate of that tax was increased, and the increased tax is payable on this sale.`,
    rule: 'Under Section 64A(1), if a tax is increased after a tax-paid contract so that the increased tax is paid or payable, the seller may add an equal amount to the contract price and recover it.',
    wrong: [
      err('No adjustment, because the price was agreed as tax-paid', 'Thought tax-paid fixes the price.', 'Unless a different intention appears, the Act moves a tax-paid price by the change in the tax.', true),
      err('{B} may deduct the increase from the price', 'Moved the price the wrong way.', 'A rise is added to the price, and only a fall is deducted.'),
      err('The contract is void because its basis has changed', 'Treated a tax change as ending the contract.', 'The Act adjusts the price and leaves the contract standing.'),
    ],
  },
  {
    id: 'fall',
    text: `{S} agreed to sell {G} to {B} at {P}, tax-paid, when ${SALE_TAX} was chargeable. Before delivery the rate of that tax was decreased, and only the decreased tax is payable on this sale.`,
    rule: 'Under Section 64A(1), if a tax is decreased after a tax-paid contract so that only the decreased tax is paid or payable, the buyer may deduct an equal amount from the contract price.',
    wrong: [
      err('No adjustment: {S} keeps the saving, because the price was agreed as tax-paid', 'Let the seller keep the saving.', 'Unless a different intention appears, the buyer may deduct the decrease.', true),
      err('{S} may add the decrease to the price', 'Moved the price the wrong way.', 'A fall in the tax is taken off the price.'),
      err('{S} and {B} share the saving equally', 'Split the change.', 'The Act gives the whole decrease to the buyer.'),
    ],
  },
  {
    id: 'imposed',
    text: `{S} agreed to sell {G} to {B} at {P}, without any stipulation as to the payment of tax, when no tax was chargeable on them. Before delivery, ${SALE_TAX} was imposed, and it is payable on this sale.`,
    rule: 'Under Section 64A(1), if a tax is imposed after a contract made without stipulation as to tax, where none was chargeable, the seller may add the tax to the contract price and recover it.',
    wrong: [
      err('No adjustment, because the contract said nothing about tax', 'Read silence as the seller taking the risk.', 'Silence is exactly the case the section covers, where no tax was chargeable at the time.', true),
      err('{S} must bear the tax, because it is charged on the sale', 'Thought the seller always carries the tax.', 'The Act lets the seller pass on the tax by adding it to the price.'),
      err('{S} and {B} share the tax equally', 'Split the change.', 'The Act lets the seller add the whole of the tax.'),
    ],
  },
  {
    id: 'remitted',
    text: `{S} agreed to sell {G} to {B} at {P}, tax-paid, when ${SALE_TAX} was chargeable. Before delivery that tax was remitted in full, and no tax is payable on this sale.`,
    rule: 'Under Section 64A(1), if a tax is remitted after a tax-paid contract so that no tax is paid or payable, the buyer may deduct the remitted tax from the contract price.',
    wrong: [
      err('No adjustment: {S} keeps the saving, because the price was agreed as tax-paid', 'Let the seller keep the saving.', 'Unless a different intention appears, the buyer may deduct the tax remitted.', true),
      err('The contract is void because no tax is now due', 'Treated a tax change as ending the contract.', 'The Act adjusts the price and leaves the contract standing.'),
      err('{S} may add the remitted tax to the price', 'Moved the price the wrong way.', 'A remitted tax is taken off the price.'),
    ],
  },
  {
    id: 'firm',
    text: `{S} agreed to sell {G} to {B} at {P}, with a term that the price is firm and will not change whatever happens to any tax. Before delivery, the rate of ${SALE_TAX} was increased.`,
    rule: 'Section 64A(1) applies only unless a different intention appears from the terms of the contract, and a term fixing the price against tax changes shows that intention.',
    wrong: [
      err('{S} may add the increase in the tax to the price and recover it', 'Applied Section 64A over the terms of the contract.', 'The section gives way where a different intention appears from the terms of the contract.', true),
      err('The term is void, because Section 64A cannot be excluded', 'Thought the section overrides the contract.', 'The section opens with the words unless a different intention appears from the terms of the contract.'),
      err('{B} may deduct the increase from the price', 'Moved the price the wrong way.', 'A rise is never deducted from the price, and here the price is fixed.'),
    ],
  },
  {
    id: 'income',
    text: '{S} agreed to sell {G} to {B} at {P}, tax-paid. Before delivery, the rate of income tax on the profits of {S} was increased.',
    rule: 'Section 64A(2) covers only a duty of customs or excise on goods and a tax on the sale or purchase of goods. A tax on the income of the seller is outside it.',
    wrong: [
      err('{S} may add the increase in the tax to the price and recover it', 'Applied Section 64A to every tax.', 'Section 64A(2) lists the taxes covered, and a tax on income is not among them.', true),
      err('{B} may deduct the increase from the price', 'Moved the price the wrong way.', 'The section does not apply at all, so there is nothing to deduct.'),
      err('{S} and {B} share the tax equally', 'Split the change.', 'The tax is on the income of the seller and does not touch the price.'),
    ],
  },
  {
    id: 'before',
    text: `{S} agreed on 8 July 2026 to sell {G} to {B} at {P}, tax-paid, with delivery on 20 July 2026. The rate of ${SALE_TAX} had been increased on 1 July 2026, and nothing about the tax has changed since 8 July 2026.`,
    rule: 'Section 64A(1) applies to a tax imposed, increased, decreased or remitted after the making of the contract. A change before the contract is already in the agreed price.',
    wrong: [
      err('{S} may add the increase in the tax to the price and recover it', 'Overlooked the timing of the change.', 'The section covers only changes after the contract is made.', true),
      err('{B} may deduct the increase from the price', 'Moved the price the wrong way.', 'The section does not apply at all, so there is nothing to deduct.'),
      err('The contract is void because the tax had changed', 'Treated a tax change as ending the contract.', 'The parties contracted at the rate then in force.'),
    ],
  },
];

export const mcqTaxPositionTemplate = bankMcq({
  id: 'L14.mcq-tax-position',
  conceptId: 'c7',
  difficulty: 'complex',
  ask: TAX_ASK,
  scenarios: TAX_SCENARIOS,
  key: TAX_KEY,
  version: 2,
  hints: ['Did the change come after the contract, and is it a tax that Section 64A(2) covers?', 'Does any term of the contract show a different intention?'],
});

export const taxTemplates: Template[] = [numTaxChangeTemplate, mcqTaxPositionTemplate] as Template[];
