/**
 * Q12 Limits and continuity: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Notation: a limit is printed 'lim x→3 f(x)', one-sided limits as x→3⁻ and x→3⁺,
 * powers of e as e^x, and the natural logarithm as log_e. A limit counts as existing only when it
 * is one finite number, so a value that runs away has no limit.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, Difficulty, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q12';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Meaning of a limit',
    oneLiner: 'The limit is the number f(x) closes in on as x nears a; it exists when the left-hand and right-hand limits are equal, whatever f(a) is.',
    links: ['c2', 'c8'],
  },
  {
    id: 'c2',
    title: 'Rules and direct substitution',
    oneLiner: 'Limits pass through sums, differences, products, multiples and quotients, so where nothing breaks, the limit is found by putting x = a.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'The form 0/0: cancelling a factor',
    oneLiner: '0/0 at x = a says x − a is a factor of both top and bottom; cancel it, then substitute.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'The form 0/0: rationalising',
    oneLiner: 'When a root causes 0/0, multiply top and bottom by the conjugate, cancel, then substitute.',
    links: ['c3'],
  },
  {
    id: 'c5',
    title: 'Standard limits',
    oneLiner: 'Five results to know: (xⁿ − aⁿ)/(x − a) gives na^(n − 1); (e^x − 1)/x gives 1; (a^x − 1)/x gives log_e a; [log_e (1 + x)]/x gives 1; [(1 + x)ⁿ − 1]/x gives n.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c6',
    title: 'The number e as a limit',
    oneLiner: '(1 + 1/x)^x as x→∞ and (1 + x)^(1/x) as x→0 both give e, about 2.7183, and (1 + k/x)^x gives e^k.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Infinity and limits that fail',
    oneLiner: 'As x→∞ divide by the highest power: only the leading terms decide. k/(x − a) has no limit at x = a, as its values run away.',
    links: ['c2'],
  },
  {
    id: 'c8',
    title: 'Continuity at a point',
    oneLiner: 'f is continuous at x = a when f(a) is defined, the two one-sided limits agree, and their common value equals f(a).',
    links: ['c1', 'c9'],
  },
  {
    id: 'c9',
    title: 'Making a function continuous',
    oneLiner: 'To fill a gap or join two formulas, set the value or the constants so that the limit equals the value at the point.',
    links: ['c8', 'c3'],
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
    'Find lim x→7 (x² − 49)/(x − 7).',
    ['While x→a, x is not equal to a, so a common factor x − a can be cancelled.'],
    'Putting x = 7 gives 0/0, so factor the top first.',
    [
      ['Factor', '(x − 7)(x + 7)/(x − 7) = x + 7'],
      ['Substitute', '7 + 7 = 14'],
    ],
    'x never equals 7 on the way there, so the factor may be cancelled, and x + 7 comes to 14.',
    ['0', '14', '7', '1'],
    'b',
    [
      { value: 'a', mistake: 'Took 0/0 as 0.', why: '0/0 has no value; it means the expression must be simplified first.', key: true },
      { value: 'c', mistake: 'Took the ratio of the constant terms.', why: 'That is the value at x = 0, not near the point.' },
      { value: 'd', mistake: 'Took 0/0 as 1.', why: '0/0 has no value; it means the expression must be simplified first.' },
    ],
  ),
  check(
    2,
    'c8',
    'For a function f, the left-hand limit at x = 2 is 6, the right-hand limit is 6 and f(2) = 9. Which statement is true at x = 2?',
    ['f is continuous at x = a when f(a) is defined, the two one-sided limits are equal, and that limit equals f(a).'],
    'Test the three conditions in order.',
    [
      ['Limit', 'Both sides give 6, so the limit is 6'],
      ['Value', 'f(2) = 9, which is not 6'],
    ],
    'The limit exists, because the sides agree, but the third condition fails, because the value is not the limit.',
    ['The limit is 6 and f is continuous', 'The limit is 6 and f is discontinuous', 'The limit is 9 and f is continuous', 'The limit does not exist'],
    'b',
    [
      { value: 'a', mistake: 'Stopped once the two sides agreed.', why: 'The limit must also equal the value of f.', key: true },
      { value: 'c', mistake: 'Took the value at the point as the limit.', why: 'A limit is about values near the point, not at it.' },
      { value: 'd', mistake: 'Took the odd value to mean no limit.', why: 'A limit needs only the two sides to agree.' },
    ],
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The parcel counter**',
      'Farida runs a courier counter in Kochi. A parcel of up to 5 kg costs ₹ 40 a kilogram; a heavier one costs ₹ 40 a kilogram plus a flat ₹ 30 for handling. On the wall chart, the charge climbs smoothly towards ₹ 200 as the weight creeps up to 5 kg, and then it leaps: a parcel a shade over 5 kg already costs about ₹ 230.',
      '',
      'A customer asks the sensible question: what happens right near 5 kg? From below, the charge closes in on ₹ 200. From above, it closes in on ₹ 230. Those two numbers are the left-hand limit and the right-hand limit, and because they differ, there is no single limit at 5 kg and the chart has a break there. A limit asks where a function is heading near a point. Continuity asks whether it arrives there without a break.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**What a limit is**',
      '• **Limit**: lim x→a f(x) = L says f(x) can be brought as close to L as we like by taking x close enough to a, with x not equal to a. Trying x = 2.9, 2.99, 2.999 and then 3.1, 3.01, 3.001 shows the idea in a table.',
      '• **One-sided limits**: x→a⁻ means x comes up from below a, and gives the left-hand limit; x→a⁺ means x comes down from above a, and gives the right-hand limit. In the form with h > 0, these are the limits of f(a − h) and f(a + h) as h→0.',
      '• **When it exists**: the limit exists exactly when both one-sided limits exist and are equal. The value f(a) has no say; it may differ, or be missing altogether.',
      '• **Rules**: with lim f(x) = l and lim g(x) = m, both finite, the limit of f + g is l + m, of f − g is l − m, of fg is lm, of cf is cl, and of f/g is l/m when m is not 0. The limit of a constant is that constant. For a function F that is continuous at l, the limit of F(f(x)) is F(l).',
      '• **Substitution**: so polynomials, and quotients with a non-zero limit below, take their limit by putting x = a.',
      '• **Modulus**: |x − a| is x − a above a and −(x − a) below it, so open it separately on each side.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why 0/0 is a signal, not an answer**',
      'Putting x = 5 into (x² − 25)/(x − 5) gives 0/0. That is no number, because any number times 0 is 0. But a limit never lets x reach 5, so x − 5 is a small non-zero number, and dividing by it is allowed. The fraction is simply x + 5 at every x near 5, and x + 5 is heading to 10.',
      'When top and bottom both vanish at x = a, each contains the factor x − a. The job is to bring that factor into view, by factoring or by a conjugate, and cancel it.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Harder forms**',
      '• **0/0 with a root**: multiply top and bottom by the conjugate. √(x + 5) − 3 goes with √(x + 5) + 3, and their product is x − 4.',
      '• **Standard limits**: (xⁿ − aⁿ)/(x − a) → na^(n − 1) as x→a. As x→0: (e^x − 1)/x → 1; (a^x − 1)/x → log_e a, for a > 0; [log_e (1 + x)]/x → 1; [(1 + x)ⁿ − 1]/x → n.',
      '• **Matching**: a form works only when the bottom matches the inside. For (e^(3x) − 1)/(2x), write 3/2 × (e^(3x) − 1)/(3x), which gives 3/2.',
      '• **The number e**: (1 + 1/x)^x as x→∞, and (1 + x)^(1/x) as x→0, both give e = 2.7183 to four places. It follows that (1 + k/x)^x gives e^k. In calculus, log means the natural logarithm, to the base e, so log x means log_e x. The questions here always print the base.',
      '• **At infinity**: divide top and bottom by the highest power of x, and use 1/x → 0. Same highest power: the ratio of the leading coefficients. Higher below: 0. Higher above: no finite limit.',
      '• **Where values run away**: k/(x − a) has no limit at x = a. Above a it grows without end, and below a it falls without end. The symbol ∞ names that behaviour and is not a number.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Continuity at a point**',
      'f is continuous at x = a when all three hold: (i) f(a) is defined; (ii) the left-hand and right-hand limits are equal; (iii) that limit equals f(a). Fail any one and f is discontinuous at x = a.',
      '',
      '• **Combinations**: sums, differences and products of continuous functions are continuous, for any finite number of functions. A quotient of continuous functions is continuous wherever the denominator is not 0.',
      '• **Quotients of polynomials**: discontinuous exactly where the denominator is 0, as the function has no value there.',
      '• **Filling a gap**: (x² − 25)/(x − 5) has no value at x = 5, but its limit is 10. Define f(5) = 10 and the gap closes.',
      '• **Joining parts**: put the join into the formula on each side and require the same value. Each join gives one equation for an unknown constant.',
      '• **|x|**: continuous at 0, as both sides and the value are 0, even though the graph has a corner there.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'table',
    table: {
      caption: 'Which test to use for a limit at x = a',
      head: ['What you see', 'What it means', 'What to do'],
      rows: [
        ['A number, with a non-zero denominator', 'Nothing is wrong', 'That number is the limit'],
        ['0/0 with polynomials', 'x − a is a common factor', 'Factor, cancel, substitute'],
        ['0/0 with a root', 'The factor is hidden by the root', 'Multiply by the conjugate'],
        ['0/0 with e^x, a^x or log_e', 'A standard form', 'Match the bottom, use the form'],
        ['A number over 0', 'Values run away', 'No limit; check the two sides'],
        ['x→∞ with polynomials', 'Leading terms decide', 'Divide by the highest power'],
        ['(1 + small)^large', 'A form for e', 'Match it, and carry the power'],
        ['Modulus, or formulas in parts', 'The sides may differ', 'Find each one-sided limit'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: joining two parts',
    steps: [
      { title: 'The function', md: 'f(x) = kx + 2 for x ≤ 3, and f(x) = x² − 1 for x > 3. f is continuous at x = 3. Find k.' },
      { title: 'From the left', md: 'The left-hand limit, and also f(3), is 3k + 2.' },
      { title: 'From the right', md: 'The right-hand limit is 3² − 1 = 8.' },
      { title: 'Equate', md: '3k + 2 = 8, so 3k = 6.' },
      { title: 'Solve', md: 'k = 2.' },
      { title: 'Check', md: 'At x = 3 the first formula gives 2 × 3 + 2 = 8, and the second also gives 8. The parts meet.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why (1 + 1/x)^x settles at e**',
      'Suppose ₹ 1 earns 100% a year. Paid once, it grows to ₹ 2. Paid twice a year at 50% each time, it grows to 1.5² = ₹ 2.25. Paid monthly, (1 + 1/12)¹² is about ₹ 2.61. Paid 1,000 times, it is about ₹ 2.717.',
      'The bracket shrinks towards 1 while the index grows, and the two pull against each other. They settle at e, about 2.7183, which is why “1 to any power is 1” fails here: the bracket never quite reaches 1 while the index is growing. At a rate k, (1 + k/x)^x settles at e^k.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q12.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Limit of a function at a point', 'lim x→a f(x) = L means f(x) closes in on L as x nears a, with x not equal to a. The value at a itself plays no part.', 'f(x) = 4x near x = 2 closes in on 8.', 'Thinking a limit needs a value at the point.'),
  card(2, 'c1', 'Left-hand and right-hand limits', 'x→a⁻ comes from below a and x→a⁺ comes from above a. The limit exists exactly when both exist and are equal.', 'Left 5 and right 5 give the limit 5. Left 5 and right 7 give no limit.', 'Averaging unequal one-sided limits: 5 and 7 do not give 6.'),
  card(3, 'c1', 'Modulus in a limit', 'Open |x − a| as x − a above a and as −(x − a) below a, then treat each side alone.', '3|x − 2|/(x − 2) is 3 above 2 and −3 below 2, so the limit at 2 does not exist.', 'Opening the modulus with a plus sign on both sides.'),
  card(4, 'c2', 'Rules of limits', 'With lim f = l and lim g = m, both finite: f ± g → l ± m, fg → lm, cf → cl, and f/g → l/m when m is not 0.', 'With l = 3 and m = 2: (f + 2g)/g → 7/2.', 'Using the quotient rule when the limit below is 0.'),
  card(5, 'c2', 'Limit by substitution', 'A polynomial, or a quotient whose denominator is not 0 at the point, has its value there as its limit. The limit of a constant is the constant.', 'lim x→2 (x² + 3x) = 10.', 'Hunting for a factor when nothing has gone wrong.'),
  card(6, 'c3', 'The form 0/0 with polynomials', '0/0 at x = a means x − a is a factor of top and bottom. Cancel it, which is allowed because x is not equal to a, then substitute.', '(x² − 3x − 10)/(x − 5) = x + 2 near 5, so the limit is 7.', 'Writing 0/0 = 0 or 0/0 = 1.'),
  card(7, 'c4', 'The form 0/0 with a root', 'Multiply top and bottom by the conjugate, so the root clears and the factor x − a appears.', '(√(x + 1) − 2)/(x − 3) = 1/(√(x + 1) + 2), which gives 1/4.', 'Counting the conjugate as one root: it comes to 2 + 2, not 2.'),
  card(8, 'c5', 'Standard limit: power difference', 'lim x→a (xⁿ − aⁿ)/(x − a) = na^(n − 1).', 'lim x→2 (x⁵ − 32)/(x − 2) = 5 × 2⁴ = 80.', 'Writing aⁿ for a^(n − 1), or leaving out the n.'),
  card(9, 'c5', 'Standard limits with e and a', 'As x→0: (e^x − 1)/x → 1, and (a^x − 1)/x → log_e a for a > 0.', '(3^x − 1)/x → log_e 3.', 'Using 1 for base a: only base e gives 1.'),
  card(10, 'c5', 'Standard limits with log and a power', 'As x→0: [log_e (1 + x)]/x → 1, and [(1 + x)ⁿ − 1]/x → n.', '[(1 + x)⁶ − 1]/x → 6.', 'Taking the logarithm to base 10; in calculus work it is base e.'),
  card(11, 'c5', 'Matching a standard form', 'What is inside the form must also be on the bottom. Adjust with a multiplier.', '(e^(5x) − 1)/(2x) = 5/2 × (e^(5x) − 1)/(5x), which gives 5/2.', 'Writing 1 at once, with the inside and the bottom unmatched.'),
  card(12, 'c6', 'The number e', 'e is the limit of (1 + 1/x)^x as x→∞ and of (1 + x)^(1/x) as x→0. To four places e = 2.7183.', 'At x = 1,000 the first form is about 2.717.', 'Saying 1 to any power is 1: the bracket only nears 1 while the index grows.'),
  card(13, 'c6', 'Limits that give a power of e', '(1 + k/x)^x as x→∞ and (1 + kx)^(1/x) as x→0 both give e^k. An extra multiplier in the index multiplies k.', '(1 + 2/x)^(3x) gives e^6.', 'Multiplying by k instead: the limit is e^k, not ke.'),
  card(14, 'c7', 'Limits as x→∞', 'Divide top and bottom by the highest power of x. Same power: ratio of leading coefficients. Higher below: 0. Higher above: no finite limit.', '(4x² + 1)/(2x² − 3) gives 2.', 'Stopping at ∞/∞, which has no value of its own.'),
  card(15, 'c7', 'A number over zero', 'k/(x − a) at x = a has no limit, as the values grow without end on one side and fall without end on the other. ∞ is not a number.', '1/x has no limit at x = 0.', 'Writing k/0 = 0.'),
  card(16, 'c7', 'Limit of a growing sum', 'Replace the sum by its formula, then compare highest powers. 1 + 2 + … + n behaves like n²/2, and 1² + 2² + … + n² behaves like n³/3.', '(1 + 2 + … + n)/(5n²) gives 1/10.', 'Saying each term is small, so the sum vanishes: the number of terms grows too.'),
  card(17, 'c8', 'Three conditions for continuity', 'f is continuous at x = a when f(a) is defined, the left-hand and right-hand limits are equal, and that limit equals f(a).', 'Left 4, right 4, f(a) = 5: the limit is 4, but f is discontinuous.', 'Stopping at the second condition.'),
  card(18, 'c8', 'Combining continuous functions', 'Sums, differences and products of continuous functions are continuous. A quotient is continuous except where the denominator is 0.', '(x + 1)/(x − 4) is discontinuous at x = 4 only.', 'Treating every quotient of polynomials as continuous everywhere.'),
  card(19, 'c8', 'Continuity of the modulus', '|x − a| is continuous at x = a: both sides and the value are 0. A corner in the graph is not a break.', '|x| is continuous at 0.', 'Confusing |x − a| with |x − a|/(x − a), which has no limit at a.'),
  card(20, 'c9', 'Filling a gap', 'If the limit exists at a point where f has no value, define f there to equal the limit.', '(x² − 16)/(x − 4) needs f(4) = 8.', 'Giving f the value 0 because of the 0/0.'),
  card(21, 'c9', 'Joining two formulas', 'At a join, the two formulas must give the same value. Each join gives one equation for an unknown constant.', 'kx for x ≤ 2 and x + 4 for x > 2: 2k = 6, so k = 3.', 'Substituting the join into only one of the formulas.'),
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

const NO_LIMIT = 'The limit does not exist';
const FINITE = 'A limit exists only when it is one finite number, the same from both sides.';
const STANDARD = 'Standard limits may be used.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'As x→4 from below, f(x) closes in on 7. As x→4 from above, f(x) also closes in on 7. Also f(4) = 2. Find lim x→4 f(x).',
    conventions: [FINITE],
    hints: ['A limit depends on the values near the point, not at it.'],
    working: [['Compare the sides', 'Both give 7, so the limit is 7']],
    explanation: 'The two sides agree at 7. The value f(4) = 2 stops f being continuous, but it does not change the limit.',
    options: ['2', '7', '9/2', NO_LIMIT],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the value at the point.', why: 'A limit is about values near the point, not at it.', key: true },
      c: { mistake: 'Averaged the limit with the value at the point.', why: 'The value at the point is left out altogether.' },
      d: { mistake: 'Took a different value at the point to mean no limit.', why: 'The limit needs only the two sides to agree.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find lim x→5 (x² + 2x − 3)/√(x² − 9).',
    conventions: ['√ means the positive square root.'],
    hints: ['Check the denominator at x = 5. It is not 0, so substitute.'],
    working: [
      ['Top', '25 + 10 − 3 = 32'],
      ['Bottom', '√(25 − 9) = √16 = 4'],
      ['Quotient', '32/4 = 8'],
    ],
    explanation: 'The limit below is 4, not 0, so the quotient rule applies, and the root takes the limit of what is inside it.',
    options: ['2', '32', '8', '4'],
    answer: 'c',
    errors: {
      a: { mistake: 'Forgot the root below the line.', why: 'The bottom is √16, not 16.', key: true },
      b: { mistake: 'Stopped at the limit of the top.', why: 'The limit below still has to divide it.' },
      d: { mistake: 'Gave the limit of the bottom.', why: 'That is only the denominator.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find lim x→4 9.',
    conventions: ['The expression after the limit is the constant 9.'],
    hints: ['Does the value 9 depend on x?'],
    working: [['Constant', 'The value is 9 for every x, so the limit is 9']],
    explanation: 'The limit of a constant is that constant, wherever x goes.',
    options: ['4', '36', '0', '9'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave the number x approaches.', why: 'The limit is what the function approaches.', key: true },
      b: { mistake: 'Multiplied the constant by the point.', why: 'There is no x in the expression to multiply.' },
      c: { mistake: 'Took a constant as having limit 0.', why: 'A constant stays at its own value.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Find lim x→4 (x² − 8x + 16)/(x − 4).',
    conventions: [FINITE],
    hints: ['Putting x = 4 gives 0/0. The top is a perfect square.'],
    working: [
      ['Factor', '(x − 4)²/(x − 4) = x − 4'],
      ['Substitute', '4 − 4 = 0'],
    ],
    explanation: 'One factor cancels and one stays, so a true 0 comes out. That is different from writing 0/0 = 0: the 0 here is the value of x − 4 at x = 4.',
    options: ['0', '8', NO_LIMIT, '1'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took the factor left as x + 4.', why: 'The square is (x − 4)², so the factor left is x − 4.' },
      c: { mistake: 'Took 0/0 to mean no limit.', why: '0/0 only asks for more work; here a factor cancels.', key: true },
      d: { mistake: 'Took 0/0 as 1.', why: '0/0 has no value; it means the expression must be simplified first.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Find lim h→0 (√(25 + 2h) − 5)/h.',
    conventions: ['√ means the positive square root.'],
    hints: ['Multiply top and bottom by √(25 + 2h) + 5.'],
    working: [
      ['Conjugate', 'Top becomes (25 + 2h) − 25 = 2h'],
      ['Cancel', '2/(√(25 + 2h) + 5)'],
      ['Substitute', '2/(5 + 5) = 1/5'],
    ],
    explanation: 'The conjugate turns the top into 2h, and the h cancels. The conjugate then comes to 5 + 5 = 10, so 2/10 = 1/5.',
    options: ['2/5', '1/5', '5', '0'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the conjugate as one root only.', why: 'The conjugate comes to 5 + 5, not 5.', key: true },
      c: { mistake: 'Left the conjugate on top.', why: 'It ends up below the line.' },
      d: { mistake: 'Took 0/0 as 0.', why: '0/0 has no value; it means the expression must be simplified first.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Find lim x→0 [(1 + x)⁷ − 1]/x.',
    conventions: [STANDARD],
    hints: ['Use the limit of [(1 + x)ⁿ − 1]/x as x→0, which is n.'],
    working: [['Use the form', 'n = 7, so the limit is 7']],
    explanation: 'The form gives the index itself, here 7.',
    options: ['1', '6', '7', '0'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used the limit for e.', why: 'That form gives the index n, not 1.', key: true },
      b: { mistake: 'Took the index down by 1.', why: 'The form gives n, not n − 1.' },
      d: { mistake: 'Took 0/0 as 0.', why: '0/0 has no value; the standard form gives the limit.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Find lim x→0 [(1 + 3x)⁴ − 1]/x.',
    conventions: [STANDARD],
    hints: ['Write 3x below to match the inside of the bracket.'],
    working: [
      ['Match', '3 × [(1 + 3x)⁴ − 1]/(3x)'],
      ['Use the form', '3 × 4 = 12'],
    ],
    explanation: 'With y = 3x the form gives 4, and the multiplier 3 stays outside.',
    options: ['4', '3', '7', '12'],
    answer: 'd',
    errors: {
      a: { mistake: 'Used the form with the inside unmatched.', why: 'The bottom must carry 3x before the form gives 4.', key: true },
      b: { mistake: 'Kept the 3 and lost the index.', why: 'The form gives the index, 4, which multiplies the 3.' },
      c: { mistake: 'Added the 3 and the index.', why: 'They multiply.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'To four decimal places, what is the value of the limit of (1 + 1/x)^x as x→∞?',
    conventions: ['Give the known value of the limit.'],
    hints: ['This limit defines the number e.'],
    working: [['Name it', 'The limit is e = 2.7183']],
    explanation: 'The bracket nears 1 while the index grows, and the two settle at e.',
    options: ['1.0000', '2.7183', '3.1416', '2.0000'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the bracket as 1, so 1 to any power as 1.', why: 'The index grows as the bracket closes in on 1, so the limit is not 1.', key: true },
      c: { mistake: 'Gave the value of π.', why: 'The limit is e, a different constant.' },
      d: { mistake: 'Put x = 1.', why: 'x grows without end here; x = 1 gives only the first value of the sequence.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'Find lim x→0 1/x.',
    conventions: [FINITE],
    hints: ['Try small positive values of x, then small negative ones.'],
    working: [
      ['Above 0', '1/x grows without end'],
      ['Below 0', '1/x falls without end'],
    ],
    explanation: 'The values run away in opposite directions, so there is no finite number they close in on.',
    options: ['0', '1', NO_LIMIT, '−1'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took 1/0 as 0.', why: 'Dividing by a number close to 0 gives a very large value, not 0.', key: true },
      b: { mistake: 'Took 1/0 as 1.', why: 'Dividing by a number close to 0 gives a very large value.' },
      d: { mistake: 'Took a value of 1/x at x = −1.', why: 'x comes close to 0, not to −1.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'easy',
    text: 'f(x) = x² + 1 and g(x) = x − 6 are continuous at every x. Which combination is discontinuous at x = 6?',
    conventions: ['A function has no value where its formula cannot be worked out.'],
    hints: ['A quotient is continuous except where its denominator is 0.'],
    working: [
      ['Denominator', 'g(6) = 0, so f/g has no value at x = 6'],
      ['The others', 'f + g, f × g and g/f all have values there, as f is never 0'],
    ],
    explanation: 'Sums and products of continuous functions stay continuous, and so does a quotient unless its denominator is 0.',
    options: ['f + g', 'f × g', 'g/f', 'f/g'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the 0 in g as breaking the sum.', why: 'A sum of continuous functions is continuous.' },
      b: { mistake: 'Took the 0 in g as breaking the product.', why: 'A product of continuous functions is continuous.' },
      c: { mistake: 'Looked at the top of the fraction for the 0.', why: 'Only a 0 below the line does harm, and f is never 0.', key: true },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'For f(x) = |x − 2|, give the left-hand limit at x = 2, the right-hand limit at x = 2 and f(2), in that order.',
    conventions: ['Each option gives all three figures, and all three must be right.'],
    hints: ['Below 2, |x − 2| = 2 − x. Above 2, |x − 2| = x − 2.'],
    working: [
      ['Left', '2 − x comes to 0'],
      ['Right', 'x − 2 comes to 0'],
      ['Value', '|0| = 0'],
    ],
    explanation: 'All three figures are 0, so |x − 2| is continuous at x = 2, even though its graph has a corner there.',
    options: ['−1, 1 and 0', '0, 0 and 0', '0, 0 and 2', '2, 2 and 0'],
    answer: 'b',
    errors: {
      a: { mistake: 'Worked out the limits of |x − 2|/(x − 2).', why: 'That is a different function; here nothing divides the modulus.', key: true },
      c: { mistake: 'Gave the point as the value of f.', why: 'f(2) = |2 − 2| = 0.' },
      d: { mistake: 'Put x = 0 into the modulus for the two limits.', why: 'x comes close to 2, not to 0.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c9',
    difficulty: 'complex',
    text: 'f(x) = (√(x + 20) − 5)/(x − 5) when x is not 5, and f(5) = k. f is continuous at x = 5. Find k.',
    conventions: ['√ means the positive square root.'],
    hints: ['k must equal the limit at x = 5. Multiply by the conjugate to find it.'],
    working: [
      ['Conjugate', 'Top becomes (x + 20) − 25 = x − 5'],
      ['Cancel', '1/(√(x + 20) + 5)'],
      ['Substitute', '1/(5 + 5) = 1/10, so k = 1/10'],
    ],
    explanation: 'Continuity makes the value equal the limit, and the conjugate gives the limit 1/10.',
    options: ['1/5', '10', '0', '1/10'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the conjugate as one root only.', why: 'The conjugate comes to 5 + 5, not 5.', key: true },
      b: { mistake: 'Left the conjugate on top.', why: 'It ends up below the line.' },
      c: { mistake: 'Took 0/0 as 0.', why: '0/0 has no value; the limit gives the value needed.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the parcel counter'),
  cardsLevel(T, 2, 'Cards: limits and continuity'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'Q12.left-or-right-limit',
      'Q12.limit-from-a-table',
      'Q12.the-three-conditions',
      'Q12.substitute-in-a-polynomial',
    ],
    handwrittenIds: hwIds(1, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 6, 9),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Limits at work', 10, 0.7, {
    templateIds: [
      'Q12.limit-of-a-function-in-parts',
      'Q12.rules-on-given-limits',
      'Q12.cancel-a-common-factor',
      'Q12.rationalise-the-top',
      'Q12.rationalise-the-bottom',
      'Q12.power-of-a-number-form',
      'Q12.logarithm-form',
      'Q12.limit-giving-a-power-of-e',
      'Q12.compare-the-highest-powers',
      'Q12.zero-below-or-not',
    ],
    handwrittenIds: hwIds(4, 5, 7),
  }),
  questionLevel(T, 7, 'medium', 'Continuity at work', 10, 0.7, {
    templateIds: [
      'Q12.points-of-discontinuity',
      'Q12.pick-the-continuous-function',
      'Q12.value-that-fills-the-gap',
      'Q12.constant-that-joins-two-parts',
    ],
    handwrittenIds: hwIds(10, 11),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(12),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(
    T,
    10,
    'challenge',
    'Challenge: exam pace',
    20,
    0.6,
    { kinds: ['mcq'], difficulty: ['medium', 'complex'] },
    { timerSeconds: 45 },
  ),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Limit', definition: 'The number f(x) closes in on as x nears a, with x not equal to a.' },
  { term: 'Left-hand limit', definition: 'The limit as x comes to a from values below a, written x→a⁻.' },
  { term: 'Right-hand limit', definition: 'The limit as x comes to a from values above a, written x→a⁺.' },
  { term: 'Indeterminate form', definition: 'An expression such as 0/0 or ∞/∞, which has no value of its own and calls for simplifying first.' },
  { term: 'Conjugate', definition: 'The same two terms with the sign between them changed: √a + √b and √a − √b.' },
  { term: 'The number e', definition: 'The limit of (1 + 1/x)^x as x→∞; to four places, 2.7183.' },
  { term: 'Natural logarithm', definition: 'A logarithm to the base e, written log_e.' },
  { term: 'Infinity', definition: 'The symbol ∞, for growing without end. It is not a number.' },
  { term: 'Continuous at a point', definition: 'f(a) is defined, the two one-sided limits are equal, and that limit equals f(a).' },
  { term: 'Discontinuous at a point', definition: 'At least one of the three conditions for continuity fails there.' },
  { term: 'Modulus', definition: '|x| is x when x is 0 or more, and −x when x is below 0.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U7',
    unitTitle: 'Sets, Relations, Functions, Limits and Continuity',
    title: 'Limits and continuity',
    summary:
      'Where a function is heading and whether it gets there unbroken: left-hand and right-hand limits, the rules of limits, 0/0 by cancelling and rationalising, the standard limits, the number e, limits at infinity, and continuity at a point, including gaps, joins and modulus.',
    order: 12,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
