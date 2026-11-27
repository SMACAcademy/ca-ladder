/**
 * Q15 Number series, coding-decoding and odd man out: the topic pack (concepts, lesson, cards,
 * hand-written questions, ladder and glossary). Puzzles are given in words or a small table, never
 * as a diagram. Conventions: letters are numbered A = 1 to Z = 26; a series follows one rule all the
 * way through; an odd-one-out question does not name the property, and the explanation does.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q15';
const HW = 'hw';

const POSITIONS = 'Letters are numbered by their place in the alphabet: A = 1, B = 2, C = 3 and so on to Z = 26.';
const NO_WRAP = 'No letter is moved past A or past Z: the alphabet does not wrap round.';
const ONE_RULE = 'The series follows one rule all the way through.';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Difference series',
    oneLiner: 'Subtract each term from the next: equal differences give the next term at once, and differences that themselves grow by a fixed step (or are squares or primes) are extended first.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Ratio and mixed-operation series',
    oneLiner: 'Divide each term by the one before: a constant ratio, a multiply-then-add rule, multipliers that grow 1, 2, 3, ... or two operations taking turns.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c3',
    title: 'Square and cube series',
    oneLiner: 'Terms near perfect squares or cubes of consecutive numbers, such as n² + 1 or n³ − 2, or squares and cubes taken by turns.',
    links: ['c1'],
  },
  {
    id: 'c4',
    title: 'Alternating series',
    oneLiner: 'Two series woven together: the terms in odd places follow one rule and the terms in even places another.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c5',
    title: 'Letter series',
    oneLiner: 'Turn letters into their places (A = 1 to Z = 26) and read the series of places; groups of letters are read column by column; a row of small letters with blanks is one block written again and again.',
    links: ['c1', 'c6'],
  },
  {
    id: 'c6',
    title: 'Letter and number coding',
    oneLiner: 'Find the code from the example: a fixed shift, a shift that grows letter by letter, the opposite letter (places adding to 27), a reversal, or letters written as numbers.',
    links: ['c5', 'c7'],
  },
  {
    id: 'c7',
    title: 'Substitution coding',
    oneLiner: 'Letters or words stand for other symbols with no pattern: read each letter’s digit from the example words, turn a digit code back into its word, or find a word’s code by comparing coded sentences.',
    links: ['c6'],
  },
  {
    id: 'c8',
    title: 'Odd one out',
    oneLiner: 'Three items share a property and one does not: test prime, square, cube, letter place or the rule linking a pair, and make sure only one item is set apart.',
    links: ['c3', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q15:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which number comes next in this series: 4, 6, 10, 16, 24, ?' },
    conventions: [ONE_RULE],
    hints: ['Write down the differences: 2, 4, 6, 8.'],
    working: [
      { title: 'Differences', text: '2, 4, 6, 8: each 2 more than the one before' },
      { title: 'Next term', text: '24 + 10 = 34' },
    ],
    explanation: 'The differences grow by 2 each time, so the next difference is 10 and the next term is 24 + 10 = 34.',
    options: [
      { id: 'a', text: '32' },
      { id: 'b', text: '34' },
      { id: 'c', text: '36' },
      { id: 'd', text: '26' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Added the last difference again, as if the differences stayed the same.', why: 'The differences grow by 2, so after 8 comes 10.', key: true },
      { value: 'c', mistake: 'Skipped a difference: added 12.', why: 'After a difference of 8 the next is 10.' },
      { value: 'd', mistake: 'Added the second difference, 2, to the last term.', why: 'The 2 is how much the differences grow; the next difference itself is 10.' },
    ],
  },
  {
    id: 'lesson:Q15:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In a certain code, LAMP is written as NCOR. How is DESK written in that code?' },
    conventions: [NO_WRAP, 'Every word is written in the same code.'],
    hints: ['L → N, A → C, M → O, P → R: how far does each letter move?'],
    working: [
      { title: 'The rule', text: 'each letter moves 2 places on' },
      { title: 'Apply it', text: 'D → F, E → G, S → U, K → M' },
    ],
    explanation: 'Every letter of LAMP moves 2 places on to give NCOR, so DESK becomes FGUM.',
    options: [
      { id: 'a', text: 'BCQI' },
      { id: 'b', text: 'MUGF' },
      { id: 'c', text: 'FGUM' },
      { id: 'd', text: 'EFTL' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Moved the letters the wrong way.', why: 'L → N is a move of 2 places on, not back.', key: true },
      { value: 'b', mistake: 'Wrote the coded letters in reverse order.', why: 'In LAMP → NCOR the letters keep their order.' },
      { value: 'd', mistake: 'Moved each letter 1 place instead of 2.', why: 'L → N is a move of 2 places.' },
    ],
  },
];

const PLACES_TABLE = Array.from({ length: 13 }, (_, i) => {
  const a = String.fromCharCode(65 + i);
  const z = String.fromCharCode(90 - i);
  return [a, String(i + 1), z, String(26 - i)];
});

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The puzzle board**',
      'Every Saturday the quiz club at Nandini’s college pins three puzzles to its notice board. This week the first is a row of numbers with a blank at the end. The second says that one word has been written in a secret code and asks for another word in the same code. The third lists four numbers and asks which one does not belong.',
      '',
      'Rohan stares at the row of numbers and guesses. Nandini does something different and writes down how much each number grows by, and the pattern jumps out. For the code, Nandini lines up each letter with its coded letter and counts the steps between them. For the four numbers, the question is what three of them have in common.',
      '',
      'None of the three needs a formula. Each needs a habit: look for the one rule that explains every item given, check it against all of them, and only then use it. This topic is about those habits.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why one rule, checked against every term**',
      'Any short list of numbers can be continued in many strange ways, so a puzzle has a fair answer only when one common rule fits every term given. That is why you test a rule on all the terms, not on the first two: a rule that fits the start but breaks later is the wrong rule.',
      'Start with the simplest test, the differences between neighbours. If they are equal, you are done. If they change, look at how they change, then try ratios, squares and cubes, and finally two series woven together.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The toolkit**',
      '• **Difference series**: equal differences (3, 7, 11, 15); differences that grow by a fixed step (2, 5, 10, 17: differences 3, 5, 7); differences that are squares or primes.',
      '• **Ratio and mixed series**: a constant ratio (3, 6, 12, 24); multiply then add (× 2 + 1: 4, 9, 19, 39); multipliers 1, 2, 3, ... (2, 2, 4, 12, 48); two steps taking turns (× 2, + 3).',
      '• **Squares and cubes**: n² ± a constant (2, 5, 10, 17, 26 is n² + 1); n³ ± a constant; squares and cubes by turns (1, 8, 9, 64, 25).',
      '• **Alternating series**: split the terms in odd places from those in even places and find a rule for each.',
      '• **Letters**: change each letter to its place, A = 1 to Z = 26, and treat the places as a number series. A letter and its opposite (A and Z, B and Y) have places adding to 27.',
      '• **Small letters with blanks**: a row such as d a _ c d a b _ d _ b c is one block (here dabc, four letters) written again and again. Find the block and its length from the letters shown, write it under the row, and read off the letter at each blank from left to right.',
      '• **Codes**: line up the example word with its code. Each letter may move the same number of places, a growing number of places, or go to its opposite letter; the word may also be reversed. Apply exactly the same rule to the new word, and to decode, run the rule backwards.',
      '• **Substitution**: when each letter stands for a digit with no pattern, read every letter’s digit off the example words and keep the letters of the new word in order; to decode, turn each digit back into its letter. When whole words stand for code words, compare the sentences that share a word.',
      '• **Odd one out**: find the property that three items share and the fourth lacks, such as being prime, a square or a cube, or a rule linking the two numbers of a pair.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Letter places and opposite letters: the places of a letter and its opposite add up to 27',
      head: ['Letter', 'Place', 'Opposite letter', 'Its place'],
      rows: PLACES_TABLE,
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: the code of one word from three sentences',
    steps: [
      { title: 'The facts', md: 'In a code language, ‘fresh green tea’ is ‘ka pa ta’, ‘green leaf tea’ is ‘pa la ta’ and ‘leaf tea cup’ is ‘la ta mo’. The code words may be in any order. What is the code for ‘green’?' },
      { title: 'Sentences with the word', md: '‘green’ is in the first two sentences. The codes they share are pa and ta.' },
      { title: 'Rule one out', md: 'The third sentence has no ‘green’ but does have ta, so ta stands for a word in the third sentence (it is ‘tea’, the word in all three).' },
      { title: 'Answer', md: 'The code for ‘green’ is pa.' },
      { title: 'Check', md: 'Order never helps: ‘green’ is the second word of the first sentence, but the second code there, pa, is right only by chance. Always compare sentences.' },
    ],
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'why',
    md: [
      '**Why the odd one out must be the only one set apart**',
      'In a set such as 29, 37, 51, 43, three numbers are prime and 51 = 3 × 17 is not. But a careless set can set apart two items in two ways, for example one number is the only even one while another is the only square. Then both answers can be defended.',
      'So check the other common properties too (even or odd, a multiple of 3, 5 or 7, a square, a cube) and make sure none of them picks out a different item. The question never names the property; finding it is the work.',
    ].join('\n'),
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q15.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(1, 'c1', 'Series with a constant difference', 'Subtract each term from the next. If every difference is the same, add that difference once more for the next term.', '13, 20, 27, 34, ?: differences all 7, so the next term is 41.', 'Adding the difference twice and giving the term after the next one, 48.'),
  card(2, 'c1', 'Series whose differences grow', 'When the differences change, look at the differences of the differences. If those are equal, extend the differences first, then the series.', '3, 4, 7, 12, 19, ?: differences 1, 3, 5, 7, so the next difference is 9 and the next term 28.', 'Adding the last difference, 7, again and answering 26.'),
  card(3, 'c1', 'Finding the wrong term in a series', 'A single wrong term breaks the differences on both sides of it. Find the term whose correction makes every difference fit.', '5, 7, 11, 18, 25: the differences should be 2, 4, 6, 8, so 18 should be 17.', 'Picking the term after the wrong one, because the second broken difference ends there.'),
  card(4, 'c2', 'Series with a constant ratio', 'Divide each term by the one before. If the result is the same each time, multiply the last term by it.', '5, 15, 45, 135, ?: ratio 3, so the next term is 405.', 'Treating it as a difference series and adding 90 to get 225.'),
  card(5, 'c2', 'Multiply, then add or subtract', 'Each term is the one before times a fixed number, plus or minus a fixed number. The differences then grow by that multiplier.', '2, 5, 11, 23, ?: each term is × 2 + 1, so the next term is 47.', 'Doubling and forgetting the + 1, giving 46.'),
  card(6, 'c2', 'Multipliers that grow 1, 2, 3, ...', 'Divide each term by the one before; when the quotients are 1, 2, 3, 4, the next multiplier is 5.', '3, 3, 6, 18, 72, ?: multipliers 1, 2, 3, 4, so the next term is 72 × 5 = 360.', 'Multiplying by 4 again and answering 288.'),
  card(7, 'c3', 'Squares and cubes to know by heart', 'Know the squares up to 25² = 625 and the cubes up to 12³ = 1728: they are the base of most square and cube series.', '17² = 289, 19² = 361, 7³ = 343, 9³ = 729, 11³ = 1331.', 'Mixing up 7³ = 343 and 7² × 3 = 147.'),
  card(8, 'c3', 'Squares or cubes plus a constant', 'Compare each term with the nearest square or cube of consecutive numbers; the same amount is added or taken off every time.', '3, 10, 29, 66, ?: these are 1³ + 2 to 4³ + 2, so the next term is 5³ + 2 = 127.', 'Giving the plain cube, 125, without adding the 2.'),
  card(9, 'c4', 'Alternating series', 'Split the series into the terms in odd places and the terms in even places. Each has its own rule; the place of the missing term says which one to use.', '2, 30, 4, 27, 6, 24, ?: odd places 2, 4, 6 (+ 2), even places 30, 27, 24 (− 3); place 7 is odd, so the next term is 8.', 'Continuing the even-place series and answering 21.'),
  card(10, 'c5', 'Letter places', 'Number the letters A = 1 to Z = 26. Five handy markers are E = 5, J = 10, O = 15, T = 20 and Y = 25.', 'R is 18: three after O (15). W is 23: three after T (20).', 'Counting A as 0, so every letter is one place short.'),
  card(11, 'c5', 'Opposite letters', 'A letter and its opposite (A and Z, B and Y, M and N) have places adding up to 27, so the opposite of the letter at place n is at 27 − n.', 'The opposite of G (7) is the letter at 20, T.', 'Using 26 − n and landing one letter short, on S.'),
  card(20, 'c5', 'Small-letter series with blanks', 'The row is one block of letters written again and again. Find a stretch that comes back, count its letters, then fill each blank with the letter at its own place in the block, going from left to right.', 'b c c a _ c c a b _ c a _ c c a: the block bcca has 4 letters, so the blanks take b, c and b, and the answer is bcb.', 'Reading the block as 3 letters long, so the blanks are copied from the wrong places.'),
  card(12, 'c6', 'Shift codes and decoding', 'If every letter moves the same number of places in the example, move every letter of the new word the same way. To decode, move the coded letters the same distance back.', 'BELL → DGNN is + 2; so MILK → OKNM, and the code VKNG decodes to TILE.', 'Decoding by moving the letters forward again.'),
  card(13, 'c6', 'Growing shifts and reversed codes', 'The move may grow letter by letter (+ 1, + 2, + 3, ...), or the word may be written backwards before the letters move. Line up the letters both ways to see which.', 'CODE → DQGI is + 1, + 2, + 3, + 4. FISH → JUKH is FISH reversed (HSIF) with each letter + 2.', 'Applying the first letter’s move to every letter.'),
  card(14, 'c6', 'Letters written as numbers', 'Find one rule that turns every letter’s place into its number, such as place × 2 or place + 3, using all the letters of the example.', 'BAG → 4-2-14 is place × 2, so FACE → 12-2-6-10.', 'Reading the rule from the first letter only: B = 2 → 4 could also be + 2, but A → 2 shows it is × 2.'),
  card(15, 'c7', 'Letters coded as digits', 'When each letter stands for a digit with no pattern, write every letter of the example words above its digit, then read off the digits of the new word letter by letter.', 'If MILK is 5274 and LAMP is 7356, then PALM is 6375.', 'Taking a letter’s digit from the same place in the other example word.'),
  card(16, 'c7', 'The code of a word from coded sentences', 'Take the codes shared by every sentence that has the word, then strike out any code that also appears in a sentence without it.', '‘fresh green tea’ = ka pa ta, ‘green leaf tea’ = pa la ta, ‘leaf tea cup’ = la ta mo: green is pa.', 'Assuming the code words are in the same order as the words.'),
  card(17, 'c7', 'Decoding a digit code', 'To find the word behind a digit code, turn each digit back into the letter it stands for in the example words, keeping the order of the digits.', 'With MILK = 5274 and LAMP = 7356, the code 7256 stands for LIMP.', 'Reading the digits from right to left and writing PMIL.'),
  card(18, 'c8', 'Odd number out', 'Test prime, perfect square and perfect cube first, then even or odd and multiples of 3, 5, 7 and 11. The odd one is the only item set apart.', '29, 37, 51, 43: 51 = 3 × 17 is the only one that is not prime.', 'Taking 51 for a prime because it is odd and does not end in 5.'),
  card(19, 'c8', 'Odd pair out', 'In each pair find how the second item comes from the first (square, cube, place of the letter); the odd pair is the one the rule does not fit.', '(4, 16), (6, 36), (7, 50), (9, 81): 7² = 49, so (7, 50) is the odd pair.', 'Squaring a larger number wrongly and rejecting a pair that fits.'),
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
    text: 'Which number comes next in this series: 7, 12, 19, 28, 39, ?',
    conventions: [ONE_RULE],
    hints: ['Write down the differences between neighbouring terms.'],
    working: [
      ['Differences', '5, 7, 9, 11: each 2 more than the one before'],
      ['Next term', '39 + 13 = 52'],
    ],
    explanation: 'The differences 5, 7, 9, 11 grow by 2, so the next difference is 13 and the next term is 52.',
    options: ['50', '52', '54', '41'],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the last difference again, as if the differences stayed the same.', why: 'The differences grow by 2, so after 11 comes 13.', key: true },
      c: { mistake: 'Skipped a difference: added 15.', why: 'After 11 the next difference is 13.' },
      d: { mistake: 'Added the second difference, 2, to the last term.', why: 'The 2 is how much the differences grow; the next difference is 13.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'What is the next number in this series: 5, 10, 20, 40, 80, ?',
    conventions: [ONE_RULE],
    hints: ['Divide each term by the one before it.'],
    working: [
      ['Ratio', '10 ÷ 5 = 2, and the same for every pair'],
      ['Next term', '80 × 2 = 160'],
    ],
    explanation: 'Each term is twice the one before, so the next term is 80 × 2 = 160.',
    options: ['120', '320', '82', '160'],
    answer: 'd',
    errors: {
      a: { mistake: 'Treated it as a difference series and added the last difference, 40, again.', why: 'The terms double; the differences double too.', key: true },
      b: { mistake: 'Counted one place too far: multiplied by 2 twice.', why: 'Only the next term is asked for.' },
      c: { mistake: 'Added the ratio instead of multiplying by it.', why: 'Each term is the one before multiplied by 2.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Which number comes next in this series: 2, 9, 28, 65, 126, ?',
    conventions: [ONE_RULE],
    hints: ['Compare each term with the cubes 1, 8, 27, 64, 125.'],
    working: [
      ['Pattern', '1³ + 1, 2³ + 1, 3³ + 1, 4³ + 1, 5³ + 1'],
      ['Next term', '6³ + 1 = 217'],
    ],
    explanation: 'Each term is one more than a cube: 1³ + 1 to 5³ + 1. The next is 6³ + 1 = 217.',
    options: ['217', '216', '211', '344'],
    answer: 'a',
    errors: {
      b: { mistake: 'Cubed 6 but left out the + 1.', why: 'Every term is a cube plus 1.', key: true },
      c: { mistake: 'Took the second differences to stay the same.', why: 'The second differences are 12, 18, 24 and grow by 6; for cubes it is the third differences that stay the same.' },
      d: { mistake: 'Counted one place too far: used 7³ + 1.', why: 'The numbers cubed run 1 to 5, so the next is 6.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Which number comes next in this series: 3, 40, 6, 36, 12, 32, 24, ?',
    conventions: [ONE_RULE],
    hints: ['Look at the terms in odd places and in even places separately.'],
    working: [
      ['Odd places', '3, 6, 12, 24: × 2 each time'],
      ['Even places', '40, 36, 32: − 4 each time'],
      ['Next term', 'Place 8 is even: 32 − 4 = 28'],
    ],
    explanation: 'Two series alternate: 3, 6, 12, 24 doubles, and 40, 36, 32 falls by 4. The next term is in place 8, an even place, so it is 32 − 4 = 28.',
    options: ['48', '16', '28', '24'],
    answer: 'c',
    errors: {
      a: { mistake: 'Continued the wrong sub-series.', why: 'Place 8 is even, so the next term continues 40, 36, 32.', key: true },
      b: { mistake: 'Treated it as one series and added the last difference, − 8, again.', why: 'The terms alternate between two series, so neighbouring terms do not share one rule.' },
      d: { mistake: 'Counted one place too far in the sub-series.', why: 'The next term of 40, 36, 32 is one step on: 28.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Which letter comes next in this series: A, C, F, J, O, ?',
    conventions: [POSITIONS, NO_WRAP, ONE_RULE],
    hints: ['Write the places: 1, 3, 6, 10, 15.'],
    working: [
      ['Gaps', '2, 3, 4, 5: one more each time'],
      ['Next', '15 + 6 = 21, which is U'],
    ],
    explanation: 'The gaps between the letters grow by one (2, 3, 4, 5), so the next gap is 6 and the next letter is at place 21: U.',
    options: ['T', 'U', 'V', 'F'],
    answer: 'b',
    errors: {
      a: { mistake: 'Kept the last gap of 5 instead of letting it grow.', why: 'The gaps grow by one each time, so the next gap is 6.', key: true },
      c: { mistake: 'Let the gap grow by two this time.', why: 'After a gap of 5 the next gap is 6.' },
      d: { mistake: 'Gave the letter in the same place counted from Z.', why: 'The places are counted from A, so place 21 is U; F is the 21st letter counted from Z.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'In a certain code, TABLE is written as UBCMF. How is BRICK written in that code?',
    conventions: [NO_WRAP, 'Every word is written in the same code.'],
    hints: ['T → U, A → B: how far does each letter move?'],
    working: [
      ['The rule', 'each letter moves 1 place on'],
      ['Apply it', 'B → C, R → S, I → J, C → D, K → L'],
    ],
    explanation: 'Every letter of TABLE moves 1 place on to give UBCMF, so BRICK becomes CSJDL.',
    options: ['AQHBJ', 'DTKEM', 'LDJSC', 'CSJDL'],
    answer: 'd',
    errors: {
      a: { mistake: 'Moved the letters the wrong way.', why: 'T → U is a move of 1 place on, not back.', key: true },
      b: { mistake: 'Moved each letter 2 places instead of 1.', why: 'T → U is a move of 1 place.' },
      c: { mistake: 'Wrote the coded letters in reverse order.', why: 'In TABLE → UBCMF the letters keep their order.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'In a code, each letter is replaced by the letter in the same place counted from the other end of the alphabet: A by Z, B by Y, and so on. Which word is written as GROV in this code?',
    conventions: [POSITIONS],
    hints: ['A letter and its replacement have places adding up to 27.'],
    working: [
      ['Decode', 'G (7) → 20 = T, R (18) → 9 = I, O (15) → 12 = L, V (22) → 5 = E'],
      ['Word', 'TILE'],
    ],
    explanation: 'The code is its own reverse: each letter goes back to the letter whose place adds to 27 with it. GROV decodes to TILE, and TILE coded is GROV.',
    options: ['TILE', 'SHKD', 'ELIT', 'UJMF'],
    answer: 'a',
    errors: {
      b: { mistake: 'Paired each letter with the one at 26 − its place.', why: 'A pairs with Z, so the partner of the letter at place n is at 27 − n.', key: true },
      c: { mistake: 'Decoded the letters but wrote them in reverse order.', why: 'The code changes letters, not their order.' },
      d: { mistake: 'Paired each letter with the one at 28 − its place.', why: 'A pairs with Z, so the partner of the letter at place n is at 27 − n.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'If SHOP is coded as 4917 and HARD is coded as 9358, how is ROAD coded?',
    conventions: ['Each letter always stands for the same digit, and no two letters share a digit.'],
    hints: ['Write each letter of SHOP and HARD above its digit.'],
    working: [
      ['The letters', 'S = 4, H = 9, O = 1, P = 7, A = 3, R = 5, D = 8'],
      ['The new word', 'R = 5, O = 1, A = 3, D = 8, so ROAD is 5138'],
    ],
    explanation: 'Each letter of SHOP and HARD sits above its own digit (H is 9 in both). Reading the digits of ROAD letter by letter gives 5138.',
    options: ['5138', '8315', '1138', '5538'],
    answer: 'a',
    errors: {
      b: { mistake: 'Wrote the digits in reverse order.', why: 'The digits follow the letters of ROAD from left to right.' },
      c: { mistake: 'Took the digit for R from the same place in SHOP.', why: 'R is the 3rd letter of HARD, so it stands for 5.', key: true },
      d: { mistake: 'Took the digit for O from the same place in HARD.', why: 'O is the 3rd letter of SHOP, so it stands for 1.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'In a certain code, LAMP is written as 2864 and SOIL is written as 9172. Which word is coded as 6872?',
    conventions: ['Each letter always stands for the same digit, and no two letters share a digit.'],
    hints: ['Write each digit of 2864 and 9172 under its letter.', 'Then turn each digit of 6872 back into its letter.'],
    working: [
      ['The digits', '2 = L, 8 = A, 6 = M, 4 = P, 9 = S, 1 = O, 7 = I'],
      ['Decode', '6 = M, 8 = A, 7 = I, 2 = L, so 6872 is MAIL'],
    ],
    explanation: 'Each digit stands for the letter above it in LAMP and SOIL (L is 2 in both). Turning 6, 8, 7, 2 back into letters gives MAIL.',
    options: ['MOIL', 'MAIL', 'LIAM', 'MAML'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read 8 as the letter in the same place of SOIL.', why: '8 is the 2nd digit of 2864, the code of LAMP, so it stands for A.', key: true },
      c: { mistake: 'Decoded the digits but wrote the letters in reverse order.', why: 'The letters follow the digits of 6872 from left to right.' },
      d: { mistake: 'Read 7 as the letter in the same place of LAMP.', why: '7 is the 3rd digit of 9172, the code of SOIL, so it stands for I.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'Which is the odd one out: BDF, HJL, PRU, VXZ',
    conventions: [POSITIONS, 'Exactly one group does not follow the rule the other three share.'],
    hints: ['Write the places of the letters in each group.'],
    working: [
      ['Places', 'BDF 2, 4, 6; HJL 8, 10, 12; PRU 16, 18, 21; VXZ 22, 24, 26'],
      ['The odd one', 'PRU steps + 2 then + 3; the others step + 2, + 2'],
    ],
    explanation: 'In BDF, HJL and VXZ each letter is two places after the one before. In PRU the step from R to U is three places, so PRU is the odd one out.',
    options: ['BDF', 'HJL', 'PRU', 'VXZ'],
    answer: 'c',
    errors: {
      a: { mistake: 'Miscounted the places in BDF.', why: 'B, D, F are 2, 4, 6: steps of two.' },
      b: { mistake: 'Miscounted the places in HJL.', why: 'H, J, L are 8, 10, 12: steps of two.' },
      d: { mistake: 'Took VXZ as odd because it reaches the end of the alphabet.', why: 'V, X, Z are 22, 24, 26: steps of two, like BDF and HJL.', key: true },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the puzzle board'),
  cardsLevel(T, 2, 'Cards: series, codes and odd ones'),
  questionLevel(T, 3, 'recognition', 'Spot the rule', 10, 0.8, {
    templateIds: ['Q15.ap-next', 'Q15.ratio-next', 'Q15.square-series-next', 'Q15.letter-step-next', 'Q15.shift-code', 'Q15.letter-digit-code'],
    handwrittenIds: hwIds(1, 6),
  }),
  questionLevel(T, 4, 'practice', 'First puzzles', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 5),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(3) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Series at work', 10, 0.7, {
    templateIds: [
      'Q15.second-difference-missing',
      'Q15.special-difference-next',
      'Q15.multiply-add-next',
      'Q15.successive-multiplier-next',
      'Q15.cube-series-next',
      'Q15.alternating-mixed-missing',
    ],
    handwrittenIds: hwIds(3, 4),
  }),
  questionLevel(T, 7, 'medium', 'Codes and odd ones', 10, 0.7, {
    templateIds: ['Q15.letter-rising-gap-next', 'Q15.decode-shift', 'Q15.letter-number-code', 'Q15.odd-letter-number-pair'],
    handwrittenIds: hwIds(7, 8, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder puzzles', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(4, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Series', definition: 'A list of numbers or letters that follows one rule from term to term.' },
  { term: 'Common difference', definition: 'The fixed amount added to each term of a difference series to get the next.' },
  { term: 'Second difference', definition: 'The difference between two neighbouring differences of a series.' },
  { term: 'Common ratio', definition: 'The fixed number each term of a ratio series is multiplied by to get the next.' },
  { term: 'Alternating series', definition: 'Two series woven together, one in the odd places and one in the even places.' },
  { term: 'Letter place', definition: 'The number of a letter in the alphabet, from A = 1 to Z = 26.' },
  { term: 'Opposite letter', definition: 'The letter in the same place counted from the other end of the alphabet; the two places add to 27.' },
  { term: 'Shift code', definition: 'A code in which each letter is replaced by the letter a fixed number of places on or back.' },
  { term: 'Decoding', definition: 'Running a code backwards to get the word from its code.' },
  { term: 'Substitution', definition: 'A code in which one name, word or sign stands for another.' },
  { term: 'Odd one out', definition: 'The one item of a set that lacks a property the others share.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U9',
    unitTitle: 'Number Series, Coding-Decoding and Odd Man Out',
    title: 'Number series, coding-decoding, odd man out',
    summary:
      'Logical reasoning with numbers and letters: difference, ratio, square, cube, alternating and mixed series, letter series by alphabet place, letter and number codes read from an example, substitution codes for names, words and signs, and finding the odd one out by a shared property.',
    order: 15,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
