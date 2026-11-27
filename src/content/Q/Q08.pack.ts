/**
 * Q08 Permutations: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). It teaches counting where order matters, up to the point where order stops mattering;
 * choosing without order belongs to the next topic.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q08';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The two counting rules',
    oneLiner: 'Doing one thing and then another multiplies the ways; doing one thing or another adds them.',
    links: ['c3', 'c2'],
  },
  {
    id: 'c2',
    title: 'Factorials',
    oneLiner: 'n! is the product of the whole numbers from 1 to n, with 0! taken as 1; factorials cancel down to the factors between them.',
    links: ['c3'],
  },
  {
    id: 'c3',
    title: 'Permutations: nPr',
    oneLiner: 'nPr counts the ways of arranging r of n different things in order: n!/(n − r)!, a product of r falling factors, with r no more than n.',
    links: ['c1', 'c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'A particular thing placed, used or left out',
    oneLiner: 'Settle the condition first: a thing left out leaves (n − 1)Pr; a thing always used gives r × (n − 1)P(r − 1).',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Together, apart and alternating',
    oneLiner: 'Tie things that stay together into one item; things kept apart go in the gaps, or come from all minus together.',
    links: ['c4', 'c7', 'c9'],
  },
  {
    id: 'c6',
    title: 'Repetition and alike things',
    oneLiner: 'With repeats allowed, r places from n things give n^r; with alike things, n! is divided by the factorial of each repeat count.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c7',
    title: 'Words from letters',
    oneLiner: 'A word is any arrangement of letters; vowels can be tied together, sent to set places, or a word can be placed in dictionary order.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c8',
    title: 'Numbers from digits',
    oneLiner: 'Fill the restricted place first: the first digit cannot be 0, an even number ends in an even digit, and a limit fixes the first digit.',
    links: ['c3', 'c1'],
  },
  {
    id: 'c9',
    title: 'Circular permutations',
    oneLiner: 'n different things around a circle arrange in (n − 1)! ways; when a circle can be turned over, as with a necklace, the count is ½(n − 1)!.',
    links: ['c3', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q08:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: '8 runners reach the final. In how many ways can the gold, silver and bronze medals be won?' },
    conventions: ['One runner wins one medal, and there are no ties.'],
    hints: ['The gold has 8 possible winners. How many are left for the silver?'],
    working: [{ title: '8P3', text: '8 × 7 × 6 = 336' }],
    explanation: 'Each medal awarded leaves one runner fewer, so the count is 8 × 7 × 6 = 336.',
    options: [
      { id: 'a', text: '336' },
      { id: 'b', text: '512' },
      { id: 'c', text: '56' },
      { id: 'd', text: '24' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Let one runner win more than one medal.', why: 'A runner who has won a medal is out of the running for the others.', key: true },
      { value: 'c', mistake: 'Filled only two medals.', why: 'There are three medals, so the product has three factors.' },
      { value: 'd', mistake: 'Multiplied the runners by the medals.', why: 'The number of possible winners falls by one with each medal.' },
    ],
  },
  {
    id: 'lesson:Q08:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c5',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: '6 friends stand in a row. Two of them must stand next to each other. How many arrangements are possible?' },
    conventions: ['All the friends are different, and a different order is a different arrangement.'],
    hints: ['Tie the two together: there are 5 items to arrange.', 'The two can swap inside the tie.'],
    working: [
      { title: 'Items', text: '5! = 120' },
      { title: 'Swap', text: '120 × 2 = 240' },
    ],
    explanation: 'The pair is one item, so 5 items arrange in 120 ways, and the pair has 2 orders: 240.',
    options: [
      { id: 'a', text: '720' },
      { id: 'b', text: '120' },
      { id: 'c', text: '240' },
      { id: 'd', text: '480' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Ignored the condition.', why: '6! includes rows with the two apart.' },
      { value: 'b', mistake: 'Forgot that the two can swap.', why: 'The pair can stand in 2 orders, so multiply by 2.', key: true },
      { value: 'd', mistake: 'Counted the rows with the two apart.', why: 'That is the opposite condition: 720 − 240.' },
    ],
  },
];

/** Seniors with gaps: four people leave five gaps. */
function gapsDiagram(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 130">',
    '<g fill="currentColor" font-size="14" text-anchor="middle">',
    '<text x="170" y="22">4 people in a row leave 5 gaps</text>',
    ...[80, 140, 200, 260].map((x, i) => `<text x="${x}" y="72">S${i + 1}</text>`),
    ...[50, 110, 170, 230, 290].map((x, i) => `<text x="${x}" y="110">${i + 1}</text>`),
    '</g>',
    '<g stroke="currentColor" stroke-width="1.5" fill="none">',
    ...[50, 110, 170, 230, 290].map((x) => `<line x1="${x}" y1="92" x2="${x}" y2="60"/>`),
    '</g>',
    '</svg>',
  ].join('');
}

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Who runs which leg?**',
      'Nisha coaches a college relay team. Four runners turn up for the four legs of the race: Tara, Uday, Veena and Wasim. They ask for one fixed order, but Nisha wants to try every order in practice first. How many practice days would that take?',
      '',
      'For the first leg, any of the four can run. Once that runner is chosen, three are left for the second leg, then two for the third, and the last runner has no choice at all. Every first choice opens three second choices, and each of those opens two more.',
      '',
      'The answer is twenty-four orders, far more than most people would guess. Listing them would be slow and easy to get wrong, so this topic counts arrangements without listing them. The word for such an arrangement, where order matters, is a permutation.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the choices multiply, and why order is the test**',
      'Each choice of the first runner is followed by every choice of the second, so the branches multiply: 4 × 3 × 2 × 1. If the choices were alternatives, with only one of them used, they would add instead.',
      'Order is the test for this topic. Tara first and Uday second is a different result from Uday first and Tara second, so both are counted. When only the group matters and not the order, a smaller count is needed, and that is the next topic.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Multiplication rule** (AND): m ways, and then n ways, gives m × n. **Addition rule** (OR): m ways or n ways gives m + n.',
      '• **Factorial**: n! = n × (n − 1) × ... × 2 × 1, and 0! = 1, which keeps nPn = n!/0! equal to n!.',
      '• **Permutations**: nPr = n(n − 1)...(n − r + 1) = n!/(n − r)!, with exactly r factors and r no more than n. Also nPn = n!, and nPr = (n − 1)Pr + r × (n − 1)P(r − 1).',
      '• **A particular thing**: never used gives (n − 1)Pr; always used gives r × (n − 1)P(r − 1).',
      '• **Together**: tie them into one item, then arrange inside the tie. **Never together** (two things): all − together. **No two together**: use the gaps.',
      '• **Repeats allowed**: r places from n things gives n^r. **Alike things**: n!/(n₁! n₂! n₃! ...).',
      '• **Circle**: (n − 1)!. **Necklace or garland**, or seatings judged only by the two neighbours: ½(n − 1)!.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which count fits? Five things, three places',
      head: ['Situation', 'Formula', 'Count'],
      rows: [
        ['Different things, no repeats', '5P3', '60'],
        ['Repeats allowed', '5^3', '125'],
        ['A particular thing never used', '4P3', '24'],
        ['A particular thing always used', '3 × 4P2', '36'],
        ['All five in a row', '5!', '120'],
        ['All five around a table', '4!', '24'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'diagram',
    svg: gapsDiagram(),
    alt: 'Four people S1, S2, S3 and S4 stand in a row. Five numbered lines mark the gaps: one before S1, one between each pair of neighbours, and one after S4. People who must not stand side by side go in different gaps.',
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: numbers from digits, with zero',
    steps: [
      { title: 'The question', md: 'How many three-digit numbers can be formed from 0, 2, 5, 7, 9, with no digit repeated?' },
      { title: 'Fill the restricted place first', md: 'The first place cannot be 0, so it has 4 choices.' },
      { title: 'Fill the next place', md: '0 is allowed now. One digit is used, so 4 digits are left.' },
      { title: 'Fill the last place', md: 'Two digits are used, so 3 are left.' },
      { title: 'Multiply', md: '4 × 4 × 3 = 48.' },
      { title: 'Check', md: 'All arrangements are 5P3 = 60. Those starting with 0 are 4P2 = 12. 60 − 12 = 48. Correct.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a circle has fewer arrangements than a row, and why alike things divide**',
      'Take A, B, C, D around a table. Turning everyone one seat gives the same seating, yet as a row ABCD, DABC, CDAB and BCDA look different. Each seating of n people appears as n rows, so a circle has n! ÷ n = (n − 1)! seatings.',
      'Alike things work the same way. If two letters are the same, swapping them changes nothing, so each real word was counted 2! times in n!. Dividing by the factorial of each repeat count removes those false differences.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q08.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Multiplication rule of counting', 'If one thing can be done in m ways and then a second in n ways, both together can be done in m × n ways. AND means multiply.', '4 shirts and 3 trousers: 4 × 3 = 12 outfits.', 'Adding 4 + 3 when both a shirt and trousers are worn.'),
  card(2, 'c1', 'Addition rule of counting', 'If one job can be done in m ways or another in n ways, and only one is done, there are m + n ways. OR means add.', '5 trains or 3 buses for one journey: 5 + 3 = 8 ways.', 'Multiplying 5 × 3 when only one service is taken.'),
  card(3, 'c2', 'Factorial n!', 'n! is the product of all the whole numbers from 1 to n. By definition 0! = 1.', '5! = 120, and 0! = 1.', 'Taking 0! as 0, which makes nPn impossible to work out.'),
  card(4, 'c2', 'Cancelling factorials', 'Write the larger factorial down to the smaller one and cancel. a! ÷ b! is the product of the numbers from a down to b + 1.', '11! ÷ 8! = 11 × 10 × 9 = 990.', 'Subtracting to get 3!, or keeping 8 as a factor.'),
  card(5, 'c3', 'Permutation', 'A permutation is an arrangement of some or all of a set of things in which order counts. Swapping two things gives a different permutation.', 'Asha and Binu as captain and vice-captain: 2 permutations, because the reverse is a different result.', 'Counting a swap as the same arrangement.'),
  card(6, 'c3', 'The formula nPr', 'nPr = n(n − 1)...(n − r + 1) = n!/(n − r)!, with exactly r factors. n is a positive whole number and r runs from 0 to n.', '9P3 = 9 × 8 × 7 = 504; also 9!/6!.', 'Writing r + 1 factors, or using n^r when repeats are not allowed.'),
  card(7, 'c3', 'Splitting nPr by one particular thing', 'nPr = (n − 1)Pr + r × (n − 1)P(r − 1): arrangements without a particular thing plus arrangements with it.', '6P3 = 60 + 3 × 20 = 120.', 'Leaving out the multiplier r on the second part.'),
  card(8, 'c4', 'A particular thing never used', 'Set it aside: r places from n − 1 things, so (n − 1)Pr.', '4 places from 9 things, one never used: 8P4 = 1,680.', 'Using nPr and ignoring the condition.'),
  card(9, 'c4', 'A particular thing always used', 'It can take any of r places; the others fill from n − 1 things: r × (n − 1)P(r − 1).', '3 places from 7 things, one always used: 3 × 6P2 = 90.', 'Writing (n − 1)P(r − 1) and forgetting the r places it can take.'),
  card(10, 'c5', 'Things that stay together', 'Tie them into one item, arrange the items, then multiply by the arrangements inside the tie. If the order inside the tie is fixed, nothing is multiplied.', '8 people, 3 together: 6! × 3! = 4,320.', 'Forgetting the arrangements inside the tie.'),
  card(11, 'c5', 'Two things never together', 'All arrangements minus those with the two together: n! − 2 × (n − 1)! = (n − 2) × (n − 1)!.', '7 books, two kept apart: 5 × 6! = 3,600.', 'Stopping at the together count, 2 × 6!.'),
  card(12, 'c5', 'No two of a group side by side', 'Arrange the others first, then put the group in the gaps. m things leave m + 1 gaps, counting both ends.', '5 clerks and 2 managers kept apart: 5! × 6P2 = 3,600.', 'Counting only the gaps between people and leaving out the two ends.'),
  card(13, 'c5', 'Two groups alternating in a row', 'Equal groups: 2 × a! × a!, as either group can start. One group larger by one: a! × b!, as the larger group must take both ends.', '3 and 3: 2 × 6 × 6 = 72. 4 and 3: 24 × 6 = 144.', 'Doubling when the groups differ by one.'),
  card(14, 'c6', 'Repetition allowed', 'r places, each filled from all n things, give n^r arrangements.', '4-digit code from 6 digits, repeats allowed: 6^4 = 1,296.', 'Swapping to r^n, or using nPr.'),
  card(15, 'c6', 'Things that are alike', 'n things with n₁ alike of one kind, n₂ of another, and so on: n!/(n₁! n₂! ...). Divide once for each kind repeated.', '2 red, 3 blue and 1 green flag: 6!/(2! 3!) = 60.', 'Using n!, or dividing for only one of the repeats.'),
  card(16, 'c7', 'Vowels together in a word', 'Treat the vowels as one block, arrange the block with the consonants, then arrange the vowels inside it.', 'PUNJAB: U and A as a block, 5! × 2! = 240.', 'Forgetting the order inside the block.'),
  card(17, 'c7', 'A word’s place in dictionary order', 'At each place, count the unused letters that come earlier in the alphabet and multiply by the factorial of the places after it. Add these up, then add 1.', 'BEAD in the letters A, B, D, E: 1 × 3! + 2 × 2! + 0 + 0 = 10 words before it, so number 11.', 'Forgetting the final 1 for the word itself.'),
  card(22, 'c7', 'Arranged or rearranged', 'The count of arrangements includes the word as written. If a question says rearranged, the word as written is not counted, so take away 1.', 'NOIDA: 5! = 120 arrangements, so 119 rearrangements.', 'Giving 120 when the question says rearranged.'),
  card(18, 'c8', 'Zero among the digits', 'Fill the first place first, because it cannot be 0. The later places may use 0.', '3-digit numbers from 0, 1, 2, 3, 4, no repeats: 4 × 4 × 3 = 48.', 'Using 5P3, which counts strings that start with 0.'),
  card(19, 'c8', 'Sum of all the numbers from given digits', 'With n digits and no zero, each digit sits in each place (n − 1)! times. Sum = (n − 1)! × sum of digits × 11...1 (n ones).', 'Digits 1, 2, 4: 2! × 7 × 111 = 1,554.', 'Using n! as the number of times, or leaving out the place values.'),
  card(20, 'c9', 'Circular permutations', 'n different things around a circle arrange in (n − 1)! ways, because turning the circle gives the same arrangement.', '6 people at a round table: 5! = 120.', 'Using n!, the count for a row.'),
  card(21, 'c9', 'Necklaces and same neighbours', 'When an order and its reverse are the same, as with a necklace, the count is ½(n − 1)!. The same holds for seatings judged only by each person’s two neighbours.', '7 different beads: ½ × 6! = 360.', 'Halving for a table where clockwise and anticlockwise count as different.'),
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

const ROW = 'All are different, and a different order is a different arrangement.';
const ROUND = 'Turning the whole table gives the same seating. Clockwise and anticlockwise orders count as different.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'A canteen menu has 7 snacks. Asha buys one at the morning break and a different one at lunch. In how many ways can the two snacks be bought?',
    conventions: ['The morning snack and the lunch snack are counted in that order.'],
    hints: ['Morning AND lunch: multiply.', 'After the morning snack, how many are left to choose from at lunch?'],
    working: [
      ['Morning', '7 snacks'],
      ['Lunch', '6 snacks'],
      ['Both', '7 × 6 = 42'],
    ],
    explanation: 'The lunch snack cannot be the morning snack, so the count is 7 × 6 = 42.',
    options: ['13', '42', '49', '14'],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the choices for the two breaks.', why: 'Both snacks are bought, so the choices multiply.' },
      c: { mistake: 'Allowed the same snack twice.', why: 'The lunch snack must be a different one.', key: true },
      d: { mistake: 'Doubled the number of snacks.', why: 'Each morning snack pairs with each of the 6 left for lunch.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Put r = n in nPr = n!/(n − r)!. Which value of 0! keeps nPn equal to n!?',
    conventions: ['n is a positive whole number.'],
    hints: ['With r = n, the formula reads n!/0!.'],
    working: [['Compare', 'n!/0! = n! needs 0! = 1']],
    explanation: 'nPn is known to be n!, so n!/0! = n! forces 0! = 1.',
    options: ['0', 'n', '1', 'n!'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took a product of no numbers as 0.', why: 'Division by 0 has no meaning, and n!/0 could not equal n!.', key: true },
      b: { mistake: 'Took 0! to depend on n.', why: 'That would give n!/n = (n − 1)!, which is not n!.' },
      d: { mistake: 'Took 0! as n!.', why: 'That would give n!/n! = 1, which is not n!.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Which of these is counted by a permutation, because order matters?',
    conventions: ['All the people are different.'],
    hints: ['Ask whether swapping two people gives a different result.'],
    working: [['Test', 'Swapping the first and second in a ranking changes the result']],
    explanation: 'First, second and third places are different results when swapped, so order matters there. The other three are only groups.',
    options: ['Picking 3 of 10 students for a quiz team', 'Handing 3 identical pens to 3 of 10 students', 'Ranking the top 3 of 10 students', 'Inviting 3 of 10 students to a meeting'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took a team as an ordered list.', why: 'The same three students make the same team in any order.', key: true },
      b: { mistake: 'Took identical pens as different prizes.', why: 'With identical pens, only who gets one matters.' },
      d: { mistake: 'Took an invitation list as ordered.', why: 'The same three students are invited in any order.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'A signal mast shows 6 flags in a line: 3 red, 2 green and 1 blue. Flags of one colour are alike. How many different signals can be shown?',
    conventions: ['All 6 flags are used, and the order along the mast gives the signal.'],
    hints: ['Divide 6! by the factorial of each repeat count.'],
    working: [
      ['All different', '6! = 720'],
      ['Divide', '720 ÷ (3! × 2!) = 720 ÷ 12 = 60'],
    ],
    explanation: 'Swapping alike flags changes nothing, so 6! is divided by 3! and 2!: 60 signals.',
    options: ['720', '120', '60', '360'],
    answer: 'c',
    errors: {
      a: { mistake: 'Treated all the flags as different.', why: 'Alike flags can swap without changing the signal.', key: true },
      b: { mistake: 'Divided for the red flags only.', why: 'The 2 green flags also repeat, so divide by 2! as well.' },
      d: { mistake: 'Divided for the green flags only.', why: 'The 3 red flags also repeat, so divide by 3! as well.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'In how many arrangements of the letters of RANCHI are the two vowels not next to each other?',
    conventions: ['Here a word is any order of letters; it need not mean anything.', 'The name as written counts as one of the arrangements.', 'A, E, I, O and U are the vowels.'],
    hints: ['Line up the 4 consonants: they leave 5 gaps.', 'Or take all arrangements minus those with the vowels together.'],
    working: [
      ['Consonants', '4! = 24'],
      ['Vowels in the gaps', '5P2 = 20'],
      ['Both', '24 × 20 = 480'],
    ],
    explanation: 'The consonants arrange in 24 ways and the two vowels take 2 of the 5 gaps in 20 ways: 480. As a check, 720 − 240 = 480.',
    options: ['480', '240', '720', '288'],
    answer: 'a',
    errors: {
      b: { mistake: 'Counted the arrangements with the vowels together.', why: 'That is the number to take away from 720.', key: true },
      c: { mistake: 'Ignored the condition.', why: '6! includes arrangements with the vowels side by side.' },
      d: { mistake: 'Counted one gap fewer than there are.', why: '4 consonants leave 5 gaps, counting both ends.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c9',
    difficulty: 'complex',
    text: '6 colleagues, including Ragini and Sohail, sit around a round table. Ragini and Sohail must not sit next to each other. In how many ways can they be seated?',
    conventions: ['All the people are different.', ROUND],
    hints: ['All seatings: 5!.', 'Together: tie the two, 5 items around the table, then 2 orders.'],
    working: [
      ['All', '5! = 120'],
      ['Together', '4! × 2 = 48'],
      ['Apart', '120 − 48 = 72'],
    ],
    explanation: 'Of the 120 seatings, 48 have the two side by side, so 72 keep them apart.',
    options: ['120', '72', '48', '480'],
    answer: 'b',
    errors: {
      a: { mistake: 'Ignored the condition.', why: '5! includes seatings with the two side by side.' },
      c: { mistake: 'Counted the seatings with the two together.', why: 'That is the number to take away.', key: true },
      d: { mistake: 'Worked it as a row.', why: 'At a round table, all seatings number 5!, not 6!.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c9',
    difficulty: 'complex',
    text: '5 accountants take chairs around a round table, leaving one empty chair between each pair of neighbours. 5 lawyers then fill the empty chairs. In how many ways can all 10 be seated?',
    conventions: ['All the people are different.', ROUND],
    hints: ['Seat the accountants first: a circle of 5.', 'That leaves 5 empty chairs, and each lawyer takes one.'],
    working: [
      ['Accountants', '4! = 24'],
      ['Lawyers in the 5 chairs', '5! = 120'],
      ['Both', '24 × 120 = 2,880'],
    ],
    explanation: 'The accountants sit in a circle in 4! ways. The 5 lawyers then fill the 5 empty chairs in 5! ways, giving 2,880.',
    options: ['14,400', '576', '5,760', '2,880'],
    answer: 'd',
    errors: {
      a: { mistake: 'Used the row count for the accountants.', why: 'The first group sits in a circle, so 4! ways, not 5!.', key: true },
      b: { mistake: 'Used the circular count for the lawyers too.', why: 'With the accountants seated, the 5 empty chairs are different places, so 5! ways.' },
      c: { mistake: 'Doubled for which group starts.', why: 'A circle has no first seat, so there is nothing to double.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'How many numbers less than 1,000 can be formed from the digits 2, 4, 5, 7, with no digit repeated in a number?',
    conventions: ['Numbers may have one, two or three digits.'],
    hints: ['A number has one digit, or two, or three. OR means add.'],
    working: [
      ['One digit', '4'],
      ['Two digits', '4P2 = 12'],
      ['Three digits', '4P3 = 24'],
      ['Total', '4 + 12 + 24 = 40'],
    ],
    explanation: 'Numbers below 1,000 have up to three digits, so the three counts add to 40.',
    options: ['24', '40', '84', '16'],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted only the three-digit numbers.', why: 'One-digit and two-digit numbers are also less than 1,000.', key: true },
      c: { mistake: 'Allowed repeated digits.', why: '4 + 16 + 64 lets a digit repeat, which the question forbids.' },
      d: { mistake: 'Left out the three-digit numbers.', why: 'Three-digit numbers from these digits are also less than 1,000.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: '4 places in a line are filled from 9 different things. Two particular things must both be used. How many arrangements are possible?',
    conventions: ['Each thing fills only one place.'],
    hints: ['The two things take 2 of the 4 places, in order.', 'Then fill the other 2 places from the 7 things left.'],
    working: [
      ['Place the two', '4P2 = 12'],
      ['Fill the rest', '7P2 = 42'],
      ['Both', '12 × 42 = 504'],
    ],
    explanation: 'The two things take their places in 12 ways, and the remaining places fill in 42 ways: 504.',
    options: ['504', '252', '3,024', '42'],
    answer: 'a',
    errors: {
      b: { mistake: 'Forgot that the two things can swap places.', why: 'They take 2 of the 4 places in order, which is 12 ways, not 6.', key: true },
      c: { mistake: 'Ignored the condition.', why: '9P4 includes arrangements without those two things.' },
      d: { mistake: 'Left out the places of the two things.', why: 'They can take several different places, so multiply by 12.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'n different students, with n at least 3, queue at a counter. In how many orders are two particular students not side by side?',
    conventions: [ROW],
    hints: ['All arrangements minus those with the two together.', 'Take (n − 1)! out as a common factor.'],
    working: [
      ['All', 'n!'],
      ['Together', '2 × (n − 1)!'],
      ['Factorise', 'n! − 2(n − 1)! = (n − 1)!(n − 2)'],
    ],
    explanation: 'n! is n × (n − 1)!, so n! − 2(n − 1)! = (n − 2)(n − 1)!.',
    options: ['2 × (n − 1)!', '(n − 1)! × (n − 2)', 'n!', '(n − 1) × (n − 2)!'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the count with the two together.', why: 'That is the number to take away from n!.', key: true },
      c: { mistake: 'Ignored the condition.', why: 'n! includes arrangements with the two side by side.' },
      d: { mistake: 'Dropped the factor n − 1 from the factorial.', why: 'This equals (n − 1)!, not the count of arrangements with the two apart.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: who runs which leg?'),
  cardsLevel(T, 2, 'Cards: counting arrangements'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q08.multiply-choices', 'Q08.add-alternatives', 'Q08.factorial-quotient', 'Q08.fill-named-posts', 'Q08.repetition-allowed'],
    handwrittenIds: hwIds(2, 3),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(1) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Arrangements with conditions', 10, 0.7, {
    templateIds: [
      'Q08.particular-thing-always-or-never',
      'Q08.two-people-at-the-ends',
      'Q08.two-never-together',
      'Q08.groups-kept-in-blocks',
      'Q08.round-table-two-together',
      'Q08.necklace-or-same-neighbours',
    ],
    handwrittenIds: hwIds(10),
  }),
  questionLevel(T, 7, 'medium', 'Words and numbers', 10, 0.7, {
    templateIds: ['Q08.letters-alike', 'Q08.vowels-together', 'Q08.vowels-in-odd-or-even-places', 'Q08.numbers-with-zero-among-digits', 'Q08.numbers-above-a-limit'],
    handwrittenIds: hwIds(5, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(6, 7, 9) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(4, 6) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Multiplication rule', definition: 'If one thing can be done in m ways and then another in n ways, both can be done in m × n ways.' },
  { term: 'Addition rule', definition: 'If one job can be done in m ways or another in n ways, either can be done in m + n ways.' },
  { term: 'Factorial', definition: 'n! is the product of the whole numbers from 1 to n; 0! is taken as 1.' },
  { term: 'Permutation', definition: 'An arrangement of some or all of a set of things in which order counts.' },
  { term: 'nPr', definition: 'The number of permutations of n different things taken r at a time: n!/(n − r)!.' },
  { term: 'Linear permutation', definition: 'An arrangement of things along a line, with a first and a last place.' },
  { term: 'Circular permutation', definition: 'An arrangement of things around a closed curve, where turning the whole circle changes nothing.' },
  { term: 'Word', definition: 'Here, any order of letters, whether or not it means anything.' },
  { term: 'Gap method', definition: 'Arranging the unrestricted things first and placing the others in the gaps between them and at the two ends.' },
  { term: 'Alike things', definition: 'Things that cannot be told apart, so swapping two of them gives no new arrangement.' },
  { term: 'Dictionary order', definition: 'The order in which words are listed by their letters, from A to Z, place by place.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U5',
    unitTitle: 'Permutations and Combinations',
    title: 'Permutations',
    summary:
      'Counting arrangements where order matters: the multiplication and addition rules, factorials, nPr, a particular thing placed, used or left out, things kept together or apart, repetition and alike things, words from letters, numbers from digits, and arrangements around a circle.',
    order: 8,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
