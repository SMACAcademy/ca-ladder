/**
 * Q11 Sets, relations and functions: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Paper 3 is MCQ-only, so every question here is a four-option MCQ
 * whose wrong options are named slips. Venn situations are given in words or small tables; the one
 * diagram is in the lesson, as teaching, and no question needs it.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q11';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Sets and set operations',
    oneLiner: 'Union, intersection, difference and complement pick out elements by where they sit; De Morgan’s laws turn the complement of a union into an intersection.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c2',
    title: 'Counting two groups',
    oneLiner: 'n(A ∪ B) = n(A) + n(B) − n(A ∩ B): those in both are counted twice, so they come out once.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c3',
    title: 'Counting three groups',
    oneLiner: 'Add the three groups, take away the three overlaps, and add back those in all three.',
    links: ['c2'],
  },
  {
    id: 'c4',
    title: 'Subsets and power sets',
    oneLiner: 'A set of n elements has 2^n subsets, so its power set has 2^n elements; 2^n − 1 of the subsets are proper.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c5',
    title: 'Product sets and counting relations',
    oneLiner: 'A × B holds the ordered pairs (a, b); it has mn elements, and since a relation is any subset of it there are 2^(mn) relations.',
    links: ['c4', 'c6', 'c7'],
  },
  {
    id: 'c6',
    title: 'Kinds of relation',
    oneLiner: 'A relation on A can be reflexive, symmetric and transitive; all three together make an equivalence relation.',
    links: ['c5'],
  },
  {
    id: 'c7',
    title: 'Functions, domain and range',
    oneLiner: 'A function gives every element of its domain exactly one image; it is one-one when no two share an image and onto when every element of the codomain is used.',
    links: ['c5', 'c8'],
  },
  {
    id: 'c8',
    title: 'Composition and inverse',
    oneLiner: '(f∘g)(x) = f(g(x)) applies g first; the inverse f⁻¹ undoes f, step by step in reverse order.',
    links: ['c7'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: 60 volunteers, 38 on the stage team, 30 on the food team, everyone on at least one. */
const STORY = { people: 60, stage: 38, food: 30 };
const storyBoth = STORY.stage + STORY.food - STORY.people;

