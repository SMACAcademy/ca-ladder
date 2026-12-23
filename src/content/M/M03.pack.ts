import { calc, caseSet, defineGuide, long, mcq, range, tf } from '../guide';

const LAKH = { unit: 'plain', dp: 2, suffix: 'lakh' } as const;
const FACTORS = 'Use the discount factors given. Amounts are in ₹ lakh, to two decimal places.';
/** A present value factor as a table prints it, to three places. */
const pvf = (rate: number, t: number) => Math.round(1000 / (1 + rate / 100) ** t) / 1000;
const annuity = (rate: number, n: number) => Array.from({ length: n }, (_, i) => pvf(rate, i + 1)).reduce((a, b) => a + b, 0);
const f3 = (n: number) => n.toFixed(3);
const lk = (n: number) => String(Math.round(n * 1000) / 1000);
/** NPV of a 2-year project whose revenue and cost inflate at different rates; tax saved on depreciation does not. */
const twoYear = (v: { rev: number; cost: number; dep: number; ir: number; ic: number; tax: number; k: number }) => {
  const keep = 1 - v.tax / 100;
  const shield = (v.dep * v.tax) / 100;
  const a = 1 + v.ir / 100;
  const b = 1 + v.ic / 100;
  return ((v.rev * a - v.cost * b) * keep + shield) * pvf(v.k, 1) + ((v.rev * a * a - v.cost * b * b) * keep + shield) * pvf(v.k, 2) - 2 * v.dep;
};

