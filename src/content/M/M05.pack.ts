import { calc, caseSet, defineGuide, long, mcq, range, tf } from '../guide';

const TWO_DP = 'Do not round in between; answer to two decimal places.';
const FACTORS = 'Use the factors given. Answer to two decimal places.';
const RS = { unit: 'rupees', dp: 2 } as const;
/** A present value factor as a table prints it, to three places. */
const pvf = (rate: number, t: number) => Math.round(1000 / (1 + rate / 100) ** t) / 1000;
const f3 = (n: number) => n.toFixed(3);
/** Price of a Treasury bill sold at `cut` rupees below face for each 91 days. */
const bill = (v: { cut: number; days: number }) => Math.round((100 - (v.cut * v.days) / 91) * 100) / 100;
const price = (coupon: number, redeem: number, y: number) => coupon * (pvf(y, 1) + pvf(y, 2) + pvf(y, 3)) + redeem * pvf(y, 3);
const duration = (coupon: number, y: number) => {
  const pv = [1, 2, 3].map((t) => (t === 3 ? 100 + coupon : coupon) * pvf(y, t));
  return pv.reduce((s, x, i) => s + x * (i + 1), 0) / pv.reduce((s, x) => s + x, 0);
};

export const { pack, templates } = defineGuide('M05', {
  summary: 'Value shares, rights, bonds and hybrids, measure interest rate risk with duration, and work out money market yields.',
  under: 'Cash flows arise at the end of each year unless the question says otherwise. Tax and dealing costs are ignored unless given.',
  concepts: [
    { id: 'c1', title: 'Return, risk premium and the valuer', oneLiner: 'Required return = risk-free rate + beta × market risk premium; a valuer must be independent and careful.', links: ['c2', 'c4'] },
    { id: 'c2', title: 'Dividend discount models', oneLiner: 'A share is worth the present value of its dividends: level, constant growth, or growth in stages.', links: ['c1', 'c3'] },
    { id: 'c3', title: 'Earnings models and multiples', oneLiner: 'Gordon and Walter value a share from earnings and retention; a multiple applies a market ratio to a figure.', links: ['c2', 'c4'] },
    { id: 'c4', title: 'Free cash flow and enterprise value', oneLiner: 'Discount cash flow to the firm at the cost of capital, and cash flow to equity at the cost of equity.', links: ['c2', 'c3'] },
    { id: 'c5', title: 'Rights, preference shares and hybrids', oneLiner: 'Value each right by its terms: ex-right price, fixed dividend, conversion value or warrant value.', links: ['c6'] },
    { id: 'c6', title: 'Bonds, yields and term structure', oneLiner: 'Price is the present value of coupons and redemption; price and yield move in opposite directions.', links: ['c7', 'c5'] },
    { id: 'c7', title: 'Duration, immunisation and convexity', oneLiner: 'Duration is the present-value-weighted time to receive the cash; it measures how price reacts to yield.', links: ['c6'] },
    { id: 'c8', title: 'Money market instruments', oneLiner: 'Short, liquid instruments, often issued at a discount: yield is the gain over the price paid, put on a yearly basis.', links: ['c6'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'What would you pay today for a mango tree? You would count the fruit it will give, when it will come and how sure you are. A security is no different: **value is the present value of what it will pay**, at a rate that matches its risk. Compare value with price before you buy.\n\nAt Intermediate, you found the cost of equity and of debt. Here the same formulas are turned round to find **price**. The **required return** is the least an investor will accept, and comes from CAPM: Rf + β(Rm − Rf). The last term is the equity risk premium. The **IRR** of a security is the rate that equates its cash flows to its price; it assumes reinvestment at that rate. Use money (nominal) rates with money cash flows.\n\nA **registered valuer** follows a code of conduct: integrity, competence and due care, independence, confidentiality, records, no success fee, and no gifts that affect independence. A good value is an informed estimate, not an exact figure.',
    },
    {
      type: 'table',
      table: {
        caption: 'Equity valuation toolkit',
        head: ['Model', 'Value', 'Use when'],
        rows: [
          ['No growth', 'D ÷ Ke', 'Dividend is level'],
          ['Constant growth', 'D₀(1 + g) ÷ (Ke − g)', 'Steady growth below Ke'],
          ['Two or three stages', 'PV of dividends + PV of price when growth settles', 'Fast growth for a few years'],
          ['H model', 'D₀(1 + gₙ) ÷ (r − gₙ) + D₀H(g꜀ − gₙ) ÷ (r − gₙ)', 'Growth falls in a straight line over 2H years'],
          ['Gordon (earnings)', 'EPS(1 − b) ÷ (Ke − br)', 'Retention b and return r are steady'],
          ['Walter', '[D + (r ÷ Ke)(E − D)] ÷ Ke', 'Effect of payout on price'],
          ['PE multiple', 'EPS × PE of similar firms', 'EPS is after preference dividend'],
          ['FCFF', 'EBIT(1 − t) + depreciation − capex − rise in working capital', 'Value of the whole firm, at cost of capital'],
          ['FCFE', 'Net income + depreciation − capex − rise in working capital + net borrowing − preference dividend', 'Value of equity, at Ke'],
          ['Enterprise value', 'Market capitalisation + debt + minority interest − cash', 'Multiples such as EV ÷ EBITDA or EV ÷ sales'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Two-stage value of a share',
      md: 'Dividend just paid is ₹ 5. It grows at 12% for two years, then at 6% for ever. Ke is 14% (factors 0.877, 0.769).\n\nD₁ = 5.60, D₂ = 6.272. Price at end of year 2 = 6.272 × 1.06 ÷ (0.14 − 0.06) = 83.10.\n\nValue = 5.60 × 0.877 + (6.272 + 83.10) × 0.769 = **₹ 73.64**.',
    },
    {
      type: 'table',
      table: {
        caption: 'Bonds and hybrids',
        head: ['Item', 'Rule'],
        rows: [
          ['Bond value', 'Interest × annuity factor + redemption × PV factor; half-yearly: halve interest and rate, double periods'],
          ['Par, discount, premium', 'Yield equal to, above, below the coupon'],
          ['Over time', 'Price moves toward par at maturity; longer bonds react more to yield changes'],
          ['Approximate YTM', '[C + (F − P) ÷ n] ÷ [(F + P) ÷ 2]'],
          ['Forward rate', '(1 + s₃)³ ÷ (1 + s₂)² − 1'],
          ['Modified duration', 'Macaulay duration ÷ (1 + YTM ÷ n), n being interest periods a year; price change ≈ −MD × change in yield'],
          ['Convexity', 'C* = (V₊ + V₋ − 2V₀) ÷ [2V₀(Δy)²]; add C*(Δy)² × 100 to the % change'],
          ['Convertible', 'Conversion value = share price × ratio; premium = bond price − conversion value'],
          ['Warrant', '(Market price − exercise price) × shares per warrant'],
          ['Rights', 'Ex-right price = (old shares × price + money raised) ÷ all shares. Value of a right = ex-right price − issue price; for each old share, divide by the old shares needed for one new'],
          ['Refunding', 'PV of yearly after-tax saving − net initial outlay'],
        ],
      },
    },
    {
      type: 'table',
      table: {
        caption: 'Money market instruments',
        head: ['Instrument', 'Key facts'],
        rows: [
          ['Call and notice money', 'Mainly between banks: call is overnight, notice is 2 to 14 days'],
          ['Treasury bill', 'Government, 91, 182 or 364 days, issued at a discount; yield = (F − P) ÷ P × 365 ÷ days'],
          ['Commercial bill', 'Drawn by a seller on a buyer of goods, usually 3 to 6 months'],
          ['Certificate of deposit', 'Negotiable bank deposit, issued at a discount'],
          ['Commercial paper', 'Unsecured note of a highly rated company, 7 days to 1 year, at a discount'],
          ['Repo / reverse repo', 'Sale of securities with agreement to buy back; repo seen by the borrower, reverse repo by the lender'],
        ],
      },
    },
    {
      type: 'steps',
      title: 'Answering a multi-stage or bond question',
      steps: [
        { title: 'Time line', md: 'Write each year’s cash flow. Mark where growth or the rate changes.' },
        { title: 'Terminal value', md: 'Price at year n uses the cash flow of year n + 1. Discount it n years, not n + 1.' },
        { title: 'Match the rate', md: 'Equity flows at Ke; firm flows at the cost of capital; half-yearly flows at half the rate.' },
        { title: 'Compare', md: 'Value above price: buy. Value below price: sell or avoid.' },
      ],
    },
    { type: 'why', md: 'The price on a screen tells you what others pay, not what you get. A valuation makes each assumption visible, so that you can see which one, if wrong, would cost you the most.' },
  ],
  cards: [
    ['c1', 'CAPM required return?', 'Rf + β(Rm − Rf).', 'Rf 7%, β 1.2, Rm 12%: 13%.', 'Multiplying β by Rm alone.'],
    ['c1', 'What is equity risk premium?', 'The excess return of equity over the risk-free rate: β(Rm − Rf) for one share.', 'Return 16%, government bond 6.5%: 9.5%.', 'Calling the whole required return the premium.'],
    ['c1', 'What does IRR assume about cash received early?', 'It is reinvested at the IRR; a lower reinvestment rate lowers the realised return.', 'A 14% IRR with reinvestment at 9% realises less than 14%.', 'Treating IRR as sure to be earned.'],
    ['c1', 'Key points of the registered valuer’s code?', 'Integrity, competence and due care, independence, confidentiality, records, no success fee, limited gifts, fair and disclosed fees.', 'A valuer declines a job where a relative controls the company.', 'Charging a fee that depends on the deal closing.'],
    ['c1', 'How long are a valuer’s working papers kept?', 'Three years, or longer if the contract for the valuation says so. If a case is pending before the Tribunal or Appellate Tribunal, until it ends.', 'A case is open in year 4: keep the papers.', 'Destroying them after the report is signed.'],
    ['c2', 'Constant growth formula and its limit?', 'D₁ ÷ (Ke − g); it needs g below Ke.', 'D₁ ₹ 6, Ke 15%, g 7%: ₹ 75.', 'Using D₀ for D₁.'],
    ['c3', 'Gordon’s earnings model?', 'P = EPS₁(1 − b) ÷ (Ke − br).', 'EPS ₹ 10, b 0.5, r 16%, Ke 14%: 5 ÷ 0.06 = ₹ 83.33.', 'Using b instead of 1 − b on top.'],
    ['c4', 'Which rate goes with FCFF and which with FCFE?', 'FCFF: cost of capital. FCFE: cost of equity.', 'Firm value less debt gives equity value.', 'Discounting FCFF at Ke.'],
    ['c4', 'Which multiple suits a firm with losses?', 'EV ÷ sales, as sales stay positive.', 'A young technology firm.', 'Using a PE ratio with negative earnings.'],
    ['c5', 'Theoretical ex-right price?', '(n × P₀ + S) ÷ (n + n₁): old value plus money raised, over all shares.', '4 shares at ₹ 90 and 1 new at ₹ 60: ₹ 84.', 'Adding the subscription price to P₀ and halving.'],
    ['c5', 'How are preference shares valued?', 'Present value of dividends and redemption at the required rate; irredeemable: dividend ÷ required rate.', '₹ 9 dividend at 12%: ₹ 75.', 'Using the coupon rate as the discount rate.'],
    ['c5', 'How do warrants differ from convertibles?', 'A warrant is detachable, traded separately and needs cash on exercise; conversion needs no cash.', 'A warrant sweetens a debenture issue.', 'Treating both as the same.'],
    ['c6', 'What happens to a premium bond as time passes?', 'Its price falls toward par, if there is no default risk.', '₹ 108 today slides to ₹ 100 at maturity.', 'Expecting it to stay at the premium.'],
    ['c6', 'Three theories of term structure?', 'Expectations, liquidity preference and preferred habitat (market segmentation).', 'Liquidity preference explains an upward slope.', 'Saying the curve can only slope upward.'],
    ['c6', 'When is a bond refunding worthwhile?', 'When the present value of after-tax savings exceeds the net outlay, including the call premium.', 'Old 12% debt replaced by 9% debt.', 'Forgetting the unamortised issue cost written off.'],
    ['c7', 'What raises or lowers duration?', 'Longer maturity raises it; a higher coupon or a higher yield lowers it.', 'A zero coupon bond has duration equal to maturity.', 'Saying a coupon bond’s duration can exceed its maturity.'],
    ['c7', 'What is immunisation?', 'Matching duration to the holding period so that price risk and reinvestment risk offset.', 'Need in 3 years: hold duration 3.', 'Matching maturity instead of duration.'],
    ['c8', 'Repo and reverse repo?', 'One deal: repo to the party that sells securities for funds, reverse repo to the party that lends. For the central bank, the repo rate is its lending rate and is the higher one.', 'A bank borrows overnight against government bonds.', 'Treating them as two unrelated deals.'],
    ['c8', 'Yield of a discounted instrument?', '(Face − price) ÷ price × (days in year ÷ days) × 100.', 'Price ₹ 98 for 182 days: about 4.09% a year.', 'Dividing the discount by face value.'],
    ['c8', 'Marks of money market instruments?', 'Short term, large volume, deregulated rates, highly liquid and safe.', 'Treasury bills have negligible default risk.', 'Listing equity shares among them.'],
  ],
  questions: [
    calc({
      c: 'c1', d: 'medium',
      vars: { d0: range(3, 8, 0.5), g: [5, 6, 7, 8], rf: [6, 7, 8], rm: [12, 13, 14], beta: [0.8, 1.1, 1.25, 1.5] },
      when: (v) => v.rf + v.beta * (v.rm - v.rf) - v.g > 3,
      ask: (v) => `A company has just paid a dividend of ₹ ${v.d0}, growing at ${v.g}% a year. The risk-free rate is ${v.rf}%, the market return ${v.rm}% and the beta ${v.beta}. Find the equilibrium price of the share.`,
      ...RS,
      answer: (v) => (v.d0 * (1 + v.g / 100)) / ((v.rf + v.beta * (v.rm - v.rf) - v.g) / 100),
      check: (v) => (v.d0 * (100 + v.g)) / (v.rf * (1 - v.beta) + v.beta * v.rm - v.g),
      wrong: [
        [(v) => v.d0 / ((v.rf + v.beta * (v.rm - v.rf) - v.g) / 100), 'Dividend just paid used', 'Use next year’s dividend.'],
        [(v) => (v.d0 * (1 + v.g / 100)) / ((v.beta * v.rm - v.g) / 100), 'Beta applied to the market return', 'Beta multiplies only the premium Rm − Rf.'],
        [(v) => (v.d0 * (1 + v.g / 100)) / ((v.rf + v.beta * (v.rm - v.rf)) / 100), 'Growth left out', 'Subtract g from the required return.'],
      ],
      hint: 'Find Ke by CAPM first.',
      work: (v) => [['Ke', `${v.rf} + ${v.beta} × (${v.rm} − ${v.rf})`], ['Price', `${v.d0} × ${1 + v.g / 100} ÷ (Ke − g)`]],
      why: 'CAPM gives the required return and the growth model gives the price.',
      note: TWO_DP,
    }),
    calc({
      c: 'c2', d: 'complex',
      vars: { d0: [3, 4, 6, 8], g1: [15, 18, 20, 25], g2: [6, 7, 8], ke: [13, 14, 15, 16] },
      ask: (v) => `The dividend just paid is ₹ ${v.d0}. It will grow at ${v.g1}% for two years and then at ${v.g2}% for ever. The required return is ${v.ke}% (factors ${f3(pvf(v.ke, 1))} and ${f3(pvf(v.ke, 2))}). Find the value of the share.`,
      ...RS,
      answer: (v) => {
        const d1 = v.d0 * (1 + v.g1 / 100);
        const d2 = d1 * (1 + v.g1 / 100);
        return d1 * pvf(v.ke, 1) + d2 * pvf(v.ke, 2) + ((d2 * (1 + v.g2 / 100)) / ((v.ke - v.g2) / 100)) * pvf(v.ke, 2);
      },
      check: (v) => {
        const a = 1 + v.g1 / 100;
        return v.d0 * a * pvf(v.ke, 1) + v.d0 * a * a * pvf(v.ke, 2) * (1 + (100 + v.g2) / (v.ke - v.g2));
      },
      wrong: [
        [(v) => v.d0 * (1 + v.g1 / 100) * pvf(v.ke, 1) + v.d0 * (1 + v.g1 / 100) ** 2 * pvf(v.ke, 2), 'Terminal value left out', 'Dividends after year 2 are worth a great deal.'],
        [(v) => { const d2 = v.d0 * (1 + v.g1 / 100) ** 2; return v.d0 * (1 + v.g1 / 100) * pvf(v.ke, 1) + d2 * pvf(v.ke, 2) + (d2 / ((v.ke - v.g2) / 100)) * pvf(v.ke, 2); }, 'Year 2 dividend used for terminal value', 'The price at year 2 uses the year 3 dividend.'],
        [(v) => { const d2 = v.d0 * (1 + v.g1 / 100) ** 2; return v.d0 * (1 + v.g1 / 100) * pvf(v.ke, 1) + d2 * pvf(v.ke, 2) + (d2 * (1 + v.g2 / 100)) / ((v.ke - v.g2) / 100); }, 'Terminal value not discounted', 'It is a value at the end of year 2.'],
      ],
      hint: 'Dividends for two years, then a price at year 2.',
      work: (v) => [['Dividends', `D₁ = ${v.d0} × ${1 + v.g1 / 100}, D₂ = D₁ × ${1 + v.g1 / 100}`], ['Price at year 2', `D₂ × ${1 + v.g2 / 100} ÷ (${v.ke}% − ${v.g2}%)`], ['Value', `D₁ × ${f3(pvf(v.ke, 1))} + (D₂ + price) × ${f3(pvf(v.ke, 2))}`]],
      why: 'A two-stage model adds the present value of early dividends to that of the price when growth settles.',
      note: FACTORS,
    }),
    calc({
      c: 'c2', d: 'medium',
      vars: { d0: [3, 4, 5, 6, 8], gn: [5, 6, 7], gc: [15, 18, 20, 24], r: [12, 13, 14, 15], h: [2, 3, 4, 5] },
      ask: (v) => `Current dividend ₹ ${v.d0}. Growth is ${v.gc}% now and falls in a straight line over ${2 * v.h} years to ${v.gn}%, where it stays. The required return is ${v.r}%. Find the value by the H model.`,
      ...RS,
      answer: (v) => (v.d0 * (1 + v.gn / 100)) / ((v.r - v.gn) / 100) + (v.d0 * v.h * ((v.gc - v.gn) / 100)) / ((v.r - v.gn) / 100),
      check: (v) => (v.d0 * (100 + v.gn + v.h * (v.gc - v.gn))) / (v.r - v.gn),
      wrong: [
        [(v) => (v.d0 * (100 + v.gn + 2 * v.h * (v.gc - v.gn))) / (v.r - v.gn), 'Whole transition used for H', 'H is half of the transition period.'],
        [(v) => (v.d0 * (100 + v.gn)) / (v.r - v.gn), 'Premium for high growth left out', 'That values only the normal growth.'],
        [(v) => (v.d0 * (100 + v.gc)) / (v.r - v.gn), 'High rate used in the first term', 'The first term grows the dividend at the normal rate.'],
      ],
      hint: 'H = half the transition period.',
      work: (v) => [['Normal value', `${v.d0} × ${1 + v.gn / 100} ÷ (${v.r}% − ${v.gn}%)`], ['Growth premium', `${v.d0} × ${v.h} × (${v.gc}% − ${v.gn}%) ÷ (${v.r}% − ${v.gn}%)`]],
      why: 'The H model adds a premium for the fall from high to normal growth.',
      note: TWO_DP,
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { e: [8, 10, 12, 15, 18], payout: [30, 40, 60, 75], r: [10, 16, 18, 22], ke: [12, 14, 15] },
      ask: (v) => `EPS is ₹ ${v.e}, dividend payout is ${v.payout}%, return on investment is ${v.r}% and cost of equity ${v.ke}%. Find the price by Walter’s model.`,
      ...RS,
      answer: (v) => ((v.e * v.payout) / 100 + (v.r / v.ke) * (v.e - (v.e * v.payout) / 100)) / (v.ke / 100),
      check: (v) => (v.e * (v.payout / 100)) / (v.ke / 100) + (v.r * v.e * (1 - v.payout / 100)) / (v.ke * (v.ke / 100)),
      wrong: [
        [(v) => (v.e * v.payout) / 100 / (v.ke / 100), 'Retained earnings ignored', 'Walter adds the value of retained profit.'],
        [(v) => ((v.e * v.payout) / 100 + (v.ke / v.r) * (v.e - (v.e * v.payout) / 100)) / (v.ke / 100), 'Return and cost swapped', 'The ratio is r ÷ Ke.'],
        [(v) => v.e / (v.ke / 100), 'Earnings capitalised', 'This ignores what happens to retained profit.'],
      ],
      hint: 'Split EPS into dividend and retained part.',
      work: (v) => [['Dividend', `${v.e} × ${v.payout}%`], ['Price', `[D + (${v.r} ÷ ${v.ke}) × (E − D)] ÷ ${v.ke}%`]],
      why: 'Retained profit is worth more than a rupee when r exceeds Ke, and less when it does not.',
      note: TWO_DP,
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { eps: [18, 22, 26, 30], capex: [14, 17, 20], dep: [6, 8, 9], wc: [2, 3, 4, 5], dr: [20, 30, 40, 50] },
      ask: (v) => `Per share: earnings ₹ ${v.eps}, capital spending ₹ ${v.capex}, depreciation ₹ ${v.dep} and rise in working capital ₹ ${v.wc}. The firm finances ${v.dr}% of net new investment with debt and keeps that ratio. Find the free cash flow to equity per share.`,
      ...RS,
      answer: (v) => v.eps - (1 - v.dr / 100) * (v.capex - v.dep + v.wc),
      check: (v) => v.eps + v.dep - v.capex - v.wc + (v.dr / 100) * (v.capex - v.dep + v.wc),
      wrong: [
        [(v) => v.eps - (v.capex - v.dep + v.wc), 'Borrowing left out', 'Debt pays for part of the new investment.'],
        [(v) => v.eps - (v.dr / 100) * (v.capex - v.dep + v.wc), 'Debt share deducted', 'Equity bears the share not financed by debt.'],
        [(v) => v.eps - (1 - v.dr / 100) * (v.capex + v.wc), 'Depreciation not netted', 'Depreciation is a non-cash charge; deduct only net capital spending.'],
      ],
      hint: 'Equity pays (1 − debt ratio) of net investment.',
      work: (v) => [['Net investment', `${v.capex} − ${v.dep} + ${v.wc}`], ['FCFE', `${v.eps} − ${1 - v.dr / 100} × net investment`]],
      why: 'Free cash flow to equity is what is left after reinvestment net of new borrowing.',
      note: TWO_DP,
    }),
    calc({
      c: 'c5', d: 'easy',
      vars: { n: [3, 4, 5, 9], p: range(120, 240, 15), s: [60, 75, 90, 100] },
      ask: (v) => `A company offers 1 new share at ₹ ${v.s} for every ${v.n} held. The share trades at ₹ ${v.p} before the issue. Find the theoretical ex-right price.`,
      ...RS,
      answer: (v) => (v.n * v.p + v.s) / (v.n + 1),
      check: (v) => v.p - (v.p - v.s) / (v.n + 1),
      wrong: [
        [(v) => (v.p + v.s) / 2, 'Simple average of the two prices', 'There are more old shares than new.'],
        [(v) => (v.n * v.p + v.s) / v.n, 'New share left out of the count', 'Divide by all shares after the issue.'],
        [(v) => v.p - v.s / v.n, 'Price reduced by the subscription per share', 'Weight old price and new money together.'],
      ],
      hint: 'Total value ÷ total shares.',
      work: (v) => [['Value', `${v.n} × ${v.p} + ${v.s}`], ['Shares', `${v.n} + 1`]],
      why: 'Ex-right price spreads old value and new money over all shares.',
      note: TWO_DP,
    }),
    mcq({
      c: 'c4', d: 'easy',
      ask: 'Which item is deducted in arriving at enterprise value from market capitalisation and debt?',
      right: 'Cash and cash equivalents',
      wrong: [
        ['Interest-bearing borrowings', 'Debt treated as a deduction', 'Debt is added.'],
        ['Minority interest in the group', 'Outside claim treated as a deduction', 'Minority interest is added.'],
        ['Depreciation for the year', 'Profit item mixed into a value', 'It is not part of enterprise value.'],
      ],
      hint: 'A buyer gets this money back.',
      work: [['Add', 'Market capitalisation, debt, minority interest'], ['Deduct', 'Cash and equivalents']],
      why: 'Cash reduces the net cost of buying the business.',
    }),
    calc({
      c: 'c6', d: 'easy',
      vars: { c: [7, 8, 9, 11, 12], redeem: [100, 105], y: [9, 10, 12, 13] },
      ask: (v) => `A bond of face value ₹ 100 pays ${v.c}% yearly and is redeemed at ₹ ${v.redeem} after 3 years. The required yield is ${v.y}% (factors ${f3(pvf(v.y, 1))}, ${f3(pvf(v.y, 2))}, ${f3(pvf(v.y, 3))}). Find its value.`,
      ...RS,
      answer: (v) => price(v.c, v.redeem, v.y),
      check: (v) => [v.c, v.c, v.c + v.redeem].reduce((s, x, i) => s + x * pvf(v.y, i + 1), 0),
      wrong: [
        [(v) => price(v.c, v.redeem, v.c), 'Coupon rate used to discount', 'Discount at the required yield.'],
        [(v) => 3 * v.c + v.redeem, 'No discounting', 'Money received later is worth less.'],
        [(v) => v.redeem * pvf(v.y, 3), 'Coupons left out', 'The interest has value too.'],
      ],
      hint: 'Coupons plus redemption, each discounted.',
      work: (v) => [['Coupons', `${v.c} × (${f3(pvf(v.y, 1))} + ${f3(pvf(v.y, 2))} + ${f3(pvf(v.y, 3))})`], ['Redemption', `${v.redeem} × ${f3(pvf(v.y, 3))}`]],
      why: 'A bond is worth the present value of its cash flows at the required yield.',
      note: FACTORS,
    }),
    tf({
      c: 'c6', d: 'easy',
      ask: 'A bond whose coupon rate is above the yield required by the market sells at a discount.',
      right: false,
      reason: 'It pays more than the market asks, so buyers pay a premium.',
      slip: ['Direction of price and yield reversed', 'Higher coupon than yield means a price above par.'],
      hint: 'Would you pay more for more interest?',
      work: [['Coupon above yield', 'Premium'], ['Coupon below yield', 'Discount']],
      why: 'Price adjusts until a buyer earns exactly the market yield.',
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { s2: [8, 8.5, 9, 9.5], s3: [9.6, 10, 10.5, 11] },
      ask: (v) => `The 2-year spot rate is ${v.s2}% and the 3-year spot rate is ${v.s3}%, both yearly. Find the forward rate for year 3.`,
      unit: 'percent',
      answer: (v) => ((1 + v.s3 / 100) ** 3 / (1 + v.s2 / 100) ** 2 - 1) * 100,
      check: (v) => (Math.exp(3 * Math.log(1 + v.s3 / 100) - 2 * Math.log(1 + v.s2 / 100)) - 1) * 100,
      wrong: [
        [(v) => 3 * v.s3 - 2 * v.s2, 'Simple interest used', 'Rates compound, so use powers.'],
        [(v) => ((1 + v.s3 / 100) / (1 + v.s2 / 100) - 1) * 100, 'Powers left out', 'A 3-year rate is earned for three years.'],
        [(v) => (v.s2 + v.s3) / 2, 'Average of the two rates', 'The forward rate links the two investment periods.'],
      ],
      hint: 'Three years at s₃ = two years at s₂ × one year at the forward rate.',
      work: (v) => [['Relation', `(1.0 + ${v.s3}%)³ = (1.0 + ${v.s2}%)² × (1 + f₃)`], ['Solve', 'Divide and subtract 1']],
      why: 'A forward rate is the rate implied between two spot rates.',
      note: TWO_DP,
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { c: [6, 8, 9, 12, 14], y: [8, 10, 11, 13] },
      ask: (v) => `A 3-year bond of ₹ 100 pays ${v.c}% yearly and is redeemed at par. The yield is ${v.y}% (factors ${f3(pvf(v.y, 1))}, ${f3(pvf(v.y, 2))}, ${f3(pvf(v.y, 3))}). Find its Macaulay duration.`,
      unit: 'years',
      answer: (v) => duration(v.c, v.y),
      check: (v) => {
        const a = v.c * pvf(v.y, 1);
        const b = v.c * pvf(v.y, 2);
        const d = (100 + v.c) * pvf(v.y, 3);
        return 3 - (2 * a + b) / (a + b + d);
      },
      wrong: [
        [(v) => duration(v.c, v.y) / (1 + v.y / 100), 'Modified duration given', 'Macaulay duration is not divided by 1 + yield.'],
        [(v) => (v.c + 2 * v.c + 3 * (100 + v.c)) / (100 + 3 * v.c), 'Cash flows not discounted', 'Weights are present values.'],
        [() => 3, 'Maturity given', 'A coupon bond returns part of its money earlier.'],
      ],
      hint: 'Weight each year by the present value received.',
      work: (v) => [['Present values', `${v.c} × ${f3(pvf(v.y, 1))}, ${v.c} × ${f3(pvf(v.y, 2))}, ${100 + v.c} × ${f3(pvf(v.y, 3))}`], ['Duration', 'Σ (year × PV) ÷ Σ PV']],
      why: 'Macaulay duration is the present-value-weighted time to receive the cash.',
      note: FACTORS,
    }),
    calc({
      c: 'c7', d: 'medium',
      vars: { d1: [1, 1.5, 2], d2: [5, 6, 7.5], h: [2.5, 3, 3.5, 4] },
      ask: (v) => `Money is needed after ${v.h} years. Bond P has a duration of ${v.d1} years and Bond Q of ${v.d2} years, at the same yield. What share of the money should go into Bond P to immunise it?`,
      unit: 'percent',
      answer: (v) => ((v.d2 - v.h) / (v.d2 - v.d1)) * 100,
      check: (v) => (1 - (v.h - v.d1) / (v.d2 - v.d1)) * 100,
      wrong: [
        [(v) => ((v.h - v.d1) / (v.d2 - v.d1)) * 100, 'Weight of the other bond', 'That is the share of Bond Q.'],
        [(v) => (v.d1 / v.h) * 100, 'Ratio of duration to horizon', 'Set the weighted duration equal to the horizon.'],
        [(v) => (v.d2 / (v.d1 + v.d2)) * 100, 'Weights in inverse proportion to durations', 'The horizon must enter the weights.'],
      ],
      hint: 'w × d₁ + (1 − w) × d₂ = horizon.',
      work: (v) => [['Equation', `${v.d1}w + ${v.d2}(1 − w) = ${v.h}`], ['Solve', `w = (${v.d2} − ${v.h}) ÷ (${v.d2} − ${v.d1})`]],
      why: 'The portfolio’s duration is the weighted average of the bonds’ durations.',
      note: TWO_DP,
    }),
    calc({
      c: 'c8', d: 'easy',
      vars: { cut: [1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9], days: [91, 182] },
      ask: (v) => `A Treasury bill of ${v.days} days, face value ₹ 100, is bought at ₹ ${bill(v)}. Find its annualised yield on a 365-day year.`,
      unit: 'percent',
      answer: (v) => ((100 - bill(v)) / bill(v)) * (365 / v.days) * 100,
      check: (v) => (100 / bill(v) - 1) * (36500 / v.days),
      wrong: [
        [(v) => ((100 - bill(v)) / 100) * (365 / v.days) * 100, 'Divided by face value', 'The investor pays the price, not the face.'],
        [(v) => ((100 - bill(v)) / bill(v)) * (360 / v.days) * 100, '360-day year used', 'Treasury bill yields use 365 days here.'],
        [(v) => ((100 - bill(v)) / bill(v)) * 100, 'Not put on a yearly basis', 'Scale by 365 ÷ days.'],
      ],
      hint: 'Gain ÷ price, then annualise.',
      work: (v) => [['Gain', `100 − ${bill(v)}`], ['Yield', `gain ÷ ${bill(v)} × 365 ÷ ${v.days}`]],
      why: 'The discount is the whole return on a Treasury bill.',
      note: TWO_DP,
    }),
    calc({
      c: 'c8', d: 'complex',
      vars: { face: [200, 400, 500, 800], clean: [96.5, 98, 101.5], coupon: [7.2, 9], acc: [80, 120, 200], margin: [2, 3, 4], rate: [6, 6.5, 7.2], days: [7, 10, 15] },
      ask: (v) => `In a repo, securities of face value ₹ ${v.face} lakh with a ${v.coupon}% coupon are sold at a clean price of ₹ ${v.clean} per ₹ 100, with ${v.acc} days of accrued interest. The margin is ${v.margin}%, the repo rate ${v.rate}% and the term ${v.days} days. Find the amount repaid (360-day year).`,
      unit: 'plain', dp: 2, suffix: 'lakh',
      answer: (v) => {
        const dirty = v.clean + (v.coupon * v.acc) / 360;
        return ((v.face * dirty) / 100) * (1 - v.margin / 100) * (1 + (v.rate / 100) * (v.days / 360));
      },
      check: (v) => {
        const start = (v.face * v.clean * (100 - v.margin)) / 10000 + (v.face * v.coupon * v.acc * (100 - v.margin)) / (360 * 10000);
        return start + (start * v.rate * v.days) / 36000;
      },
      wrong: [
        [(v) => ((v.face * v.clean) / 100) * (1 - v.margin / 100) * (1 + (v.rate / 100) * (v.days / 360)), 'Accrued interest left out', 'The repo starts at the dirty price.'],
        [(v) => ((v.face * (v.clean + (v.coupon * v.acc) / 360)) / 100) * (1 + (v.rate / 100) * (v.days / 360)), 'Margin not deducted', 'The lender advances less than the dirty value.'],
        [(v) => ((v.face * (v.clean + (v.coupon * v.acc) / 360)) / 100) * (1 - v.margin / 100), 'Interest for the term left out', 'That is the start amount.'],
      ],
      hint: ['Dirty price = clean price + accrued interest.', 'Lend the dirty value less margin, then add repo interest.'],
      work: (v) => [['Dirty price', `${v.clean} + ${v.coupon} × ${v.acc} ÷ 360`], ['Start amount', `${v.face} × dirty ÷ 100 × (100 − ${v.margin})%`], ['Repayment', `Start × (1 + ${v.rate}% × ${v.days} ÷ 360)`]],
      why: 'The second leg returns the cash advanced with interest at the repo rate.',
      note: 'Use 360 days for accrued interest and repo interest. Do not round in between; answer in ₹ lakh, to two decimal places.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'Investors who prefer short maturities ask for extra return to lend long, so the yield curve slopes upward. Which theory states this?',
      right: 'Liquidity preference theory',
      wrong: [
        ['Expectations theory', 'Premium mistaken for forecast', 'It reads long rates as unbiased forecasts of future short rates.'],
        ['Immunisation theory', 'Risk tool taken as a theory of rates', 'Immunisation is a way to manage risk.'],
        ['Random walk theory', 'Share price theory brought in', 'It concerns share price changes.'],
      ],
      hint: 'The extra is a premium for giving up liquidity.',
      work: [['Cause', 'Premium for longer lock-in'], ['Theory', 'Liquidity preference']],
      why: 'Risk-averse investors want a premium for longer maturities.',
    }),
    mcq({
      c: 'c1', d: 'medium',
      ask: 'A registered valuer is offered a fee of 1% of the deal value, payable only if the merger goes through. What should the valuer do?',
      right: 'Refuse, because a success fee is not allowed',
      wrong: [
        ['Accept it, once it is disclosed to both sides', 'Disclosure thought to cure the fault', 'The fee itself is barred for an independent valuer.'],
        ['Accept it, if the value found is reasonable', 'Good result thought to justify terms', 'The fee creates an interest in the outcome.'],
        ['Accept half now and half if the deal closes', 'Partial contingency taken as allowed', 'Any part that depends on success is still a success fee.'],
      ],
      hint: 'Would the valuer be independent?',
      work: [['Rule', 'No success fee'], ['Reason', 'Independence']],
      why: 'A fee that depends on the deal gives the valuer an interest in the result.',
    }),
    caseSet({
      c: 'c5', d: 'medium',
      facts: 'Hemavati Ltd. has a convertible debenture of face value ₹ 500, coupon 9%, convertible into 16 equity shares. The debenture trades at ₹ 612 and the share at ₹ 34. Without the conversion right the debenture would be worth ₹ 480.',
      parts: [
        {
          ask: 'The conversion value of the debenture is',
          right: '₹ 544',
          wrong: [
            ['₹ 500', 'Face value taken', 'Conversion value depends on the share price.'],
            ['₹ 612', 'Market price taken', 'That is what the debenture sells for.'],
            ['₹ 480', 'Straight value taken', 'That ignores conversion.'],
          ],
          why: '16 × ₹ 34 = ₹ 544.',
        },
        {
          ask: 'The conversion premium as a percentage of conversion value is',
          right: '12.50%',
          wrong: [
            ['11.11%', 'Divided by market price', 'Divide by conversion value.'],
            ['27.50%', 'Downside measure given', '27.50% compares price with straight value.'],
            ['22.40%', 'Compared with face value', '(612 − 500) ÷ 500 is not the premium.'],
          ],
          why: '(612 − 544) ÷ 544 = 12.50%.',
        },
        {
          ask: 'The conversion parity price of the share is',
          right: '₹ 38.25',
          wrong: [
            ['₹ 34.00', 'Current price given', 'At ₹ 34 the holder would still lose on conversion.'],
            ['₹ 30.00', 'Straight value used', '480 ÷ 16 is not the parity price.'],
            ['₹ 31.25', 'Face value used', 'Use the market price of the debenture.'],
          ],
          why: '612 ÷ 16 = ₹ 38.25.',
        },
        {
          ask: 'The downside risk, measured on the straight value, is',
          right: '27.50%',
          wrong: [
            ['21.57%', 'Divided by market price', 'The question measures it on straight value.'],
            ['12.50%', 'Conversion premium given', 'That compares with conversion value.'],
            ['13.33%', 'Conversion value compared', 'It compares 544 with 480.'],
          ],
          why: '(612 − 480) ÷ 480 = 27.50%.',
        },
      ],
      hint: 'Write the three values: market, conversion, straight.',
      work: [['Conversion value', '16 × 34 = 544'], ['Premium', '68 ÷ 544 = 12.50%'], ['Parity', '612 ÷ 16 = 38.25'], ['Downside', '132 ÷ 480 = 27.50%']],
      why: 'A convertible sits between a bond (floor) and a share (upside).',
    }),
    caseSet({
      c: 'c7', d: 'complex',
      facts: 'Tapti Finance Ltd. holds a bond priced at ₹ 920 with a Macaulay duration of 4.2 years and a yield of 12% a year, interest paid yearly. The treasury expects the yield to rise by 0.50 percentage point. The convexity measure C* of the bond is 16.',
      parts: [
        {
          ask: 'The modified duration of the bond is',
          right: '3.75',
          wrong: [
            ['4.20', 'Macaulay duration used', 'Divide by 1 + yield.'],
            ['4.70', 'Multiplied by 1 + yield', 'The division lowers it.'],
            ['3.96', 'Half-yearly formula used', 'Interest is yearly: divide by 1.12.'],
          ],
          why: '4.2 ÷ 1.12 = 3.75.',
        },
        {
          ask: 'Using modified duration alone, the new price is about',
          right: '₹ 902.75',
          wrong: [
            ['₹ 937.25', 'Direction reversed', 'A rise in yield lowers price.'],
            ['₹ 900.68', 'Macaulay duration used', 'Use modified duration.'],
            ['₹ 885.50', 'Change taken as 1 point', 'The rise is 0.50 point.'],
          ],
          why: '−3.75 × 0.50% = −1.875%; 920 × 0.98125 = ₹ 902.75.',
        },
        {
          ask: 'With the convexity adjustment, the new price is about',
          right: '₹ 903.12',
          wrong: [
            ['₹ 902.38', 'Adjustment deducted', 'The convexity term is added.'],
            ['₹ 902.75', 'Adjustment ignored', 'C*(Δy)² × 100 adds 0.04%.'],
            ['₹ 906.43', 'Decimal point slipped in the term', 'The term is 0.04%, not 0.40%.'],
          ],
          why: '16 × 0.005² × 100 = 0.04%; net change −1.835%.',
        },
      ],
      hint: 'Duration first, then the convexity term.',
      work: [['MD', '4.2 ÷ 1.12 = 3.75'], ['Duration only', '920 × (1 − 0.01875) = 902.75'], ['With convexity', '920 × (1 − 0.01875 + 0.0004) = 903.12']],
      why: 'Duration assumes a straight line; convexity corrects for the curve.',
    }),
    long({
      c: 'c6', d: 'complex',
      ask: 'Mahanadi Ltd. has ₹ 500 lakh of 11% debentures with 5 years left. It can refund them with a new 5-year 9% issue of ₹ 500 lakh, at an issue cost of ₹ 8 lakh. The call premium is 3%. Unamortised issue cost of ₹ 5 lakh on the old debentures can be written off on call. The call premium and this cost are allowed for tax. Tax is 25% and the 5-year annuity factor at 6.75% is 4.128. Should it refund?',
      steps: [
        ['Cost of calling = 500 + 15 = ₹ 515 lakh; net new proceeds = 500 − 8 = ₹ 492 lakh', 1],
        ['Tax saved on call premium and unamortised cost = 25% × (15 + 5) = ₹ 5 lakh; net outlay = ₹ 18 lakh', 2],
        ['Interest saved = 500 × 2% = ₹ 10 lakh a year', 1],
        ['Yearly amortisation: old 1.00, new 1.60; net saving = 10 − 25% × (10 + 1.00 − 1.60) = ₹ 7.65 lakh', 2],
        ['Present value = 7.65 × 4.128 = ₹ 31.58 lakh', 1],
        ['NPV = 31.58 − 18 = ₹ 13.58 lakh, so refund', 1],
      ],
      hint: 'Outlay first, yearly saving next, discount at the after-tax cost of new debt.',
      work: [['Outlay', '515 − 492 − 5 = 18'], ['Saving', '10 − 2.35 = 7.65'], ['NPV', '31.58 − 18 = 13.58']],
      why: 'Refunding pays when the savings from the lower coupon outweigh the cost of replacing the debt.',
      note: 'Issue costs are written off evenly over 5 years for tax. There is no overlap of interest. Discount at the after-tax rate of the new debt, 6.75%. Amounts are in ₹ lakh.',
    }),
    long({
      c: 'c1', d: 'medium',
      ask: 'A valuer is asked to value a fast-growing unlisted company for a merger. State the precautions to take and the duties of independence and record keeping.',
      steps: [
        ['A valuation is a professional estimate, not an exact figure; collect data and understand the firm before modelling', 1],
        ['Go beyond the financial statements: scalability, ease of copying, growth potential and cross-selling', 1],
        ['Balance the numbers with the story, and allow for the effect of emotion on market prices', 1],
        ['Independence: no assignment if the valuer, a relative or associate is not independent; disclose conflicts; no success fee', 1],
        ['Do not deal in the company’s securities after learning of a possible assignment, and keep information confidential', 1],
        ['Keep records of decisions and evidence, with working papers for three years (longer if the contract says so) and until any pending case ends', 1],
      ],
      hint: 'Think of judgement first, then the code of conduct.',
      work: [['Precautions', 'Estimate, narrative, numbers, emotion'], ['Duties', 'Independence, confidentiality, records']],
      why: 'A value can be relied upon only if the valuer is careful, independent and able to show the basis.',
    }),
  ],
  glossary: [
    ['Intrinsic value', 'Present value of the cash a security is expected to give.'],
    ['Terminal value', 'The value at the end of the forecast period of all later cash flows.'],
    ['Ex-right price', 'The price expected once a rights issue has been made.'],
    ['Conversion value', 'Share price × number of shares a convertible turns into.'],
    ['Yield to maturity', 'The discount rate that makes a bond’s cash flows equal its price.'],
    ['Spot rate', 'Today’s yield on a single payment due at a future date.'],
    ['Forward rate', 'The rate for a future period implied by today’s spot rates.'],
    ['Dirty price', 'Clean price plus accrued interest.'],
    ['Call premium', 'Extra paid over face value to redeem a bond early.'],
  ],
});