/** Two overlapping circles with the count in each region of the story. */
function vennDiagram(): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    '<rect x="6" y="6" width="328" height="188" rx="6"/>',
    '<circle cx="130" cy="108" r="70"/>',
    '<circle cx="210" cy="108" r="70"/>',
    '</g>',
    '<g fill="currentColor" font-size="13" text-anchor="middle">',
    '<text x="22" y="26" text-anchor="start">U: the 60 volunteers</text>',
    '<text x="100" y="52">Stage</text>',
    '<text x="240" y="52">Food</text>',
    `<text x="100" y="114">${STORY.stage - storyBoth}</text>`,
    `<text x="170" y="114">${storyBoth}</text>`,
    `<text x="240" y="114">${STORY.food - storyBoth}</text>`,
    '<text x="100" y="134">stage only</text>',
    '<text x="170" y="134">both</text>',
    '<text x="240" y="134">food only</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q11:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c2',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A club has 50 members. 28 of them like tea and 30 like coffee, and every member likes at least one of the two. How many like both?' },
    conventions: ['The figure for each drink counts everyone who likes it, including those who like both.'],
    hints: ['n(A ∪ B) = n(A) + n(B) − n(A ∩ B), and here n(A ∪ B) = 50.'],
    working: [
      { title: 'Rule', text: '50 = 28 + 30 − n(both)' },
      { title: 'Both', text: 'n(both) = 58 − 50 = 8' },
    ],
    explanation: 'The two groups add up to 58 although there are only 50 members, so 8 members have been counted twice: they like both.',
    options: [
      { id: 'a', text: '22' },
      { id: 'b', text: '58' },
      { id: 'c', text: '8' },
      { id: 'd', text: '20' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Gave the members who like coffee only.', why: '50 − 28 = 22 is everyone outside the tea group.' },
      { value: 'b', mistake: 'Added the two groups.', why: 'The 58 counts the members who like both twice; the overlap is what 58 exceeds 50 by.', key: true },
      { value: 'd', mistake: 'Gave the members who like tea only.', why: '50 − 30 = 20 is everyone outside the coffee group.' },
    ],
  },
  {
    id: 'lesson:Q11:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c8',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'f(x) = 2x + 1 and g(x) = x². What is (f∘g)(3)?' },
    conventions: ['(f∘g)(x) means f(g(x)): apply g first, then f.'],
    hints: ['Work out g(3) first.'],
    working: [
      { title: 'Inner', text: 'g(3) = 9' },
      { title: 'Outer', text: 'f(9) = 2 × 9 + 1 = 19' },
    ],
    explanation: '(f∘g)(3) = f(g(3)) = f(9) = 19.',
    options: [
      { id: 'a', text: '19' },
      { id: 'b', text: '49' },
      { id: 'c', text: '63' },
      { id: 'd', text: '9' },
    ],
    answer: 'a',
    errors: [
      { value: 'b', mistake: 'Applied the functions in the wrong order.', why: 'g(f(3)) = g(7) = 49 is (g∘f)(3); (f∘g) applies g first.', key: true },
      { value: 'c', mistake: 'Multiplied f(3) by g(3).', why: 'Composition puts one function inside the other: 7 × 9 is a product, not a composition.' },
      { value: 'd', mistake: 'Worked out only the inner function.', why: 'g(3) = 9 must then be put into f.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Sixty volunteers, sixty-eight names**',
      `A college fest has ${STORY.people} volunteers, and every one of them works with the stage team, the food team, or both. The stage list has ${STORY.stage} names and the food list has ${STORY.food}.`,
      '',
      `The organiser adds the two lists, gets ${STORY.stage + STORY.food}, and orders that many badges. On the day, ${STORY.stage + STORY.food - STORY.people} badges are left over.`,
      '',
      `Nobody was missing. The ${storyBoth} volunteers who worked on both teams were on both lists, so they were counted twice. Counting the people in two groups means counting the overlap once, not twice.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the overlap comes out once**',
      `Adding the two lists counts each stage-only volunteer once, each food-only volunteer once, and each volunteer on both teams twice. Taking the overlap away once leaves everyone counted exactly once: ${STORY.stage} + ${STORY.food} − ${storyBoth} = ${STORY.people}.`,
      'With three groups the same idea runs one step further: someone in all three is added three times and taken away three times with the overlaps, so must be added back once.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'The volunteers by region',
      head: ['Region', 'Volunteers'],
      rows: [
        ['Stage only', String(STORY.stage - storyBoth)],
        ['Food only', String(STORY.food - storyBoth)],
        ['Both teams', String(storyBoth)],
        ['Total', String(STORY.people)],
      ],
    },
  },
  {
    type: 'diagram',
    svg: vennDiagram(),
    alt: `A rectangle for all 60 volunteers holds two overlapping circles, Stage and Food. The stage-only part holds ${STORY.stage - storyBoth}, the overlap holds ${storyBoth} and the food-only part holds ${STORY.food - storyBoth}.`,
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Set operations**: A ∪ B (in A or B or both), A ∩ B (in both), A − B (in A, not in B), A′ (in U, not in A). De Morgan: (A ∪ B)′ = A′ ∩ B′ and (A ∩ B)′ = A′ ∪ B′.',
      '• **Two groups**: n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Neither = total − n(A ∪ B).',
      '• **Three groups**: n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(C ∩ A) + n(A ∩ B ∩ C).',
      '• **Subsets**: a set of n elements has 2^n subsets (each element is in or out); every one except the set itself is proper, the empty set included, so 2^n − 1 are proper. The power set P(A) is the set of all subsets, so n(P(A)) = 2^n.',
      '• **Product set**: A × B is the set of ordered pairs (a, b) with a in A and b in B; n(A × B) = mn. A **relation** from A to B is any subset of A × B, so there are 2^(mn) of them.',
      '• **Relation on A**: reflexive (every (a, a) is in it), symmetric ((a, b) brings (b, a)), transitive ((a, b) and (b, c) bring (a, c)); all three make an **equivalence relation**.',
      '• **Function** from A to B: every element of A has exactly one image. Domain = A, range = the images used. **One-one**: no two elements share an image. **Onto**: every element of B is used. There are n(B)^n(A) functions from A to B.',
      '• **Composition**: (f∘g)(x) = f(g(x)), g first. **Inverse**: f⁻¹ undoes f; for f(x) = ax + b, f⁻¹(x) = (x − b)/a.',
    ].join('\n'),
  },
  {
    type: 'steps',
    title: 'Worked example: three groups',
    steps: [
      {
        title: 'The facts',
        md: 'Of 100 students, 45 take Accounts (A), 40 Economics (E) and 35 Law (L). 15 take A and E, 12 take E and L, 10 take L and A, and 5 take all three.',
      },
      { title: 'Add the groups', md: '45 + 40 + 35 = 120, which counts some students more than once.' },
      { title: 'Take away the overlaps', md: '120 − (15 + 12 + 10) = 83. The 5 who take all three have now been added three times and taken away three times.' },
      { title: 'Add back all three', md: '83 + 5 = 88 students take at least one subject.' },
      { title: 'The rest', md: '100 − 88 = 12 students take none of the three.' },
    ],
  },
  {
    type: 'why',
    md: [
      '**Why a set of n elements has 2^n subsets**',
      'To build a subset, go through the elements one by one and decide: in or out. That is 2 choices for each element, and the choices multiply: 2 × 2 × … × 2, n times, which is 2^n. Choosing “out” every time gives the empty set; choosing “in” every time gives the set itself.',
      'The same reasoning counts relations: A × B has mn pairs, each in or out of a relation, so there are 2^(mn) relations. It is 2^n, not 2n, and 2^(mn), not mn.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q11.card-${String(n).padStart(2, '0')}`,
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
    'Union and intersection',
    'A ∪ B holds every element in A or in B or in both. A ∩ B holds only the elements in both. Sets with nothing in common are disjoint: their intersection is ∅.',
    'A = {1, 2, 3} and B = {2, 3, 4}: A ∪ B = {1, 2, 3, 4} and A ∩ B = {2, 3}.',
    'Swapping the two: giving the common elements when the union is asked.',
  ),
  card(
    2,
    'c1',
    'Difference and complement',
    'A − B holds the elements of A that are not in B, so A − B and B − A differ. The complement A′ holds every element of the universal set U that is not in A.',
    'U = {1, 2, 3, 4, 5}, A = {1, 2, 3}, B = {2, 3, 4}: A − B = {1}, B − A = {4}, A′ = {4, 5}.',
    'Taking the difference the wrong way round, or leaving out of A′ the elements that are in neither set.',
  ),
  card(
    3,
    'c1',
    'De Morgan’s laws',
    'The complement of a union is the intersection of the complements, and the complement of an intersection is the union of the complements: (A ∪ B)′ = A′ ∩ B′ and (A ∩ B)′ = A′ ∪ B′.',
    'U = {1, 2, 3, 4, 5}, A = {1, 2}, B = {2, 3}: (A ∪ B)′ = {4, 5}, and A′ ∩ B′ = {3, 4, 5} ∩ {1, 4, 5} = {4, 5}.',
    'Keeping ∪ as ∪ when the complement is taken.',
  ),
  card(
    4,
    'c2',
    'Counting two groups',
    'n(A ∪ B) = n(A) + n(B) − n(A ∩ B). Those in both are in each group’s count, so they come out once.',
    'In a class 25 play cricket, 18 play football and 7 play both: 25 + 18 − 7 = 36 play at least one.',
    'Adding the two groups without taking out the overlap.',
  ),
  card(
    5,
    'c2',
    'Only one group, and neither',
    'A only = n(A) − n(A ∩ B). Exactly one of the two = n(A) + n(B) − 2 × n(A ∩ B). Neither = total − n(A ∪ B).',
    'Of 50 people, 25 cricket, 18 football, 7 both: cricket only 18, exactly one 29, neither 50 − 36 = 14.',
    'Forgetting those who are in neither group when the total is given.',
  ),
  card(
    6,
    'c3',
    'Counting three groups',
    'n(A ∪ B ∪ C) = n(A) + n(B) + n(C) − n(A ∩ B) − n(B ∩ C) − n(C ∩ A) + n(A ∩ B ∩ C).',
    'Groups 20, 18, 15; overlaps 7, 5, 6; all three 3: 53 − 18 + 3 = 38 in at least one.',
    'Leaving out the last term, + n(A ∩ B ∩ C).',
  ),
  card(
    7,
    'c3',
    'Exactly one, exactly two',
    'Exactly two = (sum of the three overlaps) − 3 × (all three). A only = n(A) − n(A ∩ B) − n(C ∩ A) + n(A ∩ B ∩ C).',
    'Overlaps 7, 5, 6 and all three 3: exactly two = 18 − 9 = 9. With n(A) = 20: A only = 20 − 7 − 6 + 3 = 10.',
    'Taking the overlaps as the number in exactly two, when each overlap also holds those in all three.',
  ),
  card(
    8,
    'c4',
    'How many subsets',
    'A set of n elements has 2^n subsets, counting the empty set and the set itself. The power set P(A) is the set of all of them, so it has 2^n elements.',
    'A = {a, b, c}: 2³ = 8 subsets: ∅, three of one element, three of two, and A itself.',
    'Writing 2n in place of 2^n.',
  ),
  card(
    9,
    'c4',
    'Proper subsets and fixed elements',
    'Every subset except the set itself is proper, the empty set included: 2^n − 1. Leaving out the empty set as well gives the non-empty proper subsets: 2^n − 2. Subsets that must contain a chosen element: 2^(n − 1), since only the other n − 1 elements are free.',
    'A = {1, 2, 3, 4}: 15 proper subsets, 14 of them non-empty; 8 subsets contain the element 1.',
    'Leaving out the empty set, which is a proper subset of every non-empty set.',
  ),
  card(
    10,
    'c5',
    'Cartesian product',
    'A × B is the set of ordered pairs (a, b) with a from A and b from B. Order matters, so A × B and B × A differ, and n(A × B) = n(A) × n(B).',
    'A = {1, 2}, B = {x, y, z}: A × B has 2 × 3 = 6 pairs, such as (1, x); (x, 1) is in B × A instead.',
    'Writing the pairs the wrong way round, or adding the sizes instead of multiplying.',
  ),
  card(
    11,
    'c5',
    'How many relations',
    'A relation from A to B is any subset of A × B. With n(A) = m and n(B) = n, A × B has mn pairs, so there are 2^(mn) relations, the empty relation included.',
    'n(A) = 2 and n(B) = 3: A × B has 6 pairs, so there are 2⁶ = 64 relations from A to B.',
    'Giving mn, the number of pairs, as the number of relations.',
  ),
  card(
    12,
    'c6',
    'Reflexive, symmetric, transitive',
    'On a set A, a relation is reflexive if every (a, a) is in it, symmetric if (a, b) brings (b, a), and transitive if (a, b) and (b, c) bring (a, c). All three together make an equivalence relation.',
    'On the integers, “x − y is divisible by 3” is an equivalence relation; “x ≤ y” is reflexive and transitive but not symmetric.',
    'Calling a relation transitive without checking every chain (a, b), (b, c).',
  ),
  card(
    13,
    'c7',
    'Function, domain and range',
    'A function from A to B gives every element of A exactly one image in B. A is the domain, B the codomain, and the set of images actually used is the range.',
    'f = {(1, p), (2, q), (3, p)} from {1, 2, 3} to {p, q, r}: domain {1, 2, 3}, range {p, q}, codomain {p, q, r}.',
    'Swapping the domain and the range, or giving the codomain as the range.',
  ),
  card(
    14,
    'c7',
    'One-one and onto',
    'One-one: different elements have different images. Onto: every element of the codomain is an image. Both together make a bijection. There are n(B)^n(A) functions from A to B in all.',
    'From a set of 3 to a set of 4 there are 4³ = 64 functions, of which 4 × 3 × 2 = 24 are one-one and none is onto.',
    'Confusing one-one with onto, or writing n(A)^n(B).',
  ),
  card(
    15,
    'c8',
    'Composition',
    '(f∘g)(x) = f(g(x)): work out g first, then put the result into f. In general f∘g and g∘f are different functions.',
    'f(x) = 2x + 1, g(x) = x²: (f∘g)(3) = f(9) = 19, but (g∘f)(3) = g(7) = 49.',
    'Applying the functions in the wrong order.',
  ),
  card(
    16,
    'c8',
    'Inverse function',
    'f⁻¹ undoes f: f⁻¹(y) is the x with f(x) = y. Write y = f(x), swap x and y, and solve for y. Only a one-one and onto function has an inverse.',
    'f(x) = 3x + 6: f⁻¹(x) = (x − 6)/3, so f⁻¹(21) = 5, and indeed f(5) = 21.',
    'Taking f⁻¹(x) to be 1 ÷ f(x).',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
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

const COMPLEMENT = 'A′ is the complement of A: every element of the universal set U that is not in A.';
const BOTH_INCLUDES_ALL = 'A figure for two groups together counts everyone in both of them, including anyone who is also in the third group.';
const PROPERTY = 'One-one: different elements of A have different images. Onto: every element of B is the image of some element of A.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'U = {1, 2, 3, 4, 5, 6, 7, 8}, A = {2, 4, 6, 8} and B = {1, 2, 3, 4}. Which set is A ∩ B′?',
    conventions: [COMPLEMENT],
    hints: ['First list B′, the elements of U outside B.', 'Then keep the elements of A that are in B′.'],
    working: [
      ['Complement', 'B′ = {5, 6, 7, 8}'],
      ['Intersection', 'A ∩ B′ = {6, 8}'],
    ],
    explanation: 'A ∩ B′ keeps the elements of A that are not in B, which is the same as A − B = {6, 8}.',
    options: ['{1, 3}', '{6, 8}', '{2, 4}', '{5, 7}'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the elements of B that are not in A.', why: 'That is B ∩ A′, the difference the wrong way round.', key: true },
      c: { mistake: 'Kept the elements common to A and B.', why: 'A ∩ B′ keeps only elements of A outside B.' },
      d: { mistake: 'Took the elements in neither set.', why: 'That is A′ ∩ B′; the elements must be in A.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'In a group of students, 32 take Mathematics, 26 take Economics and 12 take both. How many take at least one of the two?',
    conventions: ['The figure for each subject counts everyone who takes it, including those who take both.'],
    hints: ['n(A ∪ B) = n(A) + n(B) − n(A ∩ B).'],
    working: [['At least one', '32 + 26 − 12 = 46']],
    explanation: 'The 12 who take both are in both counts, so they are taken out once: 46.',
    options: ['34', '70', '58', '46'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the overlap out twice.', why: 'That counts only those who take exactly one subject.' },
      b: { mistake: 'Added the overlap instead of taking it out.', why: 'Those who take both are already counted twice in 32 + 26.' },
      c: { mistake: 'Added the two groups without taking out the overlap.', why: 'The 12 who take both would be counted twice.', key: true },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'How many proper subsets does the set {p, q, r, s, t} have?',
    conventions: ['The empty set is a proper subset of a set; only the set itself is not.'],
    hints: ['A set of n elements has 2^n subsets.', 'Only the set itself is not proper.'],
    working: [
      ['Subsets', '2⁵ = 32'],
      ['Proper subsets', '32 − 1 = 31'],
    ],
    explanation: 'Of the 32 subsets, every one except the set itself is proper: 31.',
    options: ['31', '32', '10', '30'],
    answer: 'a',
    errors: {
      b: { mistake: 'Counted the set itself as a proper subset.', why: 'A proper subset must differ from the set.', key: true },
      c: { mistake: 'Used 2 × 5 in place of 2⁵.', why: 'Each element is in or out: 2 multiplied by itself 5 times.' },
      d: { mistake: 'Also left out the empty set.', why: 'The empty set is a proper subset of every non-empty set; 30 counts only the non-empty proper subsets.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'A = {1, 2, 3} and B = {x, y}. How many different relations are there from A to B?',
    conventions: ['A relation from A to B is any subset of A × B, the empty set included.'],
    hints: ['Count the pairs in A × B first.', 'Each pair is in a relation or not.'],
    working: [
      ['Pairs', 'n(A × B) = 3 × 2 = 6'],
      ['Relations', '2⁶ = 64'],
    ],
    explanation: 'A × B has 6 pairs, and every subset of it is a relation, so there are 2⁶ = 64 relations.',
    options: ['8', '6', '64', '32'],
    answer: 'c',
    errors: {
      a: { mistake: 'Counted the functions from A to B.', why: '2³ = 8 counts functions; a relation need not give each element one image.' },
      b: { mistake: 'Counted the pairs in A × B instead of the relations.', why: 'A relation is any subset of A × B, so count the subsets.', key: true },
      d: { mistake: 'Used 2^(3 + 2) in place of 2^(3 × 2).', why: 'A × B has 3 × 2 pairs, not 3 + 2.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'In a survey, n(A) = 20, n(B) = 18, n(C) = 15, n(A ∩ B) = 7, n(B ∩ C) = 5, n(C ∩ A) = 6 and n(A ∩ B ∩ C) = 3. How many people are in at least one of A, B and C?',
    conventions: [BOTH_INCLUDES_ALL],
    hints: ['Add the groups, take away the overlaps, add back all three.'],
    working: [['At least one', '20 + 18 + 15 − 7 − 5 − 6 + 3 = 38']],
    explanation: 'Those in all three are added three times and taken away three times, so they go back once: 38.',
    options: ['35', '38', '53', '32'],
    answer: 'b',
    errors: {
      a: { mistake: 'Did not add back those in all three.', why: 'They have been taken away as often as they were added.', key: true },
      c: { mistake: 'Did not take out any overlap.', why: 'Anyone in two or three groups is then counted more than once.' },
      d: { mistake: 'Took those in all three away instead of adding them back.', why: 'They were already taken away three times with the overlaps.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'A = {1, 2, 3} and R = {(1, 1), (1, 2), (2, 1), (2, 2), (3, 3)} is a relation on A. Which description of R is right?',
    conventions: ['A relation on A is a subset of A × A.'],
    hints: ['Check every (a, a), every reverse pair, and every chain (a, b), (b, c).'],
    working: [
      ['Reflexive', '(1, 1), (2, 2) and (3, 3) are all in R.'],
      ['Symmetric', '(1, 2) and (2, 1) are both in R.'],
      ['Transitive', '(1, 2), (2, 1) bring (1, 1); (2, 1), (1, 2) bring (2, 2); both are in R.'],
    ],
    explanation: 'R is reflexive, symmetric and transitive, so it is an equivalence relation. It splits A into the classes {1, 2} and {3}.',
    options: [
      'Reflexive and symmetric, but not transitive',
      'Reflexive and transitive, but not symmetric',
      'An equivalence relation: reflexive, symmetric and transitive',
      'Symmetric and transitive, but not reflexive',
    ],
    answer: 'c',
    errors: {
      a: { mistake: 'Judged R not transitive although it is.', why: 'Every chain in R, such as (1, 2) and (2, 1), ends in a pair that is in R.', key: true },
      b: { mistake: 'Judged R not symmetric although it is.', why: 'The only pair with different entries, (1, 2), has its reverse (2, 1) in R.' },
      d: { mistake: 'Judged R not reflexive although it is.', why: '(1, 1), (2, 2) and (3, 3) are all in R.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'f = {(1, a), (2, c), (3, d)} is a function from A = {1, 2, 3} to B = {a, b, c, d}. Which description of f is right?',
    conventions: [PROPERTY],
    hints: ['Do two elements of A share an image?', 'Is every element of B an image?'],
    working: [
      ['One-one?', 'The images a, c and d are all different: one-one.'],
      ['Onto?', 'b is not an image: not onto.'],
    ],
    explanation: 'No two elements share an image, so f is one-one; b is nobody’s image, so f is not onto.',
    options: ['One-one but not onto', 'Onto but not one-one', 'One-one and onto (a bijection)', 'Neither one-one nor onto'],
    answer: 'a',
    errors: {
      b: { mistake: 'Confused one-one with onto.', why: 'No two elements share an image, so f is one-one; b is not an image, so f is not onto.', key: true },
      c: { mistake: 'Judged f onto although b is not an image.', why: 'Onto needs every element of B to be used.' },
      d: { mistake: 'Judged f not one-one although no two elements share an image.', why: 'The images a, c and d are all different.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c8',
    difficulty: 'medium',
    text: 'f(x) = 3x − 2 on the real numbers. Which expression is f⁻¹(x)?',
    conventions: ['f⁻¹ is the inverse function of f: f⁻¹(y) is the x for which f(x) = y.'],
    hints: ['Write y = 3x − 2, swap x and y, and solve for y.'],
    working: [
      ['Swap', 'x = 3y − 2'],
      ['Solve', '3y = x + 2, so y = (x + 2)/3'],
    ],
    explanation: 'f multiplies by 3 and then takes away 2, so f⁻¹ adds 2 and then divides by 3: (x + 2)/3.',
    options: ['x/3 + 2', '(x − 2)/3', '1/(3x − 2)', '(x + 2)/3'],
    answer: 'd',
    errors: {
      a: { mistake: 'Undid the steps in the wrong order.', why: 'The last step of f, taking away 2, is undone first.' },
      b: { mistake: 'Took away 2 instead of adding it.', why: 'f takes 2 away, so undoing f adds 2 back.' },
      c: { mistake: 'Took f⁻¹(x) to mean 1 ÷ f(x).', why: 'The inverse undoes f; it is not the reciprocal.', key: true },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'A = {1, 2, 3} and B = {a, b, c, d, e}. How many one-one functions are there from A to B?',
    conventions: [PROPERTY],
    hints: ['The first element of A has 5 choices of image, the next one fewer.'],
    working: [['Count', '5 × 4 × 3 = 60']],
    explanation: 'Each image once used cannot be used again, so the choices are 5, 4 and 3: 60.',
    options: ['125', '10', '60', '243'],
    answer: 'c',
    errors: {
      a: { mistake: 'Counted every function, not only the one-one ones.', why: '5³ = 125 lets two elements share an image.', key: true },
      b: { mistake: 'Counted only which images are used, not which element goes where.', why: 'Each choice of 3 images can be matched to A in 3 × 2 × 1 = 6 ways.' },
      d: { mistake: 'Raised 3 to the power 5.', why: 'Each of the 3 elements of A picks an image, so the base is the size of B.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'In a housing society of 200 families, 90 read paper A, 80 read paper B and 70 read paper C. 30 read A and B, 25 read B and C, 20 read C and A, and 10 read all three. How many families read none of the three?',
    conventions: [BOTH_INCLUDES_ALL, 'Every family answered the survey.'],
    hints: ['First find how many read at least one paper.'],
    working: [
      ['At least one', '90 + 80 + 70 − 30 − 25 − 20 + 10 = 175'],
      ['None', '200 − 175 = 25'],
    ],
    explanation: '175 families read at least one paper, so 200 − 175 = 25 read none.',
    options: ['35', '25', '45', '175'],
    answer: 'b',
    errors: {
      a: { mistake: 'Did not add back those who read all three.', why: 'They are added three times and taken away three times, so they go back once.', key: true },
      c: { mistake: 'Took those who read all three away instead of adding them back.', why: 'They were already taken away three times with the overlaps.' },
      d: { mistake: 'Gave the number who read at least one paper.', why: 'The question asks for those who read none.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: sixty volunteers, sixty-eight names'),
  cardsLevel(T, 2, 'Cards: rules and words'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q11.set-terms', 'Q11.relation-terms', 'Q11.set-operation', 'Q11.ordered-pair', 'Q11.which-is-function'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First counts', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Sets and counting', 10, 0.7, {
    templateIds: [
      'Q11.set-laws',
      'Q11.two-set-neither',
      'Q11.three-set-union',
      'Q11.three-set-exactly',
      'Q11.subsets-with-condition',
      'Q11.product-of-overlaps',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'Relations and functions', 10, 0.7, {
    templateIds: ['Q11.relation-properties', 'Q11.function-count', 'Q11.one-one-onto', 'Q11.composition-formula', 'Q11.inverse-value'],
    handwrittenIds: hwIds(7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Set', definition: 'A well-defined collection of distinct objects, called its elements.' },
  { term: 'Universal set', definition: 'The set that holds every element under discussion, written U.' },
  { term: 'Complement', definition: 'The elements of the universal set that are not in a given set, written A′.' },
  { term: 'Disjoint sets', definition: 'Two sets that have no element in common.' },
  { term: 'Power set', definition: 'The set of all the subsets of a given set, written P(A); a set of n elements has 2^n subsets.' },
  { term: 'Cartesian product', definition: 'A × B, the set of ordered pairs (a, b) with a from A and b from B.' },
  { term: 'Relation', definition: 'Any subset of a Cartesian product A × B; a relation on A is a subset of A × A.' },
  { term: 'Equivalence relation', definition: 'A relation that is reflexive, symmetric and transitive.' },
  { term: 'Function', definition: 'A relation from A to B that gives every element of A exactly one image in B.' },
  { term: 'Domain and range', definition: 'The domain is the set a function or relation starts from; the range is the set of images actually used.' },
  { term: 'Codomain', definition: 'The set B in a function from A to B; the range is part of it.' },
  { term: 'Bijection', definition: 'A function that is both one-one and onto; only such a function has an inverse.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U7',
    unitTitle: 'Sets, Relations, Functions, Limits and Continuity',
    title: 'Sets, relations and functions',
    summary:
      'Sets and their operations, counting two and three overlapping groups, subsets and power sets, Cartesian products and the number of relations, reflexive, symmetric, transitive and equivalence relations, functions with their domain and range, one-one and onto functions, and composition and inverse.',
    order: 11,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
