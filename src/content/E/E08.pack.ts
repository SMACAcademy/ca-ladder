/**
 * E08 Markets, revenue concepts and price determination: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Paper 4 conventions: elasticity is stated as a
 * positive number; MR = AR × (e − 1) ÷ e; curves are given in words, schedules or straight-line
 * equations, never as a picture to read. No dated figure is used, so nothing here goes through facts.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E08';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Market, price and value',
    oneLiner: 'A market is all the buyers and sellers who influence a price; price is exchange value in money, and economics is concerned with exchange value.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c2',
    title: 'Classification of markets',
    oneLiner: 'Markets are product or factor markets, classed by area, time, nature of transaction, regulation, volume of business and competition.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'The four market structures',
    oneLiner: 'Perfect competition, monopolistic competition, oligopoly and monopoly differ in sellers, product differentiation, elasticity and control over price.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Total, average and marginal revenue',
    oneLiner: 'TR = P × Q, AR = TR ÷ Q = P, and MR is the change in TR from one more unit; with a falling price MR lies below AR.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Revenue and price elasticity',
    oneLiner: 'MR = AR × (e − 1) ÷ e: MR is positive above unit elasticity, zero at it, where TR peaks, and negative below it.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Behavioural principles of a firm',
    oneLiner: 'A firm shuts down if revenue does not cover variable cost, and otherwise maximises profit by producing where MR = MC.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Equilibrium price',
    oneLiner: 'The market clears where quantity demanded equals quantity supplied; a surplus pushes price down and a shortage pushes it up.',
    links: ['c1', 'c8'],
  },
  {
    id: 'c8',
    title: 'Shifts of demand and supply',
    oneLiner: 'One shift moves price and quantity predictably; with two shifts together, one of price and quantity is certain and the other depends on sizes.',
    links: ['c7', 'c4'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E08:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A firm sells 20 units at ₹ 60 each. To sell 21 units, it must cut the price of all units to ₹ 59. What is the marginal revenue of the 21st unit?' },
    conventions: ['One price applies to all units sold.'],
    hints: ['Compare total revenue before and after.'],
    working: [{ title: 'Marginal revenue', text: '21 × ₹ 59 − 20 × ₹ 60 = ₹ 1,239 − ₹ 1,200 = ₹ 39' }],
    explanation: 'The extra unit brings in ₹ 59, but the 20 earlier units each lose ₹ 1, so MR is ₹ 39.',
    options: [
      { id: 'a', text: '₹ 59' },
      { id: 'b', text: '₹ 39' },
      { id: 'c', text: '₹ 1,239' },
      { id: 'd', text: '₹ 79' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the new price as MR.', why: 'The price cut also hits the 20 earlier units, so ₹ 20 must come off.', key: true },
      { value: 'c', mistake: 'Stopped at the new total revenue.', why: 'MR is the change in total revenue.' },
      { value: 'd', mistake: 'Added the loss on earlier units.', why: 'The loss reduces revenue, so it is deducted.' },
    ],
  },
  {
    id: 'lesson:E08:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Demand for a good rises and its supply falls, sizes not stated. What can be said for certain?' },
    conventions: ['Other things remain equal apart from the change stated.'],
    hints: ['Which way does each shift push price? Which way does each push quantity?'],
    working: [{ title: 'Each shift', text: 'More demand and less supply both push price up; they pull quantity opposite ways.' }],
    explanation: 'When demand and supply shift in opposite directions, the direction of price is certain and quantity depends on which shift is larger.',
    options: [
      { id: 'a', text: 'Quantity rises; the change in price cannot be told' },
      { id: 'b', text: 'Price rises and quantity falls' },
      { id: 'c', text: 'Price falls; the change in quantity cannot be told' },
      { id: 'd', text: 'Price rises; the change in quantity cannot be told' },
    ],
    answer: 'd',
    errors: [
      { value: 'b', mistake: 'Assumed the supply shift is the larger.', why: 'Quantity falls only if the fall in supply is the larger shift, and sizes are not stated.', key: true },
      { value: 'a', mistake: 'Swapped what is certain and what is uncertain.', why: 'Both shifts push price up, so price is the certain one.' },
      { value: 'c', mistake: 'Got the direction of price wrong.', why: 'More demand and less supply both raise price.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**What a market really is**',
      'Rekha sells a used scooter through a classified advertisement to a buyer in another town. They never stand in the same shop, yet there is a market: a buyer, a seller, a good, some bargaining, knowledge of what such scooters fetch, and one agreed price.',
      '',
      '• **Market**: all the buyers and sellers of a good or service who influence its price. No fixed place is needed.',
      '• **Free and economic goods**: free goods, such as sunlight, are abundant and have no price. Economic goods are scarce, have an opportunity cost and command a price.',
      '• **Value**: value in use is usefulness; value in exchange is what a thing commands in other goods, or in David Ricardo’s words, command over commodities in general. Economics is concerned with exchange value, and price is exchange value expressed in money. Sentimental value has no standing in a market.',
      '• **Five elements**: buyers and sellers; a product or service; bargaining for a price; knowledge about market conditions; one price for the product at a given time.',
      '',
      'The type of market depends on the nature of the commodity, the size of production and the extent of demand.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'How markets are classified (product markets sell goods to households; factor markets sell resources to firms)',
      head: ['Basis', 'Types', 'What decides it'],
      rows: [
        ['Geographical area', 'Local, regional, national, international', 'How far buyers and sellers reach; bulky goods stay local, and high-value goods of small bulk travel. The basis is now more or less out of date, as even highly perishable goods reach international markets'],
        ['Time', 'Very short period, short period, long period, very long (secular) period', 'The time element, conceived by Alfred Marshall: how far supply can adjust: fixed; through variable factors; through all factors (normal price); with slow change in population and capital'],
        ['Nature of transaction', 'Spot (cash), forward (future)', 'Whether goods are exchanged for money now or within a short span, or under a contract to pay and deliver at a future date'],
        ['Regulation', 'Regulated, unregulated (free)', 'Whether dealings are controlled by statute to stop unfair practices, as on a stock exchange'],
        ['Volume of business', 'Wholesale (B2B), retail (B2C)', 'Bulk sales between traders, or small sales to final consumers'],
        ['Competition', 'Perfect; imperfect (monopolistic competition, oligopoly, monopoly)', 'The structure of sellers, set out in the next table'],
      ],
    },
  },
  {
    type: 'table',
    table: {
      caption: 'The four market structures',
      head: ['Feature', 'Perfect competition', 'Monopolistic competition', 'Oligopoly', 'Monopoly'],
      rows: [
        ['Number of sellers', 'Very large', 'Large', 'Small', 'One'],
        ['Product differentiation', 'None', 'Slight', 'None to substantial', 'Extreme: no close substitute'],
        ['Price elasticity of demand of a firm', 'Infinite', 'Large', 'Small', 'Small'],
        ['Control over price', 'None', 'Some', 'Some', 'Very considerable'],
        ['Example', 'One grade of wheat from thousands of farmers', 'Restaurants of a city, each with its own recipes', 'Three cement makers in a State', 'A sole licensed supplier of piped water'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: revenue from a price schedule',
    steps: [
      { title: 'The schedule', md: 'A firm can sell 1 unit at ₹ 22, and each further unit needs the price cut by ₹ 2 on all units. Total revenue is P × Q: ₹ 22, ₹ 40, ₹ 54, ₹ 64, ₹ 70, ₹ 72, ₹ 70, ₹ 64 for 1 to 8 units.' },
      { title: 'Average revenue', md: 'AR = TR ÷ Q. At 4 units it is ₹ 64 ÷ 4 = ₹ 16, the price. So the AR curve is the firm’s demand curve.' },
      { title: 'Marginal revenue', md: 'MR = TR now − TR before: ₹ 22, ₹ 18, ₹ 14, ₹ 10, ₹ 6, ₹ 2, −₹ 2, −₹ 6. At the 4th unit, the unit sells for ₹ 16, but the 3 earlier units each lose ₹ 2, so MR = ₹ 16 − ₹ 6 = ₹ 10.' },
      { title: 'Adding up', md: 'The MRs up to 4 units add to ₹ 22 + ₹ 18 + ₹ 14 + ₹ 10 = ₹ 64, the TR at 4 units: TR = ΣMR.' },
      { title: 'The peak', md: 'TR rises while MR is positive, and falls once MR is negative. It peaks at 6 units, at ₹ 72, which is the middle of this straight-line demand curve.' },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'why',
    md: [
      '**Why MR, AR and elasticity are tied together**',
      'MR = AR × (e − 1) ÷ e, with e stated as a positive number.',
      'Where **e is above 1**, a price cut raises spending, so MR is positive and TR rises. At **e = 1**, MR is zero and TR is at its peak. Where **e is below 1**, a price cut lowers spending, so MR is negative and TR falls.',
      'On a straight-line demand curve, e = 1 at the middle point; the upper part is elastic and the lower part inelastic. Under perfect competition, price is given, so AR and MR are one horizontal line and TR is a straight line from the origin.',
      'For a straight line AR = a − bQ, MR = a − 2bQ: MR falls twice as fast as AR.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why two behavioural principles guide any firm**',
      '• **Principle 1, when not to produce.** A firm should not produce at all if total revenue does not cover total variable cost, that is, if price is below AVC. It then loses only its fixed cost. Fixed cost is already incurred, so it plays no part in this decision. Minimum AVC is the shut-down price, and shutting down is temporary: the firm need not go out of business.',
      '• **What the price covers.** Between minimum AVC and minimum ATC, the firm covers variable cost and part of fixed cost. At minimum ATC, it covers all cost and earns normal profit, that is, zero economic profit. Above it, the firm earns supernormal profit.',
      '• **Principle 2, how much to produce.** Keep adding output while MR exceeds MC, because each unit adds more to revenue than to cost. Profit is greatest where MR = MC; beyond that point, each unit adds more to cost than to revenue.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: equilibrium and shifts',
    steps: [
      { title: 'Free market and intervention', md: 'In a free market, demand and supply take their own course. Sometimes the government determines a price fully or partly, as with procurement prices of foodgrains, to protect producers and consumers. Taxes, subsidies, price ceilings and floor prices can be studied with the same equilibrium analysis. Prices also express the value of the services of land, labour, capital and organisation: rent, wages, interest and profit.' },
      { title: 'Equilibrium', md: 'Qd = 240 − 6P and Qs = 4P + 40. Setting them equal gives 200 = 10P, so P = ₹ 20 and Q = 120. The market clears: no unsold stock and no unmet demand.' },
      { title: 'Out of equilibrium', md: 'At ₹ 25, Qd = 90 and Qs = 140: a surplus of 50, so sellers cut prices. At ₹ 15, Qd = 150 and Qs = 100: a shortage of 50, so buyers bid prices up. Equilibrium is stable, because each disturbance corrects itself.' },
      { title: 'One shift', md: 'Demand rises by 30 at every price: Qd = 270 − 6P. Then 230 = 10P, so P = ₹ 23 and Q = 132. Price and quantity both rise.' },
      { title: 'Two shifts', md: 'Supply also rises by 20 at every price: Qs = 4P + 60. Then 210 = 10P, so P = ₹ 21 and Q = 144. Quantity is up again; price depends on which shift is larger.' },
    ],
  },
  {
    type: 'table',
    table: {
      caption: 'What moves when demand and supply shift',
      head: ['Change', 'Price', 'Quantity'],
      rows: [
        ['Demand increases, supply unchanged', 'Rises', 'Rises'],
        ['Demand decreases, supply unchanged', 'Falls', 'Falls'],
        ['Supply increases, demand unchanged', 'Falls', 'Rises'],
        ['Supply decreases, demand unchanged', 'Rises', 'Falls'],
        ['Demand and supply both increase', 'Depends on sizes: unchanged if equal, up if demand shifts more, down if supply shifts more', 'Rises'],
        ['Demand and supply both decrease', 'Depends on sizes: unchanged if equal, down if demand shifts more, up if supply shifts more', 'Falls'],
        ['Demand increases, supply decreases', 'Rises', 'Depends on sizes: up if demand shifts more, down if supply shifts more'],
        ['Demand decreases, supply increases', 'Falls', 'Depends on sizes: down if demand shifts more, up if supply shifts more'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E08.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Meaning of a market', 'All the buyers and sellers of a good or service who influence its price. A market needs no fixed place.', 'A used scooter sold through a classified advertisement is sold in a market, with no shop involved.', 'Thinking a market is a place where people meet.'),
  card(2, 'c1', 'Elements of a market', 'Buyers and sellers; a product or service; bargaining for a price; knowledge about market conditions; one price for the product at a given time.', 'A mandi for onions has all five, and so does a website selling second-hand books.', 'Listing a building or a fixed place as an element.'),
  card(3, 'c1', 'Free goods and economic goods', 'Free goods are abundant, need no cost to obtain and have no price. Economic goods are scarce relative to demand, have an opportunity cost and command a price.', 'Sunlight is a free good; bottled water is an economic good.', 'Calling a good free because it is natural or cheap.'),
  card(4, 'c1', 'Value in use and value in exchange', 'Value in use is usefulness. Value in exchange is what a thing commands in other goods; David Ricardo called it command over commodities in general. Economics deals with exchange value, and price is exchange value in money.', 'Water has great value in use and little value in exchange.', 'Treating sentimental value as economic value.'),
  card(5, 'c2', 'Product and factor markets', 'In product markets, households buy goods and services from firms. In factor markets, firms buy land, labour, capital and entrepreneurship; the prices there are factor prices.', 'A family buying rice is in a product market; a mill hiring workers is in a factor market.', 'Treating every purchase by a firm as a product market deal.'),
  card(6, 'c2', 'Markets classified by time', 'Alfred Marshall conceived the time element. Very short period: supply fixed. Short period: supply adjusts through variable factors. Long period: all factors vary, giving normal price. Very long or secular period: population, capital and raw material supply change.', 'Fish on a stall this morning is a very short period market; a new plant belongs to the long period.', 'Placing normal price in the short period.'),
  card(7, 'c2', 'Other bases of classification', 'Area: local, regional, national, international, a basis now more or less out of date as even perishable goods travel. Transaction: spot, forward. Regulation: regulated, unregulated. Volume: wholesale (B2B), retail (B2C). Competition: perfect, imperfect.', 'A contract today for delivery of dollars in three months is a forward deal.', 'Calling a deal spot because it was signed today, when payment and delivery are later.'),
  card(8, 'c3', 'Perfect competition and monopolistic competition', 'Perfect competition: very many sellers, identical products, no control over price, infinite elasticity for the firm. Monopolistic competition: many sellers, slightly differentiated products, some control, large elasticity.', 'Wheat of one quality from thousands of farmers, against hundreds of restaurants with their own recipes.', 'Missing that the two differ in only one respect: the product.'),
  card(9, 'c3', 'Oligopoly and monopoly', 'Oligopoly: a few sellers, product differentiation from none to substantial, some control, each firm watching its rivals. Monopoly: one seller, no close substitute, very considerable control over price.', 'Three cement makers in a State are an oligopoly; one licensed water supplier is a monopoly.', 'Calling a market of two or three firms a monopoly.'),
  card(10, 'c4', 'Total and average revenue', 'TR = P × Q, the money a firm realises from sales. AR = TR ÷ Q = P, so the AR curve is the firm’s demand curve.', '100 units at ₹ 15 give TR of ₹ 1,500 and AR of ₹ 15.', 'Reading AR as anything other than price.'),
  card(11, 'c4', 'Marginal revenue', 'MR is the change in TR from one more unit: MRₙ = TRₙ − TRₙ₋₁, or ΔTR ÷ ΔQ. It is the slope of TR, and TR = ΣMR.', 'TR rises from ₹ 1,200 at 20 units to ₹ 1,239 at 21 units, so MR is ₹ 39.', 'Taking the price of the extra unit as its MR.'),
  card(12, 'c4', 'Why MR lies below a falling AR', 'To sell more, the firm cuts price on all units. MR = new price − loss on earlier units. With a constant price, as under perfect competition, MR = AR.', 'At ₹ 60 for 20 units and ₹ 59 for 21, MR = ₹ 59 − ₹ 20 = ₹ 39.', 'Forgetting that earlier units also sell for less.'),
  card(13, 'c5', 'MR, AR and elasticity', 'MR = AR × (e − 1) ÷ e. Where e is above 1, MR is positive; at e = 1, MR is zero and TR is highest; where e is below 1, MR is negative.', 'AR ₹ 90 and e = 3 give MR = ₹ 90 × 2 ÷ 3 = ₹ 60.', 'Writing the fraction upside down as e ÷ (e − 1).'),
  card(14, 'c5', 'Straight-line demand curve and revenue', 'At the middle point, e = 1, MR = 0 and TR is highest. Above it, demand is elastic and MR positive; below it, demand is inelastic and MR negative. For AR = a − bQ, MR = a − 2bQ.', 'With P = 24 − 2Q, MR = 24 − 4Q = 0 at Q = 6, where TR is ₹ 72.', 'Placing the elastic part on the lower half of the curve.'),
  card(15, 'c6', 'When to shut down', 'A firm should not produce if revenue does not cover total variable cost, that is, if price is below AVC. Minimum AVC is the shut-down price. Fixed cost is sunk, and shutting down is temporary.', 'With AVC ₹ 50 and a price of ₹ 45, stopping limits the loss to fixed cost.', 'Using ATC as the test, and closing a firm that covers its variable cost.'),
  card(16, 'c6', 'What a price covers', 'Price below minimum AVC: shut down. Between minimum AVC and minimum ATC: variable cost and part of fixed cost. At minimum ATC: normal profit. Above minimum ATC: supernormal profit.', 'With minimum AVC ₹ 40 and minimum ATC ₹ 55, a price of ₹ 48 gives a loss, but the firm produces.', 'Treating normal profit as a loss, or as a surplus.'),
  card(17, 'c6', 'Profit-maximising output', 'A firm expands while MR exceeds MC and stops where MR = MC. Beyond it, each unit adds more to cost than to revenue.', 'With MR = 150 − 6Q and MC = 30 + 2Q, 120 = 8Q and Q = 15.', 'Setting AR = MC, or stopping at the highest TR.'),
  card(18, 'c7', 'Equilibrium price', 'The market-clearing price, at which quantity demanded equals quantity supplied, with no unsold stock and no unmet demand. It is stable if any disturbance corrects itself.', 'With Qd = 240 − 6P and Qs = 4P + 40, P = ₹ 20 and Q = 120.', 'Adding the two constants instead of subtracting.'),
  card(19, 'c7', 'Surplus and shortage', 'Above equilibrium, quantity supplied exceeds quantity demanded: a surplus, and price falls. Below equilibrium, quantity demanded exceeds quantity supplied: a shortage, and price rises.', 'At ₹ 25, Qd = 90 and Qs = 140, a surplus of 50.', 'Calling a price above equilibrium a shortage because it feels dear.'),
  card(23, 'c7', 'Free market and government prices', 'In a free market, demand and supply act with no outside intervention. Sometimes the government determines a price fully or partly, to protect producers and consumers.', 'Procurement prices of foodgrains are fixed by the government.', 'Thinking that intervention ends demand and supply.'),
  card(20, 'c8', 'One curve shifts', 'Demand up: price and quantity rise. Demand down: both fall. Supply up: price falls, quantity rises. Supply down: price rises, quantity falls.', 'Better technology raises supply, so price falls and quantity rises.', 'Reading a shift of a curve as a movement along it.'),
  card(21, 'c8', 'Both curves shift the same way', 'Quantity moves with them for certain. The change in price depends on sizes: with equal shifts it is unchanged; otherwise the larger shift decides.', 'Demand and supply both up by the same amount leave price unchanged and quantity higher.', 'Giving a definite price change when sizes are not stated.'),
  card(22, 'c8', 'Curves shift in opposite directions', 'Price moves with demand for certain. The change in quantity depends on sizes, and the curve that shifts more decides it.', 'Demand up and supply down raise price; quantity depends on which shift is larger.', 'Giving a definite quantity change when sizes are not stated.'),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const MR_RULE = 'MR = AR × (e − 1) ÷ e, where e is the price elasticity of demand.';
const IGNORE_SIGN = 'Elasticity is stated as a positive number (ignore the minus sign).';
const CETERIS = 'Other things remain equal apart from the change stated.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which statement about economic goods is correct?',
    conventions: [],
    hints: ['Think of scarcity.'],
    working: [['Reasoning', 'Economic goods are scarce relative to demand, so they have an opportunity cost and a price.']],
    explanation: 'Scarcity gives a good its opportunity cost and so its price.',
    options: ['They are scarce relative to demand and command a price', 'They are abundant and have no price', 'They are produced only by the government', 'They are used only by firms'],
    answer: 'a',
    errors: {
      b: { mistake: 'Described free goods.', why: 'Abundance with no price describes a free good.', key: true },
      c: { mistake: 'Linked the term to who produces.', why: 'Private firms produce economic goods too.' },
      d: { mistake: 'Linked the term to who uses it.', why: 'Households buy economic goods too.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'In which period can a firm change all its factors and the scale of production?',
    conventions: [],
    hints: ['No factor stays fixed.'],
    working: [['Reasoning', 'All factors vary only in the long period, so supply can fully adjust to demand.']],
    explanation: 'In the long period supply can adjust fully, and long-run supply and demand settle normal price.',
    options: ['The very short period', 'The short period', 'The long period', 'No period at all'],
    answer: 'c',
    errors: {
      a: { mistake: 'Described a period of fixed supply as flexible.', why: 'In the very short period supply cannot change.' },
      b: { mistake: 'Took the short period as enough.', why: 'In the short period, some factors remain fixed.', key: true },
      d: { mistake: 'Thought factors can never all change.', why: 'They can change in the long period.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'What is a perfectly competitive firm’s degree of control over price?',
    conventions: [],
    hints: ['Such a firm is one of very many sellers of an identical product.'],
    working: [['Reasoning', 'The firm sells at the market price and cannot change it, so it has no control.']],
    explanation: 'A perfectly competitive firm is a price taker, with infinite elasticity of demand for its product.',
    options: ['Very considerable', 'Some', 'Complete, within its own area', 'None'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the monopoly result.', why: 'Very considerable control belongs to a monopolist.' },
      b: { mistake: 'Gave the result for imperfect markets.', why: 'Some control belongs to monopolistic competition and oligopoly; identical products with very many sellers leave none.', key: true },
      c: { mistake: 'Gave a firm power that the market denies it.', why: 'With identical products, buyers go elsewhere if a firm charges more.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'A firm’s total revenue is ₹ 2,400 on 40 units and ₹ 2,419 on 41 units. What is the marginal revenue of the 41st unit?',
    conventions: ['Marginal revenue is the change in total revenue from one more unit.'],
    hints: ['Subtract one total from the other.'],
    working: [['Marginal revenue', '₹ 2,419 − ₹ 2,400 = ₹ 19']],
    explanation: 'The 41st unit adds ₹ 19 to total revenue, even though AR at 41 units is ₹ 59.',
    options: ['₹ 59', '₹ 60', '₹ 19', '₹ 2,419'],
    answer: 'c',
    errors: {
      a: { mistake: 'Found average revenue at 41 units.', why: 'TR ÷ Q gives AR; MR is the change in TR.', key: true },
      b: { mistake: 'Found average revenue at 40 units.', why: 'MR is the change in TR, not the old price.' },
      d: { mistake: 'Stopped at total revenue.', why: 'Total revenue is not the addition from the last unit.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A firm’s price is ₹ 90 and the price elasticity of demand at that price is 3. What is its marginal revenue?',
    conventions: [MR_RULE, IGNORE_SIGN],
    hints: ['AR is the price.'],
    working: [['Marginal revenue', '₹ 90 × (3 − 1) ÷ 3 = ₹ 60']],
    explanation: 'With e above 1, MR is positive and below AR.',
    options: ['₹ 135', '₹ 60', '₹ 30', '₹ 180'],
    answer: 'b',
    errors: {
      a: { mistake: 'Turned the fraction upside down.', why: 'The rule is AR × (e − 1) ÷ e.', key: true },
      c: { mistake: 'Dropped the −1.', why: 'The top of the fraction is e − 1, not 1.' },
      d: { mistake: 'Did not divide by e.', why: 'The rule divides by e as well.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'A firm’s price is ₹ 40 and the price elasticity of demand at that price is 0.50. What is its marginal revenue?',
    conventions: [MR_RULE, IGNORE_SIGN],
    hints: ['With e below 1, watch the sign.'],
    working: [['Marginal revenue', '₹ 40 × (0.50 − 1) ÷ 0.50 = −₹ 40']],
    explanation: 'Demand is inelastic here, so one more unit lowers total revenue.',
    options: ['₹ 40', '−₹ 20', '₹ 120', '−₹ 40'],
    answer: 'd',
    errors: {
      a: { mistake: 'Dropped the minus sign.', why: 'With e below 1, e − 1 is negative, so MR is negative.', key: true },
      b: { mistake: 'Did not divide by e.', why: 'The rule divides by e as well.' },
      c: { mistake: 'Used e + 1.', why: 'The top of the fraction is e − 1.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'A competitive firm’s minimum AVC is ₹ 70 and its minimum ATC is ₹ 95. The market price is ₹ 80. What should it do in the short run, and with what result?',
    conventions: ['Costs are the short-run costs of the firm.'],
    hints: ['Compare price with minimum AVC first.'],
    working: [['Comparison', '₹ 80 is above minimum AVC of ₹ 70 and below minimum ATC of ₹ 95.']],
    explanation: 'The firm covers variable cost and part of fixed cost, so producing beats stopping.',
    options: ['Shut down, as price is below ATC', 'Produce, at a loss smaller than fixed cost', 'Produce, at normal profit', 'Produce, at supernormal profit'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used ATC as the test for shutting down.', why: 'The test is AVC; ₹ 10 a unit is left over towards fixed cost.', key: true },
      c: { mistake: 'Took covering AVC as covering all cost.', why: 'Normal profit needs price to reach minimum ATC.' },
      d: { mistake: 'Took any price above AVC as a surplus.', why: 'Supernormal profit needs price above minimum ATC.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In a market, Qd = 320 − 6P and Qs = 2P + 80, with P in rupees. What is the equilibrium price?',
    conventions: ['At equilibrium, Qd = Qs.'],
    hints: ['Collect the P terms on one side.'],
    working: [['Qd = Qs', '320 − 6P = 2P + 80, so 240 = 8P and P = 30']],
    explanation: 'At ₹ 30, both quantities are 140.',
    options: ['₹ 30', '₹ 50', '₹ 40', '₹ 120'],
    answer: 'a',
    errors: {
      b: { mistake: 'Moved the supply constant across without changing its sign.', why: 'Taking 80 to the other side of the equals sign makes it − 80.', key: true },
      c: { mistake: 'Ignored the P term in supply.', why: 'Both P terms must be collected.' },
      d: { mistake: 'Ignored the P term in demand.', why: 'Both P terms must be collected.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Demand and supply of a good both decrease by equal amounts. What happens?',
    conventions: [CETERIS],
    hints: ['What does each fall do to price?'],
    working: [['Each shift', 'Less demand pulls price down and less supply pushes it up; equal shifts cancel out. Both cut quantity.']],
    explanation: 'Equal falls in demand and supply leave price unchanged and quantity lower.',
    options: ['Price rises and quantity falls', 'Price falls and quantity falls', 'Price is unchanged and quantity falls', 'Price is unchanged and quantity rises'],
    answer: 'c',
    errors: {
      a: { mistake: 'Looked only at the fall in supply.', why: 'The fall in demand cancels the push on price.', key: true },
      b: { mistake: 'Looked only at the fall in demand.', why: 'The fall in supply cancels the pull on price.' },
      d: { mistake: 'Got the quantity direction wrong.', why: 'Both decreases cut quantity.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'In a market, Qd = 320 − 6P and Qs = 2P + 80, with P in rupees. Demand then rises by 40 units at every price, and supply stays where it was. What is the new equilibrium price?',
    conventions: ['The shift adds to the constant in the demand line; the slopes do not change.', CETERIS],
    hints: ['Change 320 to 360, then solve.'],
    working: [['New equilibrium', '360 − 6P = 2P + 80, so 280 = 8P and P = 35']],
    explanation: 'Price rises by the shift ÷ (6 + 2), that is, by ₹ 5.',
    options: ['₹ 25', '₹ 30', '₹ 50', '₹ 35'],
    answer: 'd',
    errors: {
      a: { mistake: 'Moved the price the wrong way.', why: 'More demand raises price.', key: true },
      b: { mistake: 'Kept the old price.', why: 'A shift of one curve alone moves the equilibrium price.' },
      c: { mistake: 'Divided the shift by the supply slope alone.', why: 'Both slopes share the adjustment, so divide by 6 + 2.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A firm has AR = 150 − 3Q and MC = 30 + 2Q, in rupees. What output maximises its profit?',
    conventions: ['For a straight-line AR = a − bQ, MR = a − 2bQ.'],
    hints: ['Write MR first, then set MR = MC.'],
    working: [['MR = MC', '150 − 6Q = 30 + 2Q, so 120 = 8Q and Q = 15']],
    explanation: 'Profit is greatest where MR = MC, at 15 units.',
    options: ['24 units', '25 units', '15 units', '20 units'],
    answer: 'c',
    errors: {
      a: { mistake: 'Set AR = MC.', why: 'An extra unit adds MR to revenue, not AR.', key: true },
      b: { mistake: 'Set MR = 0.', why: 'That output gives highest revenue, not highest profit.' },
      d: { mistake: 'Ignored the rise in MC.', why: 'The Q term in MC must be kept.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'The marginal revenues of a firm’s first four units are ₹ 50, ₹ 40, ₹ 30 and ₹ 20. What is its average revenue at four units?',
    conventions: ['Total revenue is the sum of marginal revenues.'],
    hints: ['Find total revenue first.'],
    working: [
      ['Total revenue', '₹ 50 + ₹ 40 + ₹ 30 + ₹ 20 = ₹ 140'],
      ['Average revenue', '₹ 140 ÷ 4 = ₹ 35'],
    ],
    explanation: 'TR = ΣMR, and AR = TR ÷ Q, so AR stays above the last unit’s MR.',
    options: ['₹ 20', '₹ 35', '₹ 140', '₹ 50'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the last MR as AR.', why: 'With a falling price, MR lies below AR.', key: true },
      c: { mistake: 'Stopped at total revenue.', why: 'AR is total revenue ÷ units.' },
      d: { mistake: 'Took the first unit’s MR.', why: 'That is AR at one unit; at four units the price is lower.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: what a market really is'),
  cardsLevel(T, 2, 'Cards: markets, revenue and equilibrium'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E08.market-meaning', 'E08.market-classes', 'E08.structure-feature', 'E08.revenue-terms', 'E08.behavioural-principle', 'E08.equilibrium-terms'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First calculations and effects', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 3, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Revenue, elasticity and shutting down', 10, 0.7, {
    templateIds: ['E08.structure-traits', 'E08.mr-from-price-schedule', 'E08.highest-revenue-output', 'E08.mr-from-ar-elasticity', 'E08.shutdown-decision'],
    handwrittenIds: hwIds(6, 7),
  }),
  questionLevel(T, 7, 'medium', 'Value, examples and equilibrium', 10, 0.7, {
    templateIds: ['E08.value-and-price', 'E08.classify-example', 'E08.equilibrium-from-lines', 'E08.surplus-or-shortage', 'E08.shifts-same-direction'],
    handwrittenIds: hwIds(8, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(10, 11, 12) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 10) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Market', definition: 'All the buyers and sellers of a good or service who influence its price.' },
  { term: 'Free good', definition: 'A good so abundant that it needs no cost to obtain and has no price.' },
  { term: 'Economic good', definition: 'A good that is scarce relative to demand, has an opportunity cost and commands a price.' },
  { term: 'Exchange value', definition: 'What a thing commands in other goods and services; price is exchange value in money.' },
  { term: 'Normal price', definition: 'The long-run equilibrium price, set when supply has fully adjusted to demand.' },
  { term: 'Total revenue', definition: 'The money a firm realises from its sales: P × Q.' },
  { term: 'Average revenue', definition: 'Revenue per unit: TR ÷ Q, which equals price.' },
  { term: 'Marginal revenue', definition: 'The change in total revenue from selling one more unit.' },
  { term: 'Shut-down price', definition: 'Minimum average variable cost; below it a firm stops production in the short run.' },
  { term: 'Normal profit', definition: 'Zero economic profit: revenue just covers all costs.' },
  { term: 'Supernormal profit', definition: 'Positive economic profit: revenue above all costs.' },
  { term: 'Equilibrium price', definition: 'The market-clearing price, at which quantity demanded equals quantity supplied.' },
  { term: 'Stable equilibrium', definition: 'An equilibrium to which the market returns by itself after a disturbance.' },
  { term: 'Surplus', definition: 'Excess of quantity supplied over quantity demanded at a price above equilibrium.' },
  { term: 'Shortage', definition: 'Excess of quantity demanded over quantity supplied at a price below equilibrium.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U4',
    unitTitle: 'Price Determination in Different Markets',
    title: 'Markets, revenue concepts and price determination',
    summary:
      'What a market is and how markets are classified, the four market structures, total, average and marginal revenue and their link with elasticity, the behavioural principles of a firm, and how demand and supply set an equilibrium price and move it when one or both curves shift.',
    order: 8,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
