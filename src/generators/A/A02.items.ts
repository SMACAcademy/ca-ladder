/**
 * A02 item banks: expenditures and receipts with their class, the reason for it and the
 * misconception that puts them in the other class, plus an independent keyword classifier used by
 * `verify` (it never reads the banks).
 */
import type { Rng } from '../rng';

export type ItemClass = 'capex' | 'revex' | 'caprec' | 'revrec';

export interface Item {
  text: string;
  cls: ItemClass;
  /** Why the item belongs to its class. */
  reason: string;
  /** The misconception that puts it in the other class. */
  trap: string;
  /** A classic confusion: may serve as the key mistake. */
  key?: true;
  /** Amount range in rupees: [min, max, step]. */
  range: [number, number, number];
}

const item = (cls: ItemClass, text: string, reason: string, trap: string, range: [number, number, number], key?: true): Item =>
  key ? { cls, text, reason, trap, range, key } : { cls, text, reason, trap, range };

export const CAPEX: Item[] = [
  item('capex', 'Price paid for a new delivery van', 'It buys an asset that will serve the business for several years.', 'Treated the purchase of a fixed asset as a running expense.', [400000, 900000, 10000]),
  item('capex', 'Installation charges for a new packing machine', 'Costs of bringing an asset to working condition are part of its cost.', 'Treated installation charges as a running expense because no asset is bought with them.', [8000, 40000, 1000], true),
  item('capex', 'Legal fees and stamp duty on buying a plot of land', 'Costs of acquiring an asset form part of its cost.', 'Charged the costs of acquiring land to profit because they are paid to outsiders.', [20000, 120000, 5000], true),
  item('capex', 'Cost of adding an extra storey to the office building', 'It enlarges the building and brings benefit for many years.', 'Treated the enlargement of a building as a repair.', [500000, 1500000, 50000], true),
  item('capex', 'Overhaul of a second-hand lathe, bought this month, before it is first used', 'Spending that makes a newly bought asset ready for use is part of its cost.', 'Treated the overhaul as a repair, though it makes a newly bought asset usable.', [15000, 60000, 1000], true),
  item('capex', 'Wages paid to the firm’s own workers for installing a new machine', 'Wages spent on installing an asset are part of its cost, even when paid to the firm’s own staff.', 'Treated all wages as revenue expenditure.', [5000, 30000, 1000], true),
  item('capex', 'Replacing hand-operated looms with power looms that double output', 'It raises the earning capacity of the business for years.', 'Treated a replacement that raises capacity as a repair.', [300000, 900000, 10000]),
  item('capex', 'Freight and transit insurance on a new generator for the factory', 'Costs of bringing an asset to its place of use are part of its cost.', 'Treated freight on an asset like freight on goods bought for resale.', [6000, 30000, 1000], true),
  item('capex', 'Cost of a five-year accounting software licence', 'It buys an intangible asset whose benefit lasts several years.', 'Treated an asset without physical form as an expense.', [50000, 200000, 5000]),
];

export const REVEX: Item[] = [
  item('revex', 'Repairs to the delivery van after a breakdown', 'It only restores the van to its earlier working condition.', 'Treated a repair to a fixed asset as capital expenditure.', [5000, 40000, 1000], true),
  item('revex', 'Annual servicing of the packing machine', 'Routine maintenance keeps the machine working; it adds no new benefit.', 'Treated any spending on a fixed asset as capital.', [4000, 20000, 1000], true),
  item('revex', 'Repainting the factory walls to keep them in their usual condition', 'It maintains the building; it does not enlarge or improve it.', 'Took a large spend on a building to be capital.', [30000, 150000, 5000], true),
  item('revex', 'Wages paid to factory workers for producing goods', 'Production wages are a cost of earning this year’s revenue.', 'Confused production wages with wages for installing an asset.', [100000, 600000, 10000]),
  item('revex', 'Insurance premium on the factory building for the year', 'It buys cover for one year only.', 'Took a payment linked to a fixed asset as capital.', [8000, 40000, 1000], true),
  item('revex', 'Fuel for the delivery van', 'It is used up in the course of the year’s operations.', 'Linked the running cost of a van to the van itself.', [20000, 90000, 1000]),
  item('revex', 'Carriage paid on goods bought for resale', 'It is part of the cost of the goods traded this year.', 'Treated carriage on goods like carriage on a fixed asset.', [5000, 30000, 1000], true),
  item('revex', 'Replacing a worn-out tyre of a goods truck', 'It restores the truck to its usual working condition; it does not improve it.', 'Took the replacement of a worn part as an improvement.', [8000, 25000, 1000], true),
  item('revex', 'Purchase of goods for resale', 'Goods bought for resale are part of the year’s trading.', 'Treated a large purchase as capital because of its size.', [200000, 900000, 10000], true),
  item('revex', 'Shop rent for the year', 'Rent buys the use of the shop for one year.', 'Treated rent as capital because it concerns premises.', [60000, 240000, 6000]),
];

