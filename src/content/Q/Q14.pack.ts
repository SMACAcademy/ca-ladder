/**
 * Q14 Integral calculus and applications: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Convention for this topic: log means the natural logarithm, to
 * base e, and each question says so. A definite integral is written in words, 'from x = 1 to x = 3',
 * so the limits read the same on every device.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, Difficulty, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q14';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Basic integrals',
    oneLiner: 'Integration reverses differentiation: raise the index and divide by the new index, with its own rules for 1/x, eˣ and aˣ, and always + c.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c2',
    title: 'Method of substitution',
    oneLiner: 'Put part of the integrand equal to t, change dx as well, integrate in t and go back to x.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Standard forms',
    oneLiner: 'Learn the forms for 1/(x² − a²), the roots of x² ± a², eˣ{f(x) + f′(x)} and f′(x)/f(x), and match the question to one of them.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c4',
    title: 'Integration by parts',
    oneLiner: 'For a product: the first function times the integral of the second, minus the integral of the derivative of the first times that integral.',
    links: ['c1'],
  },
  {
    id: 'c5',
    title: 'Partial fractions',
    oneLiner: 'Split a fraction with factors below into simpler fractions: one for each linear factor, one for each power of a repeated factor, and Bx + C over a quadratic factor.',
    links: ['c3'],
  },
  {
    id: 'c6',
    title: 'Definite integrals',
    oneLiner: 'Integrate, then take the value at the upper limit minus the value at the lower limit. No constant is written.',
    links: ['c1', 'c7'],
  },
  {
    id: 'c7',
    title: 'Properties of definite integrals',
    oneLiner: 'Swapping limits changes the sign, intervals can be split, f(x) and f(a − x) give the same integral from 0 to a, and odd functions cancel over −a to a.',
    links: ['c6'],
  },
  {
    id: 'c8',
    title: 'Total cost from marginal cost',
    oneLiner: 'C(x) is the integral of MC plus a constant, and a known cost such as the fixed cost finds the constant.',
    links: ['c1', 'c9'],
  },
  {
    id: 'c9',
    title: 'Revenue and demand from marginal revenue',
    oneLiner: 'R(x) is the integral of MR with R(0) = 0, and the demand function is then p = R/x.',
    links: ['c8'],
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
    'c1',
    'Find ∫ 8x³ dx.',
    ['c is the constant of integration.'],
    'Raise the index by 1, then divide by the new index.',
    [
      ['New index', '3 + 1 = 4'],
      ['Divide', '8x⁴/4 = 2x⁴'],
    ],
    'The power rule gives 2x⁴, and differentiating 2x⁴ gives 8x³ back.',
    ['24x² + c', '8x⁴ + c', '2x⁴ + c', '2x³ + c'],
    'c',
    [
      { value: 'a', mistake: 'Differentiated instead of integrating.', why: 'Integration raises the index, it does not lower it.', key: true },
      { value: 'b', mistake: 'Raised the index and did not divide.', why: 'The result must be divided by the new index, 4.' },
      { value: 'd', mistake: 'Divided by the new index but left the index as it was.', why: 'The index goes up to 4 as well.' },
    ],
  ),
  check(
    2,
    'c6',
    'Evaluate ∫ 6x dx from x = 1 to x = 3.',
    ['A definite integral carries no constant of integration.'],
    'Integrate to 3x², then take the upper value minus the lower value.',
    [
      ['Integrate', '3x²'],
      ['Limits', '27 − 3 = 24'],
    ],
    'The value at the upper limit is 27 and at the lower limit is 3, so the integral is 24.',
    ['24', '30', '27', '12'],
    'a',
    [
      { value: 'b', mistake: 'Added the two values.', why: 'The value at the lower limit is subtracted.', key: true },
      { value: 'c', mistake: 'Left out the lower limit.', why: 'The lower limit is 1, not 0, so its value has to be taken away.' },
      { value: 'd', mistake: 'Put the limits into the integrand without integrating.', why: '18 − 6 uses 6x itself. The limits go into the integrated function.' },
    ],
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The ledger that kept only the extras**',
      'Farah runs a small screen-printing unit in Nashik. For months the notebook has recorded just one thing: how much the next shirt adds to the cost at each level of output. That is marginal cost, and it is the slope of the total cost line.',
      '',
      'Now a lender asks for the total cost of 500 shirts. Farah has the slope and wants the line. Differentiation goes from a total to its rate of change; this topic goes back the other way, and that reverse step is integration.',
      '',
      'There is one catch. Rent has to be paid even if no shirt is printed, and the slope never shows it, because a constant has slope zero. So the notebook alone cannot give the total. One known figure, such as the fixed cost, has to be brought in.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why every indefinite integral has + c**',
      'x², x² + 7 and x² − 40 all differentiate to 2x, since the derivative of a constant is 0. So when we go back from 2x we cannot tell which one we started from, and we write x² + c.',
      'c is the constant of integration. In Farah’s notebook it is the rent.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The basic formulas**',
      '• **Power**: ∫ xⁿ dx = x^(n + 1)/(n + 1) + c, for n other than −1. Roots are powers too: √x = x^(1/2).',
      '• **Constant**: ∫ dx = x + c.',
      '• **Reciprocal**: ∫ 1/x dx = log x + c. The power rule would divide by 0 here.',
      '• **Exponential**: ∫ eˣ dx = eˣ + c, and ∫ e^(ax) dx = e^(ax)/a + c.',
      '• **Power of a number**: ∫ aˣ dx = aˣ/log a + c.',
      '• **Rules**: a constant multiplier stays outside, ∫ c f(x) dx = c ∫ f(x) dx; and a sum or difference is integrated term by term.',
      '• **Log**: in calculus, log means the logarithm to base e.',
      '• **Simplify first**: there is no product rule or quotient rule for integrals, so multiply out brackets and divide a sum by a single term before integrating.',
      '• **Top-heavy fractions**: when the top has the same or a higher degree than the bottom, divide first.',
      '• **A curve from its slope**: if dy/dx is given, integrate it, then use a point on the curve to find c.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Five ways to bring an integral to a known form**',
      '• **Substitution**: put part of the integrand equal to t and change dx too. For ∫ (5x − 2)⁴ dx put t = 5x − 2, so dx = dt/5, and the answer is (5x − 2)⁵/25 + c.',
      '• **Standard forms**: ∫ 1/(x² − a²) dx = (1/2a) log ((x − a)/(x + a)) + c; ∫ 1/(a² − x²) dx = (1/2a) log ((a + x)/(a − x)) + c; ∫ 1/√(x² + a²) dx = log (x + √(x² + a²)) + c; ∫ 1/√(x² − a²) dx = log (x + √(x² − a²)) + c; ∫ √(x² + a²) dx = (x/2)√(x² + a²) + (a²/2) log (x + √(x² + a²)) + c; ∫ √(x² − a²) dx = (x/2)√(x² − a²) − (a²/2) log (x + √(x² − a²)) + c; ∫ eˣ{f(x) + f′(x)} dx = eˣ f(x) + c; ∫ f′(x)/f(x) dx = log f(x) + c.',
      '• **Rationalising**: when x and a root are added on the bottom, multiply top and bottom by the same expression with the sign between them changed. The root leaves the bottom, and the forms above finish the work.',
      '• **By parts**: ∫ uv dx = u ∫ v dx − ∫ [(du/dx) ∫ v dx] dx. Choose u as the function that gets simpler when differentiated; log x is usually u.',
      '• **Partial fractions**: split a fraction whose bottom has factors into simpler fractions. The top must have the lower degree, so divide first if it does not.',
      '– Different linear factors: A/(x − p) + B/(x − q), which gives logarithms.',
      '– A repeated factor (x − p)²: A/(x − p) + B/(x − p)², which gives a logarithm and a fraction.',
      '– A factor x² + d that does not split: A/(x − p) + (Bx + C)/(x² + d). With C = 0, that gives logarithms.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: two linear factors',
    steps: [
      { title: 'The integral', md: 'Find ∫ (3x − 9)/((x − 1)(x − 4)) dx.' },
      { title: 'Split', md: 'Write the fraction as A/(x − 1) + B/(x − 4), so 3x − 9 = A(x − 4) + B(x − 1).' },
      { title: 'Put x = 1', md: '−6 = −3A, so A = 2.' },
      { title: 'Put x = 4', md: '3 = 3B, so B = 1.' },
      { title: 'Integrate', md: '2 log (x − 1) + log (x − 4) + c.' },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'text',
    md: [
      '**Definite integrals and their properties**',
      'If F(x) is an integral of f(x), then ∫ f(x) dx from x = a to x = b is F(b) − F(a). Here b is the upper limit and a the lower limit. The answer is a number, and no constant is added.',
      '• **I. The letter does not matter**: ∫ f(x) dx and ∫ f(t) dt over the same limits are equal.',
      '• **II. Swapping the limits** changes the sign.',
      '• **III. Splitting**: the integral from a to b equals the integral from a to c plus the integral from c to b, for a < c < b. This is how a function with bars, such as |x − 2|, is handled.',
      '• **IV. Reflection**: ∫ f(x) dx from 0 to a equals ∫ f(a − x) dx from 0 to a.',
      '• **V. Repeats**: if f(x) = f(a + x), the integral from 0 to na is n times the integral from 0 to a.',
      '• **VI. Even and odd**: from −a to a, the integral is twice the integral from 0 to a when f(−x) = f(x), and 0 when f(−x) = −f(x).',
      '• When a substitution is used, change the limits to the new variable as well.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the reflection trick works**',
      'Call the integral I. Replacing x by a − x gives a second form with the same value. When the two forms have the same bottom and their tops add up to that bottom, adding them gives 2I = ∫ 1 dx = a, so I is a/2. The integral itself may look impossible, yet it was never worked out directly.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Back to the notebook: commerce**',
      '• **Total cost**: C(x) = ∫ MC dx + k. When the integrated part is zero at x = 0, k is the fixed cost. In general, the fixed cost is C(0), so check the value of the integrated part at x = 0.',
      '• **A known point**: if the cost of some output is given, put it in to find k.',
      '• **Average cost**: AC = C(x)/x, so the fixed cost becomes a term over x.',
      '• **Total revenue**: R(x) = ∫ MR dx + k, and R(0) = 0 fixes k.',
      '• **Demand**: since R = px, the demand function is p = R/x.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q14.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Power rule of integration', '∫ xⁿ dx = x^(n + 1)/(n + 1) + c, for n other than −1. Raise the index by 1 and divide by the new index.', '∫ 12x³ dx = 3x⁴ + c.', 'Lowering the index, which is differentiating.'),
  card(2, 'c1', 'Constant of integration', 'Constants differentiate to 0, so an indefinite integral is known only up to a constant: write + c.', 'x² + 7 and x² − 3 both come from 2x.', 'Leaving out c from an indefinite integral.'),
  card(3, 'c1', 'Integral of 1/x', '∫ 1/x dx = log x + c, with log to base e. It is the one power that the power rule cannot do.', '∫ 5/x dx = 5 log x + c.', 'Using the power rule, which would divide by 0.'),
  card(4, 'c1', 'Exponentials and powers of a number', '∫ eˣ dx = eˣ + c; ∫ e^(ax) dx = e^(ax)/a + c; ∫ aˣ dx = aˣ/log a + c.', '∫ e^(−4x) dx = −e^(−4x)/4 + c, and ∫ 5ˣ dx = 5ˣ/log 5 + c.', 'Multiplying by a or by log a instead of dividing.'),
  card(5, 'c1', 'Finding a curve from its slope', 'Integrate dy/dx to get y with a constant c, then put in a point on the curve to find c.', 'dy/dx = 4x through (1, 7): y = 2x² + 5.', 'Stopping at y = 2x² + c, or taking c as 0 when the curve misses the origin.'),
  card(6, 'c2', 'Method of substitution', 'Put part of the integrand equal to t, write dx in terms of dt, integrate in t, then go back to x.', '∫ (3x + 2)⁵ dx: t = 3x + 2, dx = dt/3, giving (3x + 2)⁶/18 + c.', 'Forgetting to divide by the coefficient of x.'),
  card(7, 'c2', 'Spotting a substitution', 'Look for a function with its derivative beside it. A factor x beside a function of x² means t = x².', '∫ x e^(x²) dx = e^(x²)/2 + c.', 'Treating x as a constant and leaving it outside.'),
  card(8, 'c3', 'Integrals of 1/(x² − a²) and 1/(a² − x²)', '∫ 1/(x² − a²) dx = (1/2a) log ((x − a)/(x + a)) + c; ∫ 1/(a² − x²) dx = (1/2a) log ((a + x)/(a − x)) + c.', '∫ 1/(x² − 36) dx = (1/12) log ((x − 6)/(x + 6)) + c.', 'Using 1/a in place of 1/(2a), or turning the fraction upside down.'),
  card(9, 'c3', 'Integrals with √(x² ± a²) below', '∫ 1/√(x² + a²) dx = log (x + √(x² + a²)) + c, and ∫ 1/√(x² − a²) dx = log (x + √(x² − a²)) + c.', '∫ 1/√(x² + 49) dx = log (x + √(x² + 49)) + c.', 'Changing the sign inside the root.'),
  card(10, 'c3', 'Integrals of √(x² ± a²)', '∫ √(x² + a²) dx = (x/2)√(x² + a²) + (a²/2) log (x + √(x² + a²)) + c. For √(x² − a²) the sign inside each root and the sign before the logarithm become −: (x/2)√(x² − a²) − (a²/2) log (x + √(x² − a²)) + c.', '∫ √(x² + 4) dx = (x/2)√(x² + 4) + 2 log (x + √(x² + 4)) + c.', 'Keeping + before the logarithm in the x² − a² form.'),
  card(11, 'c3', 'Two forms that integrate on sight', '∫ eˣ{f(x) + f′(x)} dx = eˣ f(x) + c, and ∫ f′(x)/f(x) dx = log f(x) + c.', '∫ eˣ(x⁵ + 5x⁴) dx = x⁵eˣ + c.', 'Keeping f′(x) in the answer instead of f(x).'),
  card(12, 'c4', 'Integration by parts', '∫ uv dx = u ∫ v dx − ∫ [(du/dx) ∫ v dx] dx. Take as u the function that simplifies when differentiated.', '∫ x e^(4x) dx = x e^(4x)/4 − e^(4x)/16 + c.', 'Integrating each factor and multiplying.'),
  card(13, 'c4', 'Integrals with log x', 'Take log x as u, since its derivative is 1/x. Then ∫ log x dx = x log x − x + c.', '∫ x² log x dx = (x³/3) log x − x³/9 + c.', 'Stopping before the second integral.'),
  card(14, 'c5', 'Partial fractions: different linear factors', 'The top must have the lower degree. Write A/(x − p) + B/(x − q), clear the bottom, and put x = p and x = q.', '(5x − 7)/((x − 1)(x − 2)) = 2/(x − 1) + 3/(x − 2).', 'Swapping A and B, or stopping at the value of the top.'),
  card(15, 'c5', 'Partial fractions: repeated factor', 'A square on the bottom takes a fraction for each power: A/(x − p) + B/(x − p)² + C/(x − q). The middle term integrates to −B/(x − p).', '∫ 4/(x − 3)² dx = −4/(x − 3) + c.', 'Integrating the squared term to a logarithm.'),
  card(16, 'c5', 'Partial fractions: quadratic factor', 'A factor x² + d that does not split takes (Bx + C) on top. With C = 0, ∫ Bx/(x² + d) dx = (B/2) log (x² + d) + c.', '∫ 6x/(x² + 3) dx = 3 log (x² + 3) + c.', 'Forgetting to halve B.'),
  card(17, 'c6', 'Definite integral', 'Integrate to F(x), then F(upper limit) − F(lower limit). The answer is a number and no constant is added.', '∫ 2x dx from x = 2 to x = 5 is 25 − 4 = 21.', 'Adding the two values, or forgetting that e⁰ is 1 at a lower limit of 0.'),
  card(18, 'c6', 'Limits in a substitution', 'When the variable changes, change the limits as well. Then there is no need to go back to x.', '∫ 2x(x² + 1) dx from x = 0 to x = 2: t runs from 1 to 5.', 'Keeping the old limits for the new variable.'),
  card(19, 'c7', 'Swapping and splitting limits', 'Swapping the limits changes the sign. The integral from a to b is the integral from a to c plus the integral from c to b, for a < c < b.', 'If the integral from 0 to 3 is 8, the integral from 3 to 0 is −8.', 'Keeping the sign when the limits swap.'),
  card(20, 'c7', 'Reflection property', '∫ f(x) dx from 0 to a equals ∫ f(a − x) dx from 0 to a. Add the two forms when their tops add up to the bottom.', '∫ √x/(√x + √(7 − x)) dx from 0 to 7 is 7/2.', 'Stopping at 2I.'),
  card(21, 'c7', 'Even, odd and repeating functions', 'From −a to a: twice the integral from 0 to a if f(−x) = f(x), and 0 if f(−x) = −f(x). If f(x) = f(a + x), the integral from 0 to na is n times that from 0 to a.', '∫ x³ dx from −4 to 4 is 0.', 'Doubling an odd function.'),
  card(22, 'c7', 'Integrals with bars', 'Split the interval where the expression inside the bars changes sign, and use the right rule on each part.', '∫ |x − 1| dx from −1 to 2 is 2 + 1/2 = 5/2.', 'Dropping the bars.'),
  card(23, 'c8', 'Total cost from marginal cost', 'C(x) = ∫ MC dx + k. Fixed cost is C(0), which equals k when the integrated part is 0 at x = 0.', 'MC = 20 + 6x, fixed cost ₹ 900: C(x) = 20x + 3x² + 900.', 'Leaving out the fixed cost.'),
  card(24, 'c8', 'Finding the constant from a known cost', 'Put the given output and total cost into C(x) to find k. A root such as √(2x + 9) is 3 at x = 0, so there k is not the fixed cost.', 'C(x) = 600√(2x + 9) + k with fixed cost ₹ 2,500 gives k = 700.', 'Taking the known total itself as the constant.'),
  card(25, 'c8', 'Average cost from marginal cost', 'Integrate MC to get C(x), then divide every term by x, the fixed cost as well.', 'C(x) = 20x + 3x² + 900 gives AC = 20 + 3x + 900/x.', 'Leaving the fixed cost undivided.'),
  card(26, 'c9', 'Total revenue from marginal revenue', 'R(x) = ∫ MR dx + k, and revenue is nil when nothing is sold, so R(0) = 0 fixes k.', 'MR = 50 − 4x gives R(x) = 50x − 2x².', 'Forgetting that k may not be 0 when the integrated part is not 0 at x = 0.'),
  card(27, 'c9', 'Demand function from revenue', 'Since R = px, the demand function is p = R/x.', 'R(x) = 50x − 2x² gives p = 50 − 2x.', 'Taking the price to be the marginal revenue.'),
  card(28, 'c1', 'Simplify before integrating', 'There is no product rule or quotient rule for integrals. Multiply out brackets and divide a sum by a single term first, then integrate term by term.', '∫ (6x + 1)(x + 2) dx = ∫ (6x² + 13x + 2) dx = 2x³ + 13x²/2 + 2x + c.', 'Integrating each bracket and multiplying.'),
  card(29, 'c3', 'Rationalising a root on the bottom', 'When x and a root are added on the bottom, multiply top and bottom by the same expression with the sign between them changed. Then integrate the result with the root forms.', '1/(x + √(x² + 9)) = (√(x² + 9) − x)/9.', 'Forgetting to divide by the number left on the bottom.'),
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

const CONSTANT = 'c is the constant of integration.';
const LOG_E = 'In calculus, log means the natural logarithm, to base e.';
const DEFINED = 'x takes only values for which every expression here is defined.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'medium',
    text: 'A curve has dy/dx = 6x and passes through (2, 15). Find its equation.',
    conventions: ['The slope is dy/dx.'],
    hints: ['Integrate the slope, then put in the point to find c.'],
    working: [
      ['Integrate', 'y = 3x² + c'],
      ['Use the point', '15 = 12 + c, so c = 3'],
    ],
    explanation: 'Integrating gives y = 3x² + c, and the point fixes c at 3.',
    options: ['y = 3x²', 'y = 3x² + 3', 'y = 6x + 3', 'y = 3x² + 15'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took c as 0.', why: 'c is 0 only when the curve passes through the origin.', key: true },
      c: { mistake: 'Took the slope as the curve.', why: '6x is dy/dx, so it has to be integrated.' },
      d: { mistake: 'Took c as the y of the point.', why: 'c is what is left after 3x² at x = 2 is taken from 15.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Why does an indefinite integral carry a constant c?',
    conventions: ['Exactly one reason is right.'],
    hints: ['Think of what happens to a constant term when a function is differentiated.'],
    working: [['Reason', 'x² + 7 and x² − 3 have the same derivative, 2x']],
    explanation: 'Going back from a derivative cannot recover a constant term, since its derivative is 0.',
    options: ['The derivative of a constant is 0', 'Every function has a constant term', 'The power rule adds 1 to the index', 'The answer has to be a number'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took it that every function has a constant term.', why: 'Plenty do not. The point is that a constant term cannot be seen in the derivative.', key: true },
      c: { mistake: 'Linked c to the raised index.', why: 'The raised index comes from the power rule and has nothing to do with c.' },
      d: { mistake: 'Took an indefinite integral to be a number.', why: 'It is a function of x. It is the definite integral that gives a number.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'Find ∫ x³/(x² + 5)⁴ dx.',
    conventions: [CONSTANT],
    hints: ['Put t = x² + 5, so x dx = dt/2 and x² = t − 5.'],
    working: [
      ['Substitute', '(1/2) ∫ (t − 5)/t⁴ dt'],
      ['Split', '(1/2) ∫ (1/t³ − 5/t⁴) dt'],
      ['Integrate', '(1/2)(−1/(2t²) + 5/(3t³)) = 5/(6t³) − 1/(4t²)'],
    ],
    explanation: 'x³ dx is written as x² times x dx, so both parts go into t. Then the fraction splits into two powers of t.',
    options: ['5/(6(x² + 5)³) − 1/(4(x² + 5)²) + c', '5/(3(x² + 5)³) − 1/(2(x² + 5)²) + c', '−x²/(6(x² + 5)³) + c', '−5/(6(x² + 5)³) − 1/(4(x² + 5)²) + c'],
    answer: 'a',
    errors: {
      b: { mistake: 'Forgot the 1/2 from dt = 2x dx.', why: 'x dx is dt/2.', key: true },
      c: { mistake: 'Held x² outside as if it were a constant.', why: 'x² is t − 5, so it has to go into the substitution.' },
      d: { mistake: 'Lost the sign when integrating −5/t⁴.', why: 't⁻⁴ integrates to −1/(3t³), so that term comes out positive.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Find ∫ 1/√(x² + 16) dx.',
    conventions: [CONSTANT, LOG_E, DEFINED],
    hints: ['Here a = 4. Which form has a root on the bottom?'],
    working: [['Standard form', '∫ 1/√(x² + a²) dx = log (x + √(x² + a²)) + c']],
    explanation: 'This is a standard form with a² = 16, and the sign inside the root stays as it is.',
    options: ['log (x + √(x² − 16)) + c', '(1/4) log (x + √(x² + 16)) + c', 'log (x + √(x² + 16)) + c', '2√(x² + 16) + c'],
    answer: 'c',
    errors: {
      a: { mistake: 'Changed the sign inside the root.', why: 'The form keeps the sign that the integrand has.', key: true },
      b: { mistake: 'Put 1/a in front.', why: 'This form has no multiplier in front of the logarithm.' },
      d: { mistake: 'Treated the root as a plain power.', why: 'The derivative of x² + 16 is not there on top, so t = x² + 16 does not work.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'Find ∫ 2eˣ/(e²ˣ − 25) dx.',
    conventions: [CONSTANT, LOG_E, DEFINED],
    hints: ['Put t = eˣ, so dt = eˣ dx.'],
    working: [
      ['Substitute', '2 ∫ 1/(t² − 5²) dt'],
      ['Standard form', '2 × (1/10) log ((t − 5)/(t + 5))'],
    ],
    explanation: 'eˣ dx is exactly dt, which leaves the form 1/(t² − a²) with a = 5 and the multiplier 2.',
    options: ['(2/5) log ((eˣ − 5)/(eˣ + 5)) + c', '(1/5) log ((eˣ − 5)/(eˣ + 5)) + c', '(1/5) log ((eˣ + 5)/(eˣ − 5)) + c', 'log (e²ˣ − 25) + c'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used 1/a in place of 1/(2a).', why: 'The factor is 1/(2 × 5), and then the multiplier 2.' },
      c: { mistake: 'Turned the fraction inside the logarithm upside down.', why: 'That changes the sign of the whole answer.', key: true },
      d: { mistake: 'Took the top as the derivative of the bottom.', why: 'The derivative of e²ˣ − 25 is 2e²ˣ, not 2eˣ.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'Evaluate ∫ log x dx from x = 1 to x = 3.',
    conventions: [LOG_E, 'A definite integral carries no constant of integration.'],
    hints: ['∫ log x dx = x log x − x.', 'log 1 = 0.'],
    working: [
      ['Integrate', 'x log x − x'],
      ['Upper limit', '3 log 3 − 3'],
      ['Lower limit', '0 − 1 = −1'],
      ['Subtract', '3 log 3 − 3 + 1 = 3 log 3 − 2'],
    ],
    explanation: 'The lower limit gives −1, and taking that away adds 1.',
    options: ['3 log 3 − 2', '3 log 3 − 3', '3 log 3 − 4', '3 log 3'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took the value at the lower limit as 0.', why: 'log 1 is 0, but the −x term gives −1 there.', key: true },
      c: { mistake: 'Added the value at the lower limit.', why: 'The value −1 is subtracted, which adds 1.' },
      d: { mistake: 'Stopped before the second part of by parts.', why: 'The −x term is part of the integral.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'complex',
    text: 'Find ∫ 1/(x(x⁵ + 2)) dx.',
    conventions: [CONSTANT, LOG_E, 'x is positive.'],
    hints: ['Multiply top and bottom by x⁴, then put z = x⁵.'],
    working: [
      ['Rewrite', '∫ x⁴/(x⁵(x⁵ + 2)) dx'],
      ['Substitute', '(1/5) ∫ 1/(z(z + 2)) dz'],
      ['Partial fractions', '(1/5)(1/2) ∫ (1/z − 1/(z + 2)) dz'],
      ['Integrate', '(1/10) log (z/(z + 2))'],
    ],
    explanation: 'Putting x⁴ on top makes dz available, and the fraction in z then splits into two simple parts.',
    options: ['(1/2) log (x⁵/(x⁵ + 2)) + c', '(1/10) log ((x⁵ + 2)/x⁵) + c', '(1/5) log (x⁵/(x⁵ + 2)) + c', '(1/10) log (x⁵/(x⁵ + 2)) + c'],
    answer: 'd',
    errors: {
      a: { mistake: 'Forgot the 1/5 from dz = 5x⁴ dx.', why: 'x⁴ dx is dz/5.', key: true },
      b: { mistake: 'Turned the fraction inside the logarithm upside down.', why: 'The positive term is log z, so z goes on top.' },
      c: { mistake: 'Left out the 1/2 from the partial fractions.', why: '1/(z(z + 2)) is (1/2)(1/z − 1/(z + 2)).' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c2',
    difficulty: 'complex',
    text: 'Find ∫ x^(2x) (1 + log x) dx.',
    conventions: [CONSTANT, LOG_E, 'x is positive.'],
    hints: ['Put t = x^(2x). Logarithmic differentiation gives dt = 2x^(2x)(1 + log x) dx.'],
    working: [
      ['Substitute', 't = x^(2x), so x^(2x)(1 + log x) dx = dt/2'],
      ['Integrate', '∫ dt/2 = t/2'],
    ],
    explanation: 'The integrand is half the derivative of x^(2x), so the integral is x^(2x)/2.',
    options: ['x^(2x) + c', 'x^(2x)/2 + c', 'x^(2x + 1)/(2x + 1) + c', 'x log x + c'],
    answer: 'b',
    errors: {
      a: { mistake: 'Forgot the 2 from the derivative of x^(2x).', why: 'dt is 2x^(2x)(1 + log x) dx, so the integrand is dt/2.', key: true },
      c: { mistake: 'Used the power rule with 2x as the index.', why: 'The index is not a fixed number, so the power rule does not apply.' },
      d: { mistake: 'Integrated 1 + log x and dropped x^(2x).', why: 'x log x is the integral of 1 + log x, but x^(2x) cannot be dropped from the product.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Which statement about definite integrals is NOT true?',
    conventions: ['f is a function whose integrals exist.', 'Exactly one statement is false.'],
    hints: ['Test each statement with f(x) = x from 0 to 2.'],
    working: [['Test', 'From 0 to 2, swapping the limits turns 2 into −2, so the limits cannot swap freely']],
    explanation: 'Swapping the limits changes the sign. The others are properties.',
    options: [
      'The letter used for the variable does not change the value',
      'Swapping the limits leaves the value unchanged',
      'The integral from 0 to a of f(x) equals that of f(a − x)',
      'From −a to a, an odd function gives 0',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the property of the letter as false.', why: 'The variable is only a label, so the value does not change.' },
      c: { mistake: 'Took the reflection property as false.', why: 'Replacing x by a − x covers the same interval the other way round.', key: true },
      d: { mistake: 'Took the odd-function property as false.', why: 'Equal and opposite values cancel.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Evaluate ∫ (2x + 1)² dx from x = 0 to x = 1.',
    conventions: ['A definite integral carries no constant of integration.'],
    hints: ['Put t = 2x + 1, so dx = dt/2, and t runs from 1 to 3.'],
    working: [
      ['Integrate in t', '(1/2) × t³/3 = t³/6'],
      ['Limits', '(27 − 1)/6 = 13/3'],
    ],
    explanation: 'The limits change to 1 and 3, and the value at t = 1 does not vanish.',
    options: ['13/3', '26/3', '9/2', '1/6'],
    answer: 'a',
    errors: {
      b: { mistake: 'Forgot the 1/2 from dt = 2 dx.', why: 'dx is dt/2.', key: true },
      c: { mistake: 'Took the lower limit in t as 0.', why: 'At x = 0, t = 1, so the value there is 1/6.' },
      d: { mistake: 'Kept the old limits 0 and 1 for t.', why: 'The limits in t are 1 and 3.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c9',
    difficulty: 'easy',
    text: 'A firm’s total revenue is R(x) = 90x − 3x² rupees when x units are sold, all at one price. Find the price p per unit in terms of x.',
    conventions: ['x is positive. R = px.'],
    hints: ['Divide R by x.'],
    working: [['Divide', 'p = (90x − 3x²)/x = 90 − 3x']],
    explanation: 'Revenue is price times quantity, so price is revenue over x.',
    options: ['p = 90 − 6x', 'p = 90 − 3x', 'p = 90x − 3x²', 'p = 45x² − x³'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the price to be the marginal revenue.', why: '90 − 6x is dR/dx. Price is R/x.', key: true },
      c: { mistake: 'Took the price to be the total revenue.', why: 'Total revenue still has to be divided by x.' },
      d: { mistake: 'Integrated the revenue.', why: 'Revenue is already the total. It is MR that gets integrated.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'Find ∫ 1/(x + √(x² − 4)) dx.',
    conventions: [CONSTANT, LOG_E, 'x is greater than 2.'],
    hints: ['Multiply top and bottom by x − √(x² − 4).', 'The bottom becomes x² − (x² − 4) = 4.'],
    working: [
      ['Rationalise', '1/(x + √(x² − 4)) = (x − √(x² − 4))/4'],
      ['Integrate x', 'x²/2'],
      ['Integrate the root', '(x/2)√(x² − 4) − 2 log (x + √(x² − 4))'],
      ['Subtract and divide by 4', 'x²/8 − (x/8)√(x² − 4) + (1/2) log (x + √(x² − 4))'],
    ],
    explanation: 'Rationalising leaves a number on the bottom. The root is then a standard form, and taking it away turns the minus before its logarithm into a plus.',
    options: ['x²/2 − (x/2)√(x² − 4) + 2 log (x + √(x² − 4)) + c', 'x²/8 + (x/8)√(x² − 4) − (1/2) log (x + √(x² − 4)) + c', 'x²/8 − (x/8)√(x² − 4) + (1/2) log (x + √(x² − 4)) + c', 'x²/8 − (x/8)√(x² − 4) − (1/2) log (x + √(x² − 4)) + c'],
    answer: 'c',
    errors: {
      a: { mistake: 'Forgot to divide by the 4 left on the bottom.', why: 'Rationalising gives 4 on the bottom, so every term is divided by 4.', key: true },
      b: { mistake: 'Took the top after rationalising as x + √(x² − 4).', why: 'The top is the bracket with the sign changed, x − √(x² − 4).' },
      d: { mistake: 'Kept the minus before the logarithm.', why: 'The root is being taken away, so the minus in its form becomes a plus.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the ledger that kept only the extras'),
  cardsLevel(T, 2, 'Cards: formulas, methods and commerce'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q14.power-rule', 'Q14.exponential-and-power-of-a-number', 'Q14.property-from-given-values', 'Q14.definite-polynomial'],
    handwrittenIds: hwIds(2, 9),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(11) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(1) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Methods of integration', 10, 0.7, {
    templateIds: [
      'Q14.fractional-index',
      'Q14.simplify-before-integrating',
      'Q14.x-beside-a-function-of-x-squared',
      'Q14.numerator-is-the-derivative',
      'Q14.difference-of-squares',
      'Q14.root-on-the-bottom',
      'Q14.e-to-x-with-a-function-and-its-derivative',
      'Q14.x-times-exponential-by-parts',
      'Q14.power-times-log-by-parts',
      'Q14.partial-fraction-constants',
      'Q14.partial-fractions-two-factors',
    ],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 7, 'medium', 'Definite integrals and commerce', 10, 0.7, {
    templateIds: ['Q14.definite-log-or-exponential', 'Q14.odd-and-even-parts', 'Q14.cost-from-a-known-point', 'Q14.demand-from-marginal-revenue'],
    handwrittenIds: hwIds(10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(3, 5, 6, 7, 8, 12) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(1, 10) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Integration', definition: 'The reverse of differentiation: finding a function from its derivative.' },
  { term: 'Integrand', definition: 'The function being integrated, written after the sign ∫.' },
  { term: 'Indefinite integral', definition: 'An integral with no limits; the answer is a function of x and carries a constant c.' },
  { term: 'Constant of integration', definition: 'The constant c added to an indefinite integral, since a constant differentiates to 0.' },
  { term: 'Definite integral', definition: 'An integral with limits; the answer is a number, the value at the upper limit minus the value at the lower limit.' },
  { term: 'Upper and lower limit', definition: 'The two values of the variable between which a definite integral is taken.' },
  { term: 'Substitution', definition: 'Changing the variable to bring an integral to a known form.' },
  { term: 'Integration by parts', definition: 'A method for a product of two functions, using ∫ uv dx = u ∫ v dx − ∫ [(du/dx) ∫ v dx] dx.' },
  { term: 'Partial fractions', definition: 'Simpler fractions that add up to a given fraction with factors on the bottom.' },
  { term: 'Even function', definition: 'A function with f(−x) = f(x), such as x².' },
  { term: 'Odd function', definition: 'A function with f(−x) = −f(x), such as x³.' },
  { term: 'Marginal cost', definition: 'The rate at which total cost changes with output, dC/dx.' },
  { term: 'Marginal revenue', definition: 'The rate at which total revenue changes with sales, dR/dx.' },
  { term: 'Fixed cost', definition: 'The cost that does not depend on output, which is the total cost when x = 0.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U8',
    unitTitle: 'Differential and Integral Calculus',
    title: 'Integral calculus and applications',
    summary:
      'Integration as the reverse of differentiation: basic formulas, substitution, standard forms, integration by parts, partial fractions, definite integrals and their properties, and finding total cost, total revenue and demand from marginal functions.',
    order: 2,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
