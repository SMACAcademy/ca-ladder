import { calc, caseSet, defineGuide, inr, long, mcq, range, tf } from '../guide';

const PC = { unit: 'percent', dp: 2 } as const;
const BETA = { unit: 'plain', dp: 2 } as const;

export const { pack, templates } = defineGuide('M06', {
  summary: 'Measure return and risk, combine securities, price risk with beta and judge or rebalance a portfolio.',
  under: 'Returns are annual. Standard deviations of past data divide by the number of observations.',
  concepts: [
    { id: 'c1', title: 'The portfolio process and market efficiency', oneLiner: 'Analyse securities, analyse portfolios, select, revise and evaluate; how efficient the market is decides how much analysis can add.', links: ['c2', 'c8'] },
    { id: 'c2', title: 'Return and risk of one security', oneLiner: 'Expected return is the probability-weighted average; total risk (standard deviation) is systematic plus unsystematic risk.', links: ['c3', 'c4'] },
    { id: 'c3', title: 'Portfolio risk and diversification', oneLiner: 'Portfolio return is a weighted average, but portfolio risk falls below the weighted average whenever correlation is under +1.', links: ['c2', 'c4'] },
    { id: 'c4', title: 'Beta and the single index model', oneLiner: 'Beta = covariance with the market ÷ market variance; it splits risk into β²σ²m and a residual.', links: ['c5', 'c7'] },
    { id: 'c5', title: 'CAPM and arbitrage pricing', oneLiner: 'Required return = risk-free rate + beta × market risk premium; APT adds one premium for each factor.', links: ['c4', 'c6'] },
    { id: 'c6', title: 'Judging performance', oneLiner: 'Sharpe divides excess return by total risk, Treynor by beta; Jensen’s alpha is the return above what CAPM requires.', links: ['c5'] },
    { id: 'c7', title: 'Sharpe’s optimal portfolio', oneLiner: 'Rank by excess return to beta, find the cut-off C*, keep the shares above it and weight them by Z.', links: ['c4', 'c6'] },
    { id: 'c8', title: 'Strategy, rebalancing and other assets', oneLiner: 'Choose active or passive, keep the mix by buy and hold, constant mix or portfolio insurance, and weigh bonds and alternative assets.', links: ['c1', 'c3'] },
  ],
  lesson: [
    {
      type: 'text',
      md: 'A farmer who sells only umbrellas earns nothing in a dry year. Add sunscreen and one product sells well whatever the weather. **A portfolio works the same way**: what matters is how the parts move together, not only how risky each part is.\n\nAt Intermediate you took beta as given and used CAPM to find the cost of equity. Here you **build** the risk: you measure it, split it into the part that diversification removes and the part it cannot, and then choose and judge portfolios with it.',
    },
    {
      type: 'table',
      table: {
        caption: 'Formulas to copy into your revision notes',
        head: ['Measure', 'Formula', 'Note'],
        rows: [
          ['Expected return', 'Σ return × probability', 'Past data: simple average'],
          ['Variance', 'Σ probability × (return − mean)²', 'Past data: divide by n'],
          ['Covariance', 'Σ probability × deviation A × deviation B', 'Correlation = covariance ÷ (σA × σB)'],
          ['Two-share variance', 'w²σ²A + (1−w)²σ²B + 2w(1−w) cov', 'w is the share of money in A'],
          ['Minimum-risk weight of A', '(σ²B − cov) ÷ (σ²A + σ²B − 2 cov)', 'B gets the rest'],
          ['Beta', 'cov with market ÷ σ²m', 'Also r × σi ÷ σm'],
          ['CAPM required return', 'Rf + β (Rm − Rf)', 'Portfolio beta = weighted betas'],
          ['Sharpe / Treynor', '(R − Rf) ÷ σ and (R − Rf) ÷ β', 'Total risk / market risk'],
          ['Jensen’s alpha', 'R − [Rf + β (Rm − Rf)]', 'Positive is better'],
        ],
      },
    },
    {
      type: 'example',
      title: 'Why correlation decides the risk',
      md: 'Put half the money in P (σ = 20%) and half in Q (σ = 20%).\n\n• Correlation +1: σ = 20%. No gain at all.\n• Correlation 0: σ = √(0.25 × 400 + 0.25 × 400) = **14.14%**.\n• Correlation −1: σ = 0%. All risk cancels.\n\nThe expected return is the same in all three cases. Only the risk changes.',
    },
    {
      type: 'steps',
      title: 'Building Sharpe’s optimal portfolio',
      steps: [
        { title: 'Rank', md: 'Work out (R − Rf) ÷ β for each share and sort from the highest.' },
        { title: 'Build the sums', md: 'Down the list, add (R − Rf) × β ÷ σ²e and β² ÷ σ²e. σ²e is the unsystematic variance.' },
        { title: 'Find C for each share', md: 'C = σ²m × first sum ÷ (1 + σ²m × second sum). The highest C is the cut-off **C***.' },
        { title: 'Choose and weigh', md: 'Keep the shares whose ratio is above C*. Z = (β ÷ σ²e) × (ratio − C*). Weight = Z ÷ total of Z.' },
      ],
    },
    {
      type: 'table',
      table: {
        caption: 'Three ways to rebalance shares and bonds',
        head: ['Policy', 'What you do', 'Payoff and best market'],
        rows: [
          ['Buy and hold', 'Nothing after the first split', 'Straight line; floor = bond value'],
          ['Constant mix', 'Sell shares after a rise, buy after a fall', 'Concave; flat but swinging markets'],
          ['Portfolio insurance (CPPI)', 'Shares = multiplier × (value − floor)', 'Convex; strong trends up, protected down'],
        ],
      },
    },
    { type: 'why', md: 'A fund manager who earns 20% has not proved skill. If the fund carries twice the market risk, the market alone would have paid more. Risk-adjusted measures tell you whether the return was earned or merely borrowed from risk.' },
  ],
  cards: [
    ['c1', 'What are the five phases of portfolio management?', 'Security analysis, portfolio analysis, portfolio selection, portfolio revision and portfolio evaluation.', 'Ravi studies 40 shares, builds mixes, picks one, changes it in March and scores it in April.', 'Stopping at selection. Revision and evaluation are part of the process.'],
    ['c1', 'What do the traditional and modern approaches differ on?', 'Traditional: fit the investor’s needs and spread money widely. Modern (Markowitz): choose by expected return and variance, using how returns move together.', 'Ten bank shares are many names but little diversification.', 'Thinking that more names always means lower risk.'],
    ['c1', 'What can analysis add in each form of market efficiency?', 'Inefficient: technical analysis works best. Weak form: fundamental analysis. Semi-strong: fundamental analysis still helps somewhat. Strong form: random selection is best.', 'If every private fact is already in the price, research cannot beat it.', 'Expecting chart patterns to pay in a weak-form efficient market.'],
    ['c2', 'What is systematic risk?', 'Economy-wide risk (interest rate, purchasing power and market risk). Diversification cannot remove it.', 'A sudden rate rise pulls down most share prices together.', 'Calling a strike at one factory systematic.'],
    ['c2', 'What is unsystematic risk?', 'Risk special to one company: its business risk and its financial risk. Diversification can remove it.', 'A fire in one plant affects only that company.', 'Believing that the market pays a premium for it.'],
    ['c3', 'Two shares with correlation +1: what is the portfolio σ?', 'The weighted average of the two σ values: diversification averages risk and does not reduce it.', 'Equal money in σ 30% and σ 10% gives 20%.', 'Expecting some reduction.'],
    ['c3', 'Two shares with correlation −1: what is the portfolio σ?', 'The difference of the weighted σ values; the right weights make it zero.', 'Weights in inverse ratio of the σ values give 0.', 'Adding the two weighted σ values.'],
    ['c3', 'What is an efficient portfolio?', 'One with the highest return for its risk, or the lowest risk for its return. All of them form the efficient frontier.', 'A mix that earns 12% at σ 8% beats one that earns 12% at σ 10%.', 'Treating any point inside the feasible area as efficient.'],
    ['c3', 'How far does adding more shares reduce risk?', 'Most of the reduction comes by about 25 to 30 shares. Only systematic risk is left in a large, spread portfolio.', 'Going from 2 to 20 shares helps a lot; from 200 to 220 hardly at all.', 'Thinking total risk can reach nil.'],
    ['c4', 'Split of total variance under the single index model?', 'Systematic = β² × σ²m. Unsystematic (residual) = total variance − systematic. Also r² of total is systematic.', 'r² = 0.36 means 36% of the variance is explained by the index.', 'Using β × σm² without squaring β.'],
    ['c4', 'How do you find a portfolio’s variance with the single index model?', 'β²p σ²m + Σ w² σ²e, where βp is the weighted beta.', 'Weights squared apply to the residual term only, after summing betas.', 'Weighting σ²e without squaring the weights.'],
    ['c5', 'What separates the capital market line from the security market line?', 'CML: return against total risk σ, for efficient portfolios, slope (Rm − Rf) ÷ σm. SML: return against beta, for any security.', 'A single share lies on the SML but not usually on the CML.', 'Using σ on the SML axis.'],
    ['c5', 'CAPM: when is a share under-priced?', 'When its expected return is above the required return: buy. Below it: over-priced, sell. Equal: hold.', 'Required 14%, expected 16%: buy.', 'Reading a higher required return as a bargain.'],
    ['c5', 'What are the main assumptions of CAPM?', 'Efficient market, rational risk-averse investors, divisible assets, borrowing and lending at the risk-free rate, no taxes or costs, no insolvency, equilibrium.', 'A tax or a brokerage fee breaks the model’s assumptions.', 'Assuming investors differ in their view of risk.'],
    ['c5', 'How does APT find the expected return?', 'Rf + Σ (factor beta × factor risk premium). It names no fixed factor; inflation, output, risk premium and the term structure are common.', 'Rf 7%, one factor with β 0.5 and premium 4%: 9%.', 'Treating it as a one-factor model like CAPM.'],
    ['c5', 'Asset beta of a geared company, debt beta nil?', 'Equity beta × E ÷ (D + E), using market values.', 'Equity beta 1.6 with E 75 and D 25 gives 1.2.', 'Using equity beta to discount the whole firm’s cash flow.'],
    ['c6', 'Sharpe or Treynor for a sector fund?', 'Sharpe, because an undiversified fund still carries unsystematic risk. For a well-diversified fund, Treynor.', 'A pharma-only fund is judged by total σ.', 'Using Treynor for a concentrated fund.'],
    ['c7', 'When is a share kept in Sharpe’s optimal portfolio?', 'When its excess return to beta is above the cut-off C*.', 'Ratio 9 with C* 5.33 is in; ratio 5 is out.', 'Keeping every share with a positive excess return.'],
    ['c8', 'Active versus passive strategy?', 'Active: market timing, sector rotation, security selection, special concepts. Passive: hold a well-spread portfolio, such as an index fund, with few changes.', 'An index fund copies the index weights.', 'Thinking an index fund removes market risk.'],
    ['c8', 'Bullet, barbell and ladder bond strategies?', 'Bullet: one maturity. Barbell: short and long together. Ladder: equal amounts in each maturity.', 'A quarter of the money in each of 3, 6, 9 and 12 year bonds is a ladder.', 'Calling a barbell an equal spread over all maturities.'],
    ['c8', 'Four ways to set the asset mix?', 'Integrated: market outlook and the investor’s risk tolerance together. Strategic: a fixed long-run mix. Tactical: short shifts to gain from mispricing. Insured: more in shares as the cushion grows.', 'Moving from 60% to 70% shares for a few months is tactical.', 'Calling a fixed long-run mix tactical.'],
  ],
  questions: [
    calc({
      c: 'c2', d: 'easy',
      vars: { p1: [0.2, 0.25, 0.3], p2: [0.4, 0.5], a: range(18, 32, 2), b: range(9, 15, 2), c: range(-14, -2, 4) },
      ask: (v) => `A share may return ${v.a}% with probability ${v.p1}, ${v.b}% with probability ${v.p2} and ${v.c}% otherwise. Find the expected return.`,
      ...PC,
      answer: (v) => v.p1 * v.a + v.p2 * v.b + (1 - v.p1 - v.p2) * v.c,
      check: (v) => v.c + v.p1 * (v.a - v.c) + v.p2 * (v.b - v.c),
      wrong: [
        [(v) => (v.a + v.b + v.c) / 3, 'Simple average of the three returns', 'The outcomes are not equally likely, so each must be weighted by its probability.'],
        [(v) => v.p1 * v.a + v.p2 * v.b - (1 - v.p1 - v.p2) * v.c, 'Negative return added as positive', 'A loss lowers the expected return.'],
        [(v) => v.p1 * v.a + v.p2 * v.b, 'Third outcome left out', 'The probabilities must add to 1, so the third outcome counts.'],
        [(v) => v.b, 'One outcome given', 'No single outcome is the expected return.'],
      ],
      hint: 'Find the third probability first.',
      work: (v) => [
        ['Third probability', `1 − ${v.p1} − ${v.p2} = ${(1 - v.p1 - v.p2).toFixed(2)}`],
        ['Expected return', `${v.p1} × ${v.a} + ${v.p2} × ${v.b} + ${(1 - v.p1 - v.p2).toFixed(2)} × (${v.c})`],
      ],
      why: 'Expected return is the probability-weighted average of the possible returns.',
      note: 'Percentages to two decimals.',
    }),
    calc({
      c: 'c4', d: 'easy',
      vars: { r: [0.4, 0.5, 0.6, 0.75, 0.8], si: range(18, 36, 3), sm: [12, 15, 18, 20] },
      ask: (v) => `A share has a standard deviation of ${v.si}%, the market ${v.sm}%, and their correlation is ${v.r}. Find the beta.`,
      ...BETA,
      answer: (v) => (v.r * v.si) / v.sm,
      check: (v) => (v.r * v.si * v.sm) / (v.sm * v.sm),
      wrong: [
        [(v) => (v.r * v.sm) / v.si, 'Standard deviations turned upside down', 'The share’s σ goes on top and the market’s σ below.'],
        [(v) => v.si / v.sm, 'Correlation left out', 'Without correlation this is the ratio of total risks, not beta.'],
        [(v) => (v.r * v.r * v.si) / v.sm, 'Correlation squared', 'r² measures the share of variance explained, not beta.'],
        [(v) => v.r * v.si, 'Covariance divided by the market σ only', 'Divide covariance by the market variance, that is, by the market σ twice.'],
      ],
      hint: 'Beta = covariance ÷ market variance.',
      work: (v) => [
        ['Formula', 'β = r × σ share ÷ σ market'],
        ['Figures', `${v.r} × ${v.si} ÷ ${v.sm}`],
      ],
      why: 'Beta is correlation times the ratio of the share’s standard deviation to the market’s.',
      note: 'Beta to two decimals.',
    }),
    calc({
      c: 'c5', d: 'easy',
      vars: { rf: [5, 5.5, 6, 6.5, 7], rm: range(11, 16, 1), beta: [0.6, 0.8, 1.2, 1.3, 1.5] },
      ask: (v) => `The risk-free rate is ${v.rf}%, the expected market return is ${v.rm}% and a share has a beta of ${v.beta}. What return does CAPM require?`,
      ...PC,
      answer: (v) => v.rf + v.beta * (v.rm - v.rf),
      check: (v) => v.rf * (1 - v.beta) + v.beta * v.rm,
      wrong: [
        [(v) => v.rf + v.beta * v.rm, 'Beta applied to the market return', 'Beta multiplies the premium above the risk-free rate, not the whole market return.'],
        [(v) => v.beta * (v.rm - v.rf), 'Risk-free rate left out', 'The premium is added on top of the risk-free rate.'],
        [(v) => v.beta * v.rm, 'Market return scaled by beta', 'CAPM starts from the risk-free rate.'],
      ],
      hint: 'Find the market risk premium first.',
      work: (v) => [
        ['Premium', `${v.rm}% − ${v.rf}% = ${v.rm - v.rf}%`],
        ['Required return', `${v.rf} + ${v.beta} × ${v.rm - v.rf}`],
      ],
      why: 'CAPM adds beta times the market risk premium to the risk-free rate.',
      note: 'Percentages to two decimals.',
    }),
    calc({
      c: 'c5', d: 'easy',
      vars: { rf: [6, 7, 8], b1: [0.9, 1.1, 1.4], p1: [3, 4, 5], b2: [0.5, 0.8], p2: [2, 3], b3: [-0.4, -0.2], p3: [1, 2] },
      ask: (v) => `Under arbitrage pricing the risk-free rate is ${v.rf}%. Sensitivities and premiums are: factor one ${v.b1} and ${v.p1}%, factor two ${v.b2} and ${v.p2}%, factor three ${v.b3} and ${v.p3}%. Find the expected return.`,
      ...PC,
      answer: (v) => v.rf + v.b1 * v.p1 + v.b2 * v.p2 + v.b3 * v.p3,
      check: (v) => [[v.b1, v.p1], [v.b2, v.p2], [v.b3, v.p3]].reduce((s, [b, p]) => s + b! * p!, v.rf),
      wrong: [
        [(v) => v.rf + v.b1 * v.p1 + v.b2 * v.p2 - v.b3 * v.p3, 'Negative sensitivity treated as positive', 'A negative sensitivity reduces the return.'],
        [(v) => v.b1 * v.p1 + v.b2 * v.p2 + v.b3 * v.p3, 'Risk-free rate left out', 'The factor premiums come on top of the risk-free rate.'],
        [(v) => v.rf + v.b1 * v.p1, 'Only the first factor used', 'Every factor adds its own premium.'],
      ],
      hint: 'Add one product for each factor to the risk-free rate.',
      work: (v) => [
        ['Factor premiums', `${v.b1} × ${v.p1} + ${v.b2} × ${v.p2} + (${v.b3}) × ${v.p3}`],
        ['Expected return', `Add ${v.rf}%`],
      ],
      why: 'APT adds, to the risk-free rate, each factor’s sensitivity times its premium.',
      note: 'Percentages to two decimals.',
    }),
    tf({
      c: 'c3', d: 'easy',
      ask: 'Two shares whose returns have a correlation of +1 give no reduction of risk when combined.',
      right: true,
      reason: 'The portfolio standard deviation is then the plain weighted average of the two, so nothing cancels.',
      slip: ['Belief that any two shares diversify', 'Diversification needs correlation below +1.'],
      hint: 'Write the two-share variance with r = 1.',
      work: [['Variance', '(w1σ1 + w2σ2)²'], ['Result', 'σ is a weighted average']],
      why: 'Only correlation below +1 lets some movement cancel.',
    }),
    mcq({
      c: 'c1', d: 'easy',
      ask: 'A market already reflects all public and private information in prices. Which approach to choosing shares is likely to serve best?',
      right: 'Picking a spread of shares at random',
      wrong: [
        ['Charting past prices for patterns', 'Technical analysis in an efficient market', 'Past prices are already in today’s price.'],
        ['Studying the published accounts closely', 'Fundamental analysis on public data', 'Public data is already priced in.'],
        ['Trading on news from the newspapers', 'Belief that news is not yet priced', 'Strong-form efficiency includes private information, so news adds nothing.'],
      ],
      hint: 'Which method needs a piece of information the market lacks?',
      work: [['Strong form', 'All information is in the price'], ['So', 'Research adds nothing; a spread is enough']],
      why: 'In a strong-form efficient market no analysis gives a lasting edge.',
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { w: [0.3, 0.4, 0.6, 0.7], s1: range(12, 30, 3), s2: range(8, 20, 4), r: [-0.6, -0.4, 0.2, 0.4, 0.6] },
      ask: (v) => `A portfolio holds ${v.w * 100}% in share A and the rest in share B. The standard deviations are ${v.s1}% and ${v.s2}% and the correlation is ${v.r}. Find the portfolio standard deviation.`,
      ...PC,
      answer: (v) => Math.sqrt((v.w * v.s1) ** 2 + ((1 - v.w) * v.s2) ** 2 + 2 * v.w * (1 - v.w) * v.r * v.s1 * v.s2),
      check: (v) => {
        const w = [v.w, 1 - v.w];
        const s = [v.s1, v.s2];
        let total = 0;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) total += w[i]! * w[j]! * s[i]! * s[j]! * (i === j ? 1 : v.r);
        return Math.sqrt(total);
      },
      wrong: [
        [(v) => v.w * v.s1 + (1 - v.w) * v.s2, 'Weighted average of the two σ values', 'That holds only when correlation is +1.'],
        [(v) => Math.sqrt((v.w * v.s1) ** 2 + ((1 - v.w) * v.s2) ** 2), 'Covariance term left out', 'The correlation between the two shares must enter the variance.'],
        [(v) => Math.sqrt(Math.abs((v.w * v.s1) ** 2 + ((1 - v.w) * v.s2) ** 2 + v.w * (1 - v.w) * v.r * v.s1 * v.s2)), 'Factor of 2 left out', 'The covariance term appears twice in the variance.'],
        [(v) => (v.w * v.s1) ** 2 + ((1 - v.w) * v.s2) ** 2 + 2 * v.w * (1 - v.w) * v.r * v.s1 * v.s2, 'Variance given as the answer', 'Take the square root to get the standard deviation.'],
      ],
      hint: 'Variance first, with the cross term, then the square root.',
      work: (v) => [
        ['Terms', `(${v.w} × ${v.s1})² + (${(1 - v.w).toFixed(2)} × ${v.s2})² + 2 × ${v.w} × ${(1 - v.w).toFixed(2)} × ${v.r} × ${v.s1} × ${v.s2}`],
        ['Standard deviation', 'Square root of the sum'],
      ],
      why: 'Portfolio variance includes the covariance between the two shares, so risk is below the weighted average when r is below +1.',
      note: 'Answer in percent to two decimals.',
    }),
    calc({
      c: 'c3', d: 'medium',
      vars: { sa: range(15, 30, 5), sb: [8, 10, 12, 18], r: [0.1, 0.2, 0.25, -0.25, -0.5] },
      when: (v) => {
        const cov = v.r * v.sa * v.sb;
        const w = (v.sb ** 2 - cov) / (v.sa ** 2 + v.sb ** 2 - 2 * cov);
        return w > 0.05 && w < 0.95;
      },
      ask: (v) => `Share A has σ of ${v.sa}%, share B has σ of ${v.sb}% and their correlation is ${v.r}. What percentage of funds in A gives the minimum-risk portfolio?`,
      ...PC,
      answer: (v) => (100 * (v.sb ** 2 - v.r * v.sa * v.sb)) / (v.sa ** 2 + v.sb ** 2 - 2 * v.r * v.sa * v.sb),
      check: (v) => {
        const cov = v.r * v.sa * v.sb;
        const slope = v.sa ** 2 + v.sb ** 2 - 2 * cov;
        return 100 - (100 * (v.sa ** 2 - cov)) / slope;
      },
      wrong: [
        [(v) => (100 * (v.sa ** 2 - v.r * v.sa * v.sb)) / (v.sa ** 2 + v.sb ** 2 - 2 * v.r * v.sa * v.sb), 'Weight of B given for A', 'A’s weight has B’s variance on top, so the riskier share gets less.'],
        [(v) => (100 * v.sb) / (v.sa + v.sb), 'Inverse ratio of the σ values', 'That is correct only when correlation is −1.'],
        [(v) => (100 * v.sb ** 2) / (v.sa ** 2 + v.sb ** 2), 'Correlation left out', 'The covariance changes both the top and the bottom.'],
      ],
      hint: 'B’s variance less covariance goes on top.',
      work: (v) => [
        ['Covariance', `${v.r} × ${v.sa} × ${v.sb}`],
        ['Weight of A', '(σ²B − cov) ÷ (σ²A + σ²B − 2 cov)'],
      ],
      why: 'The minimum-variance weight of A is (σ²B − cov) ÷ (σ²A + σ²B − 2 cov).',
      note: 'Percentages to two decimals; no short sales.',
    }),
    calc({
      c: 'c4', d: 'medium',
      vars: { beta: [0.8, 1.2, 1.5], sm: range(12, 20, 2), si: range(24, 40, 4) },
      when: (v) => v.si ** 2 > (v.beta * v.sm) ** 2 + 20,
      ask: (v) => `A share has a beta of ${v.beta} and a standard deviation of ${v.si}%. The market standard deviation is ${v.sm}%. Find the unsystematic variance, in (% squared).`,
      unit: 'plain',
      dp: 2,
      answer: (v) => v.si ** 2 - v.beta ** 2 * v.sm ** 2,
      check: (v) => (v.si - v.beta * v.sm) * (v.si + v.beta * v.sm),
      wrong: [
        [(v) => v.beta ** 2 * v.sm ** 2, 'Systematic part given', 'β² × σ²m is the systematic variance; take it off the total.'],
        [(v) => v.si ** 2 - v.beta * v.sm ** 2, 'Beta not squared', 'The systematic variance is β² times the market variance.'],
        [(v) => (v.si - v.beta * v.sm) ** 2, 'Standard deviations subtracted', 'Risks add as variances, not as standard deviations.'],
      ],
      hint: 'Total variance less β² × market variance.',
      work: (v) => [
        ['Total variance', `${v.si}² = ${v.si ** 2}`],
        ['Systematic', `${v.beta}² × ${v.sm}² = ${((v.beta * v.sm) ** 2).toFixed(2)}`],
        ['Unsystematic', 'Total − systematic'],
      ],
      why: 'Total variance splits into β²σ²m (systematic) and a residual (unsystematic).',
      note: 'Figures in (% squared) to two decimals.',
    }),
    calc({
      c: 'c6', d: 'medium',
      vars: { rf: [6, 7], rm: [12, 13, 14], beta: [0.7, 0.9, 1.2, 1.4], rp: range(10, 22, 1) },
      when: (v) => Math.abs(v.rp - v.rf - v.beta * (v.rm - v.rf)) > 0.2,
      ask: (v) => `A fund earned ${v.rp}% with a beta of ${v.beta}. The risk-free rate was ${v.rf}% and the market returned ${v.rm}%. Find Jensen’s alpha.`,
      ...PC,
      answer: (v) => v.rp - (v.rf + v.beta * (v.rm - v.rf)),
      check: (v) => v.rp - v.rf - v.beta * v.rm + v.beta * v.rf,
      wrong: [
        [(v) => v.rp - v.rm, 'Fund return less market return', 'That ignores the fund’s level of risk.'],
        [(v) => v.rp - v.beta * v.rm, 'Required return taken as beta × market return', 'Required return starts from the risk-free rate and adds beta × premium.'],
        [(v) => v.rp - (v.rf + v.beta * v.rm), 'Beta applied to the whole market return', 'Beta multiplies only the market premium.'],
        [(v) => v.rf + v.beta * (v.rm - v.rf), 'Required return given as alpha', 'Alpha is actual less required.'],
      ],
      hint: 'First find the return CAPM required.',
      work: (v) => [
        ['Required return', `${v.rf} + ${v.beta} × (${v.rm} − ${v.rf})`],
        ['Alpha', `${v.rp} − required return`],
      ],
      why: 'Alpha is the actual return less the CAPM return at the fund’s beta.',
      note: 'Percentages to two decimals.',
    }),
    calc({
      c: 'c8', d: 'medium',
      vars: { m: [3, 4], v: range(2000000, 5000000, 500000), floor: [0.75, 0.8, 0.85], fall: [10, 15, 20] },
      when: (x) => x.m * (1 - x.floor) <= 1 && x.v * (1 - (x.m * (1 - x.floor) * x.fall) / 100) > x.v * x.floor,
      ask: (x) => `A portfolio of ${inr(x.v)} follows portfolio insurance with a multiplier of ${x.m} and a floor of ${inr(x.v * x.floor)}. The rest is in shares as the rule requires. Shares then fall by ${x.fall}%. Bonds are unchanged. What value of shares must be sold?`,
      unit: 'rupees',
      answer: (x) => x.m * (x.v - x.v * x.floor) * (x.fall / 100) * (x.m - 1),
      check: (x) => {
        const shares = x.m * (x.v - x.v * x.floor);
        const now = shares * (1 - x.fall / 100);
        const value = x.v - shares + now;
        return now - x.m * (value - x.v * x.floor);
      },
      wrong: [
        [(x) => x.m * (x.v - x.v * x.floor) * (x.fall / 100), 'Fall in value of the shares given', 'The rule resets shares to multiplier × cushion, which needs a further sale.'],
        [(x) => x.m * (x.v - x.v * x.floor) * (x.fall / 100) * x.m, 'Loss multiplied by the multiplier', 'The shares have already lost part of their value, so that part need not be sold.'],
        [(x) => x.m * (x.v - x.m * (x.v - x.v * x.floor) * (x.fall / 100) - x.v * x.floor), 'New target holding given', 'Compare the target with the shares you still hold.'],
      ],
      hint: ['Start: shares = multiplier × (value − floor).', 'After the fall, find the new cushion and target.'],
      work: (x) => [
        ['Starting shares', `${x.m} × (${inr(x.v)} − ${inr(x.v * x.floor)}) = ${inr(x.m * (x.v - x.v * x.floor))}`],
        ['Shares after fall', inr(x.m * (x.v - x.v * x.floor) * (1 - x.fall / 100))],
        ['New value and target', `Value = ${inr(x.v - x.m * (x.v - x.v * x.floor) * (x.fall / 100))}; target = ${x.m} × (value − floor)`],
        ['Sale', 'Shares held − target'],
      ],
      why: 'Portfolio insurance sells shares after a fall so that shares stay at the multiplier times the cushion.',
      note: 'Answer in whole rupees; no dealing costs.',
    }),
    calc({
      c: 'c5', d: 'medium', as: 'numeric',
      vars: { value: range(2000000, 8000000, 1000000), beta: [1.25, 1.5, 1.6, 2], target: [0.8, 1.0, 1.2] },
      when: (v) => v.target < v.beta,
      ask: (v) => `A share portfolio worth ${inr(v.value)} has a beta of ${v.beta}. The manager wants a beta of ${v.target} by selling shares and putting the money in risk-free securities. What value of risk-free securities is needed?`,
      unit: 'rupees',
      answer: (v) => v.value * (1 - v.target / v.beta),
      check: (v) => v.value - (v.value * v.target) / v.beta,
      wrong: [
        [(v) => (v.value * v.target) / v.beta, 'Shares to be kept given', 'Kept shares = value × target ÷ beta; the risk-free part is the rest.'],
        [(v) => v.value * (v.beta - v.target), 'Difference of betas applied to the value', 'The share to move is a fraction of the current beta.'],
        [(v) => v.value * (1 - v.target), 'Target beta used as a share of the value', 'Divide the target by the present beta.'],
      ],
      hint: 'A risk-free security has a beta of zero.',
      work: (v) => [
        ['Weight in shares', `${v.target} ÷ ${v.beta}`],
        ['Risk-free amount', `${inr(v.value)} × (1 − ${v.target} ÷ ${v.beta})`],
      ],
      why: 'Portfolio beta is the weighted beta, and risk-free securities add zero.',
      note: 'Answer in whole rupees.',
    }),
    mcq({
      c: 'c8', d: 'medium',
      ask: 'A share market moves up and down sharply but ends where it began. Which rebalancing policy is likely to do best?',
      right: 'Constant mix, which buys low and sells high',
      wrong: [
        ['Buy and hold, which never deals in shares', 'Ignoring what the swings offer', 'Without dealing, the swings give no gain.'],
        ['Portfolio insurance, which follows the trend', 'Insurance suited to any market', 'It buys after rises and sells after falls, which hurts in swings.'],
        ['A ladder, which spreads bond maturities', 'Bond strategy used for share swings', 'A ladder is about bond maturities, not share swings.'],
      ],
      hint: 'Which policy buys after a fall?',
      work: [['Constant mix', 'Buys after falls, sells after rises'], ['Flat swinging market', 'Each swing adds a small gain']],
      why: 'A constant mix has a concave payoff and does well in flat but volatile markets.',
    }),
    tf({
      c: 'c4', d: 'medium',
      ask: 'A share with a negative beta adds to the systematic risk of a portfolio whose beta is already positive.',
      right: false,
      reason: 'A negative beta moves against the market and so lowers the weighted portfolio beta.',
      slip: ['Negative beta read as large risk', 'Beta’s sign matters: it can offset positive betas.'],
      hint: 'Portfolio beta is a weighted average.',
      work: [['Beta', 'Weighted average including the sign'], ['Effect', 'A negative figure pulls it down']],
      why: 'Portfolio beta is the weighted sum of signed betas.',
    }),
    caseSet({
      c: 'c6', d: 'medium',
      facts: 'Sana reviews two funds for the last year. The market returned 14% and the risk-free rate was 7%. Fund Teak is concentrated in a few sectors. Fund Neem holds 60 shares spread across the economy.',
      table: {
        head: ['Fund', 'Return %', 'σ %', 'Beta'],
        rows: [
          ['Teak', '19', '16', '1.5'],
          ['Neem', '15', '14', '0.8'],
        ],
      },
      parts: [
        {
          ask: 'The Sharpe ratios of Teak and Neem are',
          right: '0.75 and 0.57',
          wrong: [
            ['1.19 and 1.07', 'Risk-free rate not deducted', 'Subtract 7% before dividing by σ.'],
            ['8.00 and 10.00', 'Beta used as the divisor', 'That is Treynor, which uses beta.'],
            ['0.31 and 0.07', 'Market return deducted', 'Sharpe deducts the risk-free rate.'],
          ],
          why: '(19 − 7) ÷ 16 = 0.75 and (15 − 7) ÷ 14 = 0.57.',
        },
        {
          ask: 'The Jensen alphas of Teak and Neem, in percent, are',
          right: '1.50 and 2.40',
          wrong: [
            ['5.00 and 1.00', 'Return less market return', 'Alpha compares with the CAPM return, not the market return.'],
            ['12.00 and 8.00', 'Excess return over the risk-free rate', 'CAPM requires a premium for beta that must also be deducted.'],
            ['−2.00 and 3.80', 'Required return built on the whole market return', 'Beta multiplies only the market premium of 7%.'],
          ],
          why: 'Required returns: Teak 7 + 1.5 × 7 = 17.5, alpha 1.5. Neem 7 + 0.8 × 7 = 12.6, alpha 2.4.',
        },
        {
          ask: 'Which measure suits Sana’s judgement of Teak, and why?',
          right: 'Sharpe, as sector risk is not spread',
          wrong: [
            ['Treynor, as beta is its whole risk', 'Treynor applied to a concentrated fund', 'Teak still carries unsystematic risk.'],
            ['Return alone, as risk is past', 'Risk ignored', 'A high return may come only from high risk.'],
            ['Treynor, as it has the higher beta', 'Choice made by size of beta', 'The choice depends on how well spread the fund is.'],
          ],
          why: 'When unsystematic risk remains, total risk (σ) is the fair divisor.',
        },
      ],
      hint: 'Work out each measure before choosing.',
      work: [['Sharpe', '12 ÷ 16 and 8 ÷ 14'], ['Treynor', '12 ÷ 1.5 = 8 and 8 ÷ 0.8 = 10'], ['Alpha', '1.5 and 2.4']],
      why: 'The two funds rank differently under different measures: Sharpe favours Teak, Treynor and alpha favour Neem.',
      note: 'Returns are for one year.',
    }),
    caseSet({
      c: 'c5', d: 'complex',
      facts: 'The risk-free rate is 6.5% and the expected market return is 12.5%. Vikram holds three shares and compares each with CAPM. The weights of money in Lotus, Iris and Tulip are 40%, 35% and 25%.',
      table: {
        head: ['Share', 'Beta', 'Expected return %'],
        rows: [
          ['Lotus', '1.4', '16'],
          ['Iris', '0.5', '9'],
          ['Tulip', '1.1', '13.1'],
        ],
      },
      parts: [
        {
          ask: 'Which shares are under-priced, over-priced and fairly priced?',
          right: 'Lotus under, Iris over, Tulip fair',
          wrong: [
            ['Lotus over, Iris under, Tulip fair', 'Rule turned round', 'Expected above required means the price is too low.'],
            ['Lotus under, Iris under, Tulip fair', 'Iris judged on its low beta', 'Iris expects 9% but needs 9.5%.'],
            ['All three are fairly priced', 'CAPM taken to hold for any expectation', 'The expected return differs from the CAPM figure.'],
          ],
          why: 'Required: Lotus 14.9%, Iris 9.5%, Tulip 13.1%.',
        },
        {
          ask: 'The beta of Vikram’s portfolio is',
          right: '1.01',
          wrong: [
            ['1.00', 'Simple average of betas', 'Weight each beta by the money in that share.'],
            ['0.97', 'Weights of Lotus and Iris swapped', 'Lotus holds 40% and Iris 35%.'],
            ['3.00', 'Betas added', 'Beta of a portfolio is a weighted average.'],
          ],
          why: '0.40 × 1.4 + 0.35 × 0.5 + 0.25 × 1.1 = 1.01.',
          c: 'c4',
        },
        {
          ask: 'The CAPM return required on the portfolio is',
          right: '12.56%',
          wrong: [
            ['12.50%', 'Market return taken as required', 'The portfolio beta is not exactly 1.'],
            ['19.13%', 'Beta applied to the whole market return', 'Beta multiplies only the 6% premium.'],
            ['6.06%', 'Risk-free rate left out', 'Add 6.5% to beta × premium.'],
          ],
          why: '6.5 + 1.01 × 6 = 12.56%.',
        },
      ],
      hint: 'Premium is 6%.',
      work: [['Required', 'Lotus 14.9, Iris 9.5, Tulip 13.1'], ['Portfolio beta', '0.56 + 0.175 + 0.275 = 1.01'], ['Portfolio required', '6.5 + 6.06 = 12.56']],
      why: 'CAPM gives each share a required return; the portfolio follows from the weighted beta.',
      note: 'Percentages to two decimals.',
    }),
    long({
      c: 'c3', d: 'complex',
      ask: 'The returns of two shares under three states of the economy are given.\n\n(a) Find the expected return and σ of each.\n(b) Find the covariance and correlation.\n(c) Find the proportions that give the lowest risk, and that risk.\n(d) Compare it with a 50:50 mix.',
      table: {
        head: ['State', 'Probability', 'Orchid %', 'Palm %'],
        rows: [
          ['Boom', '0.3', '24', '6'],
          ['Normal', '0.5', '14', '10'],
          ['Slump', '0.2', '−6', '20'],
        ],
      },
      steps: [
        ['Expected returns: Orchid 13% and Palm 10.8%', 1],
        ['Variances 109 and 24.16, giving σ of 10.44% and 4.92%', 1],
        ['Covariance = −51.2 and correlation = about −0.998', 1],
        ['Weight of Orchid = (24.16 + 51.2) ÷ (109 + 24.16 + 102.4) = 0.32; Palm 0.68', 1],
        ['Minimum σ about 0.23% with expected return about 11.50%', 1],
        ['50:50 gives 11.9% return and σ about 2.77%, a higher return for more risk; neither mix dominates', 1],
      ],
      hint: 'Deviations first; they give variance and covariance.',
      work: [
        ['Returns', '0.3×24 + 0.5×14 − 0.2×6 = 13; Palm 10.8'],
        ['Risk', 'Orchid variance 109; Palm 24.16; covariance −51.2'],
        ['Minimum weight', '75.36 ÷ 235.56 = 0.3199'],
      ],
      why: 'Shares that move in opposite directions can almost cancel each other’s risk.',
      note: 'Probabilities as given; answers to two decimals.',
    }),
    long({
      c: 'c7', d: 'complex',
      ask: 'The market variance is 16 (% squared) and the risk-free rate is 6%. Find Sharpe’s optimal portfolio from the data, with no short sales, and state the weights.',
      table: {
        head: ['Share', 'Return %', 'Beta', 'σ²e'],
        rows: [
          ['Amber', '18', '1.2', '36'],
          ['Coral', '15', '1.0', '25'],
          ['Jade', '10', '0.8', '16'],
        ],
      },
      steps: [
        ['Excess return to beta: Amber 10, Coral 9, Jade 5, ranked in that order', 1],
        ['C for Amber = 3.90', 1],
        ['C for Amber and Coral = 5.33', 1],
        ['C after adding Jade = 5.26, so C* = 5.33', 1],
        ['Amber and Coral are included; Jade is excluded as 5 is below 5.33', 1],
        ['Z: Amber 0.1556 and Coral 0.1467; weights about 51.47% and 48.53%', 1],
      ],
      hint: 'Add the two running sums down the ranked list.',
      work: [
        ['Sums', '(R − Rf) β ÷ σ²e: 0.4, 0.36, 0.2. β² ÷ σ²e: 0.04, 0.04, 0.04'],
        ['C', '16 × cumulative first ÷ (1 + 16 × cumulative second)'],
        ['Z', 'β ÷ σ²e × (ratio − C*)'],
      ],
      why: 'Shares are added while their excess return per unit of beta stays above the cut-off.',
      note: 'σ²e is the unsystematic variance, in (% squared).',
    }),
    long({
      c: 'c4', d: 'complex',
      ask: 'The returns of a share and of the market for four past years are given. Dividing by the number of years, find (a) the share’s beta, (b) its total, systematic and unsystematic variance, and (c) the alpha of its characteristic line.',
      table: {
        head: ['Year', 'Share %', 'Market %'],
        rows: [
          ['1', '12', '10'],
          ['2', '18', '14'],
          ['3', '6', '8'],
          ['4', '20', '16'],
        ],
      },
      steps: [
        ['Average returns: share 14% and market 12%', 1],
        ['Covariance = (4 + 8 + 32 + 24) ÷ 4 = 17', 1],
        ['Market variance = 40 ÷ 4 = 10, so beta = 1.7', 1],
        ['Total variance of the share = 120 ÷ 4 = 30, σ about 5.48%', 1],
        ['Systematic 1.7² × 10 = 28.9; unsystematic 30 − 28.9 = 1.1', 1],
        ['Alpha = 14 − 1.7 × 12 = −6.4%', 1],
      ],
      hint: 'Write the two columns of deviations from the average first.',
      work: [
        ['Share deviations', '−2, 4, −8, 6; squares add to 120'],
        ['Market deviations', '−2, 2, −4, 4; squares add to 40'],
        ['Products', '4 + 8 + 32 + 24 = 68'],
      ],
      why: 'Past returns give covariance and variance, and from them beta, the two parts of risk and the line that links share and market.',
      note: 'Variances are in (% squared) and divide by n, the number of years.',
    }),
  ],
  glossary: [
    ['Efficient portfolio', 'The best return for its risk, or the least risk for its return.'],
    ['Covariance', 'A measure of how two returns move together.'],
    ['Beta', 'How sensitive a return is to the market’s return.'],
    ['Alpha', 'The return above what the model requires.'],
    ['Cut-off point', 'The excess-return-to-beta level a share must beat to join the optimal portfolio.'],
    ['Cushion', 'Portfolio value less the floor under portfolio insurance.'],
    ['Alternative investments', 'Assets other than shares, bonds and cash, such as property, gold or distressed securities.'],
  ],
});
