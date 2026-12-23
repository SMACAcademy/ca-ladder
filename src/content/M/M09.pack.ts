import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const RUPEES = { unit: 'rupees', dp: 0 } as const;
const RUPEES2 = { unit: 'rupees', dp: 2 } as const;
/** e^x as printed in a question, so that the printed factor and the answer agree. */
const ex = (x: number) => Number(Math.exp(x).toFixed(5));
/** The d whose cumulative normal value is n; good for n between about 0.4 and 0.7. */
const dOf = (n: number) => {
  const x = Math.sqrt(2 * Math.PI) * (n - 0.5);
  return x + x ** 3 / 6 + (7 * x ** 5) / 120;
};
/** The strike, to the nearest ₹ 5, that fits the printed N(d1) and N(d2) for a six month option. */
const strikeOf = (v: { s: number; r: number; n1: number; gap: number }) => {
  const d1 = dOf(v.n1);
  const vol = d1 - dOf(v.n1 - v.gap);
  return Math.round((v.s * Math.exp(v.r / 2 + vol ** 2 / 2 - d1 * vol)) / 5) * 5;
};

export const { pack, templates } = defineGuide('M09', {
  summary: 'Forwards, futures and options: how they are priced, used to hedge and valued, with real, credit and other derivatives.',
  under: 'Use continuous compounding where the question says so, and the factors and N(d) values it gives. Contract sizes and margins are figures from the question, not current exchange rules.',
  concepts: [
    { id: 'c1', title: 'Forwards, futures and margins', oneLiner: 'Futures are standardised exchange contracts with margins and daily marking to market; forwards are private, tailor-made and settled at the end.', links: ['c2', 'c3'] },
    { id: 'c2', title: 'Cost of carry pricing', oneLiner: 'Fair futures price = spot + cost of carrying − income from the asset; with continuous compounding F = S × e^((r − y)t).', links: ['c1', 'c3'] },
    { id: 'c3', title: 'Hedging with index futures', oneLiner: 'Contracts to trade = (present beta − wanted beta) × portfolio value ÷ value of one futures contract.', links: ['c2', 'c1'] },
    { id: 'c4', title: 'Option payoffs', oneLiner: 'A call pays max(S − K, 0) and a put max(K − S, 0); the buyer can lose only the premium, the writer can lose far more.', links: ['c5'] },
    { id: 'c5', title: 'Binomial value and put-call parity', oneLiner: 'Risk-neutral p = (R − d) ÷ (u − d); discount expected payoffs at the risk-free rate. C + present value of K = P + S.', links: ['c4', 'c6'] },
    { id: 'c6', title: 'Black-Scholes and the Greeks', oneLiner: 'C = S × N(d1) − K × e^(−rt) × N(d2); the Greeks show how the premium moves when one input changes.', links: ['c5', 'c7'] },
    { id: 'c7', title: 'Real options', oneLiner: 'A right to expand, delay or abandon a project is an option, and its value adds to the plain net present value.', links: ['c6', 'c4'] },
    { id: 'c8', title: 'Credit, commodity and other derivatives', oneLiner: 'Credit default swaps and CDOs move credit risk; commodity, weather and electricity contracts hedge price or volume risk.', links: ['c1', 'c7'] },
  ],
  lesson: [
    {
      type: 'why',
      md: 'A farmer and a flour mill agree today on the price of wheat to be delivered after harvest. Both give up a lucky price and both sleep well. That agreement is a **derivative**: its value comes from something else, the **underlying**, which may be a share, an index, a currency, a commodity or even the weather.\n\nA **forward or future** binds both sides. An **option** gives its buyer a choice, so the buyer pays a price for it, the **premium**.',
    },
    {
      type: 'table',
      table: {
        caption: 'Forwards against futures',
        head: ['Point', 'Forward', 'Futures'],
        rows: [
          ['Where traded', 'Privately, over the counter', 'On an exchange'],
          ['Terms', 'Made to order', 'Standard size and expiry'],
          ['Counterparty risk', 'Present', 'Taken on by the clearing house'],
          ['Cash before expiry', 'Usually none', 'Margin and daily marking to market'],
          ['Liquidity', 'Low', 'High'],
          ['Closing early', 'Needs the other party', 'Take the opposite position'],
        ],
      },
    },
    {
      type: 'text',
      md: '**Basis** = spot price − futures price. When futures stand above spot the market is in **contango** and the basis is negative; the reverse is **backwardation**. At expiry the two prices meet, so the basis goes to zero.\n\n**Index futures** hedge a whole portfolio. A holder of shares **sells** them; a person who will buy shares later **buys** them. The index will not move exactly like your shares, which leaves **basis risk**.\n\n**Real options** treat managers’ choices as options. The right to **expand** is like buying a call; the right to **abandon** is like buying a put; the right to **wait** is a call on the project.',
    },
    {
      type: 'example',
      title: 'Price a futures contract, then exploit a wrong quote',
      md: 'A share is at ₹ 640. It pays ₹ 12 dividend after 2 months. The rate is 9% continuously compounded, and a 6 month futures contract is quoted at ₹ 668. Take e^0.015 = 1.01511 and e^0.045 = 1.04603.\n\nPresent value of dividend = 12 ÷ 1.01511 = ₹ 11.82.\nFair price = (640 − 11.82) × 1.04603 = **₹ 657.10**.\n\nThe quote is higher, so **borrow, buy the share and sell the futures**. Profit at expiry per share = 668 − 657.10 = **₹ 10.90**. If the quote were below fair value, you would do the reverse: sell the share, lend the money and buy the futures.',
    },
    {
      type: 'steps',
      title: 'Solving a two-step option question',
      steps: [
        { title: 'Draw the price tree', md: 'Multiply by u for a rise and d for a fall. After two steps: S×u², S×u×d, S×d².' },
        { title: 'Write the payoffs at the end', md: 'Call max(S − K, 0); put max(K − S, 0).' },
        { title: 'Find p', md: 'p = (R − d) ÷ (u − d), where R is one plus the rate for one step, or e^(rt).' },
        { title: 'Step back', md: 'Value = [p × up value + (1 − p) × down value] ÷ R, one node at a time. For an American option, compare with the value of exercising now and keep the larger.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Formulas for your revision notes',
        head: ['Figure', 'Formula'],
        rows: [
          ['Futures, no income', 'S × e^(rt)'],
          ['Futures, known cash income', '(S − present value of income) × e^(rt)'],
          ['Futures, income yield y', 'S × e^((r − y)t)'],
          ['Contracts to hedge', 'β × portfolio value ÷ (futures price × lot size)'],
          ['Hedge ratio (delta) of a call', '(Cu − Cd) ÷ (Su − Sd)'],
          ['Put-call parity', 'C + K e^(−rt) = P + S'],
          ['d1 and d2', 'd1 = [ln(S/K) + (r + σ²/2)t] ÷ (σ√t); d2 = d1 − σ√t'],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Other derivatives at a glance',
        head: ['Contract', 'What it does'],
        rows: [
          ['Credit default swap', 'Buyer pays a premium; seller pays if the named borrower has a credit event'],
          ['Cash and synthetic CDO', 'Slices a pool of real loans, or of credit risk taken through swaps'],
          ['Commodity swap', 'Swaps a floating commodity price for a fixed one'],
          ['Weather derivative', 'Hedges a fall in volume caused by temperature or rain'],
          ['Electricity forward, future, swap', 'Fixes a price for power that cannot be stored cheaply'],
        ],
      },
    },
  ],
  cards: [
    ['c1', 'What is a derivative?', 'A contract whose value comes from an underlying asset, rate, index or event.', 'A Nifty futures contract.', 'Treating it as ownership of the underlying.'],
    ['c1', 'What is marking to market?', 'Each day’s gain or loss on futures is settled through the margin account at the settlement price.', 'A long at ₹ 100 that closes at ₹ 105 is credited ₹ 5.', 'Settling only at expiry.'],
    ['c1', 'When does a margin call arise?', 'When the balance falls below the maintenance margin; it is then topped up to the initial margin.', 'Initial 50,000, maintenance 37,500, balance 36,000: pay 14,000.', 'Topping up only to the maintenance level.'],
    ['c2', 'What is basis?', 'Spot price minus futures price; it shrinks to zero at expiry.', 'Spot 500, futures 508: basis −8.', 'Subtracting the wrong way round.'],
    ['c2', 'When is cash and carry arbitrage possible?', 'When futures are above fair value: borrow, buy spot, sell futures.', 'Fair 657, quoted 668.', 'Selling spot when futures are dear.'],
    ['c3', 'Which way to trade futures to hedge shares held?', 'Sell index futures; buy them to lower the cost risk of a purchase planned for later.', 'A fund fearing a fall sells.', 'Buying futures to protect shares already held.'],
    ['c3', 'How is portfolio beta changed?', 'Sell (β − target) × value ÷ contract value; buy if the target is higher.', 'β 1.2 to 0.8 needs futures for 0.4 of the value.', 'Using the whole beta when only a part is to go.'],
    ['c4', 'American and European options', 'American may be exercised any day up to expiry; European only on expiry.', 'Index and share options on Indian exchanges are European.', 'Thinking the names refer to places.'],
    ['c4', 'Break-even of a call and a put', 'Call: strike + premium. Put: strike − premium.', 'Call 500, premium 20: 520.', 'Ignoring the premium.'],
    ['c4', 'Name some exotic options.', 'Bermuda: exercise on set dates. Asian: payoff on the average price. Barrier: starts or ends when a price level is touched. Binary: fixed payoff or nothing. Look-back: best price of the period. Compound: option on an option. Chooser: holder later picks call or put.', 'A fuel user buys an Asian call because it buys all through the year.', 'Thinking a Bermuda option can be exercised on any day.'],
    ['c4', 'Straddle and strangle', 'Buying a call and a put: same strike is a straddle, different strikes a strangle. Gains need a big move either way.', 'Call 720, put 680.', 'Expecting a gain when the price stays still.'],
    ['c5', 'What does risk-neutral p mean?', 'The weight that makes the expected share return equal the risk-free rate; it is not the real chance of a rise.', 'R 1.03, u 1.16, d 0.90: p = 0.5.', 'Using the analyst’s own probabilities.'],
    ['c5', 'What is the delta hedge?', 'Hold delta shares against one call written so that the value is the same whether the price rises or falls.', 'Delta 0.6: buy 60 shares per 100 calls.', 'Holding one share per call.'],
    ['c6', 'Assumptions of Black-Scholes', 'European option, no dividend, no transaction costs, known constant rate and volatility, normally distributed returns.', 'Dividend: deduct its present value from S.', 'Using it unchanged for an American put.'],
    ['c6', 'What are delta and gamma?', 'Delta: change in premium for a change in the underlying. Gamma: change in delta.', 'Put delta = call delta − 1.', 'Calling gamma the change in premium with time.'],
    ['c6', 'What are theta, vega and rho?', 'Change in premium with time, with volatility and with the interest rate.', 'Higher volatility lifts both calls and puts.', 'Thinking volatility helps only calls.'],
    ['c7', 'Real option against financial option', 'The project is rarely traded, its value and cost are estimates, and the right is valued rather than quoted.', 'Option to abandon a mine.', 'Trusting it as precisely as a market price.'],
    ['c7', 'What is the cost of delay?', 'Income lost by waiting; in patent valuation, 1 ÷ remaining life is used like a dividend yield.', '10 years left: 10%.', 'Treating waiting as free.'],
    ['c8', 'What is a naked credit default swap?', 'Protection bought by a party that does not hold the reference debt, so it speculates on default.', 'Buying protection on a bond never owned.', 'Calling every such swap a hedge.'],
    ['c8', 'How is a CDS settled?', 'Physical: buyer delivers the bond and receives par. Cash: seller pays par minus market price.', 'Price 35: seller pays 65 per 100.', 'Paying the whole notional in cash settlement.'],
    ['c8', 'Lessons from derivative disasters', 'Understand the product, set limits, separate front, middle and back offices, stress test, and stop hedgers turning speculator.', 'One trader controlling both dealing and settlement.', 'Trusting a star trader without reports.'],
  ],
  questions: [
    calc({
      c: 'c1', d: 'easy',
      vars: { lot: [500, 1000], price: range(300, 900, 50), fall: range(8, 20, 2), init: [16000, 20000, 24000] },
      when: (v) => v.lot * v.fall > 0.25 * v.init && v.lot * v.fall < v.init,
      ask: (v) => `A trader buys one futures lot of ${v.lot} shares at ₹ ${v.price}. Initial margin is ${inr(v.init)} and maintenance margin is 75% of it. The price closes at ₹ ${v.price - v.fall}. How much must be paid on the margin call?`,
      ...RUPEES,
      answer: (v) => v.lot * v.fall,
      check: (v) => v.lot * v.price - v.lot * (v.price - v.fall),
      wrong: [
        [(v) => v.lot * v.fall - 0.25 * v.init, 'Topped up only to maintenance', 'The top-up restores the initial margin.'],
        [(v) => v.init - v.lot * v.fall, 'Balance reported', 'That is what is left in the account, not the call.'],
        [(v) => v.init, 'Whole margin paid again', 'Only the shortfall is paid.'],
      ],
      hint: 'Balance first, then compare with 75%.',
      work: (v) => [
        ['Loss', `${v.lot} × ${v.fall} = ${inr(v.lot * v.fall)}`],
        ['Balance', `${inr(v.init)} − ${inr(v.lot * v.fall)}, below ${inr(0.75 * v.init)}`],
        ['Call', 'Top up to the initial margin'],
      ],
      why: 'A balance below maintenance is restored to the initial margin.',
      note: 'The figures make the balance fall below maintenance.',
    }),
    calc({
      c: 'c2', d: 'easy',
      vars: { spot: range(17000, 25000, 500), r: [0.08, 0.09, 0.1, 0.11], y: [0.01, 0.02, 0.03], m: [2, 3, 4, 6] },
      ask: (v) => {
        const x = ((v.r - v.y) * v.m) / 12;
        return `An index stands at ${v.spot.toLocaleString('en-IN')}. The risk-free rate is ${Math.round(v.r * 100)}% and the dividend yield ${Math.round(v.y * 100)}%, both continuously compounded. Find the fair price of a ${v.m} month futures contract. Take e^${x.toFixed(5)} = ${ex(x)}.`;
      },
      ...RUPEES2,
      answer: (v) => v.spot * ex(((v.r - v.y) * v.m) / 12),
      check: (v) => v.spot + v.spot * (ex(((v.r - v.y) * v.m) / 12) - 1),
      wrong: [
        [(v) => v.spot * Math.exp((v.r * v.m) / 12), 'Dividend yield ignored', 'The holder of the future gets no dividend, so the yield comes off the rate.'],
        [(v) => v.spot * Math.exp(((v.r + v.y) * v.m) / 12), 'Yield added', 'Income from the asset lowers the carrying cost.'],
        [(v) => v.spot * Math.exp(v.r - v.y), 'Full year used', 'Use the months as a fraction of a year.'],
      ],
      hint: 'Net the yield against the rate.',
      work: (v) => [
        ['Net carry', `(${Math.round(v.r * 100)}% − ${Math.round(v.y * 100)}%) × ${v.m}/12`],
        ['Price', `${v.spot} × ${ex(((v.r - v.y) * v.m) / 12)}`],
      ],
      why: 'F = S × e^((r − y)t).',
      note: 'Answer to two decimals, using the factor given.',
    }),
    calc({
      c: 'c2', d: 'medium',
      vars: { spot: range(520, 980, 20), div: [8, 10, 14, 18], r: [0.08, 0.1, 0.12], d: [1, 2, 3], m: [6, 9] },
      ask: (v) => `A share is at ₹ ${v.spot} and will pay a dividend of ₹ ${v.div} after ${v.d} month${v.d > 1 ? 's' : ''}. The rate is ${Math.round(v.r * 100)}% continuously compounded. Find the fair price of a ${v.m} month forward. Take e^${((v.r * v.d) / 12).toFixed(5)} = ${ex((v.r * v.d) / 12)} and e^${((v.r * v.m) / 12).toFixed(5)} = ${ex((v.r * v.m) / 12)}.`,
      ...RUPEES2,
      answer: (v) => (v.spot - v.div / ex((v.r * v.d) / 12)) * ex((v.r * v.m) / 12),
      check: (v) => v.spot * ex((v.r * v.m) / 12) - (v.div * ex((v.r * v.m) / 12)) / ex((v.r * v.d) / 12),
      wrong: [
        [(v) => v.spot * ex((v.r * v.m) / 12), 'Dividend ignored', 'The forward buyer does not receive it.'],
        [(v) => (v.spot - v.div) * ex((v.r * v.m) / 12), 'Dividend not discounted', 'Take its present value before deducting.'],
        [(v) => (v.spot + v.div / ex((v.r * v.d) / 12)) * ex((v.r * v.m) / 12), 'Dividend added', 'The dividend lowers the cost of holding the share.'],
      ],
      hint: 'Remove the present value of the dividend from the spot.',
      work: (v) => [
        ['Present value of dividend', `${v.div} ÷ ${ex((v.r * v.d) / 12)}`],
        ['Forward', `(${v.spot} − that) × ${ex((v.r * v.m) / 12)}`],
      ],
      why: '(S − present value of income) × e^(rt).',
      note: 'Answer to two decimals.',
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { val: [24000000, 36000000, 54000000, 66000000, 81000000], beta: [0.8, 1.1, 1.25, 1.4, 1.6], fut: [19500, 21000, 22500, 24500], lot: [25, 50, 65] },
      ask: (v) => `A portfolio worth ${inr(v.val)} has beta ${v.beta}. Index futures are at ${v.fut.toLocaleString('en-IN')} with a lot of ${v.lot} units. How many contracts should be sold for a full hedge, before rounding?`,
      unit: 'plain', dp: 2, suffix: 'contracts',
      answer: (v) => (v.beta * v.val) / (v.fut * v.lot),
      check: (v) => (v.val / v.lot / v.fut) * v.beta,
      wrong: [
        [(v) => v.val / (v.fut * v.lot), 'Beta ignored', 'A portfolio with beta other than 1 needs a scaled hedge.'],
        [(v) => v.val / (v.beta * v.fut * v.lot), 'Divided by beta', 'Higher beta needs more contracts.'],
        [(v) => (v.beta * v.val) / v.fut, 'Lot size ignored', 'One contract is price times lot.'],
      ],
      hint: 'Exposure to hedge is beta times value.',
      work: (v) => [
        ['Exposure', `${v.beta} × ${inr(v.val)}`],
        ['Contracts', `÷ (${v.fut} × ${v.lot})`],
      ],
      why: 'Contracts = β × value ÷ value of one contract.',
      note: 'Answer to two decimals; in practice round to whole contracts.',
    }),
    calc({
      c: 'c4', d: 'easy',
      vars: { k: range(300, 800, 50), prem: [8, 12, 15, 18], s: range(260, 880, 20), lot: [200, 400, 600] },
      when: (v) => v.s - v.k > v.prem + 10,
      ask: (v) => `Kiran buys a call with strike ₹ ${v.k} at a premium of ₹ ${v.prem} per share, lot ${v.lot} shares. At expiry the share is ₹ ${v.s}. What is the net profit?`,
      ...RUPEES,
      answer: (v) => (v.s - v.k - v.prem) * v.lot,
      check: (v) => (v.s - v.k) * v.lot - v.prem * v.lot,
      wrong: [
        [(v) => (v.s - v.k) * v.lot, 'Premium ignored', 'The premium is a cost of the call.'],
        [(v) => (v.s - v.k + v.prem) * v.lot, 'Premium added', 'The buyer pays the premium.'],
        [(v) => (v.s - v.prem) * v.lot, 'Strike ignored', 'Exercise means paying the strike.'],
      ],
      hint: 'Payoff less premium.',
      work: (v) => [
        ['Payoff per share', `${v.s} − ${v.k}`],
        ['Net', `less ${v.prem}, × ${v.lot}`],
      ],
      why: 'A call buyer’s profit is max(S − K, 0) less the premium.',
      note: 'Ignore brokerage and the time value of the premium.',
    }),
    calc({
      c: 'c5', d: 'medium',
      vars: { s: range(300, 800, 100), up: [1.1, 1.15, 1.2, 1.25], dn: [0.8, 0.85, 0.9], r: [0.02, 0.03, 0.05], kr: [1.02, 1.05] },
      when: (v) => v.up > 1 + v.r && v.up > v.kr && !(v.up === 1.2 && v.dn === 0.8),
      ask: (v) => `A share at ₹ ${v.s} will be either ₹ ${(v.s * v.up).toFixed(0)} or ₹ ${(v.s * v.dn).toFixed(0)} after one period. The risk-free rate for the period is ${Math.round(v.r * 100)}%. Find the value of a call with strike ₹ ${(v.s * v.kr).toFixed(0)} by the risk-neutral method.`,
      ...RUPEES2,
      answer: (v) => (((1 + v.r - v.dn) / (v.up - v.dn)) * (v.s * v.up - v.s * v.kr)) / (1 + v.r),
      check: (v) => {
        const delta = (v.s * v.up - v.s * v.kr) / (v.s * v.up - v.s * v.dn);
        return delta * v.s - (delta * v.s * v.dn) / (1 + v.r);
      },
      wrong: [
        [(v) => ((1 + v.r - v.dn) / (v.up - v.dn)) * (v.s * v.up - v.s * v.kr), 'Not discounted', 'The expected payoff falls at the end of the period.'],
        [(v) => (0.5 * (v.s * v.up - v.s * v.kr)) / (1 + v.r), 'Equal chances assumed', 'Find p from the rate, u and d.'],
        [(v) => (((v.up - 1 - v.r) / (v.up - v.dn)) * (v.s * v.up - v.s * v.kr)) / (1 + v.r), 'Down probability used', 'p = (R − d) ÷ (u − d) goes with the up payoff.'],
      ],
      hint: 'The call is worth nothing in the down state.',
      work: (v) => [
        ['p', `(${(1 + v.r).toFixed(2)} − ${v.dn}) ÷ (${v.up} − ${v.dn})`],
        ['Value', `p × (${(v.s * v.up).toFixed(0)} − ${(v.s * v.kr).toFixed(0)}) ÷ ${(1 + v.r).toFixed(2)}`],
      ],
      why: 'Discounted risk-neutral expected payoff.',
      note: 'Keep p unrounded; answer to two decimals.',
    }),
    mcq({
      c: 'c5', d: 'complex',
      ask: 'A European call with strike ₹ 450 is worth ₹ 38. The share is ₹ 462, and the present value of the strike is ₹ 436. No dividend is due. What is the value of the put with the same strike and expiry?',
      right: '₹ 12',
      wrong: [
        ['₹ 26', 'Strike not discounted', 'Parity uses the present value of the strike.'],
        ['₹ 64', 'Signs reversed', 'P = C + present value of K − S.'],
        ['₹ 50', 'Difference of S and K added to C', 'Start from C + PV(K) = P + S.'],
      ],
      hint: 'C + PV(K) = P + S.',
      work: [['Parity', 'P = 38 + 436 − 462'], ['Put', '₹ 12']],
      why: 'Two portfolios with the same payoff at expiry must cost the same.',
    }),
    calc({
      c: 'c6', d: 'complex',
      vars: { s: range(300, 700, 20), r: [0.08, 0.1], n1: [0.5832, 0.6141, 0.6368, 0.6736], gap: [0.06, 0.08, 0.1] },
      ask: (v) => `For a 6 month European call the share is ₹ ${v.s}, the strike ₹ ${strikeOf(v)}, the rate ${Math.round(v.r * 100)}% continuously compounded, N(d1) = ${v.n1} and N(d2) = ${(v.n1 - v.gap).toFixed(4)}. Take e^−${(v.r / 2).toFixed(2)} = ${ex(-v.r / 2)}. Find the Black-Scholes value.`,
      ...RUPEES2,
      answer: (v) => v.s * v.n1 - strikeOf(v) * ex(-v.r / 2) * Number((v.n1 - v.gap).toFixed(4)),
      check: (v) => (v.s - strikeOf(v) * ex(-v.r / 2)) * v.n1 + strikeOf(v) * ex(-v.r / 2) * (v.n1 - Number((v.n1 - v.gap).toFixed(4))),
      wrong: [
        [(v) => v.s * v.n1 - strikeOf(v) * Number((v.n1 - v.gap).toFixed(4)), 'Strike not discounted', 'Use the present value of the strike.'],
        [(v) => (v.s - strikeOf(v) * ex(-v.r / 2)) * v.n1, 'N(d1) used for both terms', 'The strike term takes N(d2).'],
        [(v) => v.s - strikeOf(v) * ex(-v.r / 2), 'Probabilities left out', 'Weight each term by its N value.'],
      ],
      hint: 'S N(d1) less the discounted strike times N(d2).',
      work: (v) => [
        ['Share term', `${v.s} × ${v.n1}`],
        ['Strike term', `${strikeOf(v)} × ${ex(-v.r / 2)} × ${(v.n1 - v.gap).toFixed(4)}`],
        ['Value', 'Share term − strike term'],
      ],
      why: 'C = S N(d1) − K e^(−rt) N(d2).',
      note: 'Answer to two decimals.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'Which Greek measures how much the delta of an option changes when the price of the underlying changes?',
      right: 'Gamma',
      wrong: [
        ['Theta', 'Time decay confused with curvature', 'Theta is the change in premium as time passes.'],
        ['Vega', 'Volatility effect confused', 'Vega is the change in premium with volatility.'],
        ['Rho', 'Rate effect confused', 'Rho is the change in premium with the interest rate.'],
      ],
      hint: 'A change of a change.',
      work: [['Delta', 'Premium against price'], ['Gamma', 'Delta against price']],
      why: 'Gamma is the rate of change of delta.',
    }),
    mcq({
      c: 'c7', d: 'medium',
      ask: 'A firm can sell its plant for a fixed sum at any time if demand turns weak. This right is most like',
      right: 'an American put on the project',
      wrong: [
        ['an American call on the project', 'Selling read as buying', 'A call is a right to buy or to invest.'],
        ['a short put on the project', 'Holder and writer mixed up', 'The firm holds the right; it has written nothing.'],
        ['a forward sale of the project', 'Right read as duty', 'The firm is not bound to sell.'],
      ],
      hint: 'A right to get a floor value.',
      work: [['Right to sell', 'Put'], ['Any time', 'American']],
      why: 'Abandonment sets a floor under the value of the project, as a put does.',
    }),
    calc({
      c: 'c8', d: 'easy',
      vars: { n: [50000000, 80000000, 120000000, 150000000], px: range(20, 60, 5) },
      ask: (v) => `A bank holds credit default protection of ${inr(v.n)} on a company. After default the company’s bonds trade at ${v.px}% of face value. What does the seller pay on cash settlement?`,
      ...RUPEES,
      answer: (v) => (v.n * (100 - v.px)) / 100,
      check: (v) => v.n - (v.n * v.px) / 100,
      wrong: [
        [(v) => (v.n * v.px) / 100, 'Recovery paid', 'The seller pays the loss, not the value left.'],
        [(v) => v.n, 'Full notional paid', 'Full par is paid only when the bonds are delivered.'],
        [(v) => (v.n * (100 - v.px)) / 200, 'Loss halved', 'The seller bears the whole loss on the notional.'],
      ],
      hint: 'Par less market price.',
      work: (v) => [
        ['Loss per 100', `100 − ${v.px}`],
        ['Payment', `${inr(v.n)} × ${100 - v.px}%`],
      ],
      why: 'Cash settlement pays par minus market price.',
      note: 'Ignore premium already paid.',
    }),
    tf({
      c: 'c4', d: 'easy',
      ask: 'The most that the writer of a call option can gain is the premium received.',
      right: true,
      reason: 'If the price stays at or below the strike the call lapses; otherwise the writer loses part or more than the premium.',
      slip: ['Writer seen as gaining from a rise', 'A rise costs the writer.'],
      hint: 'What does the buyer pay at the start?',
      work: [['Best case', 'Call lapses'], ['Gain', 'Premium only']],
      why: 'The writer’s profit is capped while the loss on a call has no upper limit.',
    }),
    tf({
      c: 'c8', d: 'medium',
      ask: 'A weather derivative is the same as ordinary insurance, because both pay only after a proven loss from a rare disaster.',
      right: false,
      reason: 'A weather derivative pays on a measured index such as temperature and covers likely swings in volume; insurance covers rare, extreme loss and needs proof of it.',
      slip: ['Weather contract read as a policy', 'The payment follows the index, not a proven loss.'],
      hint: 'What triggers the payment?',
      work: [['Derivative', 'Index value'], ['Insurance', 'Proof of loss']],
      why: 'The two differ in trigger and in the kind of risk covered.',
    }),
    mcq({
      c: 'c1', d: 'easy',
      ask: 'Spot gold is ₹ 7,200 a gram and the two month futures price is ₹ 7,290. Which description is correct?',
      right: 'Contango, with basis of −₹ 90',
      wrong: [
        ['Contango, with basis of +₹ 90', 'Basis sign reversed', 'Basis is spot minus futures.'],
        ['Backwardation, with basis of −₹ 90', 'Names swapped', 'Futures above spot is contango.'],
        ['Backwardation, with basis of +₹ 90', 'Both reversed', 'Futures above spot gives a negative basis.'],
      ],
      hint: 'Compare futures with spot.',
      work: [['Basis', '7,200 − 7,290 = −90'], ['Name', 'Futures higher: contango']],
      why: 'Contango means futures above spot.',
    }),
    caseSet({
      c: 'c2', d: 'medium',
      facts: 'A share trades at ₹ 800 and pays no dividend in the next three months. Three month futures on it are quoted at ₹ 835, lot 500 shares. Money can be borrowed or lent at 10% continuously compounded. Take e^0.025 = 1.02532.',
      parts: [
        {
          ask: 'The fair futures price is',
          right: '₹ 820.26',
          wrong: [
            ['₹ 880.00', 'Full year of interest', 'Only three months of carry apply.'],
            ['₹ 780.24', 'Discounted instead of compounded', 'Carrying cost raises the futures price.'],
            ['₹ 800.00', 'Carry ignored', 'Holding the share costs interest.'],
          ],
          why: '800 × 1.02532 = 820.26.',
        },
        {
          ask: 'The arbitrage is to',
          right: 'borrow, buy the share and sell futures',
          wrong: [
            ['sell the share, lend and buy futures', 'Reverse trade chosen', 'That suits futures priced too low.'],
            ['borrow, buy the share and buy futures', 'No lock-in', 'Buying both doubles the exposure.'],
            ['lend and sell futures without the share', 'Unhedged sale', 'Selling futures alone is speculation.'],
          ],
          why: 'The futures are dear, so sell them and hold the share against them.',
        },
        {
          ask: 'The riskless profit on one lot at expiry is',
          right: '₹ 7,370',
          wrong: [
            ['₹ 17,500', 'Interest ignored', 'The loan has to be repaid with interest.'],
            ['₹ 15', 'Gain per share given', 'One lot has 500 shares.'],
            ['₹ 27,500', 'Sign of carry reversed', 'Interest reduces the gain.'],
          ],
          why: '(835 − 820.26) × 500 = ₹ 7,370.',
        },
      ],
      hint: 'Compare the quote with S × e^(rt).',
      work: [['Fair', '800 × 1.02532 = 820.26'], ['Gain per share', '835 − 820.26 = 14.74'], ['Per lot', '14.74 × 500 = 7,370']],
      why: 'Any gap from the cost of carry price can be locked in.',
      note: 'Costs and margins ignored.',
    }),
    caseSet({
      c: 'c4', d: 'complex',
      facts: 'Meena expects a large move in a share now near ₹ 700 but cannot tell the direction. Meena buys a call with strike ₹ 720 at ₹ 28 and a put with strike ₹ 680 at ₹ 22, both for the same date. The lot is 400 shares.',
      parts: [
        {
          ask: 'The largest possible loss on the two options is',
          right: '₹ 20,000',
          wrong: [
            ['₹ 11,200', 'Call premium only', 'Both premiums can be lost.'],
            ['₹ 2,400', 'Premiums netted', 'Both are paid, so add them.'],
            ['₹ 36,000', 'Strike gap added', 'The gap between strikes is not paid.'],
          ],
          why: '(28 + 22) × 400, when the price ends between 680 and 720.',
        },
        {
          ask: 'The break-even prices are',
          right: '₹ 630 and ₹ 770',
          wrong: [
            ['₹ 658 and ₹ 748', 'Own premium only', 'Both premiums must be recovered.'],
            ['₹ 650 and ₹ 750', 'Measured from 700', 'Measure from the two strikes.'],
            ['₹ 730 and ₹ 670', 'Premium applied inwards', 'Move outwards from the strikes.'],
          ],
          why: '680 − 50 and 720 + 50.',
        },
        {
          ask: 'If the share ends at ₹ 790, the net profit is',
          right: '₹ 8,000',
          wrong: [
            ['₹ 28,000', 'Premiums ignored', 'Deduct ₹ 50 a share.'],
            ['₹ 16,800', 'Put premium ignored', 'The unused put still cost money.'],
            ['₹ 24,000', 'Measured from 680', 'The call strike is 720.'],
          ],
          why: '(790 − 720 − 50) × 400.',
        },
      ],
      hint: 'Add the two premiums first.',
      work: [['Cost', '50 × 400 = 20,000'], ['Break-even', '630 and 770'], ['At 790', '(70 − 50) × 400 = 8,000']],
      why: 'This pair of options is a strangle: it gains only from a large move.',
      note: 'Interest on premium ignored.',
    }),
    long({
      c: 'c5', d: 'complex',
      ask: 'A share is at ₹ 250. In each of two periods it can rise by 16% or fall by 10%. The risk-free rate is 3% per period. For a European call with strike ₹ 260: (a) draw the price tree; (b) find the risk-neutral probability; (c) value the call; (d) find the value of the put with the same strike by put-call parity.',
      steps: [
        ['Prices after two periods ₹ 336.40, ₹ 261 and ₹ 202.50', 2],
        ['p = (1.03 − 0.90) ÷ (1.16 − 0.90) = 0.5', 1],
        ['Call payoffs ₹ 76.40, ₹ 1 and nil', 1],
        ['Values after one period ₹ 37.57 (up) and ₹ 0.49 (down)', 2],
        ['Call value today ₹ 18.48', 1],
        ['Put = 18.48 + 260 ÷ 1.0609 − 250 = ₹ 13.55', 2],
      ],
      hint: 'Work from the last column back.',
      work: [
        ['Up value', '(0.5 × 76.40 + 0.5 × 1) ÷ 1.03 = 37.57'],
        ['Down value', '(0.5 × 1) ÷ 1.03 = 0.49'],
        ['Today', '(0.5 × 37.57 + 0.5 × 0.49) ÷ 1.03 = 18.48'],
        ['Put', '18.48 + 245.08 − 250 = 13.55'],
      ],
      why: 'Backward induction prices the call; parity then gives the put without a second tree.',
      note: 'Small differences from rounding are acceptable.',
    }),
    long({
      c: 'c3', d: 'complex',
      ask: 'Ritu manages a share portfolio of ₹ 3,90,00,000 with beta 1.2. Index futures are at 24,000, lot 65. (a) How many contracts give a full hedge? (b) If the futures fall by 5% and the portfolio moves in line with its beta, show the result of the hedge. (c) How many contracts would instead bring beta down to 0.8?',
      steps: [
        ['Value of one contract ₹ 15,60,000', 1],
        ['Full hedge: sell 30 contracts', 2],
        ['Portfolio falls 6%, a loss of ₹ 23,40,000', 2],
        ['Futures gain 30 × 65 × 1,200 = ₹ 23,40,000, so net nil', 2],
        ['For beta 0.8 sell 10 contracts', 2],
      ],
      hint: 'Exposure is beta times value.',
      work: [
        ['Contract', '24,000 × 65 = 15,60,000'],
        ['Full hedge', '1.2 × 3,90,00,000 ÷ 15,60,000 = 30'],
        ['Loss', '1.2 × 5% × 3,90,00,000 = 23,40,000'],
        ['Lower beta', '(1.2 − 0.8) × 3,90,00,000 ÷ 15,60,000 = 10'],
      ],
      why: 'A full hedge removes market risk; a part hedge keeps some of it.',
      note: 'Basis change and interest on margin are ignored.',
    }),
  ],
  glossary: [
    ['Underlying', 'The asset, rate or event from which a derivative takes its value.'],
    ['Basis', 'Spot price less futures price.'],
    ['Margin', 'Money kept with the broker against losses on a position.'],
    ['Premium', 'Price paid by the buyer of an option.'],
    ['Strike price', 'Price at which the option may be exercised.'],
    ['Delta', 'Change in option premium for a change in the underlying.'],
    ['Real option', 'A choice about a real project that works like an option.'],
    ['Credit default swap', 'Contract that pays when a named borrower has a credit event.'],
  ],
});
