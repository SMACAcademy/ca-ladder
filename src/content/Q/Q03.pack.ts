/**
 * Q03 Equations: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The lesson opens with a stall owner's sums, then moves from one unknown to two and to
 * quadratics and cubics. Roots are described as real or imaginary, and b² − 4ac is the discriminant.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q03';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Equations and simple equations',
    oneLiner: 'An equation true for some values is conditional and one true for all values is an identity; the highest power gives the degree, and ax + b = 0 has one root.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Word problems in one unknown',
    oneLiner: 'Name the unknown, turn each sentence into symbols and solve: parts of a number, digits of a number, and the market price where demand equals supply.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Simultaneous equations in two unknowns',
    oneLiner: 'Elimination removes one unknown; cross-multiplication gives x/(b₁c₂ − b₂c₁) = y/(c₁a₂ − c₂a₁) = 1/(a₁b₂ − a₂b₁); 1/x and 1/y are treated as new unknowns.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'Three unknowns',
    oneLiner: 'Remove the same unknown from two pairs of equations, solve the two equations left, then substitute back; turn xy/(x + y) forms over to work with reciprocals.',
    links: ['c3'],
  },
  {
    id: 'c5',
    title: 'Word problems in two unknowns',
    oneLiner: 'Two facts give two equations: ages at two dates, a fraction changed in two ways, and a number whose digits are reversed.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c6',
    title: 'Solving quadratics and word problems',
    oneLiner: 'Solve by factors or by x = (−b ± √(b² − 4ac)) ÷ 2a, reduce 4^x, x + 1/x and √x forms by substitution, and reject any root the problem cannot allow.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Nature of the roots',
    oneLiner: 'The discriminant b² − 4ac decides: zero gives real equal roots, a positive perfect square rational roots, other positive values irrational roots, a negative value imaginary roots.',
    links: ['c6', 'c8'],
  },
  {
    id: 'c8',
    title: 'Sum, product and forming equations',
    oneLiner: 'The roots add up to −b/a and multiply to c/a, so a quadratic is x² − (sum)x + (product) = 0; reciprocal roots mean c = a and opposite roots mean b = 0.',
    links: ['c6', 'c7'],
  },
  {
    id: 'c9',
    title: 'Cubic equations',
    oneLiner: 'Find one root by trial, take out its factor to leave a quadratic, and solve that.',
    links: ['c6'],
  },
];

// ---------------------------------------------------------------- lesson

const SUM_OPTIONS: McqQuestion['options'] = [
  { id: 'a', text: 'x = 3, y = 4' },
  { id: 'b', text: 'x = 4, y = 3' },
  { id: 'c', text: 'x = 12, y = 11' },
  { id: 'd', text: 'x = 4, y = −3' },
];

const NATURE_OPTIONS: McqQuestion['options'] = [
  { id: 'a', text: 'Real and equal' },
  { id: 'b', text: 'Real, rational and unequal' },
  { id: 'c', text: 'Real, irrational and unequal' },
  { id: 'd', text: 'Imaginary' },
];

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q03:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Solve 2x + y = 11 and x − y = 1.' },
    conventions: [],
    hints: ['The y terms have unlike signs, so adding removes them.'],
    working: [
      { title: 'Add', text: '3x = 12, so x = 4' },
      { title: 'Substitute', text: '4 − y = 1, so y = 3' },
    ],
    explanation: 'Adding the equations removes y and gives x = 4; then y = 3. Check: 2 × 4 + 3 = 11.',
    options: SUM_OPTIONS,
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Swapped the values of x and y.', why: '2 × 3 + 4 = 10, not 11.', key: true },
      { value: 'c', mistake: 'Stopped at 3x = 12 and took 12 as x.', why: 'The 3 still has to be divided out: x = 12 ÷ 3.' },
      { value: 'd', mistake: 'Lost the sign of y when substituting back.', why: '4 − y = 1 gives y = 3, a positive value.' },
    ],
  },
  {
    id: 'lesson:Q03:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'What is the nature of the roots of x² − 6x + 9 = 0?' },
    conventions: [],
    hints: ['Work out b² − 4ac.'],
    working: [{ title: 'Discriminant', text: '(−6)² − 4 × 1 × 9 = 36 − 36 = 0' }],
    explanation: 'The discriminant is 0, so the two roots are real and equal: both are 3.',
    options: NATURE_OPTIONS,
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Treated 0 as a positive perfect square.', why: 'A discriminant of 0 gives equal roots, not unequal ones.', key: true },
      { value: 'c', mistake: 'Took the discriminant to be positive and not a perfect square.', why: 'The discriminant here is 0.' },
      { value: 'd', mistake: 'Took the discriminant to be negative.', why: 'The discriminant here is 0.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**How many glasses?**',
      `Farida runs a sugarcane juice stall at a village fair. The stall rent is ${r(600)}, each glass sells for ${r(30)}, and Farida wants ${r(1500)} left after the rent. How many glasses must be sold?`,
      '',
      'Nobody needs to guess. Give the unknown number a name, write down what the story says about it, and the arithmetic does the rest: 70 glasses.',
      '',
      'The next day Farida also sells lemon soda, so there are two unknown numbers and two facts about them. Later the plot behind the stall has a length and a width tied together by its area, and the unknown ends up multiplied by itself. This topic is about those three steps: one unknown, several unknowns, and powers of the unknown.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a term changes sign when it crosses the equals sign**',
      'An equation is a balance. Taking 5 from both sides of x + 5 = 12 keeps the balance and leaves x = 12 − 5. Nothing has “jumped across”: the same thing was done to both sides, and it only looks like a change of sign.',
      'That is also why a whole equation can be multiplied by a number: every term gets multiplied, including the plain numbers on the right.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The rules**',
      '• **Equation**: a statement of equality. A **conditional** equation holds for particular values; an **identity** holds for every value. The **degree** is the highest power after simplifying: 1 linear (or simple), 2 quadratic, 3 cubic. A value that satisfies an equation is a **root**.',
      '• **Two unknowns**: multiply so one unknown has the same size in both equations, then add (unlike signs) or subtract (like signs). Or cross-multiply: for a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0, x/(b₁c₂ − b₂c₁) = y/(c₁a₂ − c₂a₁) = 1/(a₁b₂ − a₂b₁). If x and y sit in denominators, put u = 1/x and v = 1/y.',
      '• **Three unknowns**: remove the same unknown from two pairs of equations, solve the pair left, then substitute back. Cross-multiplication also works: treat z as a known number in two of the equations, write x and y in terms of z, and put those into the third.',
      '• **Quadratic** ax² + bx + c = 0, a not zero: **pure** when b = 0, **affected** otherwise. Roots: x = (−b ± √(b² − 4ac)) ÷ 2a. Sum of the roots = −b/a; product = c/a. A quadratic has two roots, and one with given roots is x² − (sum)x + (product) = 0.',
      '• **Special roots**: irrational roots come in conjugate pairs, m + √n with m − √n. Reciprocal roots mean c = a. Roots equal in size and opposite in sign mean b = 0.',
      '• **Disguised quadratics**: put y = 2^x (2 raised to the power x), p = x + 1/x or y = √x, solve the quadratic, then go back to x.',
      '• **Cubic**: find one root by trial; (x − root) is a factor; the other factor is a quadratic.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'What the discriminant b² − 4ac says about the roots',
      head: ['b² − 4ac', 'Roots', 'Example', 'Value'],
      rows: [
        ['Zero', 'Real and equal', 'x² − 10x + 25 = 0', '0'],
        ['Positive, perfect square', 'Real, rational and unequal', 'x² − 5x + 4 = 0', '9'],
        ['Positive, not a perfect square', 'Real, irrational and unequal', 'x² − 4x + 2 = 0', '8'],
        ['Negative', 'Imaginary', 'x² + 2x + 5 = 0', '−16'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: a plot behind the stall',
    steps: [
      { title: 'The problem', md: 'A rectangular plot is 12 m longer than it is wide, and its area is 640 sq m. Find its width.' },
      { title: 'Name the unknown', md: 'Let the width be x metres, so the length is x + 12 metres.' },
      { title: 'Write the equation', md: 'x(x + 12) = 640, so x² + 12x − 640 = 0.' },
      { title: 'Factorise', md: 'Two numbers with product −640 and sum 12 are 32 and −20: (x + 32)(x − 20) = 0.' },
      { title: 'Choose the root', md: 'x = 20 or x = −32. A width cannot be negative, so the width is 20 m.' },
      { title: 'Check', md: '20 × 32 = 640. Correct.' },
    ],
  },
  {
    type: 'steps',
    title: 'Worked example: a cubic by trial',
    steps: [
      { title: 'The equation', md: 'Solve x³ − 4x² + x + 6 = 0.' },
      { title: 'Try small numbers', md: 'x = 1 gives 4, which is not 0. x = −1 gives −1 − 4 − 1 + 6 = 0, so x + 1 is a factor.' },
      { title: 'Take out the factor', md: 'x³ − 4x² + x + 6 = (x + 1)(x² − 5x + 6).' },
      { title: 'Solve the quadratic', md: 'x² − 5x + 6 = (x − 2)(x − 3).' },
      { title: 'Roots', md: 'x = −1, 2 or 3.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the roots add up to −b/a and multiply to c/a**',
      'If the roots are α and β, then ax² + bx + c = a(x − α)(x − β) = ax² − a(α + β)x + aαβ. Matching the terms gives b = −a(α + β) and c = aαβ, which rearrange to the two rules.',
      'So the coefficients already hold the sum and the product, and a question about them can be answered without finding the roots.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q03.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Conditional equation and identity', 'A conditional equation holds only for particular values of the variable; an identity holds for every value.', '2x + 1 = 7 holds only for x = 3; 2(x + 1) = 2x + 2 holds for every x.', 'Calling any equation with a bracket an identity without opening the bracket.'),
  card(2, 'c1', 'Degree of an equation', 'The degree is the highest power of the variable left after simplifying: 1 linear (simple), 2 quadratic, 3 cubic.', 'x(x + 3) − x² = 6 simplifies to 3x = 6, which is linear.', 'Judging the degree from the look of the equation before simplifying.'),
  card(3, 'c1', 'Solving a simple equation', 'Collect the x terms on one side and the numbers on the other, then divide. ax + b = 0 has exactly one root.', '5x − 4 = 2x + 11: 3x = 15, so x = 5.', 'Moving a term across without changing its sign.'),
  card(4, 'c1', 'Equations with fractions', 'Multiply every term on both sides by the LCM of the denominators, then open the brackets with care over minus signs.', 'x/2 − (x − 1)/3 = 2: 3x − 2(x − 1) = 12, so x = 10.', 'Opening −2(x − 1) as −2x − 2, or leaving the right side unmultiplied.'),
  card(5, 'c2', 'Two-digit numbers', 'With tens digit t and units digit u the number is 10t + u, and the reversed number is 10u + t. They differ by 9 times the gap between the digits.', 'Tens 7, units 2: 72 − 27 = 45 = 9 × 5.', 'Writing the number as t + u or as tu.'),
  card(6, 'c2', 'Market price', 'The market price is where demand equals supply: set the two expressions equal and solve for the price, then put it back to find the quantity.', 'd = 40(11 − p), s = 20(p − 2): 440 − 40p = 20p − 40, so p = 8 and the quantity is 120.', 'Averaging the two prices in the brackets, which ignores the multipliers.'),
  card(7, 'c3', 'Elimination', 'Multiply the equations so one unknown has the same size in both; add when the signs are unlike and subtract when they are alike.', '3x + 2y = 12 and x − y = −1: adding the first to 2 × the second gives 5x = 10, so x = 2 and y = 3.', 'Adding when the signs are alike, which doubles the term instead of removing it.'),
  card(8, 'c3', 'Cross-multiplication', 'For a₁x + b₁y + c₁ = 0 and a₂x + b₂y + c₂ = 0: x/(b₁c₂ − b₂c₁) = y/(c₁a₂ − c₂a₁) = 1/(a₁b₂ − a₂b₁).', 'x + y − 5 = 0 and x − y − 1 = 0: x/(−6) = y/(−4) = 1/(−2), so x = 3 and y = 2.', 'Forgetting to move the constant to the left first, so c has the wrong sign.'),
  card(9, 'c3', 'Unknowns in the denominator', 'Put u = 1/x and v = 1/y, solve the two linear equations, then turn the values over.', '2/x + 3/y = 13 and 1/x + 1/y = 5: u = 2 and v = 3, so x = 1/2 and y = 1/3.', 'Stopping at u and v and giving them as x and y.'),
  card(10, 'c4', 'Three unknowns', 'Use two pairs of equations to remove the same unknown, solve the two equations left, then substitute back to find the third. Or cross-multiply two of them with z treated as a known number, and put x and y in terms of z into the third.', 'x + y + z = 6, x − y = 1, y − z = 1: from the last two, x = y + 1 and z = y − 1, so 3y = 6 and the values are 3, 2, 1.', 'Removing different unknowns from the two pairs, which leaves three unknowns again.'),
  card(11, 'c5', 'Ages at two dates', 'Let the ages now be x and y. Everyone ages by the same number of years, so both ages change in each statement.', '4 years ago A was 3 times B; 4 years on A will be 2 times B: x − 3y = −8 and x − 2y = 4, so y = 12 and x = 28.', 'Adding the years to one person only.'),
  card(12, 'c6', 'Pure and affected quadratics', 'ax² + bx + c = 0 is pure when b = 0 and affected when b is not 0. A pure quadratic has roots ±√(−c/a) when −c/a is positive.', '4x² − 25 = 0 is pure: x = ±5/2. 4x² − 25x = 0 is affected, because c is the term that is zero.', 'Giving only the positive root of a pure quadratic.'),
  card(13, 'c6', 'Roots by factors or formula', 'Split the middle term using two numbers with product ac and sum b, or use x = (−b ± √(b² − 4ac)) ÷ 2a.', '2x² − 7x + 3 = 0: (2x − 1)(x − 3) = 0, so x = 1/2 or x = 3.', 'Reading the root off a bracket with the wrong sign: x + 3 = 0 gives x = −3, not 3.'),
  card(14, 'c6', 'Disguised quadratics', 'Spot the repeated block and name it: y = 2^x in 4^x − 6 × 2^x + 8 = 0, p = x + 1/x, or y = √x. Solve in the new letter, then go back to x.', '4^x − 6 × 2^x + 8 = 0: y² − 6y + 8 = 0, y = 2 or 4, so x = 1 or 2.', 'Stopping at the values of the new letter.'),
  card(15, 'c6', 'Rejecting a root', 'A word problem can produce a root the story cannot allow, such as a negative length; √x cannot be negative. Keep only the root that fits, and check it in the original.', 'x − √x = 6: y² − y − 6 = 0, so y = 3 or −2. Only √x = 3 works, so x = 9.', 'Squaring the rejected root: x = 4 gives 4 − 2 = 2, not 6.'),
  card(16, 'c7', 'Nature of the roots', 'Discriminant b² − 4ac: 0 gives real and equal roots; a positive perfect square gives real, rational, unequal roots; other positive values give real, irrational, unequal roots; a negative value gives imaginary roots.', 'x² − 3x + 5 = 0: 9 − 20 = −11, so the roots are imaginary.', 'Using b² + 4ac, or forgetting that b is squared with its sign.'),
  card(17, 'c7', 'Finding a constant from the roots', 'Equal roots mean b² − 4ac = 0. Real roots mean b² − 4ac is 0 or more, which includes the equal case.', 'x² − 6x + k = 0 has equal roots when 36 − 4k = 0, so k = 9.', 'Writing “greater than” for real roots and losing the equal case.'),
  card(18, 'c8', 'Sum and product of the roots', 'For ax² + bx + c = 0, the sum of the roots is −b/a and the product is c/a.', '3x² − 12x + 5 = 0: the sum is 4 and the product is 5/3.', 'Dropping the minus sign in the sum.'),
  card(19, 'c8', 'Forming a quadratic from its roots', 'x² − (sum of the roots)x + (product of the roots) = 0.', 'Roots 2 and −5: the sum is −3 and the product −10, so x² + 3x − 10 = 0.', 'Writing x² + (sum)x + (product) = 0.'),
  card(20, 'c8', 'Reciprocal, opposite and conjugate roots', 'One root the reciprocal of the other: c = a. Roots equal in size and opposite in sign: b = 0. An irrational root m + √n brings m − √n with it, when the coefficients are rational.', 'Root 3 + √2: the sum is 6 and the product 7, so x² − 6x + 7 = 0.', 'Setting c = 1 for reciprocal roots, when it is c/a that equals 1.'),
  card(21, 'c8', 'Values built from the roots', 'Rewrite in terms of the sum and product: α² + β² = (α + β)² − 2αβ and α³ + β³ = (α + β)³ − 3αβ(α + β). The equation with roots 1/α and 1/β has the coefficients in reverse: cx² + bx + a = 0.', 'x² − 7x + 10 = 0: α² + β² = 49 − 20 = 29, and 4 + 25 = 29.', 'Taking α² + β² as (α + β)².'),
  card(22, 'c9', 'Solving a cubic by trial', 'Try small whole numbers until the left side is 0. If x = m works then x − m is a factor; write the cubic as (x − m) times a quadratic and solve that.', 'x³ − 8x² + 17x − 10 = 0: x = 1 works, leaving x² − 7x + 10 = 0, so x = 1, 2 or 5.', 'Keeping imaginary roots of the quadratic when only real values are asked for.'),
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
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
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

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'What is a root of an equation?',
    conventions: [],
    hints: ['Think about what solving an equation finds.'],
    working: [['Meaning', 'A root is a value of the variable that makes the two sides equal']],
    explanation: 'Finding the value of the variable that satisfies an equation is solving it; that value is called a root or solution.',
    options: ['The highest power of the variable', 'The number multiplied by the variable', 'A value of the variable that satisfies the equation', 'The number with no variable'],
    answer: 'c',
    errors: {
      a: { mistake: 'Described the degree of the equation.', why: 'The highest power is the degree, not a root.', key: true },
      b: { mistake: 'Described a coefficient.', why: 'That number is a coefficient.' },
      d: { mistake: 'Described the constant term.', why: 'That number is the constant term.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Which of these is a pure quadratic equation?',
    conventions: [],
    hints: ['A pure quadratic has no x term: b = 0.'],
    working: [['Check b', 'In 3x² − 48 = 0 the coefficient of x is 0, and the highest power is 2']],
    explanation: '3x² − 48 = 0 has degree 2 and no x term, so it is pure.',
    options: ['3x² − 48x = 0', '3x² − 48 = 0', '3x − 48 = 0', '3x³ − 48 = 0'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a missing constant term as the sign of a pure quadratic.', why: 'Pure means b = 0, and here it is c that is 0; this one is affected.', key: true },
      c: { mistake: 'Picked a linear equation.', why: 'The highest power is 1, so this is not a quadratic.' },
      d: { mistake: 'Picked a cubic equation.', why: 'The highest power is 3, so this is not a quadratic.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'Solve for x: 4x² = 100.',
    conventions: [],
    hints: ['Divide by 4 first, and remember that a square has two square roots.'],
    working: [
      ['Divide', 'x² = 25'],
      ['Square roots', 'x = 5 or x = −5'],
    ],
    explanation: 'x² = 25 has two roots, since both 5 and −5 square to 25.',
    options: ['x = 5 only', 'x = 25 or x = −25', 'x = 10 or x = −10', 'x = 5 or x = −5'],
    answer: 'd',
    errors: {
      a: { mistake: 'Kept only the positive square root.', why: '(−5)² is also 25, so a quadratic has both roots.', key: true },
      b: { mistake: 'Stopped at x² = 25.', why: '25 is the value of x², so x is its square root.' },
      c: { mistake: 'Took the square root of 100 without dividing by 4.', why: '4x² = 100 gives x² = 25 first.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Solve 4x − 3y = 18 and 5x + 2y = 11.',
    conventions: [],
    hints: ['Multiply the first by 2 and the second by 3, then add.'],
    working: [
      ['Same y term', '8x − 6y = 36 and 15x + 6y = 33'],
      ['Add', '23x = 69, so x = 3'],
      ['Substitute', '12 − 3y = 18, so y = −2'],
    ],
    explanation: 'Check in the second equation: 5 × 3 + 2 × (−2) = 15 − 4 = 11.',
    options: ['x = 3, y = 2', 'x = −2, y = 3', 'x = 3, y = −2', 'x = −3, y = 2'],
    answer: 'c',
    errors: {
      a: { mistake: 'Lost the sign of y.', why: '12 − 3y = 18 gives −3y = 6, so y = −2.', key: true },
      b: { mistake: 'Swapped the values of x and y.', why: '4 × (−2) − 3 × 3 = −17, not 18.' },
      d: { mistake: 'Changed both signs.', why: '4 × (−3) − 3 × 2 = −18, not 18.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: `Anu has twice as much money as Bala, and Chitra has ${r(10)} more than Bala. Together they have ${r(126)}. How much does Bala have?`,
    conventions: [],
    hints: ['Let Bala have x, so Anu has 2x and Chitra has x + 10.'],
    working: [
      ['Equation', '2x + x + (x + 10) = 126'],
      ['Solve', '4x + 10 = 126, so x = 29'],
      ['Bala', r(29)],
    ],
    explanation: `Bala has ${r(29)}, Anu ${r(58)} and Chitra ${r(39)}, which add up to ${r(126)}.`,
    options: [r(42), r(29), r(58), r(39)],
    answer: 'b',
    errors: {
      a: { mistake: 'Shared the money equally.', why: 'The amounts differ, so 126 ÷ 3 is only the average.', key: true },
      c: { mistake: 'Gave Anu’s amount.', why: 'Anu has 2x; Bala has x.' },
      d: { mistake: 'Gave Chitra’s amount.', why: 'Chitra has x + 10; Bala has x.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'For which values of k are the roots of x² − 4x + k = 0 real?',
    conventions: [],
    hints: ['Real roots need b² − 4ac to be 0 or more.'],
    working: [
      ['Discriminant', '16 − 4k'],
      ['Condition', '16 − 4k ≥ 0, so k ≤ 4'],
    ],
    explanation: 'At k = 4 the roots are real and equal, so 4 itself is included.',
    options: ['k < 4', 'k ≥ 4', 'k ≤ 2', 'k ≤ 4'],
    answer: 'd',
    errors: {
      a: { mistake: 'Left out the equal roots.', why: 'At k = 4 the discriminant is 0 and the equal roots are real.', key: true },
      b: { mistake: 'Turned the inequality the wrong way.', why: '16 − 4k ≥ 0 gives 4k ≤ 16.' },
      c: { mistake: 'Divided 4 by 2 instead of 16 by 4.', why: 'The condition is 16 − 4k ≥ 0, so k ≤ 16 ÷ 4.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'For which values of p does x² − 2(p + 1)x + (4p + 1) = 0 have equal roots?',
    conventions: [],
    hints: ['Set b² − 4ac = 0 and expand.', 'Do not divide by p: that loses a root.'],
    working: [
      ['Discriminant', '4(p + 1)² − 4(4p + 1) = 4p² − 8p'],
      ['Factors', '4p(p − 2) = 0, so p = 0 or p = 2'],
    ],
    explanation: 'p = 0 gives x² − 2x + 1 = 0, and p = 2 gives x² − 6x + 9 = 0; both have equal roots.',
    options: ['p = 0 or p = 2', 'p = 2 only', 'p = 0 or p = −2', 'p = 0 or p = 4'],
    answer: 'a',
    errors: {
      b: { mistake: 'Divided 4p² − 8p = 0 by p.', why: 'Dividing by p throws away p = 0, which is a solution.', key: true },
      c: { mistake: 'Read the root from (p − 2) with the wrong sign.', why: 'p − 2 = 0 gives p = 2.' },
      d: { mistake: 'Squared p + 1 as p² + 1.', why: '(p + 1)² = p² + 2p + 1, so the discriminant is 4p² − 8p, not 4p² − 16p.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'One root of x² − 9x + m = 0 is twice the other. What is m?',
    conventions: [],
    hints: ['Call the roots α and 2α, and use the sum first.'],
    working: [
      ['Sum', 'α + 2α = 9, so α = 3 and the roots are 3 and 6'],
      ['Product', 'm = 3 × 6 = 18'],
    ],
    explanation: 'The roots are 3 and 6, so m is their product, 18.',
    options: ['6', '18', '81/4', '9'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the product as 2α instead of 2α².', why: 'α × 2α = 2α² = 18.', key: true },
      c: { mistake: 'Took the roots as equal.', why: 'Equal roots would need 81 − 4m = 0, but here one root is twice the other.' },
      d: { mistake: 'Used the sum of the roots as m.', why: 'm is the product of the roots; 9 is their sum.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'Find all the real values of x that satisfy x³ − x² − x − 2 = 0.',
    conventions: ['x stands for a real number.'],
    hints: ['Try x = 2.', 'Then look at the discriminant of the quadratic factor.'],
    working: [
      ['Trial', 'x = 2 gives 8 − 4 − 2 − 2 = 0, so x − 2 is a factor'],
      ['Factors', '(x − 2)(x² + x + 1) = 0'],
      ['Quadratic', 'The discriminant is 1 − 4 = −3, so its roots are imaginary'],
    ],
    explanation: 'The quadratic factor has imaginary roots, so x = 2 is the only real value.',
    options: ['x = −2 only', 'x = 2 only', 'x = −1 or x = 2', 'x = 1 or x = 2'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read the root from (x − 2) with the wrong sign.', why: 'x = −2 gives −8 − 4 + 2 − 2 = −12, not 0.', key: true },
      c: { mistake: 'Kept a guessed root x = −1 without trying it.', why: 'x = −1 gives −1 − 1 + 1 − 2 = −3, not 0.' },
      d: { mistake: 'Kept a guessed root x = 1 without trying it.', why: 'x = 1 gives 1 − 1 − 1 − 2 = −3, not 0.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c5',
    difficulty: 'complex',
    text: `A school buys 4 chairs and 3 tables for ${r(21000)}, and later 3 chairs and 5 tables at the same prices for ${r(29500)}. What is the price of one table?`,
    conventions: [],
    hints: ['Let a chair cost x and a table y.', 'Multiply the first equation by 3 and the second by 4 to remove x.'],
    working: [
      ['Equations', '4x + 3y = 21,000 and 3x + 5y = 29,500'],
      ['Remove x', '12x + 9y = 63,000 and 12x + 20y = 1,18,000, so 11y = 55,000'],
      ['Table', `y = ${r(5000)}`],
    ],
    explanation: `A table costs ${r(5000)} and a chair ${r(1500)}: 4 × 1,500 + 3 × 5,000 = 21,000.`,
    options: [r(5000), r(1500), r(6500), r(3500)],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the price of a chair.', why: 'x is the chair; the question asks for y, the table.', key: true },
      c: { mistake: 'Added the two prices.', why: `${r(6500)} is one chair and one table together.` },
      d: { mistake: 'Subtracted the two prices.', why: `${r(3500)} is how much more a table costs than a chair.` },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: naming the unknown'),
  cardsLevel(T, 2, 'Cards: equations and their roots'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q03.identity-or-conditional', 'Q03.degree-after-simplifying', 'Q03.sum-product-of-roots', 'Q03.form-from-roots', 'Q03.root-by-trial'],
    handwrittenIds: hwIds(1, 2),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(3) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Linear equations at work', 10, 0.7, {
    templateIds: [
      'Q03.fractions-in-equation',
      'Q03.two-digit-number',
      'Q03.market-price',
      'Q03.plot-from-area-and-fence',
      'Q03.elimination-pair',
      'Q03.cross-multiplication',
      'Q03.reciprocal-pair',
      'Q03.three-unknowns',
      'Q03.fraction-two-conditions',
      'Q03.digits-reversed',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'Roots of quadratics and cubics', 10, 0.7, {
    templateIds: [
      'Q03.nature-of-roots',
      'Q03.equal-roots-constant',
      'Q03.reciprocal-or-opposite-roots',
      'Q03.sum-of-squares-of-roots',
      'Q03.conjugate-root',
      'Q03.cubic-all-roots',
    ],
    handwrittenIds: hwIds(6),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(7, 8, 9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(4, 8) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Equation', definition: 'A mathematical statement that two expressions are equal.' },
  { term: 'Conditional equation', definition: 'An equation true only for particular values of the variable.' },
  { term: 'Identity', definition: 'An equality true for every value of the variable.' },
  { term: 'Root', definition: 'A value of the variable that satisfies an equation; also called a solution.' },
  { term: 'Degree', definition: 'The highest power of the variable in an equation after simplifying.' },
  { term: 'Simple equation', definition: 'A linear equation in one unknown, ax + b = 0 with a not zero.' },
  { term: 'Simultaneous equations', definition: 'Two or more equations in two or more unknowns that must hold together.' },
  { term: 'Elimination', definition: 'Removing one unknown from a pair of equations by adding or subtracting them.' },
  { term: 'Cross-multiplication', definition: 'A set pattern of products that gives x and y directly from the coefficients of two linear equations.' },
  { term: 'Pure quadratic', definition: 'A quadratic equation with no x term, so b = 0.' },
  { term: 'Affected quadratic', definition: 'A quadratic equation with an x term, so b is not 0.' },
  { term: 'Discriminant', definition: 'The value b² − 4ac, which decides the nature of the roots of ax² + bx + c = 0.' },
  { term: 'Imaginary roots', definition: 'Roots that are not real numbers; they arise when the discriminant is negative.' },
  { term: 'Conjugate roots', definition: 'A pair such as m + √n and m − √n; irrational roots of a quadratic with rational coefficients come this way.' },
  { term: 'Cubic equation', definition: 'An equation of degree 3.' },
  { term: 'Market price', definition: 'The price at which the quantity demanded equals the quantity supplied.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U2',
    unitTitle: 'Equations',
    title: 'Equations',
    summary:
      'Solving for the unknown: simple equations and word problems, simultaneous equations in two and three unknowns, quadratics with their roots, discriminant, sum and product, forming equations, and cubics solved by trial.',
    order: 3,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
