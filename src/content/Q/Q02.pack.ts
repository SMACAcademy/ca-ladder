/**
 * Q02 Indices and logarithms: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 3 convention: a logarithm with no base written is to base 10. Powers
 * are written with superscript digits (2⁵) and a fractional index as 8^(2/3). A negative
 * characteristic is written out (−2 + 0.6250) because the app's font cannot place a bar on every digit.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, Difficulty, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q02';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Laws of indices',
    oneLiner: 'With one base, indices add for × and subtract for ÷; a power of a power multiplies them; a⁰ = 1 and a⁻ⁿ = 1/aⁿ.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Fractional indices and surds',
    oneLiner: 'a^(p/q) is the q-th root of a raised to p; a surd keeps a root in exact form, and a conjugate clears it from a denominator.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'Exponential equations',
    oneLiner: 'Write both sides as powers of one base and equate the indices; equal powers with different bases are joined through a common value.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Meaning of a logarithm',
    oneLiner: 'log_a n = x says aˣ = n, with n and a positive and a not 1; so log_a 1 = 0, log_a a = 1 and a^(log_a n) = n.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Laws of logarithms',
    oneLiner: 'log mn = log m + log n, log (m/n) = log m − log n and log mⁿ = n log m, all to one base.',
    links: ['c4', 'c6'],
  },
  {
    id: 'c6',
    title: 'Change of base',
    oneLiner: 'log_b m = log_a m ÷ log_a b; so log_b a × log_a b = 1 and chains of logs cancel.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Characteristic, mantissa and antilog',
    oneLiner: 'A common logarithm is a whole-number characteristic set by the decimal point plus a positive mantissa set by the digits; the antilog turns it back.',
    links: ['c5'],
  },
  {
    id: 'c8',
    title: 'Logarithmic equations',
    oneLiner: 'Join the logs into one, change to index form, solve, and reject any root that makes a logarithm’s number zero or negative.',
    links: ['c4', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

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

const IDS: readonly OptionId[] = ['a', 'b', 'c', 'd'];

const lessonChecks: McqQuestion[] = [
  check(
    1,
    'c2',
    'Find the value of 16^(3/4).',
    ['Take the positive root.'],
    'The bottom of the index is the root and the top is the power.',
    [
      ['Root', 'The fourth root of 16 is 2'],
      ['Power', '2³ = 8'],
    ],
    '16 is 2⁴, so 16^(3/4) = 2³ = 8.',
    ['12', '8', '2', '6'],
    'b',
    [
      { value: 'a', mistake: 'Multiplied 16 by 3/4.', why: 'A fractional index is a root and a power; it does not multiply the base.', key: true },
      { value: 'c', mistake: 'Took the root and forgot the power.', why: 'The top of the index raises the root to the power 3.' },
      { value: 'd', mistake: 'Multiplied the root by 3.', why: '2 is raised to the power 3, not multiplied by it.' },
    ],
  ),
  check(
    2,
    'c4',
    'Find the value of log₂ 32.',
    ['The logarithm is taken to the base shown.'],
    'Ask what power of 2 gives 32.',
    [['As a power', '32 = 2⁵, so log₂ 32 = 5']],
    'The logarithm is the index: 2⁵ = 32, so the value is 5.',
    ['16', '10', '5', '1/5'],
    'c',
    [
      { value: 'a', mistake: 'Divided 32 by the base.', why: 'A logarithm is an index, not a quotient.', key: true },
      { value: 'b', mistake: 'Multiplied the base by the index.', why: 'The base is raised to the index: 2⁵, not 2 × 5.' },
      { value: 'd', mistake: 'Swapped the base and the number.', why: '1/5 is log₃₂ 2; here the base is 2 and the number is 32.' },
    ],
  ),
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The coupon that kept travelling**',
      'Meher runs a tea stall near a college and hands a discount coupon to three regulars one morning. Each of them is asked to pass it on to three friends the next day, and each of those friends to three more the day after.',
      '',
      'Two questions come up over the counter. The first is forward: how many new people get the coupon on the tenth day? That number comes from multiplying 3 by itself ten times, and the answer is 59,049. The small number that counts the multiplying is the index.',
      '',
      'The second is backward: on which day does the count first pass one lakh? Now the total is known and the count of multiplications is the thing we want. That count is the logarithm. Indices run the story forward and logarithms run it back, and this topic is about moving freely between the two.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why a⁰ = 1 and a⁻ⁿ = 1/aⁿ**',
      'The law aᵐ ÷ aⁿ = a^(m − n) is plain when m is bigger than n, since n factors cancel. Ask it to keep working when m = n: then aⁿ ÷ aⁿ is 1, and the law says a⁰. So a⁰ has to be 1.',
      'Ask it again with m = 0: 1 ÷ aⁿ must be a⁻ⁿ. A negative index is therefore a reciprocal, never a negative value: 2⁻³ is 1/8.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**Indices and surds**',
      '• **Same base**: aᵐ × aⁿ = a^(m + n); aᵐ ÷ aⁿ = a^(m − n); (aᵐ)ⁿ = a^(mn). The laws need the same base.',
      '• **Same index**: (ab)ⁿ = aⁿbⁿ and (a/b)ⁿ = aⁿ/bⁿ.',
      '• **Zero and negative**: a⁰ = 1 for a not 0; a⁻ⁿ = 1/aⁿ.',
      '• **Fractional**: a^(1/q) is the q-th root of a, and a^(p/q) is that root raised to p.',
      '• **Surds**: √50 = 5√2, so √50 + √18 = 8√2. Only multiples of the same surd add. To clear √a − √b from a denominator, multiply top and bottom by its conjugate √a + √b, which gives a − b.',
      '• **Exponential equations**: if aˣ = aʸ then x = y (a positive, not 1). If xᵃ = yᵃ then x = y (x and y positive, not 1). Bring both sides to one base, then equate the indices.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**Logarithms**',
      '• **Definition**: log_a n, read “log of n to the base a”, equals x when aˣ = n, where n > 0, a > 0 and a is not 1. The two forms are one fact.',
      '• **Special values**: log_a 1 = 0, log_a a = 1 and a^(log_a n) = n.',
      '• **Laws**: log mn = log m + log n; log (m/n) = log m − log n; log mⁿ = n log m. So log (1/n) = −log n, since log 1 = 0. The laws need one base, and log (m + n) has no law of its own.',
      '• **Change of base**: log_b m = log_a m ÷ log_a b, so log_b a × log_a b = 1 and log_b a × log_c b = log_c a.',
      '• **Logs in an index**: a^(log b) = b^(log a), since both have the logarithm log a × log b. Take the logarithm of such an expression, and turn it back at the end.',
      '• **Common logarithm**: base 10, and written log with no base. A logarithm to base e is the natural logarithm.',
      '• **Characteristic and mantissa**: the whole part and the decimal part of a common logarithm. The characteristic comes from the place of the decimal point; the mantissa, always positive, comes from the digits and is read from a table. Below 1 the characteristic is negative and the mantissa stays positive, so log 0.0732 is −2 + 0.8645. Logarithm tables write that with a bar over the 2; here it is written out.',
      '• **Antilog**: if log n = x then n = antilog x. A table is read on the first three digits of the mantissa, with a mean difference added for the fourth.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The same digits with the decimal point moved: log 7.32 = 0.8645',
      head: ['Number', 'Rule', 'Characteristic', 'Logarithm'],
      rows: [
        ['7,320', '4 digits before the point, less 1', '3', '3.8645'],
        ['73.2', '2 digits before the point, less 1', '1', '1.8645'],
        ['7.32', '1 digit before the point, less 1', '0', '0.8645'],
        ['0.732', 'No zeros after the point, plus 1, negative', '−1', '−1 + 0.8645'],
        ['0.0732', '1 zero after the point, plus 1, negative', '−2', '−2 + 0.8645'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: an equation with two logarithms',
    steps: [
      { title: 'The equation', md: 'Solve log₃ x + log₃ (x − 8) = 2.' },
      { title: 'Join the logs', md: 'log₃ x(x − 8) = 2.' },
      { title: 'Index form', md: 'x(x − 8) = 3² = 9, so x² − 8x − 9 = 0.' },
      { title: 'Roots', md: '(x − 9)(x + 1) = 0, so x = 9 or x = −1.' },
      { title: 'Reject', md: 'x = −1 would need the logarithm of a negative number, which does not exist. So x = 9.' },
      { title: 'Check', md: 'log₃ 9 + log₃ 1 = 2 + 0 = 2. Correct.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why the logarithm laws are the index laws in disguise**',
      'Let aˣ = m and aʸ = n, so x = log_a m and y = log_a n. Multiplying gives mn = a^(x + y), which says log_a mn = x + y. Multiplying powers adds indices, so the log of a product is a sum.',
      'The story ends the same way. To pass one lakh, take logs of 3ⁿ = 1,00,000: n × 0.4771 = 5, so n is about 10.5, and the count passes one lakh on day 11.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q02.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Multiplying and dividing powers', 'With one base, add the indices for × and subtract them for ÷: aᵐ × aⁿ = a^(m + n) and aᵐ ÷ aⁿ = a^(m − n).', '7² × 7⁶ ÷ 7³ = 7⁵.', 'Multiplying the indices: 7² × 7⁶ is 7⁸, not 7¹².'),
  card(2, 'c1', 'Power of a power and power of a product', '(aᵐ)ⁿ = a^(mn); (ab)ⁿ = aⁿbⁿ; (a/b)ⁿ = aⁿ/bⁿ.', '(x²y⁻³)⁴ = x⁸y⁻¹².', 'Adding the indices in a power of a power: (x²)⁴ is x⁸, not x⁶.'),
  card(3, 'c1', 'Zero and negative indices', 'a⁰ = 1 for any non-zero a, and a⁻ⁿ = 1/aⁿ, so 1/a⁻ⁿ = aⁿ.', '9⁰ = 1 and 2⁻³ = 1/8.', 'Taking a negative index as a negative value: 2⁻³ is 1/8, not −8.'),
  card(4, 'c2', 'Fractional index', 'a^(p/q) is the q-th root of a raised to the power p. The bottom of the fraction is the root and the top the power.', '27^(2/3): the cube root is 3, and 3² = 9.', 'Multiplying the base by the fraction: 27 × 2/3 = 18 is not the value.'),
  card(5, 'c2', 'Adding surds', 'Take the perfect squares out of each root; only multiples of the same surd combine.', '√12 + √27 = 2√3 + 3√3 = 5√3.', 'Adding under the root: √12 + √27 is not √39.'),
  card(6, 'c2', 'Rationalising a denominator', 'Multiply top and bottom by the conjugate: the conjugate of √a − √b is √a + √b, and their product is a − b.', '4/(√7 − √3) = 4(√7 + √3)/(7 − 3) = √7 + √3.', 'Keeping the same sign in the conjugate, which leaves the root in the denominator.'),
  card(7, 'c3', 'Solving by equal bases', 'Write both sides as powers of one base, then equate the indices: aˣ = aʸ gives x = y when a is positive and not 1.', '9^(x + 1) = 27ˣ: 2x + 2 = 3x, so x = 2.', 'Equating the indices before the bases match.'),
  card(8, 'c3', 'Equal powers of different bases', 'If aˣ = bʸ = (ab)ᶻ, call the common value k. Then a = k^(1/x) and b = k^(1/y), and multiplying gives 1/x + 1/y = 1/z.', 'For 3ˣ = 5ʸ = 15ᶻ, z = xy/(x + y).', 'Adding the indices themselves: it is the reciprocals that add.'),
  card(9, 'c4', 'Definition of a logarithm', 'log_a n = x means aˣ = n, with n > 0, a > 0 and a not 1. The logarithm is the index.', 'log₅ 125 = 3 because 5³ = 125.', 'Swapping the base and the index: 3⁵ is not 125.'),
  card(10, 'c4', 'Special values of logarithms', 'log_a 1 = 0 since a⁰ = 1; log_a a = 1 since a¹ = a; and a^(log_a n) = n, as the power undoes the logarithm.', 'log₉ 1 = 0, log₉ 9 = 1 and 9^(log₉ 4) = 4.', 'Taking log 1 as 1.'),
  card(11, 'c5', 'The three laws of logarithms', 'To one base: log mn = log m + log n; log (m/n) = log m − log n; log mⁿ = n log m; so log (1/n) = −log n.', 'log 2 + log 15 − log 3 = log 10 = 1.', 'Writing log (m + n) as log m + log n; there is no such law.'),
  card(12, 'c5', 'Finding logs from log 2 and log 3', 'Factor the number into 2, 3 and powers of 10. Use log 5 = log (10 ÷ 2) = 1 − log 2.', 'With log 2 = 0.3010: log 5 = 0.6990 and log 40 = 2 log 2 + 1 = 1.6020.', 'Forgetting the index: log 8 is 3 log 2, not log 2.'),
  card(13, 'c6', 'Change of base', 'log_b m = log_a m ÷ log_a b, for any common base a. The number’s log goes on top.', 'log₄ 32 = log 32 ÷ log 4 = 5 log 2 ÷ 2 log 2 = 5/2.', 'Turning the fraction over.'),
  card(14, 'c6', 'Reciprocal and chain of logarithms', 'log_b a × log_a b = 1, so log_b a = 1/log_a b. Also log_b a × log_c b = log_c a: the middle number cancels.', 'log₃ 5 × log₅ 9 = log₃ 9 = 2.', 'Taking every chain to be 1: it is 1 only when it closes on its first base.'),
  card(15, 'c7', 'Characteristic of a common logarithm', 'For a number above 1: one less than the digits before the decimal point. For a number below 1: negative, and numerically one more than the zeros just after the point.', 'log 4,562 has characteristic 3 and log 0.0071 has characteristic −3.', 'Using the number of digits, or the number of zeros, as it stands.'),
  card(16, 'c7', 'Mantissa and the bar', 'The mantissa is the positive decimal part, the same for the same digits wherever the point stands. A bar over the 2 in logarithm tables means −2 + 0.6250, which is different from −2.6250.', 'log 4217 = 3.6250, so log 0.04217 = −2 + 0.6250.', 'Reading −2 + 0.6250 as −2.6250, with the minus sign on the whole number.'),
  card(17, 'c7', 'Negative logarithm with a positive mantissa', 'Go down to the next whole number and add the positive remainder.', '−1.2840 = −2 + (2 − 1.2840) = −2 + 0.7160.', 'Keeping the decimal part: −1 + 0.2840 is not −1.2840.'),
  card(18, 'c7', 'Antilogarithm and adding logarithms', 'If log n = x then n = antilog x: the mantissa gives the digits and the characteristic the decimal point. With a negative characteristic, add the mantissas as positive and carry into the characteristics.', 'If antilog 0.3412 = 2.194, then antilog 2.3412 = 219.4. And (−5 + 0.8000) + 3.6000 = −5 + 3 + 1.4000 = −1 + 0.4000.', 'Counting the characteristic as the number of digits before the point.'),
  card(19, 'c7', 'Counting digits with a logarithm', 'The number of digits of a large number is its characteristic plus 1. For a small number, the zeros after the point are one less than the size of the characteristic.', '2⁵⁰: 50 × 0.3010 = 15.05, so 16 digits.', 'Stopping at the characteristic.'),
  card(20, 'c8', 'Solving logarithmic equations', 'Join the logs into one, change to index form, solve, then test each root: every number inside a logarithm must stay positive.', 'log x + log (x − 21) = 2 gives x(x − 21) = 100, so x = 25 or −4; only 25 stands.', 'Keeping the negative root.'),
  card(22, 'c2', 'Cube of a number and its reciprocal', 'If x = k^(1/3) + k^(−1/3), the two terms multiply to 1, so cubing gives x³ = k + 1/k + 3x.', 'For x = 2^(1/3) + 2^(−1/3): x³ − 3x = 2 + 1/2, so 2x³ − 6x = 5.', 'Cubing term by term and losing the middle term 3pq(p + q).'),
  card(23, 'c3', 'A chain of powers', 'If aˣ = b, bʸ = c and cᶻ = a, putting each into the next gives a^(xyz) = a, so xyz = 1. If the last power is a², then xyz = 2.', '2ˣ = 5, 5ʸ = 3 and 3ᶻ = 8 give 2^(xyz) = 2³, so xyz = 3.', 'Taking every chain to close: it closes only when the last power is the first base.'),
  card(24, 'c5', 'Logarithms inside an index', 'a^(log b) = b^(log a), because both have the logarithm log a × log b. With logs in the index, take the logarithm of the whole expression, then turn it back.', 'For 5^(log 3) ÷ 3^(log 5), the logarithm is 0, so the value is 1.', 'Giving 0, the logarithm of the expression, as the value.'),
  card(21, 'c8', 'Time from a growth model', 'When an unknown sits in the index, take logs of both sides to bring it down: gⁿ = m gives n = log m ÷ log g.', 'For 1.05ⁿ = 2: n = 0.3010 ÷ 0.0212, about 14.2.', 'Treating the growth as the same amount every year.'),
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

const BASE = 'A logarithm with no base written is to base 10.';
const BAR = 'A negative characteristic is written out: −5 + 0.2500 has characteristic −5 and mantissa 0.2500.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Write (5²)³ as a single power of 5.',
    conventions: ['Give the answer in index form.'],
    hints: ['In a power of a power the indices multiply.'],
    working: [['Multiply', '2 × 3 = 6, so 5⁶']],
    explanation: '(5²)³ is 5² × 5² × 5², which has six factors of 5.',
    options: ['5⁵', '5⁶', '5⁸', '5⁹'],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the indices.', why: 'Indices add when powers are multiplied; a power of a power multiplies them.', key: true },
      c: { mistake: 'Worked out 2³ for the index.', why: 'That would be 5 to the power (2³), which is a different thing from (5²)³.' },
      d: { mistake: 'Worked out 3² for the index.', why: 'The two indices multiply: 2 × 3.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find the value of √3 × √12.',
    conventions: ['√ means the positive square root.'],
    hints: ['√a × √b = √(ab).'],
    working: [['One root', '√3 × √12 = √36 = 6']],
    explanation: 'Multiplying under one root gives √36, which is 6.',
    options: ['√15', '36', '2√3', '6'],
    answer: 'd',
    errors: {
      a: { mistake: 'Added the numbers under the root.', why: 'Roots multiply under one root, so the numbers multiply: 3 × 12.', key: true },
      b: { mistake: 'Stopped before taking the root.', why: '36 is the number under the root; √36 = 6.' },
      c: { mistake: 'Simplified √12 and dropped √3.', why: '√12 = 2√3, and that is still multiplied by √3.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'If x^(3/2) = 64, where x is positive, find x.',
    conventions: ['x is a positive number. Take the positive root.'],
    hints: ['Raise both sides to the power 2/3.'],
    working: [
      ['Raise to 2/3', 'x = 64^(2/3)'],
      ['Root, then power', 'The cube root of 64 is 4, and 4² = 16'],
    ],
    explanation: 'Raising both sides to 2/3 leaves x = 64^(2/3) = 16.',
    options: ['96', '16', '4', '512'],
    answer: 'b',
    errors: {
      a: { mistake: 'Multiplied 64 by 3/2.', why: 'The fraction is an index on x, so the number is raised, not multiplied.', key: true },
      c: { mistake: 'Took the cube root and stopped.', why: 'The cube root of 64 is 4, and 4 still has to be squared.' },
      d: { mistake: 'Raised 64 to the power 3/2.', why: 'Undoing the index 3/2 needs the power 2/3.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Find the value of log₅ 1 + log₅ 5.',
    conventions: ['The logarithms are to base 5.'],
    hints: ['5⁰ = 1 and 5¹ = 5.'],
    working: [['Values', 'log₅ 1 = 0 and log₅ 5 = 1, so the sum is 1']],
    explanation: 'The logarithm of 1 is 0 and the logarithm of the base is 1, so the sum is 1.',
    options: ['0', '1', '2', '5'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took log₅ 5 as 0.', why: '5¹ = 5, so that logarithm is 1.' },
      c: { mistake: 'Took log₅ 1 as 1.', why: '5⁰ = 1, so the logarithm of 1 is 0.', key: true },
      d: { mistake: 'Joined the logs and gave the number.', why: 'log₅ (1 × 5) = log₅ 5, which is 1, not 5.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Find the value of log 8 ÷ log 2.',
    conventions: [BASE],
    hints: ['8 = 2³, so log 8 = 3 log 2.'],
    working: [['Index', 'log 8 ÷ log 2 = 3 log 2 ÷ log 2 = 3']],
    explanation: 'log 8 is 3 log 2, so the quotient of the two logarithms is 3.',
    options: ['log 4', 'log 6', '3', '4'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the quotient of logs as the log of the quotient.', why: 'log m − log n is log (m/n); log m ÷ log n is not.', key: true },
      b: { mistake: 'Subtracted the numbers.', why: 'The two logs are divided, and no law turns that into log (8 − 2).' },
      d: { mistake: 'Divided the numbers and stopped.', why: 'The logs are divided, not the numbers.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'If log 2 = x and log 3 = y, what is log 12?',
    conventions: [BASE],
    hints: ['12 = 2² × 3.'],
    working: [['Split', 'log 12 = log 2² + log 3 = 2x + y']],
    explanation: '12 is 2² × 3, so log 12 is 2 log 2 + log 3.',
    options: ['2x + y', '2xy', 'x + 2y', 'x² + y'],
    answer: 'a',
    errors: {
      b: { mistake: 'Multiplied the logs.', why: 'The log of a product is the sum of the logs.', key: true },
      c: { mistake: 'Put the index on the wrong log.', why: 'It is 2 that is squared in 12.' },
      d: { mistake: 'Squared the log.', why: 'log 2² is 2 log 2, not (log 2)².' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Which of these is NOT a law of logarithms for positive m and n, all to one base?',
    conventions: ['Exactly one statement is false in general.'],
    hints: ['There are three laws: for a product, a quotient and a power.'],
    working: [['Test', 'Take m = n = 10: log 20 is not log 10 + log 10 = 2']],
    explanation: 'log (m + n) has no law of its own; log m + log n is log (mn).',
    options: ['log mn = log m + log n', 'log (m/n) = log m − log n', 'log mⁿ = n log m', 'log (m + n) = log m + log n'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the product law to be false.', why: 'Adding logs is what multiplying powers does.' },
      b: { mistake: 'Took the quotient law to be false.', why: 'Subtracting logs matches dividing powers.' },
      c: { mistake: 'Took the power law to be false.', why: 'n log m follows from adding log m to itself n times.', key: true },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'Find the value of log₇ 11 × log₁₁ 7.',
    conventions: ['Each logarithm is to the base shown.'],
    hints: ['log_b a × log_a b = 1.'],
    working: [['Base 10', '(log 11 ÷ log 7) × (log 7 ÷ log 11) = 1']],
    explanation: 'The two logarithms are reciprocals of each other, so the product is 1.',
    options: ['0', '1', '18', '77'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the two logs to cancel to 0.', why: 'They are multiplied, and reciprocals multiply to 1.', key: true },
      c: { mistake: 'Added 7 and 11.', why: 'The value depends on the logs, and they are reciprocals.' },
      d: { mistake: 'Multiplied 7 and 11.', why: 'The logs are multiplied, not the numbers.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Write −2.3010 with a positive mantissa.',
    conventions: [BAR],
    hints: ['Go down to −3, then add what is left.'],
    working: [['Positive mantissa', '−2.3010 = −3 + (3 − 2.3010) = −3 + 0.6990']],
    explanation: '−2.3010 lies between −3 and −2, so the characteristic is −3 and the mantissa is 0.6990.',
    options: ['−2 + 0.3010', '−3 + 0.3010', '−2 + 0.6990', '−3 + 0.6990'],
    answer: 'd',
    errors: {
      a: { mistake: 'Split the number and kept both parts as they stood.', why: '−2 + 0.3010 is −1.6990, not −2.3010.', key: true },
      b: { mistake: 'Lowered the characteristic but kept the decimal.', why: 'The decimal part has to become 1 − 0.3010.' },
      c: { mistake: 'Changed the decimal but kept the characteristic.', why: 'The characteristic goes down to −3.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'Add −3 + 0.6218 and 2.7503.',
    conventions: [BAR],
    hints: ['Add the mantissas first and carry into the characteristics.'],
    working: [
      ['Mantissas', '0.6218 + 0.7503 = 1.3721'],
      ['Characteristics', '−3 + 2 + 1 = 0, leaving 0.3721'],
    ],
    explanation: 'The mantissas add to 1.3721, and the carried 1 joins −3 + 2 to make 0.',
    options: ['0.3721', '−1 + 0.3721', '6.3721', '1.3721'],
    answer: 'a',
    errors: {
      b: { mistake: 'Dropped the carry.', why: 'The 1 from the mantissas goes into the characteristics.', key: true },
      c: { mistake: 'Took the characteristic as positive.', why: 'It is −3, so it is not added as 3.' },
      d: { mistake: 'Added the carry but ignored the characteristics.', why: 'The characteristics −3 and 2 count too.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'Solve log₂ x + log₂ (x + 2) = 3.',
    conventions: ['A logarithm is defined only for a positive number.'],
    hints: ['Join the logs, then change to index form.'],
    working: [
      ['One log', 'x(x + 2) = 2³ = 8'],
      ['Roots', '(x + 4)(x − 2) = 0, so x = 2 or x = −4'],
      ['Reject', 'x = −4 cannot stand inside a logarithm, so x = 2'],
    ],
    explanation: 'The quadratic has roots 2 and −4, and only 2 leaves both logs defined.',
    options: ['2', '−4', '3', '8'],
    answer: 'a',
    errors: {
      b: { mistake: 'Kept the negative root.', why: 'log₂ x needs x to be positive.', key: true },
      c: { mistake: 'Added the two numbers instead of multiplying.', why: 'log p + log q is log (pq): x + x + 2 = 8 is the wrong equation.' },
      d: { mistake: 'Stopped at 2³.', why: '8 is x(x + 2), not x.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the coupon that kept travelling'),
  cardsLevel(T, 2, 'Cards: indices, surds and logarithms'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: [
      'Q02.product-quotient-law',
      'Q02.zero-and-negative-index',
      'Q02.index-and-log-forms',
      'Q02.combine-logs',
      'Q02.read-the-characteristic',
    ],
    handwrittenIds: hwIds(1, 7),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(3) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Indices and surds at work', 10, 0.7, {
    templateIds: [
      'Q02.powers-of-related-bases',
      'Q02.simplify-brackets',
      'Q02.negative-fractional-index',
      'Q02.rationalise-surd',
      'Q02.square-root-of-surd',
      'Q02.equation-related-bases',
    ],
    handwrittenIds: hwIds(3),
  }),
  questionLevel(T, 7, 'medium', 'Logarithms at work', 10, 0.7, {
    templateIds: [
      'Q02.find-base-or-number',
      'Q02.log-of-one-and-of-the-base',
      'Q02.log-from-given-values',
      'Q02.chain-of-logs',
      'Q02.base-and-number-powers',
      'Q02.same-digits-same-mantissa',
      'Q02.equation-with-two-logs',
      'Q02.log-of-a-log',
    ],
    handwrittenIds: hwIds(5, 6, 8, 9),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(10, 11),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(6, 9),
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
  { term: 'Base', definition: 'The number multiplied repeatedly in a power: in 4⁵ the base is 4.' },
  { term: 'Index', definition: 'The number of times the base is multiplied; also called the power. In 4⁵ the index is 5.' },
  { term: 'Surd', definition: 'A root that cannot be written exactly as a whole number or fraction, such as √2, kept in that exact form.' },
  { term: 'Conjugate', definition: 'The same two terms with the sign between them changed: √a + √b and √a − √b.' },
  { term: 'Rationalising', definition: 'Removing a root from a denominator by multiplying top and bottom by a suitable factor.' },
  { term: 'Logarithm', definition: 'The index to which a base must be raised to give a number: log_a n = x means aˣ = n.' },
  { term: 'Common logarithm', definition: 'A logarithm to base 10; written log with no base.' },
  { term: 'Natural logarithm', definition: 'A logarithm to the base e, written ln or log_e.' },
  { term: 'Characteristic', definition: 'The whole-number part of a common logarithm, set by the place of the decimal point.' },
  { term: 'Mantissa', definition: 'The positive decimal part of a common logarithm, set by the digits and read from a table.' },
  { term: 'Antilogarithm', definition: 'The number whose logarithm is given: if log n = x, then n = antilog x.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U1',
    unitTitle: 'Ratio, Proportion, Indices and Logarithms',
    title: 'Indices and logarithms',
    summary:
      'Powers and their inverse: the laws of indices, zero, negative and fractional indices, surds and rationalising, exponential equations, the meaning and laws of logarithms, change of base, characteristic, mantissa and antilogarithm, and solving logarithmic equations.',
    order: 2,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