export const CAPREC: Item[] = [
  item('caprec', 'Proceeds from selling an old delivery van', 'It comes from selling a fixed asset, not from trading.', 'Treated money from selling a fixed asset as income from operations.', [50000, 250000, 5000], true),
  item('caprec', 'A loan received from a bank', 'It creates a liability that must be repaid; it is not income.', 'Treated borrowed money as income because it raises the cash balance.', [200000, 1000000, 50000], true),
  item('caprec', 'Additional capital brought in by the proprietor', 'It is the owner’s investment, not income earned by the business.', 'Treated the owner’s investment as income.', [100000, 500000, 10000]),
  item('caprec', 'Insurance claim received for a machine destroyed by fire', 'It makes good part of the value of a fixed asset.', 'Treated every insurance claim as revenue.', [60000, 300000, 5000], true),
  item('caprec', 'Proceeds from selling a plot of land held as a fixed asset', 'It comes from selling a fixed asset, not from trading.', 'Treated a large one-off sale as income from operations.', [300000, 1500000, 50000]),
];

export const REVREC: Item[] = [
  item('revrec', 'Interest received on fixed deposits', 'It is income earned in the normal course of the year.', 'Treated interest as capital because the deposit is an investment.', [5000, 60000, 1000], true),
  item('revrec', 'Rent received from subletting part of the shop', 'It is income earned during the year.', 'Linked the rent to the premises and treated it as capital.', [24000, 120000, 6000]),
  item('revrec', 'Commission received on orders arranged for another firm', 'It is income earned from the firm’s services.', 'Treated income that is not from sales as capital.', [10000, 80000, 1000]),
  item('revrec', 'Dividend received on shares held as an investment', 'It is income from an investment; the shares themselves stay as the investment.', 'Treated income from an investment as part of the investment.', [5000, 50000, 1000], true),
  item('revrec', 'Insurance claim received for stock destroyed by fire', 'It makes good a loss of goods held for sale, which is a revenue loss.', 'Treated every insurance claim as capital.', [20000, 150000, 5000], true),
  item('revrec', 'Discount received from a supplier for prompt payment', 'It is a gain from the year’s trading.', 'Did not see a discount received as income.', [2000, 15000, 500]),
  item('revrec', 'Bad debts recovered on debts written off in an earlier year', 'The loss was charged against revenue when written off, so the recovery is a revenue gain.', 'Thought the recovery of an old debt is a capital receipt.', [5000, 40000, 1000], true),
];

export const CLASS_LABEL: Record<ItemClass, string> = {
  capex: 'Capital expenditure',
  revex: 'Revenue expenditure',
  caprec: 'Capital receipt',
  revrec: 'Revenue receipt',
};

/** The class an item is mistaken for. */
export const OTHER: Record<ItemClass, ItemClass> = { capex: 'revex', revex: 'capex', caprec: 'revrec', revrec: 'caprec' };

/** An amount for the item from its range. */
export const amountFor = (rng: Rng, it: Item) => rng.step(it.range[0], it.range[1], it.range[2]);

// ---------------------------------------------------------------- independent classifier

const PATTERNS: [ItemClass, RegExp][] = [
  ['capex', /new delivery van|installation charges|stamp duty|extra storey|second-hand lathe|for installing a new machine|power looms|transit insurance on a new generator|software licence/i],
  ['revex', /repairs to the delivery van|annual servicing|repainting|for producing goods|insurance premium|fuel for|carriage paid on goods|worn-out tyre|purchase of goods for resale|shop rent/i],
  ['caprec', /selling an old delivery van|loan received|capital brought in|machine destroyed|selling a plot of land/i],
  ['revrec', /interest received|rent received|commission received|dividend received|stock destroyed|discount received|bad debts recovered/i],
];

/** The single class whose keywords match the text; undefined when none or more than one match. */
export function classify(text: string): ItemClass | undefined {
  const hits = PATTERNS.filter(([, re]) => re.test(text)).map(([c]) => c);
  return hits.length === 1 ? hits[0] : undefined;
}
