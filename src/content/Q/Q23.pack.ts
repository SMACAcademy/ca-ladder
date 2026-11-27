/**
 * Q23 Theoretical distributions: the topic pack (concepts, lesson, cards, hand-written questions,
 * ladder and glossary). Paper 3 conventions: every value of e^−m and every area under the standard
 * normal curve that a question needs is printed in the question, to four decimal places, and
 * answers are rounded as each question states.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q23';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Binomial probabilities',
    oneLiner: 'For n independent trials with the same chance p of success, P(X = r) = nCr pʳ qⁿ⁻ʳ, where q = 1 − p.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Binomial mean, variance and mode',
    oneLiner: 'Mean np, variance npq (always less than the mean), and the mode is the whole part of (n + 1)p, or two modes when (n + 1)p is whole.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c3',
    title: 'Poisson probabilities',
    oneLiner: 'For rare events at a steady average m, P(X = r) = e^−m mʳ ÷ r!, and the mean and the variance are both m.',
    links: ['c4', 'c1'],
  },
  {
    id: 'c4',
    title: 'Poisson mean and fitting',
    oneLiner: 'Find m from a ratio of two terms or from the mean of observed data; expected frequencies are N × P(X = r).',
    links: ['c3', 'c2'],
  },
  {
    id: 'c5',
    title: 'Properties of the normal curve',
    oneLiner: 'Bell-shaped and symmetric, mean = median = mode, points of inflexion at μ ± σ, quartiles at μ ± 0.6745σ.',
    links: ['c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Areas under the standard normal curve',
    oneLiner: 'Turn x into z = (x − μ) ÷ σ, then add or subtract table areas measured from z = 0, using 0.5 for each half.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Working back from a normal area',
    oneLiner: 'From a given share, find the area from the mean, read z from the table, and solve x = μ + zσ for the unknown.',
    links: ['c6', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

/** A bell curve with μ and μ ± σ marked and the middle area labelled, in the text colour. */
function bellDiagram(): string {
  const mid = 170;
  const sd = 50;
  const base = 170;
  const height = 120;
  const y = (x: number) => base - height * Math.exp(-(((x - mid) / sd) ** 2) / 2);
  const points: string[] = [];
  for (let x = 20; x <= 320; x += 5) points.push(`${x},${y(x).toFixed(1)}`);
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 220">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    `<polyline points="${points.join(' ')}"/>`,
    `<line x1="15" y1="${base}" x2="325" y2="${base}"/>`,
    `<line x1="${mid}" y1="${base}" x2="${mid}" y2="${(base - height).toFixed(1)}" stroke-dasharray="4 3"/>`,
    `<line x1="${mid - sd}" y1="${base}" x2="${mid - sd}" y2="${y(mid - sd).toFixed(1)}" stroke-dasharray="4 3"/>`,
    `<line x1="${mid + sd}" y1="${base}" x2="${mid + sd}" y2="${y(mid + sd).toFixed(1)}" stroke-dasharray="4 3"/>`,
    '</g>',
    '<g fill="currentColor" font-size="13" text-anchor="middle">',
    `<text x="${mid - sd}" y="${base + 18}">μ − σ</text>`,
    `<text x="${mid}" y="${base + 18}">μ</text>`,
    `<text x="${mid + sd}" y="${base + 18}">μ + σ</text>`,
    `<text x="${mid}" y="${base - 30}">68.27%</text>`,
    `<text x="${mid}" y="${base + 40}">Points of inflexion at μ − σ and μ + σ</text>`,
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q23:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Each bulb from Sunita’s line is defective with probability 0.2, independently of the others. A box holds 4 bulbs. What is the probability that the box has at least one defective bulb?' },
    conventions: ['The bulbs are defective independently, each with probability 0.2.', 'Give the probability correct to four decimal places.'],
    hints: ['P(at least one) = 1 − P(none), and P(none) = q⁴.'],
    working: [
      { title: 'None defective', text: 'q⁴ = 0.8⁴ = 0.4096' },
      { title: 'At least one', text: '1 − 0.4096 = 0.5904' },
    ],
    explanation: 'Only the box with no defective bulb is left out: 1 − 0.8⁴ = 1 − 0.4096 = 0.5904.',
    options: [
      { id: 'a', text: '0.9984' },
      { id: 'b', text: '0.4096' },
      { id: 'c', text: '0.5904' },
      { id: 'd', text: '0.8000' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took p in place of q: worked out 1 − 0.2⁴.', why: 'No defective bulb means every bulb is good, with chance 0.8 each.', key: true },
      { value: 'b', mistake: 'Gave the chance of no defective bulb.', why: 'Take it away from 1 to get at least one.' },
      { value: 'd', mistake: 'Multiplied 0.2 by 4, as if the chances simply added.', why: 'Two or more bulbs can be defective together, so adding counts those cases more than once.' },
    ],
  },
  {
    id: 'lesson:Q23:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'Z is a standard normal variable. Find P(−1 < Z < 1).',
      tables: [{ caption: 'Areas under the standard normal curve', head: ['z', 'Area from 0 to z'], rows: [['1.00', '0.3413']] }],
    },
    conventions: ['The table gives the area under the standard normal curve between z = 0 and the value of z shown, to four decimal places.'],
    hints: ['The curve is symmetric: the area from −1 to 0 equals the area from 0 to 1.'],
    working: [
      { title: 'Right of the mean', text: 'Area from 0 to 1 = 0.3413' },
      { title: 'Both sides', text: '2 × 0.3413 = 0.6826' },
    ],
    explanation: 'The limits are on either side of the mean, so the two equal areas add: 0.6826.',
    options: [
      { id: 'a', text: '0.3413' },
      { id: 'b', text: '0.6826' },
      { id: 'c', text: '0.1587' },
      { id: 'd', text: '0.3174' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the area on one side of the mean only.', why: 'The range −1 to 1 covers both sides of the mean.', key: true },
      { value: 'c', mistake: 'Found the tail beyond z = 1.', why: 'The question asks for the area between the limits, not beyond them.' },
      { value: 'd', mistake: 'Found both tails, outside −1 and 1.', why: 'The question asks for the area between the limits.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**A day at a bulb factory**',
      'Sunita runs the testing bench at a bulb factory. Every bulb either works or is defective, and on the line each bulb has the same small chance of being defective, whatever happened to the bulb before it. When a box of four is opened, the number of defective bulbs can be 0, 1, 2, 3 or 4. Counting successes in a fixed number of independent tries like this gives the binomial distribution.',
      '',
      'Down the hall, the weaving shed counts flaws in each metre of cloth. Flaws are rare and turn up at a steady average rate, but there is no fixed number of tries: a metre could in principle have any number of flaws. That count follows the Poisson distribution.',
      '',
      'Finally, Sunita times how long bulbs last. Lives are measured, not counted, and most bulbs last close to the average, with fewer and fewer far from it on either side. The bell-shaped curve that fits such measurements is the normal distribution.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the binomial needs its four conditions**',
      'The formula nCr pʳ qⁿ⁻ʳ counts the orders in which r successes can fall (nCr) and gives each order the same chance (pʳ qⁿ⁻ʳ). That works only when the number of trials n is fixed, each trial has just two results, p stays the same from trial to trial and the trials are independent.',
      'When n is large and p small, the binomial is close to a Poisson distribution with m = np, which is why rare events such as flaws or misprints are treated as Poisson.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The three distributions at a glance**',
      '• **Binomial**: P(X = r) = nCr pʳ qⁿ⁻ʳ, q = 1 − p. Mean np, variance npq, so the variance is always less than the mean. Mode: the whole part of (n + 1)p; when (n + 1)p is a whole number there are two modes, (n + 1)p − 1 and (n + 1)p.',
      '• **Poisson**: P(X = r) = e^−m mʳ ÷ r!. Mean = variance = m. Each term is the one before times m ÷ r. To fit it to data, take m as the mean of the data and multiply each probability by the total frequency N.',
      '• **Normal**: symmetric and bell-shaped, mean = median = mode, points of inflexion at μ ± σ, quartiles at μ ± 0.6745σ, quartile deviation about (2/3)σ and mean deviation about (4/5)σ. About 68.27%, 95.45% and 99.73% of the area lie within one, two and three standard deviations of the mean.',
      '• **Standard normal**: z = (x − μ) ÷ σ, using the standard deviation, not the variance. A table gives the area from z = 0 to z; each half of the curve holds 0.5.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Defective bulbs in a box of 4, each defective with probability 0.2',
      head: ['Defective bulbs r', '4Cr', 'P(X = r)'],
      rows: [0, 1, 2, 3, 4].map((r) => {
        const c = [1, 4, 6, 4, 1][r] as number;
        return [String(r), String(c), (c * 0.2 ** r * 0.8 ** (4 - r)).toFixed(4)];
      }),
    },
  },
  {
    type: 'diagram',
    svg: bellDiagram(),
    alt: 'A bell-shaped normal curve over a horizontal axis. Dashed lines rise from the axis at μ − σ, μ and μ + σ. The middle part between μ − σ and μ + σ is labelled 68.27%, and a note says the points of inflexion are at μ − σ and μ + σ.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: bulbs that last between two limits',
    steps: [
      { title: 'The facts', md: 'Bulb lives are normal with mean 1,200 hours and standard deviation 100 hours. What share of bulbs last between 1,050 and 1,300 hours? The table gives the area from 0 to z: 1.00 → 0.3413 and 1.50 → 0.4332.' },
      { title: 'Change to z', md: 'z for 1,050 = (1,050 − 1,200) ÷ 100 = −1.50. z for 1,300 = (1,300 − 1,200) ÷ 100 = 1.00.' },
      { title: 'Sides of the mean', md: 'One limit is below the mean and one above, so the two areas from the mean add.' },
      { title: 'Area', md: '0.4332 + 0.3413 = 0.7745, so about 77.45% of the bulbs.' },
      { title: 'Check', md: 'Had both limits been above the mean, the smaller area would have been taken from the larger instead.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why one tail is not enough for “differs by more than”**',
      'A value can be more than d away from the mean on either side. Each tail holds 0.5 − area, so the chance is 2 × (0.5 − area) = 1 − 2 × area. Reading only one tail gives half the answer.',
      'The table also expects z in standard deviations. If a question gives the variance, take its square root first; dividing by the variance gives the wrong z.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q23.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Binomial probability',
    'For n independent trials, each a success with the same probability p, P(X = r) = nCr pʳ qⁿ⁻ʳ, where q = 1 − p.',
    'Five trials with p = 0.2: P(X = 2) = 10 × 0.2² × 0.8³ = 10 × 0.04 × 0.512 = 0.2048.',
    'Swapping p and q, so that the chance of failure carries the power r.',
  ),
  card(
    2,
    'c1',
    'Binomial: “at least” by the complement',
    'P(X ≥ 1) = 1 − qⁿ; P(X ≥ 2) = 1 − P(0) − P(1). Taking the small cases from 1 is quicker than adding the large ones.',
    'Ten items, each defective with probability 0.1: P(at least one) = 1 − 0.9¹⁰ = 1 − 0.3487 = 0.6513.',
    'Writing 1 − pⁿ instead of 1 − qⁿ, or leaving P(1) out of the complement for “at least 2”.',
  ),
  card(
    3,
    'c2',
    'Binomial mean and variance',
    'Mean = np and variance = npq, so the standard deviation is √(npq). Since q is below 1, the variance is always less than the mean.',
    'n = 50 and p = 0.4: mean = 20, variance = 50 × 0.4 × 0.6 = 12, SD = √12 = 3.46.',
    'Giving npq as the mean, or forgetting the square root when the standard deviation is asked for.',
  ),
  card(
    4,
    'c2',
    'Binomial mode',
    'Work out (n + 1)p. If it is not a whole number, the mode is its whole part. If it is a whole number k, there are two modes, k − 1 and k.',
    'n = 9, p = 0.4: (n + 1)p = 4, so the modes are 3 and 4. n = 12, p = 0.3: (n + 1)p = 3.9, so the mode is 3.',
    'Rounding (n + 1)p to the nearest whole number, or giving one mode when (n + 1)p is whole.',
  ),
  card(
    5,
    'c3',
    'Poisson probability',
    'For a Poisson variable with mean m, P(X = r) = e^−m mʳ ÷ r!, and each term is the one before times m ÷ r.',
    'm = 1.5 and e^−1.5 = 0.2231: P(X = 2) = 0.2231 × 2.25 ÷ 2 = 0.2510.',
    'Leaving out r!, or working out the term for r − 1 instead of r.',
  ),
  card(
    6,
    'c3',
    'Poisson mean equals variance',
    'A Poisson distribution has mean = variance = m, so its standard deviation is √m. Its only parameter is m.',
    'A Poisson variable with variance 1.44 has mean 1.44 and SD 1.2; P(X = 0) = e^−1.44.',
    'Taking the variance as m², so that m comes out as the square root of the variance.',
  ),
  card(
    7,
    'c4',
    'Mean from a ratio of Poisson terms',
    'Divide one term by another: e^−m cancels, leaving a power of m over a ratio of factorials. P(X = r + 1) ÷ P(X = r) = m ÷ (r + 1).',
    'If P(X = 3) = 1.5 × P(X = 2), then m ÷ 3 = 1.5 and m = 4.5.',
    'Taking the ratio of factorials as r instead of r + 1, or turning the ratio upside down.',
  ),
  card(
    8,
    'c4',
    'Fitting a Poisson distribution',
    'Take m as the mean of the observed data, Σ fx ÷ N. The expected frequency of r is N × e^−m mʳ ÷ r!.',
    'N = 200 and Σ fx = 160 give m = 0.8; with e^−0.8 = 0.4493, the expected frequency of 1 is 200 × 0.4493 × 0.8 = 71.89, about 72.',
    'Giving the observed frequency, or the probability without multiplying by N.',
  ),
  card(
    9,
    'c5',
    'Properties of the normal curve',
    'Bell-shaped and symmetric about μ; mean = median = mode; total area 1; it never meets the axis. About 68.27%, 95.45% and 99.73% of the area lie within μ ± σ, μ ± 2σ and μ ± 3σ.',
    'Heights with mean 160 cm and SD 6 cm: about 68.27% lie between 154 cm and 166 cm.',
    'Mixing up the shares, or thinking a wider curve encloses more area.',
  ),
  card(
    10,
    'c5',
    'Points of inflexion, quartiles and the measures of spread',
    'The curve changes its bend at μ ± σ. The quartiles are μ ± 0.6745σ. Quartile deviation is about (2/3)σ and mean deviation about (4/5)σ.',
    'Mean 60 and variance 25: σ = 5, points of inflexion 55 and 65, Q3 = 60 + 0.6745 × 5 = 63.37.',
    'Using the variance in place of σ, which puts the points of inflexion at 35 and 85.',
  ),
  card(
    11,
    'c6',
    'Standard normal variate',
    'z = (x − μ) ÷ σ counts how many standard deviations x is from the mean; z is negative below the mean.',
    'Mean 500, variance 64: σ = 8, so for x = 512, z = 12 ÷ 8 = 1.5.',
    'Dividing by the variance (12 ÷ 64 = 0.19) instead of the standard deviation.',
  ),
  card(
    12,
    'c6',
    'Reading normal areas',
    'The table gives the area from 0 to z. Same side of the mean: subtract the two areas. Opposite sides: add them. A tail is 0.5 − area.',
    'P(Z > 1.4) = 0.5 − 0.4192 = 0.0808; P(−1.5 < Z < 2) = 0.4332 + 0.4772 = 0.9104.',
    'Taking the table area itself as the tail, or subtracting when the limits lie on opposite sides.',
  ),
  card(
    13,
    'c7',
    'Working back from a share',
    'Turn the share into an area from the mean (0.5 − tail), read z from the table, give it a sign, and solve x = μ + zσ.',
    'Top 10.03% with mean 55 and SD 8: area 0.3997 gives z = 1.28, so the cut-off is 55 + 1.28 × 8 = 65.24.',
    'Going to the wrong side of the mean, or using the area itself as z.',
  ),
  card(
    14,
    'c7',
    'Two tails or one',
    '“Differs from the mean by more than d” covers both tails: 1 − 2 × area. “More than μ + d” is one tail: 0.5 − area.',
    'σ = 5, d = 7: z = 1.4, area 0.4192, so P(differs by more than 7) = 1 − 0.8384 = 0.1616.',
    'Reading one tail where two are needed, which halves the answer.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  tables?: McqQuestion['prompt']['tables'];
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
    prompt: s.tables ? { text: s.text, tables: s.tables } : { text: s.text },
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

const DP4 = 'Give the probability correct to four decimal places.';
const Z_NOTE = 'The table gives the area under the standard normal curve between z = 0 and the value of z shown, to four decimal places.';
const E_NOTE = 'Use the values of e^−m in the table, which are given to four decimal places.';
const zTable = (rows: [string, string][]) => [{ caption: 'Areas under the standard normal curve', head: ['z', 'Area from 0 to z'], rows }];
const eTable = (rows: [string, string][]) => [{ caption: 'Values of e^−m', head: ['m', 'e^−m'], rows }];

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Rekha answers 5 quiz questions, and gets each one right with probability 0.2, independently of the others. What is the probability that exactly 2 of the answers are right?',
    conventions: ['The trials are independent, and the chance of success is the same in every trial.', DP4],
    hints: ['P(X = r) = nCr × p^r × q^(n − r).'],
    working: [
      ['Number of orders', '5C2 = 10'],
      ['Probability', '10 × 0.2² × 0.8³ = 10 × 0.04 × 0.512 = 0.2048'],
    ],
    explanation: 'With n = 5 and p = 0.2, P(X = 2) = 10 × 0.04 × 0.512 = 0.2048.',
    options: ['0.0512', '0.2048', '0.0205', '0.9421'],
    answer: 'b',
    errors: {
      a: { mistake: 'Swapped p and q: worked out 10 × 0.8² × 0.2³.', why: 'p = 0.2 is the chance of a right answer and carries the power 2.', key: true },
      c: { mistake: 'Left out 5C2.', why: 'The 2 right answers can fall in 10 different orders.' },
      d: { mistake: 'Found the chance of at most 2 right answers.', why: 'The question asks for exactly 2, a single term.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'A binomial distribution has n = 50 and p = 0.4. What is its mean?',
    conventions: [],
    hints: ['Mean = np.'],
    working: [['Mean', '50 × 0.4 = 20']],
    explanation: 'The mean of a binomial distribution is np = 50 × 0.4 = 20.',
    options: ['12', '30', '20', '3.46'],
    answer: 'c',
    errors: {
      a: { mistake: 'Gave npq, which is the variance, as the mean.', why: 'npq = 12 is the variance; the mean is np.', key: true },
      b: { mistake: 'Used q in place of p.', why: 'nq = 30 is the mean number of failures.' },
      d: { mistake: 'Gave the standard deviation √(npq).', why: 'The mean is np.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'medium',
    text: 'Which of these pairs cannot be the mean and variance of a binomial distribution?',
    conventions: [],
    hints: ['Variance ÷ mean = q, which must lie between 0 and 1.'],
    working: [
      ['Test each pair', 'q = variance ÷ mean must be below 1.'],
      ['Mean 6, variance 8', 'q = 8 ÷ 6 = 1.33, which is more than 1: impossible.'],
    ],
    explanation: 'For a binomial distribution the variance npq is always less than the mean np, since q is below 1. A variance of 8 with a mean of 6 cannot happen.',
    options: ['Mean 6, variance 4', 'Mean 10, variance 9', 'Mean 4.5, variance 2.25', 'Mean 6, variance 8'],
    answer: 'd',
    errors: {
      a: { mistake: 'Divided the mean by the variance, got 1.5 for q and thought the pair impossible.', why: 'q = variance ÷ mean = 4 ÷ 6 = 2/3, so p = 1/3 and n = 18.', key: true },
      b: { mistake: 'Thought the variance must be well below the mean.', why: 'Any variance below the mean is possible: q = 0.9, p = 0.1 and n = 100.' },
      c: { mistake: 'Thought the mean of a count must be a whole number.', why: 'The mean np need not be whole: here q = 0.5, p = 0.5 and n = 9.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'The number of complaints a call centre in Jalna receives in an hour follows a Poisson distribution with mean 1.5. What is the probability of exactly 2 complaints in an hour?',
    tables: eTable([['1.5', '0.2231']]),
    conventions: [E_NOTE, DP4],
    hints: ['P(X = r) = e^−m × m^r ÷ r!.'],
    working: [
      ['Formula', 'P(X = 2) = e^−1.5 × 1.5² ÷ 2!'],
      ['Figures', '0.2231 × 2.25 ÷ 2 = 0.2510'],
    ],
    explanation: 'With m = 1.5, P(X = 2) = 0.2231 × 2.25 ÷ 2 = 0.2510.',
    options: ['0.5020', '0.2510', '0.8087', '0.1255'],
    answer: 'b',
    errors: {
      a: { mistake: 'Left out 2! in the denominator.', why: 'P(X = r) = e^−m × m^r ÷ r!, and 2! = 2.', key: true },
      c: { mistake: 'Found the chance of at most 2.', why: 'The question asks for exactly 2, a single term.' },
      d: { mistake: 'Worked out the term for 3 instead of 2.', why: 'Put r = 2 in m^r and r!.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'The number of breakdowns of a delivery van in a month follows a Poisson distribution with standard deviation 1.2. What is the probability of no breakdown in a month?',
    tables: eTable([['1.2', '0.3012'], ['1.44', '0.2369']]),
    conventions: [E_NOTE, DP4],
    hints: ['For a Poisson distribution the variance equals the mean.', 'Square the standard deviation to get the variance.'],
    working: [
      ['Mean', 'm = variance = 1.2² = 1.44'],
      ['P(X = 0)', 'e^−1.44 = 0.2369'],
    ],
    explanation: 'The variance is 1.2² = 1.44, and for a Poisson distribution the mean equals the variance, so P(X = 0) = e^−1.44 = 0.2369.',
    options: ['0.2369', '0.3012', '0.7631', '0.3411'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took the mean equal to the standard deviation, as if the variance were m².', why: 'The variance, not its square root, equals the mean: m = 1.44.', key: true },
      c: { mistake: 'Gave the chance of at least one breakdown.', why: 'P(X = 0) = e^−m; 1 − e^−m is its complement.' },
      d: { mistake: 'Gave the chance of exactly one breakdown.', why: 'P(X = 1) = m e^−m; the question asks for none.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'For a Poisson variable X, P(X = 1) = P(X = 2). What is P(X = 0)?',
    tables: eTable([['1', '0.3679'], ['2', '0.1353']]),
    conventions: [E_NOTE, DP4],
    hints: ['Divide P(X = 2) by P(X = 1): e^−m cancels.', 'P(X = 2) ÷ P(X = 1) = m ÷ 2.'],
    working: [
      ['Ratio', 'm ÷ 2 = 1, so m = 2'],
      ['P(X = 0)', 'e^−2 = 0.1353'],
    ],
    explanation: 'P(X = 2) ÷ P(X = 1) = m ÷ 2 = 1 gives m = 2, so P(X = 0) = e^−2 = 0.1353.',
    options: ['0.3679', '0.8647', '0.2706', '0.1353'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the ratio of the two terms as m itself, so took m = 1.', why: 'The factorials do not cancel completely: 2! ÷ 1! = 2, so the ratio is m ÷ 2.', key: true },
      b: { mistake: 'Gave the chance of at least one, 1 − e^−2.', why: 'The question asks for P(X = 0) = e^−m.' },
      c: { mistake: 'Gave P(X = 1) = 2e^−2.', why: 'The question asks for P(X = 0).' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'The weights (in kg) of sacks of rice at a godown in Rewa are normally distributed with mean 60 and variance 25. At which two weights does the normal curve have its points of inflexion?',
    conventions: [],
    hints: ['The points of inflexion are at μ − σ and μ + σ.'],
    working: [
      ['Standard deviation', 'σ = √25 = 5'],
      ['Points of inflexion', '60 − 5 = 55 and 60 + 5 = 65'],
    ],
    explanation: 'The curve changes its bend one standard deviation either side of the mean: at 55 kg and 65 kg.',
    options: ['35 and 85', '55 and 65', '50 and 70', '45 and 75'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the variance in place of the standard deviation.', why: 'σ = √25 = 5, not 25.', key: true },
      c: { mistake: 'Went two standard deviations from the mean.', why: 'The bend changes at μ ± σ.' },
      d: { mistake: 'Gave the practical limits μ ± 3σ.', why: 'The bend changes at μ ± σ.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'The marks of candidates in an aptitude test are normally distributed with mean 40 and standard deviation 5. What is the probability that a candidate chosen at random scores more than 47 marks?',
    tables: zTable([['1.40', '0.4192']]),
    conventions: [Z_NOTE, DP4],
    hints: ['z = (47 − 40) ÷ 5.', 'The tail beyond z is 0.5 − the table area.'],
    working: [
      ['z', '(47 − 40) ÷ 5 = 1.40'],
      ['Tail', '0.5 − 0.4192 = 0.0808'],
    ],
    explanation: '47 is 1.4 standard deviations above the mean, and the tail beyond z = 1.4 is 0.5 − 0.4192 = 0.0808.',
    options: ['0.4192', '0.9192', '0.0808', '0.1616'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took the table area as the tail area.', why: 'The table gives the area from the mean to z = 1.4; the tail beyond it is 0.5 − 0.4192.', key: true },
      b: { mistake: 'Found the chance of scoring less than 47.', why: 'The question asks for more than 47, the small right tail.' },
      d: { mistake: 'Counted both tails.', why: 'Only scores above 47 are wanted, a single tail.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'The marks in a state-level test are normally distributed with mean 55 and standard deviation 8. The highest 10.03% of candidates win a scholarship. What is the lowest mark that wins one?',
    tables: zTable([['1.28', '0.3997'], ['1.30', '0.4032']]),
    conventions: [Z_NOTE, 'Give the answer correct to two decimal places.'],
    hints: ['The area between the mean and the cut-off is 0.5 − 0.1003.', 'Find that area in the table to get z, then use x = μ + zσ.'],
    working: [
      ['Area from the mean', '0.5 − 0.1003 = 0.3997, so z = 1.28'],
      ['Cut-off', '55 + 1.28 × 8 = 65.24'],
    ],
    explanation: 'The cut-off is 1.28 standard deviations above the mean: 55 + 1.28 × 8 = 65.24.',
    options: ['44.76', '58.20', '63.00', '65.24'],
    answer: 'd',
    errors: {
      a: { mistake: 'Went below the mean instead of above it.', why: 'The highest marks lie in the upper tail.', key: true },
      b: { mistake: 'Used the table area itself as z.', why: 'The area 0.3997 belongs to z = 1.28; it is z that multiplies σ.' },
      c: { mistake: 'Went one standard deviation above the mean.', why: 'The share 10.03% fixes z = 1.28, not 1.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A dairy in Udupi fills 1,000 packets of butter a day. The weights (in grams) are normally distributed with mean 500 and standard deviation 10. How many packets would you expect to weigh between 485 and 520 grams?',
    tables: zTable([['1.50', '0.4332'], ['2.00', '0.4772']]),
    conventions: [Z_NOTE, 'Give the answer to the nearest whole number.'],
    hints: ['z for 485 is −1.5 and z for 520 is 2.', 'The limits are on opposite sides of the mean: add the areas.'],
    working: [
      ['z values', '(485 − 500) ÷ 10 = −1.50; (520 − 500) ÷ 10 = 2.00'],
      ['Area', '0.4332 + 0.4772 = 0.9104'],
      ['Expected number', '1,000 × 0.9104 = 910.4, about 910'],
    ],
    explanation: 'The two areas from the mean add to 0.9104, so about 910 of the 1,000 packets.',
    options: ['910', '44', '90', '477'],
    answer: 'a',
    errors: {
      b: { mistake: 'Subtracted the two areas although the limits lie on opposite sides of the mean.', why: 'The mean lies between 485 and 520, so the two areas add.', key: true },
      c: { mistake: 'Counted the packets outside the two limits.', why: 'The question asks for those between them.' },
      d: { mistake: 'Found only the area from the mean up to 520 grams.', why: 'The packets from 485 grams up to the mean must be added.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: a day at a bulb factory'),
  cardsLevel(T, 2, 'Cards: formulas and slips'),
  questionLevel(T, 3, 'recognition', 'Know the shapes', 10, 0.8, {
    templateIds: ['Q23.normal-properties', 'Q23.normal-points-of-inflexion', 'Q23.binomial-mean', 'Q23.poisson-zero-from-variance'],
    handwrittenIds: hwIds(2, 3, 7),
  }),
  questionLevel(T, 4, 'practice', 'First probabilities', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(1, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Binomial and Poisson', 10, 0.7, {
    templateIds: [
      'Q23.binomial-at-least-one',
      'Q23.binomial-at-most',
      'Q23.binomial-mode',
      'Q23.poisson-at-most',
      'Q23.poisson-mean-from-ratio',
    ],
    handwrittenIds: hwIds(5, 6),
  }),
  questionLevel(T, 7, 'medium', 'Areas under the normal curve', 10, 0.7, {
    templateIds: [
      'Q23.normal-quartiles',
      'Q23.normal-qd-md-sd',
      'Q23.normal-between-either-side',
      'Q23.normal-between-same-side',
      'Q23.normal-two-tails',
    ],
    handwrittenIds: hwIds(8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(3, 8),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Theoretical distribution', definition: 'A probability distribution worked out from assumptions about how the values arise, rather than from observed frequencies.' },
  { term: 'Bernoulli trial', definition: 'A trial with only two results, success and failure, with the same chance of success each time.' },
  { term: 'Binomial distribution', definition: 'The distribution of the number of successes in n independent Bernoulli trials: P(X = r) = nCr pʳ qⁿ⁻ʳ.' },
  { term: 'Parameters', definition: 'The constants that fix a distribution: n and p for the binomial, m for the Poisson, μ and σ for the normal.' },
  { term: 'Poisson distribution', definition: 'The distribution of the count of rare events at a steady average rate m: P(X = r) = e^−m mʳ ÷ r!.' },
  { term: 'Fitting a distribution', definition: 'Choosing the parameters from observed data and working out the expected frequencies they give.' },
  { term: 'Normal distribution', definition: 'A continuous, bell-shaped, symmetric distribution fixed by its mean μ and standard deviation σ.' },
  { term: 'Standard normal variate', definition: 'z = (x − μ) ÷ σ, a normal variable with mean 0 and standard deviation 1.' },
  { term: 'Points of inflexion', definition: 'The two points, at μ − σ and μ + σ, where the normal curve changes from bending down to bending up.' },
  { term: 'Tail area', definition: 'The area under the curve beyond a value, on the far side from the mean; for a standard normal curve it is 0.5 − the table area.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U16',
    unitTitle: 'Theoretical Distributions',
    title: 'Theoretical distributions',
    summary:
      'The binomial distribution (probabilities, mean, variance and mode), the Poisson distribution (probabilities, mean equal to variance, fitting) and the normal distribution (properties, areas under the standard normal curve from a given table, points of inflexion and quartiles).',
    order: 23,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
