/**
 * Q09 Combinations: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 conventions: nCr is written 10C3, the things counted are different unless the
 * question says they are alike, and permutations, factorials and nPr are taken as known.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q09';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Selection or arrangement',
    oneLiner: 'A combination counts groups, where order does not matter; nPr = nCr × r!, because each group can be arranged in r! ways.',
    links: ['c2', 'c9'],
  },
  {
    id: 'c2',
    title: 'The value and meaning of nCr',
    oneLiner: 'nCr = n! ÷ [r! (n − r)!], with meaning only for r from 0 to n; nC0 = nCn = 1 and nC1 = n.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Properties and equations',
    oneLiner: 'nCr = nC(n − r), and nCr + nC(r − 1) = (n + 1)Cr; these two rules solve most equations in n and r.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c4',
    title: 'Always in, always out, never together',
    oneLiner: 'A thing always in fills a place, a thing always out leaves the pool, and a banned pair is taken off the total.',
    links: ['c3', 'c5', 'c6'],
  },
  {
    id: 'c5',
    title: 'Independent groups',
    oneLiner: 'Choosing from separate groups together multiplies: n1Cr1 × n2Cr2; alternatives add.',
    links: ['c4', 'c6', 'c9'],
  },
  {
    id: 'c6',
    title: 'At least and at most',
    oneLiner: 'List the cases and add them, or for “at least one” take “none” off the total; never pick one first and fill from everyone left.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c7',
    title: 'Some or all, and alike things',
    oneLiner: 'From n different things, one or more can be taken in 2^n − 1 ways; alike things give (p + 1)(q + 1)... − 1.',
    links: ['c5', 'c6'],
  },
  {
    id: 'c8',
    title: 'Points, lines and figures',
    oneLiner: 'A line is a pair of points and a triangle a set of three; points in a line need a correction, and diagonals are nC2 − n.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c9',
    title: 'Dividing into groups; select then arrange',
    oneLiner: 'Fill groups one after another and divide by k! only for k equal groups with no names; for words, select first and then arrange.',
    links: ['c1', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q09:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Seven clerks work in an office, and two of them will be sent to the same stock count, doing the same job. In how many ways can the two be chosen?' },
    conventions: ['All the people or things are different from one another.', 'Only who or what is chosen matters, not the order of choosing.'],
    hints: ['Swapping the two chosen clerks changes nothing, so this is a selection.'],
    working: [{ title: 'Selections', text: '7C2 = 7 × 6 ÷ (2 × 1) = 21' }],
    explanation: 'The two clerks do the same job, so each pair counts once: 7 × 6 ÷ 2 = 21.',
    options: [
      { id: 'a', text: '13' },
      { id: 'b', text: '42' },
      { id: 'c', text: '21' },
      { id: 'd', text: '14' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Added 7 and 6.', why: 'The first and second picks happen together, so they multiply before dividing by 2!.' },
      { value: 'b', mistake: 'Counted each pair in both orders.', why: 'That is 7P2. Here a pair is the same pair in either order.', key: true },
      { value: 'd', mistake: 'Multiplied the clerks by the number chosen.', why: 'nCr is not n × r; use the running factors over r!.' },
    ],
  },
  {
    id: 'lesson:Q09:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'medium',
    marks: 1,
    prompt: { text: 'A club has 3 senior members and 5 junior members. A committee of 3 must have at least one senior member. How many committees are possible?' },
    conventions: ['All the people or things are different from one another.', 'Only who or what is chosen matters, not the order of choosing.'],
    hints: ['“At least one” is everything except “none”.'],
    working: [
      { title: 'All committees', text: '8C3 = 56' },
      { title: 'With no senior', text: '5C3 = 10' },
      { title: 'At least one', text: '56 − 10 = 46' },
    ],
    explanation: 'Of the 56 committees, 10 have no senior member, which leaves 46.',
    options: [
      { id: 'a', text: '46' },
      { id: 'b', text: '63' },
      { id: 'c', text: '56' },
      { id: 'd', text: '10' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Picked one senior first, then filled the rest from everyone left.', why: 'A committee with two seniors is then counted twice.', key: true },
      { value: 'c', mistake: 'Ignored the condition.', why: 'Committees with no senior member are not allowed.' },
      { value: 'd', mistake: 'Gave the committees with no senior.', why: 'Those are the committees to reject.' },
    ],
  },
];

/** Six orders of the same three names, all pointing at one group. */
function groupDiagram(): string {
  const orders = ['A B C', 'A C B', 'B A C', 'B C A', 'C A B', 'C B A'];
  const y = (i: number) => 26 + i * 26;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 190">',
    '<g fill="currentColor" font-size="13">',
    '<text x="20" y="12">6 arrangements</text>',
    '<text x="214" y="12">1 selection</text>',
    ...orders.map((o, i) => `<text x="20" y="${y(i) + 4}">${o}</text>`),
    ...orders.map((_, i) => `<line x1="72" y1="${y(i)}" x2="206" y2="91" stroke="currentColor" stroke-width="1"/>`),
    '<rect x="208" y="72" width="104" height="38" rx="6" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    '<text x="260" y="96" text-anchor="middle">{A, B, C}</text>',
    '<text x="20" y="184">3! orders of one group of 3</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const row6 = [1, 6, 15, 20, 15, 6, 1];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Three volunteers, two ways**',
      'Ritu runs the Diwali mela for a housing society, and six neighbours have offered to help. On Monday the society wants a president, a secretary and a treasurer from these six. Ritu counts 120 ways, because Asha as president and Bilal as secretary is not the same as the other way round.',
      '',
      'On Tuesday the plan changes. Three of the six will simply run the food stall together, with no titles. Now Asha, Bilal and Chetan make one team, however Ritu writes their names. All those 120 lists are still there, but each team shows up six times.',
      '',
      'So there are only 20 different teams. Ritu has moved from arranging people to selecting them, and that is the whole idea of this topic.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why we divide by r!**',
      'Take any group of r things. It can be written out in r! orders. Counting arrangements therefore meets every group exactly r! times, so groups = arrangements ÷ r!.',
      'That gives nPr = nCr × r!, and from it nCr = n! ÷ [r! (n − r)!]. The division is by r!, not by r: a slip that costs marks often.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules** (10C3 means the selections of 3 things from 10 different things)',
      '• **Value**: nCr = n × (n − 1) × ... with r factors, ÷ r!. nC0 = nCn = 1, because 0! = 1. nC1 = n. nCr has a meaning only when r is from 0 to n.',
      '• **Complement**: nCr = nC(n − r), because choosing r leaves n − r behind. If nCa = nCb with a and b different, then a + b = n.',
      '• **Addition rule**: nCr + nC(r − 1) = (n + 1)Cr. Pick out one thing from n + 1: a selection leaves it out (nCr) or includes it (nC(r − 1)).',
      '• **Equations**: write each nCr in factorials or running factors, cancel what is common, and solve. Reject a value that gives nCr no meaning, such as a negative n.',
      '• **Conditions**: always in, take r − 1 from n − 1; always out, take r from n − 1; a pair not allowed together, take the selections with both off the total.',
      '• **Independent groups**: n1Cr1 × n2Cr2. Choices made together multiply; cases that are alternatives add.',
      '• **At least, at most**: list the cases and add, or use total less the unwanted cases.',
      '• **Some or all**: one or more of n different things, 2^n − 1. With p alike of one kind, q of another and so on, (p + 1)(q + 1)... − 1.',
      '• **Figures**: lines nC2, triangles nC3, diagonals nC2 − n. With k points in a line: triangles nC3 − kC3, lines nC2 − kC2 + 1.',
      '• **Dividing**: fill the groups one after another and multiply. Divide by k! only for k equal groups with no names. For words, select first and then arrange.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Selections from Ritu’s six neighbours: each row has the same 6Cr as the row with r and 6 − r swapped',
      head: ['Number chosen, r', 'Number left, 6 − r', '6Cr'],
      rows: row6.map((v, r) => [String(r), String(6 - r), String(v)]),
    },
  },
  {
    type: 'diagram',
    svg: groupDiagram(),
    alt: 'Six lists of the same three names in different orders, A B C, A C B, B A C, B C A, C A B and C B A, each joined by a line to one box holding the group A, B, C. Six arrangements are one selection.',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: at least two',
    steps: [
      { title: 'The facts', md: 'A society has 5 senior members and 4 junior members. A committee of 4 must have at least 2 senior members.' },
      { title: 'List the cases', md: 'The committee can have 2, 3 or 4 seniors, and the rest juniors.' },
      { title: 'Two seniors', md: '5C2 × 4C2 = 10 × 6 = 60.' },
      { title: 'Three seniors', md: '5C3 × 4C1 = 10 × 4 = 40.' },
      { title: 'Four seniors', md: '5C4 × 4C0 = 5 × 1 = 5.' },
      { title: 'Add the cases', md: '60 + 40 + 5 = 105. As a check, the total 9C4 = 126, less 1 with no senior and 20 with one senior, is also 105.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why “pick one first” overcounts**',
      'To get at least one senior, it is tempting to pick one senior and then fill the other places from everyone left. But a committee with seniors Asha and Bilal arises twice: Asha picked first, or Bilal picked first.',
      'Counting cases, or taking “none” off the total, counts each committee once. When an answer looks too large, check for this.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q09.card-${String(n).padStart(2, '0')}`,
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
    'Combination or permutation?',
    'If swapping two chosen things gives the same result, it is a selection: use nCr. If posts, ranks, seats or positions make the result different, it is an arrangement: use nPr.',
    'Four helpers for one job from 9: 9C4 = 126. Four different posts from 9: 9P4 = 3,024.',
    'Using nPr because the question says “choose”, when nothing separates those chosen.',
  ),
  card(
    2,
    'c1',
    'How nPr and nCr are linked',
    'nPr = nCr × r!. Each group of r can be arranged in r! ways, so nPr ÷ nCr always gives r!.',
    'If nPr = 990 is paired with nCr = 165, the quotient is 6 = 3!, so r = 3, and 990 = 11 × 10 × 9 gives n = 11.',
    'Dividing nPr by r instead of r!.',
  ),
  card(
    3,
    'c2',
    'Value of nCr',
    'nCr = n! ÷ [r! (n − r)!]. In practice, write r running factors from n on top and r! below.',
    '11C4 = 11 × 10 × 9 × 8 ÷ (4 × 3 × 2 × 1) = 330.',
    'Forgetting to divide by r!, which leaves nPr.',
  ),
  card(
    4,
    'c2',
    'nC0, nCn, nC1 and when nCr has meaning',
    'nC0 = nCn = 1 and nC1 = nC(n − 1) = n. nCr has a meaning only when n and r are whole numbers with r from 0 to n.',
    '9C0 = 1, 9C9 = 1, 9C1 = 9, and 9C8 = 9, but 9C11 has no meaning.',
    'Taking nC0 as 0: there is one way to take nothing, because 0! = 1.',
  ),
  card(
    5,
    'c3',
    'Complementary combinations',
    'nCr = nC(n − r): choosing r things is the same as choosing the n − r to leave behind. If nCa = nCb and a and b differ, then a + b = n.',
    '20C17 = 20C3 = 1,140. If nC6 = nC11, then n = 6 + 11 = 17.',
    'Subtracting the lower numbers instead of adding them.',
  ),
  card(
    6,
    'c3',
    'Addition rule',
    'nCr + nC(r − 1) = (n + 1)Cr. The upper number rises by 1 and the larger lower number stays. Reason: from n + 1 things, a selection of r leaves out a given thing or includes it.',
    '9C4 + 9C3 = 10C4 = 210.',
    'Keeping the smaller lower number, or raising the lower number too.',
  ),
  card(
    7,
    'c4',
    'Always in, always out',
    'One thing always in: take r − 1 from n − 1. One thing always out: take r from n − 1. The two counts add up to nCr.',
    '4 from 11 with one person always in: 10C3 = 120. Always out: 10C4 = 210. Together 330 = 11C4.',
    'Lowering the pool but not the places, or the other way round.',
  ),
  card(
    8,
    'c4',
    'Two who will not serve together',
    'Total selections less the selections with both in. Selections with neither and with exactly one of them are all allowed.',
    '4 from 9, with two who refuse to serve together: 9C4 − 7C2 = 126 − 21 = 105.',
    'Leaving both out of every selection, which rejects too much.',
  ),
  card(
    9,
    'c5',
    'Independent groups',
    'When the choice from one group does not affect the choice from another, multiply: n1Cr1 × n2Cr2. Cases that are alternatives are added.',
    '2 from 6 engineers and 3 from 5 accountants: 6C2 × 5C3 = 15 × 10 = 150.',
    'Pooling the groups: 11C5 allows any five people.',
  ),
  card(
    10,
    'c6',
    'At least one',
    'At least one = all selections − selections with none. For “at least two” or “at most two”, list the cases and add.',
    '3 from 4 seniors and 6 juniors with at least one senior: 10C3 − 6C3 = 120 − 20 = 100.',
    'Picking one first and filling from everyone left, which counts some selections more than once.',
  ),
  card(
    11,
    'c6',
    'Limits on two sections',
    'List the splits that satisfy both limits. A split such as 4 and 2 counts in both directions, because more from A and more from B are different cases.',
    '5 from two sections of 5, at most 3 from each: 5C3 × 5C2 + 5C2 × 5C3 = 100 + 100 = 200.',
    'Writing one direction of a split and leaving out the other.',
  ),
  card(
    12,
    'c7',
    'One or more of n different things',
    'Each thing is taken or left: 2^n ways. Reject the case of taking nothing: 2^n − 1. This equals nC1 + nC2 + ... + nCn.',
    'One or more of 6 magazines: 2^6 − 1 = 63.',
    'Keeping the empty choice and answering 2^n.',
  ),
  card(
    13,
    'c7',
    'Alike things, and things with alternatives',
    'With p alike of one kind, q of another and so on, one or more can be taken in (p + 1)(q + 1)... − 1 ways. If each of n questions has one alternative, each has 3 ways, giving 3^n − 1.',
    '3 alike pens and 2 alike pencils: 4 × 3 − 1 = 11 selections.',
    'Treating alike things as different and using 2^n − 1.',
  ),
  card(
    14,
    'c8',
    'Lines, triangles and diagonals',
    'n points, no three in a line: lines nC2, triangles nC3. A polygon of n sides has nC2 − n = n(n − 3) ÷ 2 diagonals. Handshakes in a group of n also number nC2.',
    '9 points: 36 lines and 84 triangles. A 9-sided polygon: 36 − 9 = 27 diagonals.',
    'Forgetting to take off the n sides.',
  ),
  card(
    15,
    'c8',
    'Points with k in a line',
    'Triangles: nC3 − kC3, because three points in a line make no triangle. Lines: nC2 − kC2 + 1, because all those pairs give one line, which still counts.',
    '10 points, 4 in a line: triangles 120 − 4 = 116; lines 45 − 6 + 1 = 40.',
    'Forgetting to add back the 1 for the line itself.',
  ),
  card(
    16,
    'c9',
    'Dividing into groups',
    'Sizes a, b, c all different: n! ÷ (a! b! c!). k equal groups with no names: also divide by k!, as the same split arises in k! orders. Named groups: do not divide by k!.',
    '6 people into 2 unnamed groups of 3: 6C3 ÷ 2 = 10. Into named teams Red and Blue: 20.',
    'Dividing by k! when the groups have names or different sizes.',
  ),
  card(
    17,
    'c9',
    'Select, then arrange',
    'When a question asks for words or codes from chosen items, select first with nCr, then multiply by the arrangements of what was chosen.',
    '2 of 6 consonants and 1 of 3 vowels, as words: 6C2 × 3C1 × 3! = 15 × 3 × 6 = 270.',
    'Stopping at the selection and leaving out the arrangements.',
  ),
  card(
    18,
    'c3',
    'Equations with factorials',
    'Write each nCr as factorials or running factors, cancel what the two sides share, and solve what is left. A negative n, or an r above n, has no meaning and is rejected.',
    '5 × nC2 = (n + 1)C3: 5 ÷ 2 = (n + 1) ÷ 6, so n + 1 = 15 and n = 14.',
    'Stopping at n + 1 and giving that as n.',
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

const SEL = ['All the people or things are different from one another.', 'Only who or what is chosen matters, not the order of choosing.'];

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'For whole numbers r from 0 to n, which of these is always equal to nPr?',
    conventions: [],
    hints: ['Each group of r things can be arranged in r! ways.'],
    working: [['Link', 'Arrangements = groups × arrangements of each group = nCr × r!']],
    explanation: 'Every group of r gives r! arrangements, so nPr = nCr × r!.',
    options: ['nCr × (n − r)!', 'nCr × r!', 'nCr ÷ r!', 'nCr + r!'],
    answer: 'b',
    errors: {
      a: { mistake: 'Used the number left out in place of the number chosen.', why: 'Only the r chosen things are arranged.' },
      c: { mistake: 'Divided instead of multiplying.', why: 'There are more arrangements than groups, so nPr is the larger.', key: true },
      d: { mistake: 'Added instead of multiplying.', why: 'Each group gives r! arrangements, so the two multiply.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Find the value of 9C7.',
    conventions: ['nCr is the number of selections of r things from n different things.'],
    hints: ['Use nCr = nC(n − r) to work with the smaller number.'],
    working: [
      ['Complement', '9C7 = 9C2'],
      ['Value', '9 × 8 ÷ (2 × 1) = 36'],
    ],
    explanation: 'Choosing 7 of 9 is the same as choosing the 2 to leave out, so 9C7 = 9C2 = 36.',
    options: ['63', '84', '72', '36'],
    answer: 'd',
    errors: {
      a: { mistake: 'Multiplied 9 by 7.', why: 'nCr is not n × r.' },
      b: { mistake: 'Took n − r as 3.', why: '9 − 7 = 2, so the value is 9C2, not 9C3.' },
      c: { mistake: 'Did not divide by 2!.', why: 'After the complement, 9 × 8 is still divided by 2!.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Five posts are to be filled from 20 candidates, and all five posts are the same. One candidate has already been promised a post. Which expression gives the number of selections?',
    conventions: [...SEL, 'nCr is the number of selections of r things from n different things.'],
    hints: ['The promised candidate takes one post and leaves the pool.'],
    working: [['Places and pool', '5 − 1 = 4 posts from 20 − 1 = 19 candidates: 19C4']],
    explanation: 'One post is settled, so 4 posts remain for the other 19 candidates: 19C4.',
    options: ['19C4', '20C4', '19C5', '20C5'],
    answer: 'a',
    errors: {
      b: { mistake: 'Reduced the posts but not the pool.', why: 'The promised candidate leaves the pool as well.' },
      c: { mistake: 'Left the candidate out.', why: '19C5 counts selections without that candidate.', key: true },
      d: { mistake: 'Ignored the condition.', why: '20C5 counts every selection.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'If (n + 2)Cn = 66, find n.',
    conventions: ['nCr is the number of selections of r things from n different things.', 'n is a positive whole number.'],
    hints: ['(n + 2)Cn = (n + 2)C2 by the complement rule.'],
    working: [
      ['Complement', '(n + 2)Cn = (n + 2)C2 = (n + 2)(n + 1) ÷ 2'],
      ['Equation', '(n + 2)(n + 1) = 132 = 12 × 11'],
      ['n', 'n + 2 = 12, so n = 10'],
    ],
    explanation: '132 = 12 × 11 fixes n + 2 = 12, so n = 10.',
    options: ['12', '33', '11', '10'],
    answer: 'd',
    errors: {
      a: { mistake: 'Gave n + 2.', why: '12 is n + 2, not n.', key: true },
      b: { mistake: 'Halved 66.', why: 'The 2 of the formula moves across as a multiplier, so 66 is doubled.' },
      c: { mistake: 'Gave n + 1.', why: '11 is n + 1, not n.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Of the 8C3 selections of 3 things from 8 different things, how many include one particular thing?',
    conventions: SEL,
    hints: ['With that thing in, 2 places remain for the other 7.'],
    working: [
      ['Selections with it', '7C2 = 21'],
      ['Check', '7C2 + 7C3 = 21 + 35 = 56 = 8C3'],
    ],
    explanation: 'Every selection either includes the thing, 7C2 of them, or leaves it out, 7C3 of them, and together they make 8C3.',
    options: ['21', '56', '35', '28'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave all the selections.', why: '56 includes those without the thing.' },
      c: { mistake: 'Counted the selections that leave it out.', why: 'That is 7C3; with the thing in, only 2 places remain.', key: true },
      d: { mistake: 'Reduced the places but not the pool.', why: 'The thing itself leaves the pool, so 2 come from 7, not 8.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'An examination paper has 5 questions, and each question has one alternative. In how many ways can a candidate answer one or more questions?',
    conventions: ['A candidate answers a question or its alternative, never both.', 'At least one question is answered.'],
    hints: ['Each question has three possibilities: skip it, answer it, or answer its alternative.'],
    working: [
      ['Ways for each question', '3'],
      ['All five', '3^5 = 243'],
      ['Reject answering nothing', '243 − 1 = 242'],
    ],
    explanation: 'Three ways for each of the 5 questions give 243 cases, and one of them answers nothing, so 242 remain.',
    options: ['243', '31', '242', '1,023'],
    answer: 'c',
    errors: {
      a: { mistake: 'Did not reject answering nothing.', why: 'At least one question is answered.' },
      b: { mistake: 'Gave each question only two ways.', why: 'A question can also be answered through its alternative.', key: true },
      d: { mistake: 'Treated the 10 questions as free choices.', why: 'A question and its alternative cannot both be answered.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'A set of 5 parallel lines crosses a set of 4 other parallel lines. How many parallelograms are formed?',
    conventions: ['Lines of one set are not parallel to lines of the other set.'],
    hints: ['A parallelogram needs two lines from each set.'],
    working: [
      ['First set', '5C2 = 10'],
      ['Second set', '4C2 = 6'],
      ['Together', '10 × 6 = 60'],
    ],
    explanation: 'Any two lines of one set and any two of the other enclose one parallelogram: 10 × 6 = 60.',
    options: ['20', '60', '16', '126'],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted the crossing points.', why: '5 × 4 counts points, and a parallelogram needs two lines from each set.', key: true },
      c: { mistake: 'Added the two counts.', why: 'The two choices are made together, so multiply.' },
      d: { mistake: 'Chose 4 of the 9 lines from one pool.', why: 'Two must come from each set.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'Six different toys are to be shared equally between two children, Tara and Kabir. In how many ways can this be done?',
    conventions: ['All the toys are different.', 'The children are different, so who gets which toys matters.'],
    hints: ['Choose Tara’s three toys; the rest go to Kabir.'],
    working: [['Tara’s toys', '6C3 = 20, and Kabir takes the other three']],
    explanation: 'The children have names, so each choice for Tara gives a different sharing: 20.',
    options: ['15', '36', '10', '20'],
    answer: 'd',
    errors: {
      a: { mistake: 'Used 6C2.', why: 'Each child gets three toys.' },
      b: { mistake: 'Multiplied 3! by 3!.', why: 'That arranges the toys for each child, and it does not choose them.' },
      c: { mistake: 'Divided by 2!.', why: 'That division is only for groups with no names; here the two children are different.', key: true },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c5',
    difficulty: 'complex',
    text: 'A quiz has 7 questions, each with 3 options of which exactly one is right. A candidate marks one option for every question. In how many ways can exactly 5 of the answers be right?',
    conventions: ['Each question has one right option and two wrong options.'],
    hints: ['Choose the 5 questions answered rightly.', 'Each of the other 2 can be wrong in 2 ways.'],
    working: [
      ['Right answers', '7C5 = 21'],
      ['Wrong answers', '2 × 2 = 4'],
      ['Ways', '21 × 4 = 84'],
    ],
    explanation: 'There are 21 ways to pick the questions answered rightly, and each of the other two has 2 wrong options: 84.',
    options: ['21', '84', '189', '42'],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at choosing the right answers.', why: 'The other two questions can each be wrong in 2 ways.', key: true },
      c: { mistake: 'Gave the wrong answers 3 ways each.', why: 'One of the 3 options is the right one, so only 2 are wrong.' },
      d: { mistake: 'Multiplied by 2 instead of 2 × 2.', why: 'Each of the two wrong answers has its own 2 ways.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'How many different factors does 3,600 have, counting 1 and 3,600 itself?',
    conventions: ['Factors are positive whole numbers.'],
    hints: ['3,600 = 2^4 × 3^2 × 5^2.', 'A factor takes 0 to 4 twos, 0 to 2 threes and 0 to 2 fives.'],
    working: [
      ['Prime factors', '3,600 = 2^4 × 3^2 × 5^2'],
      ['Choices', '(4 + 1) × (2 + 1) × (2 + 1) = 45'],
    ],
    explanation: 'Alike primes behave like alike things. The case of taking no prime is the factor 1, which counts here, so nothing is taken off: 45.',
    options: ['45', '44', '16', '43'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took off 1 for taking nothing.', why: 'Taking no prime gives the factor 1, which the question counts.', key: true },
      c: { mistake: 'Multiplied the powers without adding 1.', why: 'Each prime can also be left out, so each has power + 1 ways.' },
      d: { mistake: 'Left out both 1 and 3,600.', why: 'The question counts both.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'A panel of 5 is drawn from 7 directors and 5 managers, and the directors must be in a majority on the panel. How many panels are possible?',
    conventions: SEL,
    hints: ['A majority of 5 means 3, 4 or 5 members.'],
    working: [
      ['3 directors', '7C3 × 5C2 = 35 × 10 = 350'],
      ['4 directors', '7C4 × 5C1 = 35 × 5 = 175'],
      ['5 directors', '7C5 = 21'],
      ['Total', '350 + 175 + 21 = 546'],
    ],
    explanation: 'Three, four or five directors are alternative cases, adding up to 546.',
    options: ['350', '792', '546', '525'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took only the smallest majority.', why: 'Four or five members are also a majority.', key: true },
      b: { mistake: 'Ignored the condition.', why: '792 = 12C5 counts every panel.' },
      d: { mistake: 'Left out the case of 5 directors.', why: 'All five may be directors.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c8',
    difficulty: 'complex',
    text: 'Five points lie on one straight line and 4 points lie on another line parallel to it. How many triangles have their corners at these points?',
    conventions: ['Three points on one line do not form a triangle.'],
    hints: ['Two corners on one line and one on the other, either way round.'],
    working: [
      ['Two on the first line', '5C2 × 4 = 40'],
      ['Two on the second line', '4C2 × 5 = 30'],
      ['Total', '40 + 30 = 70'],
    ],
    explanation: 'Every triangle has two corners on one line and one on the other, so 40 + 30 = 70, which also equals 84 − 10 − 4.',
    options: ['84', '70', '40', '74'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took every set of three points.', why: 'Sets of three on one line form no triangle.', key: true },
      c: { mistake: 'Counted only two corners on the first line.', why: 'Two corners may lie on the second line instead.' },
      d: { mistake: 'Took off the sets on the first line only.', why: 'Sets of three on the second line form no triangle either.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: three volunteers, two ways'),
  cardsLevel(T, 2, 'Cards: rules and traps'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q09.selection-or-arrangement', 'Q09.ncr-meaning', 'Q09.npr-to-ncr'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First counts', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Conditions and cases', 10, 0.7, {
    templateIds: [
      'Q09.complement-find-r',
      'Q09.factorial-equation-find-n',
      'Q09.addition-rule-value',
      'Q09.two-not-together',
      'Q09.three-kinds-of-goods',
      'Q09.at-least-one',
      'Q09.at-least-or-at-most-two',
    ],
    handwrittenIds: hwIds(4),
  }),
  questionLevel(T, 7, 'medium', 'Subsets, figures and groups', 10, 0.7, {
    templateIds: [
      'Q09.alike-things-one-or-more',
      'Q09.at-least-one-from-each-section',
      'Q09.votes-up-to-seats',
      'Q09.pairs-find-how-many',
      'Q09.triangles-with-collinear-points',
      'Q09.groups-of-different-sizes',
      'Q09.select-then-arrange',
    ],
    handwrittenIds: hwIds(6, 7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10, 11, 12),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(4, 11),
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
  { term: 'Combination', definition: 'A selection of things in which the order of choosing does not matter.' },
  { term: 'nCr', definition: 'The number of selections of r things from n different things: n! ÷ [r! (n − r)!].' },
  { term: 'Complementary combinations', definition: 'nCr and nC(n − r), which are equal because choosing r things leaves n − r behind.' },
  { term: 'Independent combinations', definition: 'Selections from separate sets, where a choice from one set does not affect a choice from another.' },
  { term: 'Alike things', definition: 'Things that cannot be told apart, so a selection depends only on how many are taken.' },
  { term: 'Collinear points', definition: 'Points that lie on one straight line.' },
  { term: 'Diagonal', definition: 'A straight line joining two corners of a polygon that are not next to each other.' },
  { term: 'Addition rule', definition: 'nCr + nC(r − 1) = (n + 1)Cr, the rule that links neighbouring values of nCr.' },
  { term: 'Complement method', definition: 'Counting what is wanted as the total less what is not wanted, such as “at least one” as total less “none”.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U5',
    unitTitle: 'Permutations and Combinations',
    title: 'Combinations',
    summary:
      'Selections where order does not matter: the value and properties of nCr, equations in n and r, selections with conditions, independent groups, at least and at most, taking some or all, alike things, counts on points and figures, and dividing into groups.',
    order: 9,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
