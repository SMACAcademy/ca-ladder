/**
 * Q22 Probability: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 conventions: outcomes are equally likely only when the question says so (fair
 * coins and dice, a well-shuffled pack, a ball drawn at random), draws are without replacement only
 * when stated, and answers are fractions in lowest terms or decimals to the places stated.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q22';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Sample spaces and classical probability',
    oneLiner: 'With equally likely outcomes, P(E) = favourable outcomes ÷ all outcomes; every probability lies from 0 to 1, and the probabilities of all outcomes add to 1.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c2',
    title: 'The addition theorem',
    oneLiner: 'P(A or B) = P(A) + P(B) − P(A and B); for mutually exclusive events the last term is 0.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c3',
    title: 'Conditional probability and multiplication',
    oneLiner: 'P(A and B) = P(A) × P(B | A): a condition cuts the sample space down to the outcomes it describes.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'Independent events',
    oneLiner: 'A and B are independent when P(A and B) = P(A) × P(B); the chance of at least one is 1 − P(none).',
    links: ['c3', 'c2'],
  },
  {
    id: 'c5',
    title: 'Two-stage problems and Bayes’ theorem',
    oneLiner: 'Add the paths to get the total probability; divide one path by that total to find where an outcome came from.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c6',
    title: 'Odds',
    oneLiner: 'Odds in favour a:b mean a chances for and b against, so the probability is a/(a + b); odds against put the chances against first.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c7',
    title: 'Expectation and variance',
    oneLiner: 'E(X) = Σ x × P(x) and V(X) = E(X²) − [E(X)]²; for Y = aX + b, E(Y) = aE(X) + b and V(Y) = a²V(X).',
    links: ['c1', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

/** Tree for the two-machine example: shares 0.6 and 0.4, defect rates 0.02 and 0.05, drawn in the text colour. */
function treeDiagram(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 210">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    '<line x1="24" y1="105" x2="104" y2="55"/>',
    '<line x1="24" y1="105" x2="104" y2="155"/>',
    '<line x1="126" y1="55" x2="206" y2="25"/>',
    '<line x1="126" y1="55" x2="206" y2="85"/>',
    '<line x1="126" y1="155" x2="206" y2="125"/>',
    '<line x1="126" y1="155" x2="206" y2="185"/>',
    '</g>',
    '<g fill="currentColor" font-size="13">',
    '<circle cx="20" cy="105" r="4"/>',
    '<text x="108" y="60">A</text>',
    '<text x="108" y="160">B</text>',
    '<text x="40" y="80">0.6</text>',
    '<text x="40" y="140">0.4</text>',
    '<text x="150" y="32">0.02</text>',
    '<text x="150" y="88">0.98</text>',
    '<text x="150" y="130">0.05</text>',
    '<text x="150" y="190">0.95</text>',
    '<text x="212" y="30">Defective: 0.012</text>',
    '<text x="212" y="90">Good: 0.588</text>',
    '<text x="212" y="130">Defective: 0.020</text>',
    '<text x="212" y="190">Good: 0.380</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q22:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Nisha’s tin holds 3 gold and 7 silver tokens. A player draws two tokens, one after the other, without putting the first back. What is the probability that both are gold?' },
    conventions: ['Every token is equally likely to be drawn.', 'A token drawn is not put back.', 'Options are fractions in their lowest terms.'],
    hints: ['After one gold token is drawn, 2 gold tokens remain among 9.'],
    working: [
      { title: 'First token', text: 'P(gold) = 3/10' },
      { title: 'Second token, given the first was gold', text: 'P(gold) = 2/9' },
      { title: 'Both', text: '3/10 × 2/9 = 6/90 = 1/15' },
    ],
    explanation: 'By the multiplication theorem, P(both gold) = 3/10 × 2/9 = 1/15.',
    options: [
      { id: 'a', text: '9/100' },
      { id: 'b', text: '3/10' },
      { id: 'c', text: '1/15' },
      { id: 'd', text: '7/15' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Treated the draws as if the first token were put back.', why: 'The first token stays out, so the second draw is from 9 tokens, 2 of them gold.', key: true },
      { value: 'b', mistake: 'Found the chance for the first draw only.', why: 'Both draws must be gold: multiply the two chances.' },
      { value: 'd', mistake: 'Found the probability of one gold and one silver.', why: 'Both tokens must be gold.' },
    ],
  },
  {
    id: 'lesson:Q22:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'At Nisha’s stall a player draws one token from the tin of 3 gold and 7 silver tokens. A gold token wins a prize worth ₹ 50 and a silver token one worth ₹ 10. What is the expected value of the prize?' },
    conventions: ['Every token is equally likely to be drawn.'],
    hints: ['Weight each prize by its probability: E = Σ prize × probability.'],
    working: [
      { title: 'Probabilities', text: 'gold 3/10 = 0.3; silver 7/10 = 0.7' },
      { title: 'Expected value', text: '0.3 × ₹ 50 + 0.7 × ₹ 10 = ₹ 15 + ₹ 7 = ₹ 22' },
    ],
    explanation: 'The expected prize weights each prize by its probability: 0.3 × ₹ 50 + 0.7 × ₹ 10 = ₹ 22.',
    options: [
      { id: 'a', text: '₹ 30' },
      { id: 'b', text: '₹ 22' },
      { id: 'c', text: '₹ 15' },
      { id: 'd', text: '₹ 60' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Averaged the two prizes and ignored the probabilities.', why: 'Silver tokens are more likely, so the ₹ 10 prize carries more weight.', key: true },
      { value: 'c', mistake: 'Counted only the gold prize.', why: 'The silver prize also adds 0.7 × ₹ 10 = ₹ 7.' },
      { value: 'd', mistake: 'Added the two prizes.', why: 'Only one prize is won in a draw; weight each by its probability.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Ten tokens in a tin**',
      'At a school fete, Nisha runs a stall with a tin of 10 tokens: 3 gold and 7 silver. A player shakes the tin and draws one token without looking. A gold token wins the big prize.',
      '',
      'Every token is equally likely to come out, and 3 of the 10 are gold, so the chance of a gold token is 3 in 10. That is classical probability: favourable outcomes divided by all the equally likely outcomes.',
      '',
      'Now a player draws two tokens, keeping the first out of the tin. If the first is gold, only 2 gold tokens are left among 9, so the second draw has a different chance. The first result changes the second: that is conditional probability, and it is why “without replacement” matters.',
      '',
      'Finally, Nisha wants to know what a prize costs on average. Gold prizes cost more but come out less often. Weighting each prize by its chance gives the expected value.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why “equally likely” must be checked**',
      'Two dice can total anything from 2 to 12, but those 11 totals are not equally likely. A total of 7 can be made 6 ways, a total of 2 only 1 way. Count the 36 ordered results (first die, second die), which are equally likely, not the 11 totals.',
      'The same care applies to coins: with 3 coins, “0, 1, 2 or 3 heads” are not equally likely; the 8 sequences such as HTH are.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the tin to the rules**',
      '• **Classical probability**: P(E) = favourable outcomes ÷ total outcomes, when all outcomes are equally likely.',
      '• **Axioms**: 0 ≤ P(E) ≤ 1 for every event; the probabilities of all the outcomes of a sample space add to 1; P(not E) = 1 − P(E).',
      '• **Addition theorem**: P(A ∪ B) = P(A) + P(B) − P(A ∩ B). For mutually exclusive events P(A ∩ B) = 0. For three events, add the singles, take away the pairs and add back the triple.',
      '• **Conditional probability**: P(A | B) = P(A ∩ B) ÷ P(B). **Multiplication theorem**: P(A ∩ B) = P(A) × P(B | A).',
      '• **Independent events**: P(A ∩ B) = P(A) × P(B). P(at least one) = 1 − P(none), and P(none) multiplies the chances of failing.',
      '• **Total probability and Bayes’ theorem**: P(D) = Σ P(source) × P(D | source); P(source | D) = P(source) × P(D | source) ÷ P(D).',
      '• **Odds**: odds in favour a:b give P = a/(a + b); odds against a:b give P = b/(a + b).',
      '• **Expectation and variance**: E(X) = Σ x × P(x); V(X) = E(X²) − [E(X)]²; E(aX + b) = aE(X) + b; V(aX + b) = a²V(X).',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Two fair dice: the 36 ordered results grouped by total',
      head: ['Total', 'Ordered results', 'Probability'],
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((s) => {
        const ways = 6 - Math.abs(s - 7);
        const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
        const d = g(ways, 36);
        return [String(s), String(ways), `${ways / d}/${36 / d}`];
      }),
    },
  },
  {
    type: 'diagram',
    svg: treeDiagram(),
    alt: 'Tree diagram. From the start, machine A has probability 0.6 and machine B 0.4. From A, defective 0.02 and good 0.98; from B, defective 0.05 and good 0.95. The end of each path shows its probability: A and defective 0.012, A and good 0.588, B and defective 0.020, B and good 0.380.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: where did the defective item come from?',
    steps: [
      { title: 'The facts', md: 'Machine A makes 60% of a factory’s output and machine B the other 40%. 2% of A’s items and 5% of B’s are defective. An item picked at random is defective. What is the probability that machine A made it?' },
      { title: 'The paths', md: 'A and defective: 0.6 × 0.02 = 0.012. B and defective: 0.4 × 0.05 = 0.020.' },
      { title: 'Total probability', md: 'P(defective) = 0.012 + 0.020 = 0.032.' },
      { title: 'Bayes’ theorem', md: 'P(A | defective) = 0.012 ÷ 0.032 = 12/32 = 3/8.' },
      { title: 'Check', md: 'Of every 1,000 items, 600 come from A (12 defective) and 400 from B (20 defective). Of the 32 defectives, 12 are from A: 12/32 = 3/8.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why independent is not the same as mutually exclusive**',
      'Mutually exclusive events cannot happen together: P(A ∩ B) = 0. Independent events do not affect each other’s chances: P(A ∩ B) = P(A) × P(B).',
      'If two events each have a chance above 0 and cannot happen together, then knowing one happened tells you the other did not, so they are not independent. Check the product before calling events independent.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q22.card-${String(n).padStart(2, '0')}`,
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
    'Classical probability',
    'When every outcome of an experiment is equally likely, P(E) = number of favourable outcomes ÷ total number of outcomes.',
    'Three fair coins give 8 equally likely sequences; exactly 2 heads happens in HHT, HTH and THH, so P = 3/8.',
    'Treating unequal results as equally likely, such as the 4 possible numbers of heads or the 11 totals of two dice.',
  ),
  card(
    2,
    'c1',
    'Axioms of probability',
    'Every probability lies from 0 to 1, the probabilities of all the outcomes add to 1, and P(not E) = 1 − P(E).',
    'A spinner with P(red) = 0.25, P(green) = 0.40 and P(blue) = 0.35 is a valid assignment: each lies from 0 to 1 and the total is 1.',
    'Accepting a set of values that are each between 0 and 1 but add to more or less than 1.',
  ),
  card(
    3,
    'c2',
    'Addition theorem',
    'P(A ∪ B) = P(A) + P(B) − P(A ∩ B). The overlap is counted in both P(A) and P(B), so it is taken away once.',
    'One card from 52: P(king or heart) = 4/52 + 13/52 − 1/52 = 16/52 = 4/13.',
    'Adding P(A) and P(B) without taking away the overlap.',
  ),
  card(
    4,
    'c2',
    'Mutually exclusive and exhaustive',
    'Mutually exclusive events cannot happen together, so P(A ∪ B) = P(A) + P(B). Exhaustive events cover every outcome, so at least one must happen.',
    'One card: “a king” and “a queen” are mutually exclusive, so P(king or queen) = 4/52 + 4/52 = 2/13.',
    'Taking away an overlap that cannot happen, or adding events that do overlap.',
  ),
  card(
    5,
    'c3',
    'Conditional probability',
    'P(A | B) = P(A ∩ B) ÷ P(B). The condition B cuts the sample space down to the outcomes in B.',
    'Two dice total 8: the results are (2, 6), (3, 5), (4, 4), (5, 3), (6, 2), so P(doublet | total 8) = 1/5.',
    'Dividing by P(A) instead of P(B), or ignoring the condition altogether.',
  ),
  card(
    6,
    'c3',
    'Multiplication theorem',
    'P(A ∩ B) = P(A) × P(B | A). Without replacement, the second chance is worked out from what is left.',
    'Two cards without replacement: P(both aces) = 4/52 × 3/51 = 1/221.',
    'Using the first draw’s chance again for the second draw, as if the card were put back.',
  ),
  card(
    7,
    'c4',
    'Independent events',
    'A and B are independent when P(A ∩ B) = P(A) × P(B): one happening does not change the chance of the other.',
    'P(A) = 0.4 and P(B) = 0.5 with A and B independent: P(both) = 0.20 and P(A ∪ B) = 0.4 + 0.5 − 0.20 = 0.70.',
    'Confusing independent events with mutually exclusive ones.',
  ),
  card(
    8,
    'c4',
    'At least one',
    'P(at least one) = 1 − P(none). For independent tries, P(none) multiplies the chances of failing.',
    'A shooter hits with probability 1/4 on each of 3 independent shots: P(at least one hit) = 1 − (3/4)³ = 37/64.',
    'Adding the chances (3 × 1/4 = 3/4), which counts the cases with two or more hits more than once.',
  ),
  card(
    9,
    'c5',
    'Total probability',
    'When an item can arrive by several paths, P(D) = Σ P(path) × P(D | path).',
    'Machines making 60% and 40% of output with 2% and 5% defective: P(defective) = 0.012 + 0.020 = 0.032.',
    'Averaging the defect rates without weighting them by the shares of output.',
  ),
  card(
    10,
    'c5',
    'Bayes’ theorem',
    'P(source | D) = P(source) × P(D | source) ÷ P(D): one path divided by the total of all paths.',
    'In the same factory, a defective item came from the first machine with probability 0.012 ÷ 0.032 = 3/8.',
    'Comparing the defect rates and ignoring the shares, or giving P(D | source) instead of P(source | D).',
  ),
  card(
    11,
    'c6',
    'Odds to probability',
    'Odds in favour a:b give P = a/(a + b). Odds against a:b give P = b/(a + b).',
    'Odds against a team winning are 5:3, so the probability that it wins is 3/8.',
    'Reading odds against as odds in favour, or taking a/b itself as the probability.',
  ),
  card(
    12,
    'c6',
    'Probability to odds',
    'If P(E) = m/n, then there are m chances for and n − m against: odds in favour m:(n − m), odds against (n − m):m.',
    'P(E) = 3/10 gives odds in favour 3:7 and odds against 7:3.',
    'Writing the probability itself as a ratio, such as 3:10.',
  ),
  card(
    13,
    'c7',
    'Expected value',
    'E(X) = Σ x × P(X = x): each value weighted by its probability. In a game, use the net result of each outcome.',
    'A ₹ 12 game pays ₹ 60 on a six: expected net gain = 1/6 × ₹ 60 − ₹ 12 = −₹ 2, a loss of ₹ 2 a play.',
    'Averaging the values without their probabilities, or leaving out the fee.',
  ),
  card(
    14,
    'c7',
    'Variance and a linear change',
    'V(X) = E(X²) − [E(X)]². For Y = aX + b: E(Y) = aE(X) + b, V(Y) = a²V(X), SD(Y) = |a| × SD(X).',
    'X takes 1, 2, 3 with probabilities 0.2, 0.5, 0.3: E(X) = 2.1, E(X²) = 4.9, V(X) = 4.9 − 4.41 = 0.49. Then V(3X + 5) = 9 × 0.49 = 4.41.',
    'Taking away E(X) instead of its square, or adding the constant b to the variance.',
  ),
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

const FRACTIONS = 'Options are fractions in their lowest terms.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Imran tosses two fair coins together. What is the probability of getting exactly one head?',
    conventions: ['The coins are fair.', FRACTIONS],
    hints: ['List the ordered results: HH, HT, TH, TT.'],
    working: [
      ['Sample space', 'HH, HT, TH, TT: 4 equally likely results'],
      ['Favourable', 'HT and TH: 2 results, so P = 2/4 = 1/2'],
    ],
    explanation: 'Exactly one head happens in HT and TH, 2 of the 4 equally likely results: 1/2.',
    options: ['1/3', '1/2', '1/4', '3/4'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took “two heads, one head, no head” as three equally likely results.', why: 'One head can happen in two ways, HT and TH, so it is twice as likely as two heads.', key: true },
      c: { mistake: 'Counted only HT.', why: 'TH also gives exactly one head.' },
      d: { mistake: 'Found the probability of at least one head.', why: 'HH has two heads, not exactly one.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Which of these numbers cannot be the probability of an event?',
    conventions: [],
    hints: ['A probability lies from 0 to 1, both ends included.'],
    working: [['Rule', 'An impossible event has probability 0 and a certain event probability 1; nothing lies outside 0 to 1.']],
    explanation: '7/5 is greater than 1, so it cannot be a probability; 0, 1 and 3/7 all lie from 0 to 1.',
    options: ['0', '3/7', '7/5', '1'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought a probability cannot be 0.', why: 'An impossible event, such as a total of 13 on two dice, has probability 0.', key: true },
      b: { mistake: 'Picked a value that lies between 0 and 1.', why: 'Any value from 0 to 1 can be a probability.' },
      d: { mistake: 'Thought a probability cannot be 1.', why: 'A certain event, such as a total of at most 12 on two dice, has probability 1.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Lakshmi draws one card at random from a well-shuffled pack of 52 playing cards. What is the probability that it is a king or a queen?',
    conventions: ['A pack has 4 kings and 4 queens.', FRACTIONS],
    hints: ['Can one card be both a king and a queen?'],
    working: [
      ['Mutually exclusive', 'No card is both, so nothing is taken away.'],
      ['Addition theorem', '4/52 + 4/52 = 8/52 = 2/13'],
    ],
    explanation: '“King” and “queen” are mutually exclusive, so the probabilities simply add: 2/13.',
    options: ['7/52', '1/169', '1/13', '2/13'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took away an overlap that cannot happen.', why: 'No card is both a king and a queen, so P(king ∩ queen) = 0.', key: true },
      b: { mistake: 'Multiplied the two probabilities.', why: '“Or” for mutually exclusive events means add.' },
      c: { mistake: 'Counted only the kings.', why: 'A queen also counts.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'The odds in favour of Sneha winning a debate are 3:5. What is the probability that Sneha wins?',
    conventions: [FRACTIONS],
    hints: ['Odds in favour 3:5 mean 3 chances for and 5 against.'],
    working: [['Chances', '3 for, 5 against: 8 in all, so P = 3/8']],
    explanation: '3 favourable chances out of 3 + 5 = 8 give a probability of 3/8.',
    options: ['3/5', '3/8', '5/8', '1/8'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the odds ratio itself as the probability.', why: 'A probability divides by all 8 chances, not by the 5 against.', key: true },
      c: { mistake: 'Read the odds in favour as odds against.', why: 'In odds in favour, the first number counts the chances for the event.' },
      d: { mistake: 'Counted only one favourable chance.', why: 'There are 3 chances for the event.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'A box of 12 pens has 4 that do not write. Ritu takes two pens, one after the other, without putting the first back. What is the probability that neither pen writes?',
    conventions: ['Every pen is equally likely to be taken.', FRACTIONS],
    hints: ['After one faulty pen is taken, 3 faulty pens remain among 11.'],
    working: [
      ['First pen', '4/12'],
      ['Second pen, given the first is faulty', '3/11'],
      ['Both', '4/12 × 3/11 = 12/132 = 1/11'],
    ],
    explanation: 'By the multiplication theorem, P(both faulty) = 4/12 × 3/11 = 1/11.',
    options: ['1/11', '1/9', '1/3', '19/33'],
    answer: 'a',
    errors: {
      b: { mistake: 'Treated the second draw as if the first pen were put back.', why: 'The first pen stays out, so the second draw is from 11 pens, 3 of them faulty.', key: true },
      c: { mistake: 'Found the chance for the first pen only.', why: 'Both pens must be faulty: multiply the two chances.' },
      d: { mistake: 'Found the probability that at least one pen is faulty.', why: 'Neither pen writes means both are faulty.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'A and B are independent events with P(A) = 0.4 and P(B) = 0.5. What is the probability that neither A nor B happens?',
    conventions: ['Give the probability as a decimal to two places.'],
    hints: ['If A and B are independent, so are “not A” and “not B”.'],
    working: [
      ['Chances of not happening', '1 − 0.4 = 0.6; 1 − 0.5 = 0.5'],
      ['Neither', '0.6 × 0.5 = 0.30'],
    ],
    explanation: 'Neither happens with probability (1 − 0.4)(1 − 0.5) = 0.30, which also equals 1 − P(A ∪ B) = 1 − 0.70.',
    options: ['0.10', '0.80', '0.30', '0.70'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took both probabilities from 1 without allowing for the overlap.', why: 'P(A ∩ B) = 0.20 is taken away twice that way; neither = 1 − (0.4 + 0.5 − 0.20).', key: true },
      b: { mistake: 'Took “neither” as “not both”.', why: '1 − P(A ∩ B) = 0.80 includes the cases in which just one happens.' },
      d: { mistake: 'Found P(A ∪ B).', why: 'Neither is the complement of the union.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Bag I has 3 red and 1 white ball; Bag II has 2 red and 4 white balls. A fair coin decides the bag: heads for Bag I, tails for Bag II. One ball is drawn at random from the chosen bag. What is the probability that it is red?',
    conventions: ['Every ball in the chosen bag is equally likely to be drawn.', FRACTIONS],
    hints: ['Add the two paths: through Bag I and through Bag II.'],
    working: [
      ['Through Bag I', '1/2 × 3/4 = 3/8'],
      ['Through Bag II', '1/2 × 2/6 = 1/6'],
      ['Total', '3/8 + 1/6 = 9/24 + 4/24 = 13/24'],
    ],
    explanation: 'By total probability, P(red) = 1/2 × 3/4 + 1/2 × 1/3 = 13/24.',
    options: ['1/2', '1/4', '3/8', '13/24'],
    answer: 'd',
    errors: {
      a: { mistake: 'Pooled the two bags: 5 red out of 10 balls.', why: 'The bags have different sizes and each is chosen half the time, so the paths must be weighted separately.', key: true },
      b: { mistake: 'Multiplied the two chances of red.', why: 'Only one bag is used; add the two paths.' },
      c: { mistake: 'Counted only the path through Bag I.', why: 'A red ball can also come from Bag II.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'X takes the values 1, 2 and 3 with probabilities 0.2, 0.5 and 0.3. What is the variance of X?',
    conventions: ['Give the answer to two decimal places.'],
    hints: ['V(X) = E(X²) − [E(X)]².'],
    working: [
      ['E(X)', '1 × 0.2 + 2 × 0.5 + 3 × 0.3 = 2.10'],
      ['E(X²)', '1 × 0.2 + 4 × 0.5 + 9 × 0.3 = 4.90'],
      ['V(X)', '4.90 − 2.10² = 4.90 − 4.41 = 0.49'],
    ],
    explanation: 'V(X) = E(X²) − [E(X)]² = 4.90 − 4.41 = 0.49.',
    options: ['0.49', '2.80', '4.90', '0.70'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took away E(X) instead of [E(X)]².', why: 'The mean is squared before it is taken away: 4.90 − 4.41.', key: true },
      c: { mistake: 'Gave E(X²).', why: 'The square of the mean must be taken away.' },
      d: { mistake: 'Gave the standard deviation.', why: 'The standard deviation is the square root of the variance: √0.49 = 0.70.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c5',
    difficulty: 'complex',
    text: 'An assembler buys chips from two suppliers. Supplier P sends 70% of the chips, of which 1% are faulty; supplier Q sends the rest, of which 4% are faulty. A chip picked at random is faulty. What is the probability that it came from supplier Q?',
    conventions: [FRACTIONS],
    hints: ['Find each path to a faulty chip, then divide Q’s path by the total.'],
    working: [
      ['Paths', 'P: 0.7 × 0.01 = 0.007; Q: 0.3 × 0.04 = 0.012'],
      ['P(faulty)', '0.007 + 0.012 = 0.019'],
      ['Bayes’ theorem', '0.012 ÷ 0.019 = 12/19'],
    ],
    explanation: 'Of all faulty chips, the share from Q is 0.012 ÷ 0.019 = 12/19.',
    options: ['4/5', '3/10', '12/19', '3/250'],
    answer: 'c',
    errors: {
      a: { mistake: 'Compared the faulty rates, 4% and 1%, and ignored the shares.', why: 'Q sends only 30% of the chips, so its rate must be weighted by that share.', key: true },
      b: { mistake: 'Gave Q’s share of all chips.', why: 'Knowing the chip is faulty changes the chances: weight each share by its faulty rate.' },
      d: { mistake: 'Gave P(Q and faulty) without dividing by P(faulty).', why: 'Divide by the total probability of a faulty chip, 0.019.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'A game costs ₹ 20 a turn. Two fair coins are tossed; two heads win a prize of ₹ 50, and anything else wins nothing. What is a player’s expected net gain per turn?',
    conventions: ['The coins are fair.', 'The fee is paid on every turn and is not returned.'],
    hints: ['P(two heads) = 1/4.', 'Expected net gain = expected prize − fee.'],
    working: [
      ['Expected prize', '1/4 × ₹ 50 = ₹ 12.50'],
      ['Net gain', '₹ 12.50 − ₹ 20 = −₹ 7.50, a loss of ₹ 7.50'],
    ],
    explanation: 'The expected prize of ₹ 12.50 is less than the ₹ 20 fee, so a player expects to lose ₹ 7.50 a turn.',
    options: ['A gain of ₹ 12.50', 'A loss of ₹ 2.50', 'A loss of ₹ 7.50', 'A gain of ₹ 5.00'],
    answer: 'c',
    errors: {
      a: { mistake: 'Left out the fee.', why: 'The ₹ 20 fee is paid on every turn, win or lose.', key: true },
      b: { mistake: 'Took the fee away only when the player loses.', why: 'The fee is paid on every turn, so a win nets ₹ 50 − ₹ 20.' },
      d: { mistake: 'Treated winning and losing as equally likely.', why: 'Two heads happen with probability 1/4, not 1/2.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: ten tokens in a tin'),
  cardsLevel(T, 2, 'Cards: rules and slips'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    templateIds: ['Q22.axiom-valid-assignment', 'Q22.independent-or-exclusive', 'Q22.odds-to-probability', 'Q22.probability-to-odds'],
    handwrittenIds: hwIds(1, 2, 4),
  }),
  questionLevel(T, 4, 'practice', 'First counts', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(3),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Counting with conditions', 10, 0.7, {
    templateIds: [
      'Q22.fifty-three-days',
      'Q22.divisible-either',
      'Q22.survey-two-activities',
      'Q22.conditional-two-way-table',
      'Q22.two-cards-no-replacement',
      'Q22.dice-given-total',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'Independence, two stages and expectation', 10, 0.7, {
    templateIds: [
      'Q22.independent-union',
      'Q22.at-least-one-solves',
      'Q22.at-least-one-success-in-tries',
      'Q22.independent-or-exclusive',
      'Q22.total-probability',
      'Q22.variance-from-table',
      'Q22.game-expected-gain',
      'Q22.expectation-unknown-k',
    ],
    handwrittenIds: hwIds(6, 7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(7, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Random experiment', definition: 'An experiment whose result cannot be predicted in advance, though all its possible results are known.' },
  { term: 'Sample space', definition: 'The set of all possible outcomes of a random experiment.' },
  { term: 'Event', definition: 'A set of outcomes of an experiment; it happens when the outcome is one of them.' },
  { term: 'Equally likely outcomes', definition: 'Outcomes none of which is expected to happen more often than another.' },
  { term: 'Mutually exclusive events', definition: 'Events that cannot happen together, so P(A ∩ B) = 0.' },
  { term: 'Exhaustive events', definition: 'Events that together cover every outcome, so at least one of them must happen.' },
  { term: 'Complementary event', definition: 'The event “not E”, which happens exactly when E does not; P(not E) = 1 − P(E).' },
  { term: 'Conditional probability', definition: 'The probability of an event given that another event has happened: P(A | B) = P(A ∩ B) ÷ P(B).' },
  { term: 'Independent events', definition: 'Events for which P(A ∩ B) = P(A) × P(B), so one happening does not change the chance of the other.' },
  { term: 'Odds', definition: 'A ratio of chances for an event to chances against it (odds in favour), or the other way round (odds against).' },
  { term: 'Random variable', definition: 'A quantity whose value is set by the outcome of a random experiment, such as the number of heads in three tosses.' },
  { term: 'Expected value', definition: 'The probability-weighted average of the values of a random variable: E(X) = Σ x × P(x).' },
  { term: 'Variance', definition: 'The probability-weighted average of the squared deviations from the mean: V(X) = E(X²) − [E(X)]².' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U15',
    unitTitle: 'Probability',
    title: 'Probability',
    summary:
      'Classical and axiomatic probability, the addition and multiplication theorems, conditional probability, independent events, two-stage problems and Bayes’ theorem, odds, and the expected value and variance of a discrete random variable.',
    order: 22,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