export const { pack, templates } = defineGuide('M03', {
  summary: 'Appraise projects when prices rise and cash flows are risky, decide when to replace an asset, and value the gain from debt.',
  under: 'Cash flows arise at the end of each year unless the question says otherwise.',
  concepts: [
    { id: 'c1', title: 'Inflation, technology and policy', oneLiner: 'Match money cash flows with the money rate, or real cash flows with the real rate; review as technology and policy change.', links: ['c2', 'c4'] },
    { id: 'c2', title: 'Risk, uncertainty and their sources', oneLiner: 'Risk has known probabilities and uncertainty does not; sources are inside the firm or outside it.', links: ['c3', 'c5'] },
    { id: 'c3', title: 'Expected value, deviation and variation', oneLiner: 'Expected NPV measures return, standard deviation spread, and coefficient of variation risk per rupee of return.', links: ['c2', 'c4'] },
    { id: 'c4', title: 'Risk-adjusted rate and certainty equivalent', oneLiner: 'Either raise the discount rate for risk, or cut the cash flows to sure amounts and discount at the risk-free rate.', links: ['c3', 'c5'] },
    { id: 'c5', title: 'Sensitivity, scenario and simulation', oneLiner: 'Change one input, change several together, or draw many random values to see how NPV behaves.', links: ['c2', 'c6'] },
    { id: 'c6', title: 'Decision trees', oneLiner: 'Draw decisions and chance events left to right, then solve right to left.', links: ['c3', 'c5'] },
    { id: 'c7', title: 'Replacement and optimum cycle', oneLiner: 'Use only the changes in cash flow; compare unequal lives by equivalent annual cost.', links: ['c1'] },
    { id: 'c8', title: 'Adjusted present value', oneLiner: 'APV = NPV as if all equity financed + present value of the tax saved on interest.', links: ['c4'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'A shopkeeper who expects to earn ₹ 500 a day knows that some days bring ₹ 200 and some ₹ 900, and that next year ₹ 500 will buy less. A project is the same.\n\nAt Intermediate, cash flows were taken as **certain**. Here they are not. Prices rise, technology moves and government policy changes, such as tax rates, interest rates or exchange rates. **Risk** means the outcomes and their probabilities are known. **Uncertainty** means probabilities cannot be assigned.\n\nRisk comes from inside (the **project**: delay, wrong estimates; the **company**: rating, key people, disputes) and outside (the **industry**, the **market**, **competition**, the **economy** and **international** events).',
    },
    {
      type: 'example',
      title: 'Return and risk in one view',
      md: 'A project may bring ₹ 40 lakh (probability 0.3), ₹ 60 lakh (0.4) or ₹ 80 lakh (0.3) a year.\n\nExpected cash flow = 40 × 0.3 + 60 × 0.4 + 80 × 0.3 = **₹ 60 lakh**. Variance = 400 × 0.3 + 0 + 400 × 0.3 = 240. Standard deviation = **₹ 15.49 lakh**. Coefficient of variation = 15.49 ÷ 60 = **0.258**.\n\nWith **independent** yearly cash flows, the deviation of the present value is √[Σ σt² ÷ (1 + r)^2t] (Hillier’s model). If cash flows depend perfectly on each other, a bad first year means bad years all through. With a worst-case chance of 0.3 a year for 3 years, the worst case all through then has a chance of 0.3. If the years are independent it is 0.3³ = 0.027.',
    },
    {
      type: 'table',
      table: {
        caption: 'Ways to build risk into a decision',
        head: ['Method', 'What you do', 'Watch out'],
        rows: [
          ['Risk-adjusted discount rate', 'Rate = risk-free rate + risk premium', 'Premium is hard to fix; assumes risk grows steadily with time'],
          ['Certainty equivalent', 'Multiply each cash flow by a factor from 0 to 1; discount at the risk-free rate', 'Factors are a matter of judgement; compare IRR with the risk-free rate'],
          ['Sensitivity', 'Change one input and see NPV', 'Assumes inputs are independent; ignores probability'],
          ['Scenario', 'Change several inputs together: worst, likely, best', 'More work; few cases only'],
          ['Simulation (Monte Carlo)', 'Draw random values many times and get a spread of NPVs', 'Hard to model; rough in the tails'],
          ['Decision tree', 'Square for a decision, circle for chance', 'Solve from the right'],
        ],
      },
    },
    {
      type: 'steps',
      title: 'A replacement question',
      steps: [
        { title: 'Money at the start', md: 'Cost of the new asset − sale value of the old − tax saved (or + tax paid) on the gain or loss against book value.' },
        { title: 'Yearly change', md: '(Change in sales and operating costs − change in depreciation) × (1 − tax rate) + change in depreciation.' },
        { title: 'End of life', md: 'Add the present value of the salvage of the new asset (less what the old one would have fetched, if given).' },
        { title: 'Decide', md: 'Replace if the present value of benefits is more than the outlay.' },
        { title: 'Repeating replacement', md: 'For each possible life find the present value of cost, then divide by the annuity factor. The lowest **equivalent annual cost** gives the cycle.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Inflation: keep like with like',
        head: ['Cash flows', 'Discount at', 'Note'],
        rows: [
          ['In money of each year (inflated)', 'Money (nominal) rate', 'Revenue and cost may inflate at different rates'],
          ['In today’s prices (real)', 'Real rate = (1 + money rate) ÷ (1 + inflation) − 1', 'Same NPV as above when one rate of inflation applies to all'],
          ['Tax saved on depreciation', 'Stays in historical cost', 'It does not rise with prices, so the real return falls'],
        ],
      },
    },
    {
      type: 'text',
      md: '**Adjusted present value (APV)** separates the investment from its financing. First find the **base case NPV** at the cost of equity of an all-equity firm. Then add the present value of the tax saved on interest.\n\n**Technology and policy:** test for them before investing (sensitivity, scenario, simulation, discount rate), review the project after launch, revise estimates and consider **abandoning** it if it no longer pays.\n\n**Utility:** a loss may hurt more than an equal gain pleases. Give each cash flow a utility score, find the expected utility (Σ probability × utility) and choose the project with the higher score. It may differ from the one with the higher expected cash flow.',
    },
    { type: 'why', md: 'A single NPV hides how wrong it can be. Two projects with the same NPV can differ greatly: one may still pay if sales fall 20%, the other may fail at 3%. A board must see that before it commits money it cannot take back.' },
  ],
  cards: [
    ['c1', 'Money rate, real rate and inflation: the exact link?', '1 + money rate = (1 + real rate) × (1 + inflation rate). Adding the real rate and inflation is only an approximation.', 'Money rate 15.5% with 5% inflation gives a real rate of 10%.', 'Discounting today’s-price cash flows at the money rate.'],
    ['c1', 'Why does inflation lower the real return on a project?', 'Tax relief on depreciation is based on historical cost, so it does not rise with prices.', 'Sales and costs rise 8% but depreciation stays at ₹ 20 lakh.', 'Saying that inflating all cash flows leaves the return unchanged.'],
    ['c1', 'How is technology change built into capital budgeting?', 'Analyse risk at the start, review and revise after launch, adjust the discount rate, and evaluate abandonment if unviable.', 'A new process halves the life of a plant already built.', 'Treating the first estimate as final.'],
    ['c1', 'Which policy changes can disturb project estimates?', 'Monetary policy (interest, money supply) and fiscal policy (tax, depreciation); abroad, exchange rates and double tax treaties.', 'A 100 basis point rise in overdraft rates changes working capital cost.', 'Looking only at policies that name the company’s own industry.'],
    ['c2', 'Risk and uncertainty: the difference?', 'Risk: a probability distribution of cash flows is known. Uncertainty: it cannot be formed.', 'A known demand pattern is risk; a wholly new product may be uncertainty.', 'Calling both the same in an answer that asks for the difference.'],
    ['c2', 'Internal factors of project risk?', 'Project-specific risk and company-specific risk.', 'Late completion is project-specific; a rating downgrade is company-specific.', 'Listing inflation as internal.'],
    ['c2', 'Five external factors of project risk?', 'Industry, market, competition, economic conditions and international risk.', 'A new cess is economic; a rival’s entry is competition.', 'Mixing up industry risk with company risk.'],
    ['c3', 'Formula for the coefficient of variation, and its use?', 'Standard deviation ÷ expected value; compares risk of projects of different sizes. Lower is better.', 'σ 30 on a mean of 200 is 0.15.', 'Ranking projects of unequal size on standard deviation alone.'],
    ['c3', 'Standard deviation of present value with independent cash flows?', '√[Σ σt² ÷ (1 + r)^2t], discounting at the risk-free rate.', 'Each year’s variance is discounted with the squared factor.', 'Adding the yearly standard deviations.'],
    ['c4', 'What is a certainty equivalent coefficient?', 'Sure amount the decision maker would accept ÷ expected risky amount; between 0 and 1.', 'Taking ₹ 4.2 lakh for sure instead of an expected ₹ 6 lakh gives 0.7.', 'Discounting the adjusted flows at the cost of capital, which counts risk twice.'],
    ['c4', 'Why can certainty equivalent be better than a risk-adjusted rate?', 'It does not assume that risk rises with time at a constant rate; each year has its own factor.', 'Year 1 may be riskier than year 4 for a new product.', 'Saying it is used more often; it is harder to apply.'],
    ['c4', 'Risk-adjusted rate from a risk index?', 'Risk-free rate + risk index × (normal required rate − risk-free rate).', 'Rf 7%, normal rate 13%, index 1.5: 16%.', 'Multiplying the whole required rate by the index.'],
    ['c5', 'Sensitivity analysis: what changes, and what is learnt?', 'One variable at a time; the one that moves NPV most is the most critical.', 'A 5% price cut moves NPV more than a 5% rise in fixed cost.', 'Reading it as the probability of the change.'],
    ['c5', 'How does scenario analysis differ from sensitivity?', 'Scenario analysis changes several inputs together, as in a recession or boom, and can attach probabilities.', 'Low volume, low price and high cost in the worst case.', 'Changing one input and calling it a scenario.'],
    ['c5', 'Steps of Monte Carlo simulation?', 'Model the project, fix parameters and probability distributions, draw random values, find NPV, repeat many times, then find mean and deviation.', 'Cash flow and project life drawn with random numbers.', 'Discounting at a risk-adjusted rate; the risk-free rate is used.'],
    ['c6', 'What do the square and the circle show in a decision tree?', 'Square: a decision the manager controls. Circle: a chance event with probabilities.', 'Launch or not (square); success or failure (circle).', 'Averaging at a square instead of choosing the best.'],
    ['c6', 'How is a decision tree solved?', 'Right to left: probability-weighted value at each circle, highest value at each square.', 'A later loss-making expansion is dropped before the first choice is valued.', 'Working left to right.'],
    ['c7', 'How is equivalent annual cost found?', 'Present value of all costs over a life ÷ annuity factor for that life.', 'PV ₹ 5,20,000 over 3 years at 10%: ÷ 2.487.', 'Comparing present values of unequal lives directly.'],
    ['c7', 'Replace now or wait a year: what is compared?', 'Total present value of each course: today’s resale and the new machine, against a year more of the old and then the change.', 'A falling resale value counts against waiting.', 'Ignoring the resale value given up.'],
    ['c8', 'Formula for adjusted present value?', 'Base case NPV at unlevered cost of equity + present value of the tax benefit on interest.', 'Base NPV ₹ −4 lakh plus tax shield ₹ 9 lakh gives ₹ 5 lakh.', 'Using WACC for the base case, which counts the debt benefit twice.'],
  ],
  questions: [
    calc({
      c: 'c1', d: 'easy',
      vars: { n: [11, 12, 14, 15, 16, 18], i: [4, 5, 6, 7, 8] },
      ask: (v) => `The money (nominal) discount rate is ${v.n}% and expected inflation is ${v.i}%. Using the compounding relation between them, find the real discount rate.`,
      unit: 'percent',
      answer: (v) => ((1 + v.n / 100) / (1 + v.i / 100) - 1) * 100,
      check: (v) => ((v.n - v.i) / (100 + v.i)) * 100,
      wrong: [
        [(v) => v.n - v.i, 'Inflation simply subtracted', 'The two compound, so the difference must be divided by 1 + inflation.'],
        [(v) => v.n + v.i, 'Inflation added', 'The real rate is below the money rate when prices rise.'],
        [(v) => ((v.n - v.i) / (100 + v.n)) * 100, 'Divided by the wrong factor', 'The divisor is 1 + inflation, not 1 + money rate.'],
      ],
      hint: '(1 + money) = (1 + real) × (1 + inflation).',
      work: (v) => [['Divide', `${1 + v.n / 100} ÷ ${1 + v.i / 100}`], ['Real rate', 'Less 1']],
      why: 'The money rate carries both the real return and the inflation premium.',
      note: 'Use (1 + money rate) = (1 + real rate) × (1 + inflation). Answer to two decimal places.',
    }),
    calc({
      c: 'c3', d: 'easy',
      vars: { low: [70, 85, 90, 110], mid: [140, 150, 165], high: [210, 230, 260], p: [0.2, 0.3], q: [0.5, 0.4], r: [8, 11, 12, 14], outlay: [95, 105, 115] },
      ask: (v) => `A one-year project costs ₹ ${v.outlay} lakh. Its cash inflow may be ₹ ${v.low} lakh (probability ${v.p}), ₹ ${v.mid} lakh (${v.q}) or ₹ ${v.high} lakh (${lk(1 - v.p - v.q)}). The one-year discount factor at ${v.r}% is ${f3(pvf(v.r, 1))}. Find the expected NPV.`,
      ...LAKH,
      answer: (v) => (v.low * v.p + v.mid * v.q + v.high * (1 - v.p - v.q)) * pvf(v.r, 1) - v.outlay,
      check: (v) => v.p * (v.low * pvf(v.r, 1) - v.outlay) + v.q * (v.mid * pvf(v.r, 1) - v.outlay) + (1 - v.p - v.q) * (v.high * pvf(v.r, 1) - v.outlay),
      wrong: [
        [(v) => v.low * v.p + v.mid * v.q + v.high * (1 - v.p - v.q) - v.outlay, 'Not discounted', 'The inflow comes a year later than the outlay.'],
        [(v) => ((v.low + v.mid + v.high) / 3) * pvf(v.r, 1) - v.outlay, 'Simple average taken', 'Weight each outcome by its probability.'],
        [(v) => v.mid * pvf(v.r, 1) - v.outlay, 'Most likely value used', 'The expected value uses all outcomes.'],
        [(v) => (v.low * v.p + v.mid * v.q + v.high * (1 - v.p - v.q)) * pvf(v.r, 1), 'Outlay not deducted', 'NPV is after the initial cost.'],
      ],
      hint: 'Weight the inflows first.',
      work: (v) => [['Expected inflow', `${v.low} × ${v.p} + ${v.mid} × ${v.q} + ${v.high} × ${lk(1 - v.p - v.q)}`], ['NPV', `× ${f3(pvf(v.r, 1))} − ${v.outlay}`]],
      why: 'Expected NPV is the present value of the probability-weighted cash flows less the outlay.',
      note: FACTORS,
    }),
    calc({
      c: 'c4', d: 'easy',
      vars: { rf: [6, 6.5, 7, 7.5, 8], req: [12, 13, 14, 15], idx: [0.6, 0.8, 1.25, 1.5, 1.8] },
      ask: (v) => `The risk-free rate is ${v.rf}%, the firm normally requires ${v.req}%, and a project’s risk index is ${v.idx}. Find the risk-adjusted discount rate.`,
      unit: 'percent',
      answer: (v) => v.rf + v.idx * (v.req - v.rf),
      check: (v) => v.req + (v.idx - 1) * (v.req - v.rf),
      wrong: [
        [(v) => v.req * v.idx, 'Whole required rate scaled', 'Only the risk premium changes with the index; the risk-free part does not.'],
        [(v) => v.rf + v.idx * v.req, 'Required rate used as premium', 'The premium is the required rate less the risk-free rate.'],
        [(v) => v.idx * (v.req - v.rf), 'Risk-free rate left out', 'Every rate starts from the risk-free return.'],
      ],
      hint: 'Scale only the premium.',
      work: (v) => [['Premium', `${v.req} − ${v.rf}`], ['Rate', `${v.rf} + ${v.idx} × premium`]],
      why: 'Risk-adjusted rate = risk-free rate + risk index × normal risk premium.',
      note: 'Answer to two decimal places.',
    }),
    mcq({
      c: 'c2', d: 'easy',
      ask: 'A firecracker maker’s new project is hit by a fresh limit on the smoke of all firecrackers made in the country. Which risk is this?',
      right: 'Industry-specific risk',
      wrong: [
        ['Company-specific risk', 'A hit on one firm assumed', 'The rule applies to the whole industry.'],
        ['Project-specific risk', 'The project taken as the only one hit', 'Every unit in the industry is affected.'],
        ['Competition risk', 'Rule mistaken for rivalry', 'No rival’s action is involved.'],
      ],
      hint: 'Who is affected by the rule?',
      work: [['Affected', 'All firms of the industry'], ['Class', 'External, industry-specific']],
      why: 'Regulation aimed at a whole line of business is industry-specific risk.',
    }),
    tf({
      c: 'c5', d: 'easy',
      ask: 'Sensitivity analysis shows how likely it is that a variable will change.',
      right: false,
      reason: 'It shows the effect of a change on NPV, one variable at a time, and ignores probabilities.',
      slip: ['Effect of a change confused with its chance', 'A very sensitive variable may still be very unlikely to move.'],
      hint: 'What goes into the calculation?',
      work: [['Measures', 'Effect on NPV or IRR'], ['Omits', 'Probability of the change']],
      why: 'This is a recognised limitation of sensitivity analysis.',
    }),
    calc({
      c: 'c1', d: 'medium', as: 'numeric',
      vars: { outlay: range(190, 310, 20), cf: [85, 95, 105, 125, 135], inf: [4, 5, 6, 7], r: [11, 13, 14, 15] },
      when: (v) => [1, 2, 3].reduce((s, t) => s + v.cf * (1 + v.inf / 100) ** t * pvf(v.r, t), -v.outlay) > 5,
      ask: (v) => `A machine costs ₹ ${v.outlay} lakh and will bring ₹ ${v.cf} lakh a year for 3 years at today’s prices. Cash flows will rise with inflation of ${v.inf}% a year. The money discount rate is ${v.r}%, with factors ${f3(pvf(v.r, 1))}, ${f3(pvf(v.r, 2))} and ${f3(pvf(v.r, 3))}. Find the NPV.`,
      ...LAKH,
      answer: (v) => v.cf * (1 + v.inf / 100) * pvf(v.r, 1) + v.cf * (1 + v.inf / 100) ** 2 * pvf(v.r, 2) + v.cf * (1 + v.inf / 100) ** 3 * pvf(v.r, 3) - v.outlay,
      check: (v) => [1, 2, 3].reduce((s, t) => s + v.cf * Math.pow(1 + v.inf / 100, t) * pvf(v.r, t), -v.outlay),
      wrong: [
        [(v) => v.cf * annuity(v.r, 3) - v.outlay, 'Today’s-price flows at the money rate', 'The money rate already includes inflation, so the flows must include it too.'],
        [(v) => v.cf * (1 + v.inf / 100) * annuity(v.r, 3) - v.outlay, 'One year of inflation for all years', 'Inflation compounds: square it for year 2 and cube it for year 3.'],
        [(v) => [1, 2, 3].reduce((s, t) => s + v.cf * (1 + v.inf / 100) ** (t - 1) * pvf(v.r, t), -v.outlay), 'First year not inflated', 'Prices have risen by the end of year 1.'],
      ],
      hint: 'Inflate each year’s flow, then discount.',
      work: (v) => [
        ['Money flows', [1, 2, 3].map((t) => (v.cf * (1 + v.inf / 100) ** t).toFixed(3)).join(', ')],
        ['Discount', `× ${[1, 2, 3].map((t) => f3(pvf(v.r, t))).join(', ')} and deduct ${v.outlay}`],
      ],
      why: 'Money cash flows go with the money rate.',
      note: 'Use the discount factors given and do not round the inflated cash flows. Answer in ₹ lakh, to two decimal places.',
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { m: [200, 250, 300, 360, 450], d: [50, 70, 90, 110], p: [0.1, 0.2, 0.25, 0.3] },
      ask: (v) => `A project’s cash flow may be ₹ ${v.m - v.d} lakh (probability ${v.p}), ₹ ${v.m} lakh (${lk(1 - 2 * v.p)}) or ₹ ${v.m + v.d} lakh (${v.p}). Find the coefficient of variation.`,
      unit: 'plain', dp: 3,
      answer: (v) => (v.d * Math.sqrt(2 * v.p)) / v.m,
      check: (v) => {
        const xs: [number, number][] = [[v.m - v.d, v.p], [v.m, 1 - 2 * v.p], [v.m + v.d, v.p]];
        const mean = xs.reduce((s, [x, p]) => s + x * p, 0);
        return Math.sqrt(xs.reduce((s, [x, p]) => s + p * (x - mean) ** 2, 0)) / mean;
      },
      wrong: [
        [(v) => (2 * v.p * v.d * v.d) / v.m, 'Variance divided by the mean', 'Take the square root of the variance first.'],
        [(v) => v.d / v.m, 'Probabilities ignored', 'Each squared gap is weighted by its probability.'],
        [(v) => (v.d * Math.sqrt(2 / 3)) / v.m, 'Equal weights used', 'Use the given probabilities, not one third each.'],
        [(v) => (v.d * Math.sqrt(v.p)) / v.m, 'One tail left out', 'Both the low and the high outcome add to the variance.'],
      ],
      hint: ['The mean is the middle value here.', 'Variance = Σ probability × gap²; then root and divide by the mean.'],
      work: (v) => [['Variance', `2 × ${v.p} × ${v.d}²`], ['Coefficient', `√variance ÷ ${v.m}`]],
      why: 'The coefficient of variation is the risk per rupee of expected cash flow.',
      note: 'Answer to three decimal places.',
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { cf1: [120, 140, 160], cf2: [180, 200, 220], a1: [0.9, 0.95], a2: [0.7, 0.75, 0.8], rf: [6, 7, 8], k: [13, 14, 15], outlay: [185, 205, 225] },
      ask: (v) => `A project costs ₹ ${v.outlay} lakh. Expected inflows are ₹ ${v.cf1} lakh in year 1 and ₹ ${v.cf2} lakh in year 2, with certainty equivalent coefficients ${v.a1} and ${v.a2}. Factors at the risk-free rate of ${v.rf}% are ${f3(pvf(v.rf, 1))} and ${f3(pvf(v.rf, 2))}; at the cost of capital of ${v.k}% they are ${f3(pvf(v.k, 1))} and ${f3(pvf(v.k, 2))}. Find the NPV by the certainty equivalent method.`,
      ...LAKH,
      answer: (v) => v.cf1 * v.a1 * pvf(v.rf, 1) + v.cf2 * v.a2 * pvf(v.rf, 2) - v.outlay,
      check: (v) => [[v.cf1 * v.a1, pvf(v.rf, 1)], [v.cf2 * v.a2, pvf(v.rf, 2)]].reduce((s, [c, f]) => s + (c ?? 0) * (f ?? 0), -v.outlay),
      wrong: [
        [(v) => v.cf1 * v.a1 * pvf(v.k, 1) + v.cf2 * v.a2 * pvf(v.k, 2) - v.outlay, 'Cost of capital used to discount', 'Risk is already removed from the flows, so this counts it twice.'],
        [(v) => v.cf1 * pvf(v.rf, 1) + v.cf2 * pvf(v.rf, 2) - v.outlay, 'Coefficients ignored', 'Turn the risky flows into sure amounts first.'],
        [(v) => v.cf1 * pvf(v.k, 1) + v.cf2 * pvf(v.k, 2) - v.outlay, 'Risk-adjusted rate method used', 'The question asks for certainty equivalents.'],
      ],
      hint: 'Adjust the flows, then use the risk-free factors.',
      work: (v) => [['Sure flows', `${v.cf1} × ${v.a1} and ${v.cf2} × ${v.a2}`], ['NPV', `× ${f3(pvf(v.rf, 1))} and ${f3(pvf(v.rf, 2))}, less ${v.outlay}`]],
      why: 'Certain cash flows are discounted at the risk-free rate.',
      note: FACTORS,
    }),
    calc({
      c: 'c8', d: 'medium',
      vars: { outlay: [600, 700, 800], a: [180, 210, 240], ku: [13, 14, 15], kd: [8, 9, 10], debt: [200, 300, 400], tax: [25, 30] },
      when: (v) => v.a * annuity(v.ku, 5) - v.outlay > -30,
      ask: (v) => `A project costs ₹ ${v.outlay} lakh and gives ₹ ${v.a} lakh after tax a year for 5 years. The all-equity cost of capital is ${v.ku}% (5-year annuity factor ${f3(annuity(v.ku, 5))}). The project carries ₹ ${v.debt} lakh of ${v.kd}% debt for all 5 years, repaid at the end. Tax rate is ${v.tax}%. The annuity factor at ${v.kd}% is ${f3(annuity(v.kd, 5))}. Find the adjusted present value.`,
      ...LAKH,
      answer: (v) => v.a * annuity(v.ku, 5) - v.outlay + ((v.debt * v.kd * v.tax) / 10000) * annuity(v.kd, 5),
      check: (v) => {
        const shield = (v.debt * (v.kd / 100) * v.tax) / 100;
        return [1, 2, 3, 4, 5].reduce((s, t) => s + v.a * pvf(v.ku, t) + shield * pvf(v.kd, t), -v.outlay);
      },
      wrong: [
        [(v) => v.a * annuity(v.ku, 5) - v.outlay, 'Tax saving on interest left out', 'That is only the base case NPV.'],
        [(v) => v.a * annuity(v.ku, 5) - v.outlay + ((v.debt * v.kd) / 100) * annuity(v.kd, 5), 'Whole interest added', 'Only the tax saved on interest is a benefit.'],
        [(v) => v.a * annuity(v.ku, 5) - v.outlay + ((v.debt * v.kd * (100 - v.tax)) / 10000) * annuity(v.kd, 5), 'After-tax interest added', 'The benefit is interest × tax rate, not interest net of tax.'],
        [(v) => v.a * annuity(v.ku, 5) - v.outlay + (v.debt * v.tax) / 100, 'Debt multiplied by the tax rate', 'That treats the debt as permanent; here it runs for 5 years.'],
      ],
      hint: ['Find the base case NPV.', 'Add the present value of interest × tax rate.'],
      work: (v) => [['Base case', `${v.a} × ${f3(annuity(v.ku, 5))} − ${v.outlay}`], ['Yearly tax shield', `${v.debt} × ${v.kd}% × ${v.tax}%`], ['APV', `Base case + shield × ${f3(annuity(v.kd, 5))}`]],
      why: 'APV values the project and its financing side effect separately and adds them.',
      note: 'The tax saving on interest is discounted at the cost of debt. Use the factors given; amounts are in ₹ lakh, to two decimal places.',
    }),
    mcq({
      c: 'c6', d: 'medium',
      ask: 'At a decision node, the three branches are worth ₹ 14 lakh (expand), ₹ 9 lakh (license) and ₹ −2 lakh (close). What value does the node carry back?',
      right: '₹ 14 lakh',
      wrong: [
        ['₹ 7 lakh', 'Branches averaged', 'Averaging is for chance nodes, and only with probabilities.'],
        ['₹ 21 lakh', 'Branches added together', 'Only one course can be chosen.'],
        ['₹ 23 lakh', 'Positive branches added', 'The alternatives exclude each other.'],
      ],
      hint: 'The manager controls this choice.',
      work: [['Node type', 'Decision'], ['Rule', 'Take the highest value']],
      why: 'A rational manager picks the best branch and drops the others.',
    }),
    calc({
      c: 'c5', d: 'complex',
      vars: { units: [1.2, 1.5, 2, 2.4], price: [250, 280, 320, 350], cost: [140, 160, 180], outlay: [480, 600, 750] },
      when: (v) => {
        const npv = v.units * (v.price - v.cost) * 3.791 - v.outlay;
        return npv > 20 && npv / (v.units * v.price * 3.791) < 0.3;
      },
      ask: (v) => `A project costs ₹ ${v.outlay} lakh and sells ${v.units} lakh units a year for 5 years at ₹ ${v.price} each, with variable cost ₹ ${v.cost} a unit. There are no other cash flows. The 5-year annuity factor is 3.791. By what percentage can the selling price fall before NPV becomes zero?`,
      unit: 'percent',
      answer: (v) => ((v.units * (v.price - v.cost) * 3.791 - v.outlay) / (v.units * v.price * 3.791)) * 100,
      check: (v) => {
        const breakPrice = v.cost + v.outlay / 3.791 / v.units;
        return ((v.price - breakPrice) / v.price) * 100;
      },
      wrong: [
        [(v) => ((v.units * (v.price - v.cost) * 3.791 - v.outlay) / (v.units * (v.price - v.cost) * 3.791)) * 100, 'Divided by PV of contribution', 'That is the margin for sales volume, not price.'],
        [(v) => ((v.units * (v.price - v.cost) * 3.791 - v.outlay) / v.outlay) * 100, 'Divided by the outlay', 'That is the margin for the outlay.'],
        [(v) => ((v.units * (v.price - v.cost) * 3.791 - v.outlay) / (v.units * v.cost * 3.791)) * 100, 'Divided by PV of variable cost', 'That is the margin for variable cost.'],
      ],
      hint: 'A price fall reduces the present value of sales only.',
      work: (v) => [['NPV', `${v.units} × (${v.price} − ${v.cost}) × 3.791 − ${v.outlay} lakh`], ['PV of sales', `${v.units} × ${v.price} × 3.791`], ['Margin', 'NPV ÷ PV of sales']],
      why: 'The margin for a variable = NPV ÷ present value of the cash flow that the variable drives.',
      note: 'Tax is ignored. Do not round in between; answer to two decimal places.',
    }),
    calc({
      c: 'c7', d: 'complex',
      vars: { cost: [7, 8, 9.5, 11], r1: [1.2, 1.5, 1.8], r2: [2.1, 2.4, 2.7], s2: [2.5, 3, 3.6] },
      ask: (v) => `A van costs ₹ ${v.cost} lakh. Running cost is ₹ ${v.r1} lakh in year 1 and ₹ ${v.r2} lakh in year 2, and it can be sold for ₹ ${v.s2} lakh after year 2. Factors at 10% are 0.909 and 0.826 (annuity 1.735). Find the equivalent annual cost of replacing it every two years.`,
      ...LAKH,
      answer: (v) => (v.cost + v.r1 * 0.909 + (v.r2 - v.s2) * 0.826) / 1.735,
      check: (v) => (v.cost - v.s2 * 0.826 + v.r1 * 0.909 + v.r2 * 0.826) / (0.909 + 0.826),
      wrong: [
        [(v) => (v.cost + v.r1 + v.r2 - v.s2) / 2, 'Simple average without discounting', 'Money at different dates cannot be added as it stands.'],
        [(v) => (v.cost + v.r1 * 0.909 + v.r2 * 0.826) / 1.735, 'Resale value left out', 'The sale after two years reduces the cost.'],
        [(v) => (v.cost + v.r1 * 0.909 + (v.r2 - v.s2) * 0.826) / 2, 'Divided by the number of years', 'Divide by the annuity factor, which allows for time value.'],
        [(v) => v.cost + v.r1 * 0.909 + (v.r2 - v.s2) * 0.826, 'Present value of cost given', 'Convert it into a yearly figure.'],
      ],
      hint: ['Find the present value of all costs net of resale.', 'Divide by the annuity factor.'],
      work: (v) => [['PV of cost', `${v.cost} + ${v.r1} × 0.909 + (${v.r2} − ${v.s2}) × 0.826`], ['Annual equivalent', '÷ 1.735']],
      why: 'Equivalent annual cost puts cycles of different length on one footing.',
      note: FACTORS,
    }),
    calc({
      c: 'c3', d: 'complex',
      vars: { s1: [12, 16, 24], s2: [15, 20, 30], s3: [18, 25, 36] },
      ask: (v) => `The yearly cash flows of a project are independent, with standard deviations of ₹ ${v.s1} lakh, ₹ ${v.s2} lakh and ₹ ${v.s3} lakh for years 1 to 3. The risk-free factors are 0.909, 0.826 and 0.751. Find the standard deviation of the present value.`,
      ...LAKH,
      answer: (v) => Math.hypot(v.s1 * 0.909, v.s2 * 0.826, v.s3 * 0.751),
      check: (v) => Math.sqrt(v.s1 ** 2 * 0.909 ** 2 + v.s2 ** 2 * 0.826 ** 2 + v.s3 ** 2 * 0.751 ** 2),
      wrong: [
        [(v) => v.s1 * 0.909 + v.s2 * 0.826 + v.s3 * 0.751, 'Discounted deviations added', 'That treats the years as perfectly correlated; independent variances are added instead.'],
        [(v) => Math.hypot(v.s1, v.s2, v.s3), 'No discounting', 'Each year’s deviation must be brought to present value.'],
        [(v) => Math.sqrt(v.s1 ** 2 * 0.909 + v.s2 ** 2 * 0.826 + v.s3 ** 2 * 0.751), 'Variance discounted once only', 'A variance is discounted with the square of the factor.'],
      ],
      hint: 'Variances, not deviations, add up.',
      work: (v) => [['Discounted', `${v.s1} × 0.909, ${v.s2} × 0.826, ${v.s3} × 0.751`], ['Deviation', 'Square, add and take the root']],
      why: 'With independent cash flows, present-value variance is the sum of yearly variances each discounted by the squared factor.',
      note: FACTORS,
    }),
    caseSet({
      c: 'c6', d: 'complex',
      facts: 'Konkan Agro Ltd. can spend ₹ 35 lakh on a trial of a new salt-tolerant seed. Success has a probability of 0.6. After success it may invest ₹ 300 lakh to earn ₹ 48 lakh a year for ever. After failure it may invest ₹ 150 lakh to earn ₹ 15 lakh a year for ever, or sell the trial data for ₹ 10 lakh. The discount rate is 12%. Ignore the time taken by the trial.',
      parts: [
        {
          ask: 'The value of the decision node after success is',
          right: '₹ 100 lakh',
          wrong: [
            ['₹ 400 lakh', 'Investment not deducted', '₹ 400 lakh is the value of the income before the ₹ 300 lakh cost.'],
            ['₹ 0', 'Investment rejected', 'The project adds value, so it is chosen.'],
            ['₹ 60 lakh', 'Probability applied too early', 'Apply 0.6 at the chance node, not at the decision.'],
          ],
          why: '48 ÷ 12% = 400; less 300 = ₹ 100 lakh.',
        },
        {
          ask: 'After failure, the company should',
          right: 'sell the data for ₹ 10 lakh',
          wrong: [
            ['invest, to earn ₹ 125 lakh', 'Cost of investment ignored', 'Net value is 125 − 150 = ₹ −25 lakh.'],
            ['invest, to earn ₹ 15 lakh a year', 'Any income taken as gain', 'The income is worth less than the cost.'],
            ['do neither and take no value', 'Sale option missed', 'Selling the data brings ₹ 10 lakh.'],
          ],
          why: '₹ 10 lakh is better than ₹ −25 lakh.',
        },
        {
          ask: 'The expected NPV of running the trial is',
          right: '₹ 29 lakh',
          wrong: [
            ['₹ 15 lakh', 'Loss-making branch kept', '0.6 × 100 + 0.4 × (−25) − 35 assumes a poor investment is made.'],
            ['₹ 64 lakh', 'Trial cost not deducted', '₹ 64 lakh is the value at the chance node.'],
            ['₹ 25 lakh', 'Sale of data left out', '0.4 × 10 = ₹ 4 lakh belongs in the value.'],
          ],
          why: '0.6 × 100 + 0.4 × 10 = 64; 64 − 35 = ₹ 29 lakh.',
        },
      ],
      hint: 'Solve the two later decisions before the chance node.',
      work: [['Success', '400 − 300 = 100'], ['Failure', 'max(125 − 150, 10) = 10'], ['Trial', '0.6 × 100 + 0.4 × 10 − 35 = 29']],
      why: 'Later choices limit the loss, and the tree must show this.',
    }),
    caseSet({
      c: 'c3', d: 'medium',
      facts: 'Aravalli Cements Ltd. can take only one of two projects. Project Neem costs ₹ 200 lakh, with expected NPV of ₹ 60 lakh and standard deviation of ₹ 24 lakh. Project Teak costs ₹ 500 lakh, with expected NPV of ₹ 150 lakh and standard deviation of ₹ 45 lakh.',
      parts: [
        {
          ask: 'The coefficient of variation of Project Teak is',
          right: '0.30',
          wrong: [
            ['0.09', 'Deviation divided by cost', 'Divide by expected NPV, not by the outlay.'],
            ['0.40', 'Figure of the other project', '24 ÷ 60 belongs to Neem.'],
            ['3.33', 'Fraction turned round', 'Deviation goes on top.'],
          ],
          why: '45 ÷ 150 = 0.30.',
        },
        {
          ask: 'Per rupee of expected NPV, which project is riskier?',
          right: 'Neem, as 0.40 exceeds 0.30',
          wrong: [
            ['Teak, as its deviation is larger', 'Absolute spread used for unequal sizes', 'Projects of different size need a relative measure.'],
            ['Teak, as its outlay is larger', 'Size read as risk', 'Cost alone does not measure spread.'],
            ['Both equal, as both NPVs are positive', 'Sign of NPV read as risk', 'A positive NPV says nothing about spread.'],
          ],
          why: 'The coefficient of variation compares risk per unit of return.',
        },
        {
          ask: 'Funds are enough for either. A firm that aims to maximise shareholder wealth and can bear the spread would choose',
          right: 'Teak, for the larger expected NPV',
          wrong: [
            ['Neem, for the smaller deviation', 'Lowest absolute risk taken as the aim', 'The aim is value, weighed against risk.'],
            ['Neem, for the smaller outlay', 'Economy taken as value', 'A smaller outlay does not mean more wealth.'],
            ['Neither, since each has some risk', 'Risk treated as a reason to reject', 'Positive expected NPV with acceptable risk adds value.'],
          ],
          why: 'Teak adds ₹ 90 lakh more expected value and is also less risky per rupee.',
        },
      ],
      hint: 'Find both coefficients first.',
      work: [['Neem', '24 ÷ 60 = 0.40'], ['Teak', '45 ÷ 150 = 0.30']],
      why: 'Standard deviation and coefficient of variation can rank projects differently; use the relative one for unequal sizes.',
    }),
    long({
      c: 'c7', d: 'complex',
      ask: 'A machine bought 4 years ago for ₹ 90 lakh has a 10-year life, no salvage and straight-line depreciation. It can be sold now for ₹ 30 lakh. A new one costs ₹ 100 lakh, lasts 6 years, has a salvage value of ₹ 10 lakh and saves ₹ 22 lakh of operating cost a year. Tax is 25% and the cost of capital is 12%. The 6-year annuity factor is 4.111 and the year-6 factor is 0.507. Should the machine be replaced?',
      steps: [
        ['Book value of the old machine 90 − 36 = ₹ 54 lakh; loss on sale ₹ 24 lakh saves tax of ₹ 6 lakh', 2],
        ['Net outlay = 100 − 30 − 6 = ₹ 64 lakh', 1],
        ['Extra depreciation = (100 − 10) ÷ 6 − 9 = ₹ 6 lakh a year', 1],
        ['Yearly cash flow = (22 − 6) × 75% + 6 = ₹ 18 lakh', 2],
        ['Present value = 18 × 4.111 + 10 × 0.507 = ₹ 79.07 lakh', 1],
        ['NPV = 79.07 − 64 = ₹ 15.07 lakh, so replace the machine', 1],
      ],
      hint: 'Work only with what changes if the machine is replaced.',
      work: [['Outlay', '100 − 30 − 6 = 64'], ['Annual', '22 × 0.75 + 6 × 0.25 = 18'], ['NPV', '74.00 + 5.07 − 64 = 15.07']],
      why: 'Only incremental cash flows matter; depreciation counts through its effect on tax.',
      note: 'Depreciation is as described, for tax too. The loss on sale saves tax against other profits of the same year, taken at the start.',
    }),
    long({
      c: 'c4', d: 'medium',
      ask: 'A project costs ₹ 500 lakh. Expected inflows are ₹ 220 lakh, ₹ 260 lakh and ₹ 300 lakh in years 1 to 3, with certainty equivalent coefficients 0.95, 0.85 and 0.75. The risk-free rate is 7% (factors 0.935, 0.873, 0.816) and the risk-adjusted rate is 15% (factors 0.870, 0.756, 0.658). Find the NPV by both methods and say why they differ.',
      steps: [
        ['Certain cash flows: ₹ 209, ₹ 221 and ₹ 225 lakh', 1],
        ['Present value at 7% = 195.42 + 192.93 + 183.60 = ₹ 571.95 lakh; NPV = ₹ 71.95 lakh', 2],
        ['Present value at 15% of expected flows = 191.40 + 196.56 + 197.40 = ₹ 585.36 lakh; NPV = ₹ 85.36 lakh', 2],
        ['They differ because one method adjusts each year’s flow by judgement, the other loads one premium that compounds with time', 1],
        ['Both are positive, so the project is acceptable; certainty equivalent is the stricter here', 1],
      ],
      hint: 'Never use the coefficients and the higher rate together.',
      work: [['Certainty equivalent', '571.95 − 500 = 71.95'], ['Risk-adjusted rate', '585.36 − 500 = 85.36']],
      why: 'The two methods treat risk in different places, so they need not agree.',
      note: FACTORS,
    }),
    calc({
      c: 'c1', d: 'complex',
      vars: { rev: [240, 260, 280, 300], cost: [90, 100, 110], dep: [80, 90, 100], ir: [4, 5, 6], ic: [7, 8, 10], tax: [25, 30], k: [12, 13, 14] },
      when: (v) => twoYear(v) > 5,
      ask: (v) => `A project costs ₹ ${2 * v.dep} lakh, lasts 2 years and has no salvage value. Depreciation is ₹ ${v.dep} lakh a year, for tax too. At today’s prices revenue is ₹ ${v.rev} lakh and cash cost ₹ ${v.cost} lakh a year. Revenue will inflate at ${v.ir}% and cost at ${v.ic}% a year, from year 1. Tax is ${v.tax}%. The money discount rate is ${v.k}% (factors ${f3(pvf(v.k, 1))} and ${f3(pvf(v.k, 2))}). Find the NPV.`,
      ...LAKH,
      answer: (v) => twoYear(v),
      check: (v) => [1, 2].reduce((s, t) => {
        const profit = v.rev * (1 + v.ir / 100) ** t - v.cost * (1 + v.ic / 100) ** t - v.dep;
        return s + (profit - (profit * v.tax) / 100 + v.dep) * pvf(v.k, t);
      }, -2 * v.dep),
      wrong: [
        [(v) => (v.rev - v.cost) * (1 - v.tax / 100) * annuity(v.k, 2) + ((v.dep * v.tax) / 100) * annuity(v.k, 2) - 2 * v.dep, 'Today’s-price flows at the money rate', 'Inflate revenue and cost first; the money rate already includes inflation.'],
        [(v) => twoYear(v) - ((v.dep * v.tax) / 100) * annuity(v.k, 2), 'Tax saved on depreciation left out', 'Depreciation lowers tax, so the saving is a cash benefit.'],
        [(v) => twoYear(v) + ((v.dep * v.tax) / 100) * ((v.ir / 100) * pvf(v.k, 1) + ((1 + v.ir / 100) ** 2 - 1) * pvf(v.k, 2)), 'Tax saved on depreciation inflated', 'Depreciation rests on historical cost and does not rise with prices.'],
      ],
      hint: ['Inflate revenue and cost separately: once for year 1, twice for year 2.', 'Add the tax saved on depreciation, which stays the same.'],
      work: (v) => [
        ['Inflated revenue', `${v.rev} × ${1 + v.ir / 100} = ${lk(v.rev * (1 + v.ir / 100))}; × ${1 + v.ir / 100} again = ${lk(v.rev * (1 + v.ir / 100) ** 2)}`],
        ['Inflated cost', `${v.cost} × ${1 + v.ic / 100} = ${lk(v.cost * (1 + v.ic / 100))}; × ${1 + v.ic / 100} again = ${lk(v.cost * (1 + v.ic / 100) ** 2)}`],
        ['Tax saved on depreciation', `${v.dep} × ${v.tax}% = ${lk((v.dep * v.tax) / 100)} each year`],
        ['Cash inflow', `(Revenue − cost) × ${100 - v.tax}% + tax saved`],
        ['NPV', `Inflows × ${f3(pvf(v.k, 1))} and ${f3(pvf(v.k, 2))}, less ${2 * v.dep}`],
      ],
      why: 'Revenue and cost move at their own rates of inflation, while the tax saved on depreciation stays fixed.',
      note: 'Use the discount factors given and do not round in between. Answer in ₹ lakh, to two decimal places.',
    }),
    mcq({
      c: 'c3', d: 'medium',
      ask: 'In each of 3 years, the lowest cash flow of a project has a probability of 0.2. What is the probability that the lowest cash flow arises in all 3 years?',
      right: '0.2 if perfectly dependent; 0.008 if independent',
      wrong: [
        ['0.008 if perfectly dependent; 0.2 if independent', 'The two cases exchanged', 'With perfect dependence, year 1 settles all the later years.'],
        ['0.6 if perfectly dependent; 0.008 if independent', 'Probabilities added', 'With perfect dependence there is only one chance event, of 0.2.'],
        ['0.2 if perfectly dependent; 0.6 if independent', 'Added where they should be multiplied', 'Independent chances are multiplied: 0.2 × 0.2 × 0.2.'],
      ],
      hint: 'Does the result of year 1 tell you anything about year 2?',
      work: [['Perfectly dependent', 'Year 1 decides all: 0.2'], ['Independent', '0.2 × 0.2 × 0.2 = 0.008']],
      why: 'Perfect dependence makes a run of bad years far more likely than independence does.',
    }),
    mcq({
      c: 'c4', d: 'medium',
      ask: 'A client gives the utility scores shown below. By the utility approach, which project should be chosen?',
      table: {
        head: ['Project', 'Cash flow (₹ lakh)', 'Probability', 'Utility'],
        rows: [['P', '20', '0.5', '45'], ['P', '−8', '0.5', '−40'], ['Q', '5', '0.7', '15'], ['Q', '−2', '0.3', '−5']],
      },
      right: 'Q, as its expected utility is 9 against 2.5',
      wrong: [
        ['P, as its expected cash flow is 6 against 2.9', 'Cash flow used in place of utility', 'The approach weighs utilities, which show how much a loss hurts.'],
        ['P, as its highest utility is 45 against 15', 'Best outcome alone compared', 'Every outcome counts, weighted by its probability.'],
        ['Neither, as each of them can make a loss', 'Any possible loss taken as a bar', 'The chance of loss is already in the expected utility.'],
      ],
      hint: 'Multiply each utility by its probability and add.',
      work: [['P', '0.5 × 45 + 0.5 × (−40) = 2.5'], ['Q', '0.7 × 15 + 0.3 × (−5) = 9'], ['Choice', 'Higher expected utility: Q']],
      why: 'A risk-averse client may prefer the project with the lower expected cash flow, because a large loss costs them more in utility.',
    }),
  ],
  glossary: [
    ['Nominal (money) rate', 'A rate that includes a premium for expected inflation.'],
    ['Real rate', 'The rate after removing the effect of inflation.'],
    ['Certainty equivalent', 'The sure amount that is as good as a risky expected amount.'],
    ['Coefficient of variation', 'Standard deviation divided by the expected value.'],
    ['Simulation', 'Repeating a model with random inputs to see the spread of outcomes.'],
    ['Utility', 'A score for how much a cash flow is worth to the decision maker.'],
    ['Decision node', 'A point in a tree where the manager chooses.'],
    ['Equivalent annual cost', 'A level yearly amount with the same present value as the costs of a cycle.'],
    ['Base case NPV', 'NPV of a project as if it were financed wholly by equity.'],
    ['Abandonment option', 'The chance to stop a project that no longer pays.'],
  ],
});
