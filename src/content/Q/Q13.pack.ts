/**
 * Q13 Differential calculus and applications: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). In this topic, as in Q14, plain log is the natural logarithm, to
 * base e, and every question with a logarithm says so in its conventions. Limits themselves belong to Q12 and integration to Q14.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, Difficulty, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q13';
const HW = 'hw';
const LN = 'In calculus, log means the natural logarithm, to base e.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Derivative, first principle and gradient',
    oneLiner: 'dy/dx is the limit of [f(x + h) − f(x)]/h as h tends to 0: the rate of change of y, and the gradient of the tangent to the curve.',
    links: ['c2'],
  },
  {
    id: 'c2',
    title: 'Standard derivatives',
    oneLiner: 'xⁿ gives nxⁿ⁻¹, e^(ax) gives ae^(ax), aˣ gives aˣ log a, log x gives 1/x, and a constant gives 0. Here log is to base e.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Sum, product and quotient rules',
    oneLiner: 'A sum goes term by term; (uv)′ = uv′ + vu′; (u/v)′ = (vu′ − uv′)/v².',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Chain rule',
    oneLiner: 'For a function of a function, dy/dx = dy/dz × dz/dx: differentiate the outside, then multiply by the derivative of the inside.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c5',
    title: 'Implicit and parametric functions',
    oneLiner: 'Implicit: differentiate both sides, then solve for dy/dx. Parametric: dy/dx = (dy/dt) ÷ (dx/dt).',
    links: ['c3', 'c4'],
  },
  {
    id: 'c6',
    title: 'Logarithmic differentiation',
    oneLiner: 'Take logarithms first when the variable is in the base and the index, or when many factors multiply; then multiply the result by y.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Second order derivatives',
    oneLiner: 'd²y/dx² is the derivative of dy/dx; differentiate again for the third order.',
    links: ['c3', 'c9'],
  },
  {
    id: 'c8',
    title: 'Cost, revenue, profit and marginal rates',
    oneLiner: 'C(x) = V(x) + F(x), R(x) = px, P(x) = R(x) − C(x); marginal means the derivative; break-even is R(x) = C(x); MPC + MPS = 1.',
    links: ['c2', 'c9'],
  },
  {
    id: 'c9',
    title: 'Maxima and minima in business',
    oneLiner: 'Set the first derivative to 0, then the sign of the second derivative decides: negative for a maximum, positive for a minimum.',
    links: ['c7', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson

const IDS: readonly OptionId[] = ['a', 'b', 'c', 'd'];

const check = (
  n: number,
  conceptId: string,
  text: string,
  conventions: string[],
  hint: string,
  working: [string, string][],
  explanation: string,
  options: [string, string, string, string],
  answer: OptionId,
  errors: McqQuestion['errors'],
): McqQuestion => ({
  id: `lesson:${T}:0${n}`,
  templateId: 'lesson',
  topicId: T,
  conceptId,
  kind: 'mcq',
  difficulty: 'easy',
  marks: 1,
  prompt: { text },
  conventions,
  hints: [hint],
  working: working.map(([title, t]) => ({ title, text: t })),
  explanation,
  options: options.map((o, i) => ({ id: IDS[i] as OptionId, text: o })),
  answer,
  errors,
});

const lessonChecks: McqQuestion[] = [
  check(
    1,
    'c3',
    'Find dy/dx for y = x³ log x.',
    [LN, 'x is positive.'],
    'Use the product rule with u = x³ and v = log x.',
    [
      ['Parts', 'du/dx = 3x² and dv/dx = 1/x'],
      ['Product rule', 'dy/dx = x³ × 1/x + log x × 3x² = x² + 3x² log x'],
    ],
    'Each factor is differentiated in turn while the other stays, and the two results are added.',
    ['3x', 'x² + 3x² log x', 'x² − 3x² log x', '3x² log x'],
    'b',
    [
      { value: 'a', mistake: 'Multiplied the two derivatives.', why: 'The derivative of a product is not the product of the derivatives.', key: true },
      { value: 'c', mistake: 'Used the minus sign of the quotient rule.', why: 'The product rule adds the two terms.' },
      { value: 'd', mistake: 'Differentiated only the power.', why: 'The factor log x changes with x as well, which gives the term x².' },
    ],
  ),
  check(
    2,
    'c9',
    'The profit on x units is P(x) = 96x − 3x² − 200. At which output is profit greatest?',
    ['All amounts are in rupees. A maximum needs dP/dx = 0 and d²P/dx² negative.'],
    'Set dP/dx = 0.',
    [
      ['Stationary point', '96 − 6x = 0, so x = 16'],
      ['Second derivative', 'd²P/dx² = −6, negative, so a maximum'],
    ],
    'Profit stops rising where its rate of change is 0, and the negative second derivative confirms a peak.',
    ['32', '16', '568', '48'],
    'b',
    [
      { value: 'a', mistake: 'Differentiated 3x² as 3x.', why: 'The index 2 comes down as a multiplier, giving 6x.', key: true },
      { value: 'c', mistake: 'Gave the greatest profit, P(16).', why: 'The question asks for the output, x = 16.' },
      { value: 'd', mistake: 'Divided 96 by 2.', why: 'The coefficient of x in dP/dx is 6, not 2.' },
    ],
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The stall that kept raising its price**',
      'Farida sells kachoris at a college fair. At a low price the queue is long but each plate earns little. At a high price each plate earns well but the queue melts away. Somewhere between the two, the day’s profit is at its peak.',
      '',
      'Farida keeps asking one question: if I change this a little, how much does that change? That question, the rate at which one thing moves when another moves, is what a derivative answers. The derivative of profit against output tells Farida whether one more plate helps or hurts. Where it falls to 0, the climb has stopped and the top has been reached.',
      '',
      'This topic first builds the tools for finding a derivative, then turns them on cost, revenue and profit.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**What a derivative is**',
      '• **Definition**: for y = f(x), the derivative is the limit of [f(x + h) − f(x)]/h as h tends to 0. It is written dy/dx or f′(x), and is also called the differential coefficient of y with respect to x. Finding it is called differentiation, and finding it straight from the limit is working from the first principle (ab initio).',
      '• **At a point**: f is differentiable at x = c when the limit of [f(x) − f(c)]/(x − c) as x tends to c exists. A function differentiable at a point is continuous there.',
      '• **Gradient**: the chord through two nearby points of a curve becomes the tangent as they close up, so dy/dx at a point is the gradient, or slope, of the tangent there.',
      '• **Rate of change**: “the rate of change of y with respect to x” means dy/dx.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why x³ has derivative 3x²**',
      'Take f(x) = x³. Then f(x + h) − f(x) = 3x²h + 3xh² + h³, and dividing by h gives 3x² + 3xh + h². As h shrinks to 0 this tends to 3x². The h must be kept until the division is done, because h ÷ h is only allowed while h is not 0.',
      'The same steps give the derivative of a constant as 0: f(x + h) − f(x) is 0 for every h, so a constant has no rate of change.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Standard derivatives and rules. In calculus, log means the natural logarithm, to base e.',
      head: ['Function', 'Derivative', 'Note'],
      rows: [
        ['c, a constant', '0', 'No change with x'],
        ['xⁿ', 'nxⁿ⁻¹', 'Constant index. √x gives 1/(2√x)'],
        ['eˣ', 'eˣ', 'Its own derivative'],
        ['e^(ax)', 'ae^(ax)', 'The coefficient of x comes down'],
        ['aˣ', 'aˣ log a', 'Variable in the index'],
        ['log x', '1/x', 'x positive'],
        ['c f(x)', 'c f′(x)', 'A constant multiplier stays'],
        ['f(x) ± g(x)', 'f′(x) ± g′(x)', 'Term by term'],
        ['f(x) g(x)', 'f(x) g′(x) + g(x) f′(x)', 'Product rule'],
        ['f(x)/g(x)', '[g(x) f′(x) − f(x) g′(x)]/[g(x)]²', 'Quotient rule'],
        ['f(g(x))', 'f′(z) × dz/dx, with z = g(x)', 'Chain rule'],
        ['u v w', 'u′vw + uv′w + uvw′', 'Rules extend to more functions, taken two at a time'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Functions that need a method**',
      '• **Implicit**: an equation such as x² + xy + y³ = 7 does not give y on its own. Differentiate both sides with respect to x, treating y as a function of x: y² gives 2y dy/dx, and xy needs the product rule. Then collect the dy/dx terms and solve. dy/dx is sometimes written y₁.',
      '• **Parametric**: x and y are each given through a third variable t, called the parameter. Then dy/dx = (dy/dt) ÷ (dx/dt).',
      '• **Logarithmic**: when a function has the variable in the base and the index, such as x^(2x), or is a product of many factors, take logarithms first. x^(2x) gives log y = 2x log x, then (1/y) dy/dx = 2 log x + 2, and multiplying by y gives dy/dx = x^(2x)(2 log x + 2). Logarithms also open an implicit relation such as x²y³ = e^(x + y), which becomes 2 log x + 3 log y = x + y.',
      '• **Higher order**: the derivative of dy/dx is the second derivative, d²y/dx² or f″(x). Differentiating again gives the third. Each differentiation of e^(kx) brings down k, so y = 2e^(3x) + 5e^(−3x) has d²y/dx² = 9y.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Business functions**',
      '• **Cost**: C(x) = V(x) + F(x), variable cost plus fixed cost. Fixed cost does not depend on output.',
      '• **Averages**: AC = C(x)/x, AVC = V(x)/x and AFC = F(x)/x, so AC = AVC + AFC.',
      '• **Marginal cost**: MC = dC/dx, the rate of change of cost, which stands for the extra cost of about one more unit. A linear cost function C(x) = ax + b has a constant marginal cost a and fixed cost b.',
      '• **Revenue**: R(x) = px, where x units sell at price p. Marginal revenue is dR/dx.',
      '• **Profit**: P(x) = R(x) − C(x), and marginal profit is dP/dx. A negative P(x) at an output is a loss.',
      '• **Break-even**: the output at which R(x) = C(x), so that profit is nil.',
      '• **Propensities**: if consumption C depends on income Y, the marginal propensity to consume is MPC = dC/dY. Saving is S = Y − C, so the marginal propensity to save is MPS = dS/dY = 1 − MPC.',
      '• **Maximum or minimum**: set the first derivative to 0, then test the second. Negative means a maximum and positive means a minimum. A tax per unit is added to cost before this is done. To minimise average cost or marginal cost, write that measure as a function of x and work on it, not on C(x).',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: the best output and price',
    steps: [
      { title: 'The facts', md: 'Demand is p = 200 − 3x and cost is C(x) = 500 + 40x + x².' },
      { title: 'Revenue', md: 'R(x) = px = 200x − 3x².' },
      { title: 'Profit', md: 'P(x) = 200x − 3x² − 500 − 40x − x² = 160x − 4x² − 500.' },
      { title: 'First derivative', md: 'dP/dx = 160 − 8x = 0, so x = 20.' },
      { title: 'Second derivative', md: 'd²P/dx² = −8, which is negative, so this is a maximum.' },
      { title: 'Price', md: 'p = 200 − 3 × 20 = ₹ 140. The output goes into the demand relation, not into dP/dx.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the second derivative tells a top from a bottom**',
      'At a top the curve climbs, levels off and falls, so its slope runs from positive through 0 to negative. The slope is falling, and the rate of change of the slope is d²y/dx², so that is negative. At a bottom the slope rises through 0, so d²y/dx² is positive.',
      'Back at the fair, Farida’s profit curve bends downward, so the output where dP/dx = 0 is the peak.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q13.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Derivative from the first principle', 'f′(x) is the limit of [f(x + h) − f(x)]/h as h tends to 0. Expand, cancel f(x), divide by h, then let h tend to 0.', 'For f(x) = 3x²: the quotient is 6x + 3h, so f′(x) = 6x.', 'Putting h = 0 before dividing, which gives 0/0.'),
  card(2, 'c1', 'Differentiable at a point', 'f is differentiable at x = c when the limit of [f(x) − f(c)]/(x − c) as x tends to c exists. A function differentiable at a point is continuous there.', 'For f(x) = x² at c = 3: (x² − 9)/(x − 3) = x + 3, which tends to 6.', 'Reading the limit as f(c) itself rather than the limit of the quotient.'),
  card(3, 'c1', 'Gradient of a curve', 'The gradient at a point is the slope of the tangent there, which is the value of dy/dx at that point.', 'For y = x² + 4x, the gradient at x = 1 is 2 + 4 = 6.', 'Putting x into y instead of dy/dx, which gives the height of the curve.'),
  card(4, 'c2', 'Power rule', 'd(xⁿ)/dx = nxⁿ⁻¹ for a constant index n: bring the index down and lower it by 1. A constant multiplier stays and a constant term gives 0.', 'd(5x⁴ − 7)/dx = 20x³.', 'Bringing the index down but not lowering it.'),
  card(5, 'c2', 'Exponential and logarithm', 'd(eˣ)/dx = eˣ; d(e^(ax))/dx = ae^(ax); d(log x)/dx = 1/x. In calculus, log means the natural logarithm, to base e.', 'd(e^(5x))/dx = 5e^(5x).', 'Leaving out the coefficient of x.'),
  card(6, 'c2', 'A constant raised to x', 'd(aˣ)/dx = aˣ log a. The variable is in the index, so the power rule does not apply. In calculus, log means the natural logarithm, to base e.', 'd(7ˣ)/dx = 7ˣ log 7.', 'Writing x × 7^(x − 1), which is the power rule in the wrong place.'),
  card(7, 'c2', 'Derivative of a root', '√x is x^(1/2), so d(√x)/dx = 1/(2√x).', 'd(6√x)/dx = 3/√x.', 'Forgetting the 1/2.'),
  card(8, 'c3', 'Product rule', 'd(uv)/dx = u dv/dx + v du/dx. Each factor is differentiated in turn while the other stays.', 'd(x²eˣ)/dx = x²eˣ + 2xeˣ.', 'Multiplying the two derivatives.'),
  card(9, 'c3', 'Quotient rule', 'd(u/v)/dx = (v du/dx − u dv/dx)/v². The denominator comes first on the top line, and the bottom line is squared.', 'For y = x/(x + 2): dy/dx = (x + 2 − x)/(x + 2)² = 2/(x + 2)².', 'Reversing the top line, which changes the sign of the answer.'),
  card(10, 'c4', 'Chain rule', 'If y is a function of z and z of x, dy/dx = dy/dz × dz/dx. Differentiate the outside, keep the inside, then multiply by the derivative of the inside.', 'd(4x + 1)⁵/dx = 5(4x + 1)⁴ × 4 = 20(4x + 1)⁴.', 'Stopping before the derivative of the inside.'),
  card(11, 'c4', 'Chain rule with e and log', 'd(e^z)/dx = e^z dz/dx and d(log z)/dx = (1/z) dz/dx, where z is a function of x. In calculus, log means the natural logarithm, to base e.', 'd(log (x² + 5))/dx = 2x/(x² + 5).', 'Writing 1/(x² + 5) and leaving out 2x.'),
  card(12, 'c5', 'Implicit differentiation', 'Differentiate both sides with respect to x, treating y as a function of x, then solve for dy/dx. y² gives 2y dy/dx, and xy gives x dy/dx + y.', 'x² + y² = 25 gives dy/dx = −x/y.', 'Differentiating y² as 2y and dropping dy/dx.'),
  card(13, 'c5', 'Parametric differentiation', 'When x and y both depend on a parameter t, dy/dx = (dy/dt) ÷ (dx/dt).', 'x = t² and y = 4t give dy/dx = 4/(2t) = 2/t.', 'Dividing the other way up, which gives dx/dy.'),
  card(14, 'c6', 'Logarithmic differentiation', 'Take log of both sides, differentiate, then multiply by y. Use it for a variable in the base and the index, or for many factors. In calculus, log means the natural logarithm, to base e.', 'y = x^(2x): (1/y) dy/dx = 2 log x + 2, so dy/dx = x^(2x)(2 log x + 2).', 'Stopping at (1/y) dy/dx and not multiplying by y.'),
  card(15, 'c7', 'Second derivative', 'd²y/dx² is the derivative of dy/dx, also written f″(x). Differentiating again gives the third derivative.', 'y = x⁴ gives dy/dx = 4x³ and d²y/dx² = 12x².', 'Squaring dy/dx, which is a different thing.'),
  card(16, 'c8', 'Cost function and averages', 'C(x) = V(x) + F(x). AC = C(x)/x, AVC = V(x)/x, AFC = F(x)/x, so AC = AVC + AFC.', 'C(x) = 900 + 8x at x = 30: AFC = 30, AVC = 8, AC = 38.', 'Leaving the fixed cost out of average cost.'),
  card(17, 'c8', 'Marginal cost, revenue and profit', 'MC = dC/dx, MR = dR/dx and marginal profit = dP/dx. Marginal profit is MR less MC.', 'R = 100x − 2x² gives MR = 100 − 4x, which is below the price 100 − 2x.', 'Taking the price as marginal revenue when the price falls with x.'),
  card(18, 'c8', 'Break-even point', 'The output where R(x) = C(x). With a fixed cost F, cost v per unit and price p, x = F/(p − v).', 'F = ₹ 6,000, v = ₹ 12, p = ₹ 18: x = 1,000.', 'Dividing the fixed cost by the price alone.'),
  card(19, 'c8', 'A linear cost function', 'C(x) = ax + b: a is the marginal cost, b the fixed cost. Two outputs give a from the differences.', 'Costs ₹ 300 for 10 units and ₹ 500 for 30 units: a = 10, b = 200.', 'Taking the marginal cost as total cost ÷ output.'),
  card(20, 'c8', 'MPC and MPS', 'MPC = dC/dY and MPS = dS/dY, where S = Y − C. So MPC + MPS = 1.', 'C = 20 + 0.7Y gives MPC = 0.7 and MPS = 0.3.', 'Giving MPC when MPS is asked for.'),
  card(21, 'c9', 'First and second derivative test', 'Set dy/dx = 0 to find the stationary points. d²y/dx² negative means a maximum; positive means a minimum.', 'y = x³ − 3x: x = −1 gives a maximum and x = 1 a minimum.', 'Reversing the signs of the test.'),
  card(22, 'c9', 'Maximising profit', 'Write P(x) = px − C(x), set dP/dx = 0 and check d²P/dx² is negative. Put the output into the demand relation for the price, and into P(x) for the profit.', 'P(x) = 60x − x²: x = 30 and P = 900.', 'Putting the output into dP/dx, or forgetting that the price and the cost can both add x² terms.'),
  card(23, 'c9', 'Tax per unit', 'A tax of ₹ t per unit adds tx to cost, so it lowers the coefficient of x in P(x) by t before differentiating.', 'P(x) = 100x − 2x² with t = 8 becomes 92x − 2x², so x falls from 25 to 23.', 'Adding the tax to the price afterwards and keeping the old output.'),
  card(24, 'c9', 'Least average and marginal cost', 'To minimise average cost, differentiate C(x)/x. To minimise marginal cost, differentiate dC/dx. Each is a different function.', 'C(x) = 120x − 6x² + x³: least MC at x = 2, least AC at x = 3.', 'Setting dC/dx = 0, which minimises neither.'),
  card(25, 'c3', 'Product of three functions', 'd(uvw)/dx = u′vw + uv′w + uvw′. Each factor is differentiated once while the other two stay. The rules extend to more functions, taken two at a time.', 'd(x²eˣ log x)/dx = 2xeˣ log x + x²eˣ log x + xeˣ.', 'Stopping after two terms.'),
  card(26, 'c6', 'Logarithms on an implicit relation', 'When a relation has powers on both sides, take logarithms of both sides, then differentiate as an implicit function. In calculus, log means the natural logarithm, to base e.', 'xy = eˣ gives log x + log y = x, so 1/x + (1/y) dy/dx = 1.', 'Writing log y as 1/y without dy/dx.'),
  card(27, 'c7', 'A second derivative as a multiple of y', 'For y = ae^(kx) + be^(−kx), each term brings down k or −k twice, so d²y/dx² = k²y.', 'y = 4e^(2x) + e^(−2x) gives d²y/dx² = 4y.', 'Taking the second term as negative: (−k) × (−k) is k².'),
  card(28, 'c8', 'Profit or loss at an output', 'Put the output into P(x) = R(x) − C(x). A positive result is a profit and a negative one a loss.', 'F = ₹ 6,000, v = ₹ 12, p = ₹ 18, x = 800: P = 4,800 − 6,000, a loss of ₹ 1,200.', 'Leaving out the fixed cost.'),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: Difficulty;
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which expression gives f′(x) from the first principle?',
    conventions: ['Exactly one option is the definition.'],
    hints: ['The change in f is divided by the change in x, and that change is made to shrink.'],
    working: [['Definition', 'f′(x) is the limit of [f(x + h) − f(x)]/h as h tends to 0']],
    explanation: 'The derivative is the limiting value of the change in the function over the change in x.',
    options: ['Limit as h tends to 0 of [f(x + h) − f(x)]/h', 'Limit as h tends to 0 of f(x + h) − f(x)', 'Limit as h tends to 0 of [f(x + h) + f(x)]/h', 'Limit as h tends to 0 of f(x)/h'],
    answer: 'a',
    errors: {
      b: { mistake: 'Left out the division by h.', why: 'Without the division the limit is simply the change, which tends to 0 for a continuous function.', key: true },
      c: { mistake: 'Added the two values of f.', why: 'A rate needs the change in f, so the values are subtracted.' },
      d: { mistake: 'Left out f(x + h).', why: 'The top line is the change in f between the two points.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find dy/dx for y = 7x² + 5ˣ.',
    conventions: [LN],
    hints: ['The two terms need two different rules, because x is in the base of one and the index of the other.'],
    working: [
      ['First term', 'd(7x²)/dx = 14x'],
      ['Second term', 'd(5ˣ)/dx = 5ˣ log 5'],
    ],
    explanation: 'The power rule fits x², and the rule for aˣ fits 5ˣ.',
    options: ['14x + x·5^(x − 1)', '14x + 5ˣ', '14x + 5ˣ log 5', '7x + 5ˣ log 5'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the power rule on 5ˣ.', why: 'The power rule needs a constant index.', key: true },
      b: { mistake: 'Left out log 5.', why: 'Only eˣ is its own derivative.' },
      d: { mistake: 'Differentiated 7x² as 7x.', why: 'The index 2 comes down as a multiplier.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'For f(x) = x²/(x + 1), find f′(1).',
    conventions: ['Give the exact value.'],
    hints: ['Quotient rule: (v du/dx − u dv/dx)/v².'],
    working: [
      ['Quotient rule', 'f′(x) = [(x + 1)2x − x²]/(x + 1)²'],
      ['At x = 1', '(4 − 1)/4 = 3/4'],
    ],
    explanation: 'The top line is v du/dx − u dv/dx, and the bottom line is squared.',
    options: ['−3/4', '3/2', '3/4', '2'],
    answer: 'c',
    errors: {
      a: { mistake: 'Reversed the top line.', why: 'The denominator comes first: v du/dx − u dv/dx.', key: true },
      b: { mistake: 'Forgot to square the denominator.', why: 'The bottom line of the rule is v².' },
      d: { mistake: 'Divided the two derivatives.', why: '2x ÷ 1 at x = 1 is 2, but the derivative of a quotient is not the quotient of the derivatives.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Find dy/dx for y = √(x² + 9) at x = 4.',
    conventions: ['√ means the positive square root. Give the exact value.'],
    hints: ['d(√z)/dx = (1/(2√z)) × dz/dx.'],
    working: [
      ['Chain rule', 'dy/dx = 2x/(2√(x² + 9)) = x/√(x² + 9)'],
      ['At x = 4', '4/√25 = 4/5'],
    ],
    explanation: 'The 2 from the root cancels the 2 from the derivative of x².',
    options: ['1/10', '8/5', '4/5', '4/25'],
    answer: 'c',
    errors: {
      a: { mistake: 'Forgot the derivative of the inside.', why: 'The inside changes at rate 2x, which multiplies the result.', key: true },
      b: { mistake: 'Left out the 1/2.', why: 'd(√z)/dz is 1/(2√z).' },
      d: { mistake: 'Dropped the root under the line.', why: 'The denominator is √25 = 5, not 25.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'For the curve xy = 12, find dy/dx at the point (2, 6).',
    conventions: ['Give the exact value.'],
    hints: ['Differentiate the product xy with respect to x. The right side is a constant.'],
    working: [
      ['Differentiate', 'x dy/dx + y = 0'],
      ['Solve', 'dy/dx = −y/x = −3'],
    ],
    explanation: 'xy is a product, so it gives x dy/dx + y, and the constant 12 gives 0.',
    options: ['3', '−3', '−1/3', '12'],
    answer: 'b',
    errors: {
      a: { mistake: 'Lost the minus sign.', why: 'y moves across the equals sign, so its sign changes.', key: true },
      c: { mistake: 'Turned the fraction upside down.', why: 'dy/dx is −y/x, not −x/y.' },
      d: { mistake: 'Multiplied x and y.', why: 'That is the value of xy, not a rate.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'For y = x^(x²), which step comes first and makes the rest possible?',
    conventions: [LN, 'x is positive.'],
    hints: ['The variable is in the base and in the index.'],
    working: [
      ['Logarithms', 'log y = x² log x'],
      ['Differentiate', '(1/y) dy/dx = 2x log x + x'],
    ],
    explanation: 'Neither the power rule nor the rule for aˣ fits, so logarithms bring the index down to a product that can be differentiated.',
    options: ['Write dy/dx = x² × x^(x² − 1)', 'Take logarithms: log y = x² log x', 'Write dy/dx = x^(x²) log x', 'Put z = x² and treat y as z²'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the power rule.', why: 'The power rule needs a constant index.', key: true },
      c: { mistake: 'Used the rule for aˣ.', why: 'That rule needs a constant base.' },
      d: { mistake: 'Treated the function as a power of z.', why: 'x² is the index here, so y is not z².' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'For y = e^(3x), find d²y/dx².',
    conventions: ['e is the base of natural logarithms.'],
    hints: ['Each differentiation brings down a 3.'],
    working: [
      ['First', 'dy/dx = 3e^(3x)'],
      ['Second', 'd²y/dx² = 9e^(3x)'],
    ],
    explanation: 'Two differentiations bring down 3 twice, which is 9.',
    options: ['3e^(3x)', '6e^(3x)', '9e^(3x)', 'e^(3x)'],
    answer: 'c',
    errors: {
      a: { mistake: 'Stopped at the first derivative.', why: 'd²y/dx² needs a second differentiation.', key: true },
      b: { mistake: 'Doubled the 3 instead of squaring it.', why: 'The 3 multiplies each time, so 3 × 3 = 9.' },
      d: { mistake: 'Left out the coefficient of x.', why: 'Each differentiation brings down 3.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'Devika Traders has revenue R(x) = 400x − 2x². Find the marginal revenue at x = 30.',
    conventions: ['All amounts are in rupees and x is the number of units. Marginal revenue is dR/dx at the output named.'],
    hints: ['Differentiate R(x), then put x = 30.'],
    working: [
      ['Differentiate', 'dR/dx = 400 − 4x'],
      ['Substitute', '400 − 120 = 280'],
    ],
    explanation: 'Marginal revenue is the rate of change of revenue, and here it is below the price of ₹ 340.',
    options: ['₹ 340', '₹ 280', '₹ 10,200', '₹ 400'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the price, R(x)/x.', why: 'The price falls with x, so dR/dx is below it.', key: true },
      c: { mistake: 'Gave the total revenue.', why: 'R(30) is the total, not the rate of change.' },
      d: { mistake: 'Left out the term in x.', why: 'The term −2x² has derivative −4x, which is not 0.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'A household’s consumption is C = 15 + 0.65Y. Find the marginal propensity to save.',
    conventions: ['Saving S = Y − C, and the marginal propensities are dC/dY and dS/dY.'],
    hints: ['dS/dY = 1 − dC/dY.'],
    working: [
      ['MPC', 'dC/dY = 0.65'],
      ['MPS', '1 − 0.65 = 0.35'],
    ],
    explanation: 'Each extra rupee of income is either consumed or saved.',
    options: ['0.65', '0.35', '1.65', '15'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the marginal propensity to consume.', why: 'Save is 1 minus dC/dY.', key: true },
      c: { mistake: 'Added 1 to the propensity to consume.', why: 'The propensities add to 1, so MPS is 1 less MPC.' },
      d: { mistake: 'Gave the constant.', why: 'A constant has no rate of change.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'Cost is C(x) = 720 + 35x + 5x². Find the output at which average cost is least.',
    conventions: ['All amounts are in rupees and x is the number of units. Average cost is C(x)/x.'],
    hints: ['Write A(x) = C(x)/x and differentiate A(x), not C(x).'],
    working: [
      ['Average cost', 'A(x) = 720/x + 35 + 5x'],
      ['Stationary point', '−720/x² + 5 = 0, so x² = 144 and x = 12'],
      ['Second derivative', '1,440/x³ is positive, so a minimum'],
    ],
    explanation: 'The fixed cost per unit falls with x and the term 5x rises, and the least average cost comes where the two are equal.',
    options: ['144', '12', '9', '72'],
    answer: 'b',
    errors: {
      a: { mistake: 'Forgot the square root.', why: 'The equation gives x² = 144, so x = 12.', key: true },
      c: { mistake: 'Set the fixed cost per unit equal to the rest of A(x).', why: 'The constant 35 has derivative 0, so it plays no part: 720/x² = 5.' },
      d: { mistake: 'Halved 144 instead of taking its root.', why: 'x² = 144 needs the square root.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'For f(x) = x³ − 12x + 5, which statement is right?',
    conventions: ['A maximum needs f′(x) = 0 and f″(x) negative; a minimum needs f′(x) = 0 and f″(x) positive.'],
    hints: ['Solve f′(x) = 0, then find the sign of f″(x) = 6x at each root.'],
    working: [
      ['Stationary points', '3x² − 12 = 0, so x = 2 or x = −2'],
      ['Second derivative', 'f″(2) = 12, positive; f″(−2) = −12, negative'],
    ],
    explanation: 'A positive second derivative marks a minimum, so x = 2 is the minimum and x = −2 the maximum.',
    options: ['Maximum at x = 2 and minimum at x = −2', 'Maximum at x = −2 and minimum at x = 2', 'Both x = 2 and x = −2 are maxima', 'Both x = 2 and x = −2 are minima'],
    answer: 'b',
    errors: {
      a: { mistake: 'Reversed the test.', why: 'f″ is positive at x = 2, which marks a minimum.', key: true },
      c: { mistake: 'Took f″ as negative at both points.', why: 'f″(x) = 6x has opposite signs at the two points.' },
      d: { mistake: 'Took f″ as positive at both points.', why: 'f″(x) = 6x has opposite signs at the two points.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the stall that kept raising its price'),
  cardsLevel(T, 2, 'Cards: rules and business uses'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    templateIds: ['Q13.power-rule', 'Q13.e-to-the-ax', 'Q13.a-to-the-x', 'Q13.log-and-root', 'Q13.first-principle-quotient'],
    handwrittenIds: hwIds(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(7, 8, 9) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(3) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Rules at work', 10, 0.7, {
    templateIds: [
      'Q13.quotient-rule',
      'Q13.product-of-three-functions',
      'Q13.chain-rule-exponential',
      'Q13.chain-rule-log-or-root',
      'Q13.implicit-at-a-point',
      'Q13.parametric-at-t',
      'Q13.variable-base-and-index',
      'Q13.second-derivative-at-zero',
      'Q13.second-derivative-as-a-multiple-of-y',
    ],
    handwrittenIds: hwIds(3, 4, 5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Business at work', 10, 0.7, {
    templateIds: [
      'Q13.average-cost-measures',
      'Q13.linear-cost-from-two-outputs',
      'Q13.marginal-profit-from-demand',
      'Q13.propensities-from-a-consumption-function',
      'Q13.maximum-of-a-profit-function',
    ],
    handwrittenIds: hwIds(8, 11),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 11),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Derivative', definition: 'The limiting value of the change in a function over a small change in its variable; also called the differential coefficient.' },
  { term: 'Differentiation', definition: 'The process of finding a derivative.' },
  { term: 'First principle', definition: 'Finding a derivative directly from its definition as a limit; also called ab initio.' },
  { term: 'Gradient', definition: 'The slope of the tangent to a curve at a point, equal to dy/dx there.' },
  { term: 'Implicit function', definition: 'A relation f(x, y) = 0 in which y is not written directly in terms of x.' },
  { term: 'Parameter', definition: 'A third variable through which x and y are both given.' },
  { term: 'Logarithmic differentiation', definition: 'Taking logarithms of a function before differentiating it.' },
  { term: 'Second derivative', definition: 'The derivative of dy/dx, written d²y/dx² or f″(x).' },
  { term: 'Stationary point', definition: 'A point at which the first derivative is 0.' },
  { term: 'Marginal cost', definition: 'dC/dx, the rate of change of total cost with output.' },
  { term: 'Marginal revenue', definition: 'dR/dx, the rate of change of revenue with output.' },
  { term: 'Marginal profit', definition: 'dP/dx, the rate of change of profit with output.' },
  { term: 'Break-even point', definition: 'The output at which revenue equals total cost.' },
  { term: 'Marginal propensity to consume', definition: 'dC/dY, the rate of change of consumption with income.' },
  { term: 'Marginal propensity to save', definition: 'dS/dY, the rate of change of saving with income, equal to 1 less the propensity to consume.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U8',
    unitTitle: 'Differential and Integral Calculus',
    title: 'Differential calculus and applications',
    summary:
      'The derivative from the first principle and as a gradient, standard derivatives, the sum, product, quotient and chain rules, implicit, parametric and logarithmic differentiation, second order derivatives, and their use in cost, revenue, profit, break-even, the propensities, and maxima and minima.',
    order: 13,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
