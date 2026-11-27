/**
 * Q17 Seating arrangements: the topic pack (concepts, lesson, cards, hand-written questions, ladder
 * and glossary). Paper 3 is MCQ-only, so every question here is a four-option MCQ whose wrong
 * options are named slips. Every puzzle is given as numbered clues in words, with no diagram, and
 * has exactly one arrangement; the pack test solves each one by brute force.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q17';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'A row facing one way',
    oneLiner: 'In a row facing north, a person’s right is your right as you picture them; facing south, it is your left.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c2',
    title: 'Two rows facing each other',
    oneLiner: 'Two rows that face each other run in opposite directions: the left end of one row faces the right end of the other.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'A round table facing the centre',
    oneLiner: 'Facing the centre, going to someone’s right is anticlockwise seen from above; “second to the right” leaves one person between.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'A round table facing outward',
    oneLiner: 'Facing away from the centre, going to someone’s right is clockwise seen from above, the reverse of facing the centre.',
    links: ['c3', 'c5'],
  },
  {
    id: 'c5',
    title: 'Opposite seats and counts round a table',
    oneLiner: 'With an even number at a round table, the person opposite is half the table away; the people between two others are counted going one way round.',
    links: ['c3', 'c4'],
  },
  {
    id: 'c6',
    title: 'Puzzles with a second attribute',
    oneLiner: 'When each person also likes a different thing, fix the seats first, then fill a person-by-thing grid from the clues that link the two.',
    links: ['c1', 'c3'],
  },
];

// ---------------------------------------------------------------- lesson

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q17:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: [
        'Five friends, Aman, Bindu, Chaitra, Dhruv and Ekansh, sit in a row, all facing south.',
        '1. Aman sits at the extreme left end of the row.',
        '2. Chaitra sits second to the right of Aman.',
        '3. Ekansh sits at one end of the row.',
        '4. Dhruv sits next to Ekansh.',
        'Who sits immediately to the right of Chaitra?',
      ].join('\n'),
    },
    conventions: ['Left and right are each person’s own left and right, as that person faces.'],
    hints: ['Write the row from the people’s own left end to their own right end: Aman comes first.'],
    working: [
      { title: 'Place Aman and Chaitra', text: 'Aman is first from the left end; Chaitra, second to Aman’s right, is third.' },
      { title: 'The rest', text: 'Ekansh takes the other end, fifth, with Dhruv fourth beside Ekansh; Bindu is second.' },
      { title: 'Answer', text: 'From the left: Aman, Bindu, Chaitra, Dhruv, Ekansh. Immediately to Chaitra’s right is Dhruv.' },
    ],
    explanation: 'Written from the people’s own left, the row is Aman, Bindu, Chaitra, Dhruv, Ekansh, so Dhruv sits immediately to Chaitra’s right.',
    options: [
      { id: 'a', text: 'Bindu' },
      { id: 'b', text: 'Dhruv' },
      { id: 'c', text: 'Ekansh' },
      { id: 'd', text: 'Aman' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took Chaitra’s right as if Chaitra faced north, but Chaitra faces south.', why: 'All the clues use the people’s own left and right; on their own right of Chaitra sits Dhruv.', key: true },
      { value: 'c', mistake: 'Skipped the person right next to Chaitra.', why: 'Immediately to the right is the very next seat.' },
      { value: 'd', mistake: 'Swapped left and right, and also went one seat too far.', why: 'Aman is second to Chaitra’s left, not next to Chaitra on the right.' },
    ],
  },
  {
    id: 'lesson:Q17:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: [
        'Five friends, Gita, Hemant, Indu, Jagdish and Kamla, sit around a circular table, all facing the centre.',
        '1. Hemant sits immediately to the right of Gita.',
        '2. Kamla sits immediately to the left of Gita.',
        '3. Jagdish sits next to Kamla.',
        'Who sits second to the right of Hemant?',
      ].join('\n'),
    },
    conventions: [
      'Left and right are each person’s own left and right, as that person faces.',
      'Only the order round the table matters: the same arrangement turned round the table counts as one.',
    ],
    hints: ['Going to the right of someone facing the centre is anticlockwise seen from above; keep going the same way round.'],
    working: [
      { title: 'Round to the right from Gita', text: 'Gita, Hemant, then two seats, then Kamla (who is on Gita’s left).' },
      { title: 'Jagdish and Indu', text: 'Jagdish sits next to Kamla, in the seat before Kamla, and Indu takes the last seat: Gita, Hemant, Indu, Jagdish, Kamla.' },
      { title: 'Answer', text: 'From Hemant to the right: Indu first, Jagdish second.' },
    ],
    explanation: 'Going round to the right from Gita the order is Gita, Hemant, Indu, Jagdish, Kamla, so the second person to Hemant’s right is Jagdish.',
    options: [
      { id: 'a', text: 'Indu' },
      { id: 'b', text: 'Kamla' },
      { id: 'c', text: 'Jagdish' },
      { id: 'd', text: 'Gita' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Counted Hemant as the first place, so stopped one seat short.', why: 'Counting starts at the seat next to Hemant; Indu is first, Jagdish second.' },
      { value: 'b', mistake: 'Took Hemant’s right as if Hemant faced away from the centre.', why: 'Facing the centre, right is anticlockwise; Kamla is second to Hemant’s left.', key: true },
      { value: 'd', mistake: 'Swapped left and right, and also stopped one seat short.', why: 'Gita is immediately to Hemant’s left.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**The photographer’s problem**',
      'A photographer lines up five cousins on a bench, facing the camera, and calls out: “Rani, move one place to your right.” Rani moves, and the photographer sighs: Rani has moved the wrong way, as seen from behind the camera.',
      '',
      'Nobody was wrong. Rani faces the camera, so Rani’s right hand is on the photographer’s left. Every seating puzzle turns on this one idea: **left and right belong to the person who is sitting**, and they depend on which way that person faces.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why facing decides everything**',
      'Your right hand is where it is because of the way you face. Turn round and your right hand points the other way. So a row facing north and a row facing south have their right ends at opposite ends, and two rows facing each other run in opposite directions.',
      'At a round table the same rule gives a direction of travel: seen from above, going to the right of someone facing the centre is anticlockwise, and of someone facing away from the centre is clockwise.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Which way is “to the right”?',
      head: ['Where people sit', 'Going to a person’s right'],
      rows: [
        ['A row facing north (drawn facing up the page)', 'Towards your right on the page'],
        ['A row facing south (drawn facing down the page)', 'Towards your left on the page'],
        ['Round table, facing the centre', 'Anticlockwise, seen from above'],
        ['Round table, facing away from the centre', 'Clockwise, seen from above'],
        ['Two rows facing each other', 'Opposite ways in the two rows'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: six friends at a round table',
    steps: [
      {
        title: 'The clues',
        md: 'Six friends, Mohit, Neel, Omar, Pinky, Ruchi and Sohan, sit round a table facing the centre. (1) Pinky sits opposite Mohit. (2) Neel sits immediately to the right of Mohit. (3) Ruchi sits second to the left of Neel. (4) Sohan sits next to Neel. Who sits immediately to the right of Pinky?',
      },
      { title: 'Fix one person', md: 'Turning the table changes nothing, so put Mohit anywhere and number the seats 1 to 5 going round to Mohit’s right.' },
      { title: 'Place the firm clues', md: 'Neel takes seat 1, immediately to Mohit’s right. Pinky, opposite Mohit, takes seat 3.' },
      { title: 'Count carefully', md: 'Second to the left of Neel: the first seat is Mohit’s, the second is seat 5. Ruchi sits in seat 5.' },
      { title: 'Finish', md: 'Seats 2 and 4 are left. Sohan sits next to Neel, so Sohan takes seat 2 and Omar seat 4.' },
      { title: 'Answer', md: 'Pinky is in seat 3, so immediately to Pinky’s right is seat 4: Omar.' },
    ],
  },
  {
    type: 'text',
    md: [
      '**The rules every clue follows**',
      '• **Own view**: left and right are always the sitting person’s own.',
      '• **Counting**: “second to the right of X” is the second seat counted from X towards X’s right, so one person sits between them; “immediately to the right” is the very next seat. X is not counted.',
      '• **Between**: “X sits between Y and Z, next to both” means Y and Z are X’s two neighbours. “Exactly two people sit between X and Y” counts only those strictly between.',
      '• **Ends**: the extreme left end of a row is the end on the people’s own left. Counting from an end, the end seat is first.',
      '• **Two rows**: each person faces one person in the other row; the left end of one row faces the right end of the other.',
      '• **Round tables**: only the order matters. With an even number of people, the person opposite X is half the table away. Going round from X to Y one way meets different people from going the other way.',
      '• **A second attribute**: when each person also likes a different thing, place the people first, then match each thing to a seat.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why one clue at a time works**',
      'Each clue rules out some arrangements. A clue that ties two people together (next to, opposite, second to the right) rules out the most, so it goes first; a clue that says who does not sit somewhere is best kept for the last choice between two cases.',
      'When two cases remain, write both down and test each against the unused clues. A sound puzzle leaves exactly one.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q17.card-${String(n).padStart(2, '0')}`,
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
    'Left and right in a seating puzzle',
    'Left and right are always the sitting person’s own left and right. They depend on the way that person faces, not on how the puzzle is drawn.',
    'Five people sit in a row facing south. If you draw north at the top, they face down the page, so their right hand is on your left.',
    'Reading left and right from the page instead of from the person.',
  ),
  card(
    2,
    'c1',
    'Second to the right',
    '“Second to the right of X” is the second seat counted from X towards X’s right. X is not counted, so exactly one person sits between them. “Immediately to the right” is the very next seat.',
    'Row from the left end: P, Q, R, S, T, all facing north. Second to the right of Q is S; immediately to the right of Q is R.',
    'Counting X as the first seat, which lands one seat short.',
  ),
  card(
    3,
    'c1',
    'The ends of a row',
    'The extreme left end of a row is the end on the people’s own left. Counting a place from an end, the end seat is first.',
    'Row facing north from the left: P, Q, R, S, T. Q is second from the left end and fourth from the right end; 2 + 4 = 5 + 1.',
    'Counting from the wrong end when the row faces south.',
  ),
  card(
    4,
    'c1',
    'People between two others',
    '“Exactly m people sit between X and Y” counts only those strictly between. If X and Y are in places p and q of a row, that is |p − q| − 1.',
    'In places 2 and 6 of a row, 6 − 2 − 1 = 3 people sit between them.',
    'Giving 6 − 2 = 4, which counts one of the two people as well.',
  ),
  card(
    5,
    'c1',
    'Sitting between, next to both',
    '“X sits between Y and Z, next to both” means Y and Z are X’s two neighbours, one on each side. It does not say which side each is on.',
    'Row from the left: P, Q, R. Q sits between P and R, next to both; so does any order with Q in the middle, such as R, Q, P.',
    'Taking “between” as “next to” only one of them, or fixing which side each is on.',
  ),
  card(
    6,
    'c2',
    'Two rows facing each other',
    'When two rows face each other, the people in one row face the people in the other, seat for seat. The rows run in opposite directions: the left end of one row faces the right end of the other.',
    'Row 1 faces south and row 2 faces north. The person at the left end of row 1 faces the person at the right end of row 2.',
    'Lining up both rows from left to right as if they faced the same way.',
  ),
  card(
    7,
    'c2',
    'Who faces the person beside X',
    'To find who faces the person to X’s right: first move to X’s own right in X’s row, then look straight across to the other row.',
    'Row 1 (facing south), from its left: A, B, C. Row 2 (facing north), from its left: D, E, F. B’s right is C; C faces D.',
    'Stopping at the neighbour, or looking across first and then moving along the other row.',
  ),
  card(
    8,
    'c3',
    'Right at a table facing the centre',
    'At a round table with everyone facing the centre, going to a person’s right is anticlockwise seen from above. Counting continues round the table the same way.',
    'Going round to the right from P: P, Q, R, S, T. Second to the right of S is P, going on round past T.',
    'Going clockwise, the way that is right only for someone facing outward.',
  ),
  card(
    9,
    'c3',
    'Turning the table changes nothing',
    'At a round table only the order matters, so one person can be placed anywhere first. Every other seat is then fixed by counting from that person.',
    'Six people facing the centre: put P anywhere, and “Q sits opposite P” fixes Q three seats round.',
    'Treating the same order turned round the table as a different arrangement.',
  ),
  card(
    10,
    'c4',
    'Right at a table facing outward',
    'At a round table with everyone facing away from the centre, going to a person’s right is clockwise seen from above, the opposite of facing the centre.',
    'Seven people face outward. Going round clockwise from P: P, Q, R. Then Q sits immediately to the right of P.',
    'Using the facing-the-centre direction for people who face outward.',
  ),
  card(
    11,
    'c5',
    'Sitting opposite at a round table',
    'With an even number of people at a round table, the person opposite X is half the table away, counted either way round. With an odd number, nobody sits directly opposite.',
    'Eight people face the centre. If Q sits fourth to the right of P, Q is also fourth to the left of P, so Q sits opposite P.',
    'Looking for a seat directly opposite at a table of seven, where there is none.',
  ),
  card(
    12,
    'c5',
    'Counting the people between, one way round',
    'At a round table two people split the others into two groups: those met going one way round and those met going the other way. The two counts add up to the number of people less two.',
    'Seven people: if two people sit between P and Q going towards P’s right, then 7 − 2 − 2 = 3 sit between them going the other way.',
    'Going round the wrong way, or counting one of the two named people.',
  ),
  card(
    13,
    'c2',
    'Diagonally opposite in two rows',
    'In two rows facing each other, a person at an end of one row is diagonally opposite the person at the far end of the other row: not the one faced, but the one at the other end.',
    'Rows of three. Row 1 from its own left: A, B, C. Row 2 from its own left: D, E, F. A faces F, so A is diagonally opposite D, and C is diagonally opposite F.',
    'Taking the person faced as the one diagonally opposite.',
  ),
  card(
    14,
    'c6',
    'Seats and things liked',
    'When each person also likes a different thing, fix the seats first from the seat clues, then use the clues that link a thing to a seat (“the person who likes mangoes sits next to P”) to fill a person-by-thing grid.',
    'Seats fixed as P, Q, R. “The person who likes tea sits immediately to the right of P” gives Q tea when they face north.',
    'Answering with the thing liked by the person in the question instead of by the person found.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  lines: string[];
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
    prompt: { text: s.lines.join('\n') },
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

const OWN = 'Left and right are each person’s own left and right, as that person faces.';
const KTH = '“Second to the right of X” is the second seat counted from X towards X’s right, so one person sits between them; “immediately to the right” is the very next seat.';
const TURN = 'Only the order round the table matters: the same arrangement turned round the table counts as one.';
const STRICT = 'People “between” two others are those strictly between them; the two named people are not counted.';
const START = 'Start from a clue that ties two people firmly together and place the rest one clue at a time.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    lines: [
      'Five friends, Kavya, Mohan, Prakash, Ritu and Tanvi, sit in a row, all facing north.',
      '1. Kavya sits at the extreme left end of the row.',
      '2. Mohan sits second to the right of Kavya.',
      '3. Tanvi sits immediately to the right of Mohan.',
      '4. Ritu sits next to Kavya.',
      'Who sits second to the right of Mohan?',
    ],
    conventions: [OWN, KTH],
    hints: ['Facing north, the people’s right is your right if you draw north at the top.', START],
    working: [
      ['The row', 'From the left end: Kavya, Ritu, Mohan, Tanvi, Prakash.'],
      ['Answer', 'From Mohan to the right: Tanvi first, Prakash second.'],
    ],
    explanation: 'The only order from the left end is Kavya, Ritu, Mohan, Tanvi, Prakash, so Prakash sits second to the right of Mohan.',
    options: ['Kavya', 'Tanvi', 'Prakash', 'Ritu'],
    answer: 'c',
    errors: {
      a: { mistake: 'Swapped Mohan’s left and right.', why: 'Kavya is second to Mohan’s left; the people face north, so their right is towards the east end.', key: true },
      b: { mistake: 'Counted Mohan as the first place, so stopped one seat short.', why: 'Tanvi is immediately to Mohan’s right; second to the right is one seat further.' },
      d: { mistake: 'Swapped left and right, and also stopped one seat short.', why: 'Ritu is immediately to Mohan’s left.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c1',
    difficulty: 'easy',
    lines: [
      'Six friends, Dev, Gita, Hari, Isha, Jatin and Leela, sit in a row, all facing south.',
      '1. Leela sits at the extreme right end of the row.',
      '2. Isha sits third to the right of Dev.',
      '3. Gita sits immediately to the right of Dev.',
      '4. Jatin sits next to Leela.',
      'How many people sit between Gita and Leela?',
    ],
    conventions: [OWN, KTH, STRICT],
    hints: ['Write the row from the people’s own left end. Dev, Gita and Isha fit in first, second and fourth, or second, third and fifth; only one leaves Jatin a seat beside Leela.', START],
    working: [
      ['The row', 'From the people’s own left end: Dev, Gita, Hari, Isha, Jatin, Leela.'],
      ['Answer', 'Gita is second and Leela sixth: Hari, Isha and Jatin sit between, so 3.'],
    ],
    explanation: 'Gita is in place 2 and Leela in place 6, so 6 − 2 − 1 = 3 people sit between them.',
    options: ['4', '1', '5', '3'],
    answer: 'd',
    errors: {
      a: { mistake: 'Subtracted the two places in the row, which counts one of Gita and Leela as well.', why: 'The places differ by 4, but only the three people strictly between are counted.', key: true },
      b: { mistake: 'Counted the people outside Gita and Leela, not those between them.', why: 'Only Dev sits beyond the two; three sit between.' },
      c: { mistake: 'Counted Gita and Leela themselves as well.', why: 'Only the people strictly between the two are counted.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c1',
    difficulty: 'easy',
    lines: [
      'Five friends, Bina, Charu, Dinesh, Farida and Gaurav, sit in a row, all facing north.',
      '1. Gaurav sits at the extreme right end of the row.',
      '2. Charu sits second to the left of Farida.',
      '3. Bina does not sit next to Charu.',
      'What is Dinesh’s position from the right end of the row?',
    ],
    conventions: [OWN, KTH, 'A position is counted from the end named, the end seat being first.'],
    hints: ['Try both places for Charu and Farida, and keep the one where Bina can avoid Charu.', START],
    working: [
      ['Two cases', 'Charu and Farida are in places 1 and 3, or 2 and 4, from the left. In the second case places 1 and 3 are left, and both are next to Charu, so Bina has no seat.'],
      ['Bina and Dinesh', 'In the first case places 2 and 4 are left; place 2 is next to Charu, so Bina takes place 4 and Dinesh place 2.'],
      ['The row', 'From the left end: Charu, Dinesh, Farida, Bina, Gaurav.'],
      ['Answer', 'From the right end: Gaurav first, Bina second, Farida third, Dinesh fourth.'],
    ],
    explanation: 'The only order from the left is Charu, Dinesh, Farida, Bina, Gaurav, so Dinesh is fourth from the right end.',
    options: ['Second from the right end', 'Fourth from the right end', 'Third from the right end', 'First from the right end'],
    answer: 'b',
    errors: {
      a: { mistake: 'Counted from the left end of the row.', why: 'Dinesh is second from the left end and fourth from the right end.', key: true },
      c: { mistake: 'Counted only the people to Dinesh’s right, leaving Dinesh out.', why: 'Three people sit to Dinesh’s right, and Dinesh’s own seat is counted too, so Dinesh is fourth.' },
      d: { mistake: 'Counted the people on Dinesh’s other side, leaving Dinesh out.', why: 'One person sits to Dinesh’s left; the position from the right end counts the seats on the right side, Dinesh included.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c2',
    difficulty: 'medium',
    lines: [
      'Six colleagues sit in two rows of three, each person directly facing one person in the other row. Asha, Bhanu and Chirag sit in row 1, facing south; Deepa, Ekta and Firoz sit in row 2, facing north.',
      '1. Asha sits at the extreme left end of row 1.',
      '2. Firoz faces Asha.',
      '3. Chirag faces Deepa.',
      '4. Ekta sits immediately to the right of Deepa.',
      'Who faces the person who sits immediately to the right of Ekta?',
    ],
    conventions: [OWN, KTH, 'An end of a row is either end seat of that row.'],
    hints: ['The left end of row 1 faces the right end of row 2.', 'First find who is to Ekta’s own right, then look across.'],
    working: [
      ['Row 1', 'From its own left end: Asha, Bhanu, Chirag.'],
      ['Row 2', 'From its own left end: Deepa, Ekta, Firoz. So Asha faces Firoz, Bhanu faces Ekta and Chirag faces Deepa.'],
      ['Answer', 'Immediately to Ekta’s right is Firoz, and Firoz faces Asha.'],
    ],
    explanation: 'Firoz sits immediately to the right of Ekta, and the person facing Firoz is Asha.',
    options: ['Chirag', 'Firoz', 'Bhanu', 'Asha'],
    answer: 'd',
    errors: {
      a: { mistake: 'Swapped Ekta’s left and right.', why: 'Deepa is to Ekta’s left, and Chirag faces Deepa; Ekta faces north, so Ekta’s right is towards Firoz.', key: true },
      b: { mistake: 'Stopped at Firoz, who sits immediately to the right of Ekta.', why: 'The question asks who faces Firoz.' },
      c: { mistake: 'Gave the person who faces Ekta, leaving out the step to Ekta’s right.', why: 'First move to Firoz, then look across.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c3',
    difficulty: 'easy',
    lines: [
      'Six friends, Kunal, Leena, Mihir, Naina, Ojas and Pallavi, sit around a circular table, all facing the centre.',
      '1. Naina sits opposite Kunal.',
      '2. Leena sits immediately to the right of Kunal.',
      '3. Pallavi sits next to Kunal.',
      '4. Ojas sits second to the left of Kunal.',
      'Who sits second to the right of Leena?',
    ],
    conventions: [OWN, KTH, TURN],
    hints: ['Seen from above, going to the right of someone facing the centre is anticlockwise.', START],
    working: [
      ['Round to the right from Kunal', 'Kunal, Leena, Mihir, Naina, Ojas, Pallavi, and back to Kunal.'],
      ['Answer', 'From Leena to the right: Mihir first, Naina second.'],
    ],
    explanation: 'Pallavi takes the seat on Kunal’s left, Ojas the next one, Naina is opposite Kunal and Mihir fills the last seat; second to the right of Leena is Naina.',
    options: ['Naina', 'Pallavi', 'Mihir', 'Ojas'],
    answer: 'a',
    errors: {
      b: { mistake: 'Took Leena’s right as if Leena faced away from the centre.', why: 'Facing the centre, right is anticlockwise; Pallavi is second to Leena’s left.', key: true },
      c: { mistake: 'Counted Leena as the first place, so stopped one seat short.', why: 'Mihir is immediately to Leena’s right.' },
      d: { mistake: 'Took “second to the right” to mean two people sit between them.', why: 'Second to the right leaves one person between them.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c4',
    difficulty: 'medium',
    lines: [
      'Seven friends, Ajay, Bela, Chandan, Damini, Eshan, Fiza and Girish, sit around a circular table, all facing away from the centre.',
      '1. Bela sits immediately to the right of Ajay.',
      '2. Damini sits third to the right of Ajay.',
      '3. Girish sits immediately to the left of Ajay.',
      '4. Fiza sits second to the left of Ajay.',
      '5. Chandan sits next to Bela.',
      'Who sits second to the left of Damini?',
    ],
    conventions: [OWN, KTH, TURN],
    hints: ['Everyone faces outward, so going to the right is clockwise seen from above.', 'Place everyone by counting from Ajay.'],
    working: [
      ['Round to the right from Ajay', 'Ajay, Bela, Chandan, Damini, Eshan, Fiza, Girish, and back to Ajay.'],
      ['Answer', 'From Damini to the left: Chandan first, Bela second.'],
    ],
    explanation: 'Every seat is counted from Ajay; Chandan must be next to Bela, so Eshan takes the seat after Damini. Second to the left of Damini is Bela.',
    options: ['Chandan', 'Fiza', 'Ajay', 'Bela'],
    answer: 'd',
    errors: {
      a: { mistake: 'Counted Damini as the first place, so stopped one seat short.', why: 'Chandan is immediately to Damini’s left.' },
      b: { mistake: 'Took Damini’s right as if Damini faced the centre.', why: 'Damini faces outward, so left and right are the other way round from those of someone facing the centre; Fiza is second to Damini’s right.', key: true },
      c: { mistake: 'Took “second to the left” to mean two people sit between them.', why: 'Second to the left leaves one person between them.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c5',
    difficulty: 'complex',
    lines: [
      'Eight friends, Alka, Brijesh, Charvi, Darshan, Elango, Fatima, Gagan and Hiral, sit around a circular table, all facing the centre.',
      '1. Hiral sits immediately to the right of Alka.',
      '2. Charvi sits opposite Darshan.',
      '3. Gagan sits immediately to the left of Charvi.',
      '4. Fatima sits between Darshan and Brijesh, next to both.',
      '5. Elango sits next to Alka.',
      'Going round the table from Darshan towards Darshan’s left, how many people sit between Darshan and Gagan?',
    ],
    conventions: [OWN, KTH, TURN, '“X sits between Y and Z, next to both” means Y and Z are X’s two neighbours.', STRICT],
    hints: [
      'Put Alka in seat 0 and number the other seats 1 to 7 going round to Alka’s right: Hiral is in seat 1 and Elango in seat 7.',
      'Charvi and Darshan, opposite each other, must take seats 2 and 6; only one way round leaves Gagan a seat on Charvi’s left.',
    ],
    working: [
      ['Round to the right from Alka', 'Alka, Hiral, Darshan, Fatima, Brijesh, Gagan, Charvi, Elango, and back to Alka. (With Charvi in seat 2, the seat on Charvi’s left would be Hiral’s, so Charvi is in seat 6, Gagan in seat 5 and Darshan in seat 2; Fatima then sits in seat 3 between Darshan and Brijesh.)'],
      ['Answer', 'From Darshan towards Darshan’s left: Hiral, Alka, Elango, Charvi, then Gagan. Four people sit between them that way.'],
    ],
    explanation: 'Going round to the right from Alka the order is Alka, Hiral, Darshan, Fatima, Brijesh, Gagan, Charvi, Elango. Going from Darshan towards Darshan’s left, Hiral, Alka, Elango and Charvi come before Gagan, so 4.',
    options: ['2', '4', '5', '3'],
    answer: 'b',
    errors: {
      a: { mistake: 'Went round the other way, towards Darshan’s right.', why: 'Towards Darshan’s right only Fatima and Brijesh sit before Gagan; the question goes towards Darshan’s left, where four sit between.', key: true },
      c: { mistake: 'Counted Gagan as well.', why: 'Only the people strictly between Darshan and Gagan are counted.' },
      d: { mistake: 'Went round the other way and counted Gagan as well.', why: 'Going towards Darshan’s left, four people sit strictly between them.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c5',
    difficulty: 'medium',
    lines: [
      'Seven friends, Ketan, Lavanya, Madhu, Nirmal, Oviya, Parth and Rekha, sit around a circular table, all facing the centre.',
      '1. Madhu sits immediately to the right of Ketan.',
      '2. Oviya sits immediately to the left of Ketan.',
      '3. Rekha sits between Madhu and Lavanya, next to both.',
      '4. Parth sits next to Lavanya.',
      'Going round the table from Madhu towards Madhu’s right, how many people sit between Madhu and Nirmal?',
    ],
    conventions: [OWN, KTH, TURN, '“X sits between Y and Z, next to both” means Y and Z are X’s two neighbours.', STRICT],
    hints: ['Seen from above, going to the right of someone facing the centre is anticlockwise.', 'Ketan is one of Madhu’s neighbours, so Rekha is the other, and Lavanya comes next; then count from Madhu one seat at a time.'],
    working: [
      ['Round to the right from Ketan', 'Ketan, Madhu, Rekha, Lavanya, Parth, Nirmal, Oviya, and back to Ketan.'],
      ['Answer', 'From Madhu towards Madhu’s right: Rekha, Lavanya and Parth, then Nirmal. Three people sit between them.'],
    ],
    explanation: 'Going round to the right from Ketan the order is Ketan, Madhu, Rekha, Lavanya, Parth, Nirmal, Oviya, so going from Madhu to the right three people sit before Nirmal.',
    options: ['4', '2', '5', '3'],
    answer: 'd',
    errors: {
      a: { mistake: 'Counted Nirmal as well.', why: 'Only the people strictly between Madhu and Nirmal are counted.' },
      b: { mistake: 'Went round the other way, towards Madhu’s left.', why: 'Towards Madhu’s left only Ketan and Oviya sit before Nirmal; the question goes towards Madhu’s right.', key: true },
      c: { mistake: 'Counted Madhu and Nirmal as well.', why: 'Only the people strictly between the two are counted.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'medium',
    lines: [
      'Five friends, Ira, Jeet, Kajal, Manav and Nidhi, sit in a row, all facing north.',
      'Each of them likes a different fruit: apples, mangoes, guavas, grapes and bananas.',
      '1. Ira sits at the extreme left end of the row.',
      '2. Kajal sits second to the right of Ira.',
      '3. Manav sits immediately to the left of Nidhi.',
      '4. The person who likes mangoes sits immediately to the right of Ira.',
      '5. Nidhi likes bananas.',
      '6. The person who likes grapes sits next to Nidhi.',
      '7. Ira does not like guavas.',
      'Which fruit does the person who sits immediately to the right of Kajal like?',
    ],
    conventions: [OWN, KTH],
    hints: ['Fix the seats from the first three clues, then match the fruits.', 'Answer with the fruit of the person you find, not of Kajal.'],
    working: [
      ['Seats', 'From the left end: Ira, Jeet, Kajal, Manav, Nidhi.'],
      ['Fruits', 'Jeet, mangoes; Nidhi, bananas; Manav, grapes; Ira, apples; Kajal, guavas.'],
      ['Answer', 'Immediately to Kajal’s right is Manav, who likes grapes.'],
    ],
    explanation: 'The seats are Ira, Jeet, Kajal, Manav, Nidhi from the left; Manav, immediately to the right of Kajal, likes grapes.',
    options: ['Mangoes', 'Grapes', 'Guavas', 'Bananas'],
    answer: 'b',
    errors: {
      a: { mistake: 'Swapped Kajal’s left and right.', why: 'Jeet, who likes mangoes, is immediately to Kajal’s left.', key: true },
      c: { mistake: 'Gave Kajal’s own fruit.', why: 'The question asks about the person immediately to the right of Kajal.' },
      d: { mistake: 'Skipped the person right next to Kajal.', why: 'Nidhi, who likes bananas, is second to Kajal’s right.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c4',
    difficulty: 'complex',
    lines: [
      'Eight friends, Pranav, Rukmini, Sameer, Tanuja, Ujjwal, Vimala, Yogesh and Zeenat, sit around a circular table, all facing away from the centre.',
      '1. Sameer sits opposite Pranav.',
      '2. Tanuja sits third to the left of Sameer.',
      '3. Rukmini sits immediately to the left of Sameer.',
      '4. Vimala sits between Ujjwal and Pranav, next to both.',
      '5. Yogesh does not sit next to Ujjwal.',
      'Who sits third to the right of the person sitting opposite Tanuja?',
    ],
    conventions: [OWN, KTH, TURN, '“X sits between Y and Z, next to both” means Y and Z are X’s two neighbours.'],
    hints: ['Everyone faces outward, so going to the right is clockwise seen from above.', 'Find who sits opposite Tanuja, then count to that person’s own right.'],
    working: [
      ['Round to the right from Pranav', 'Pranav, Tanuja, Yogesh, Rukmini, Sameer, Zeenat, Ujjwal, Vimala, and back to Pranav.'],
      ['Answer', 'Opposite Tanuja sits Zeenat; to Zeenat’s right come Ujjwal, Vimala, then Pranav.'],
    ],
    explanation: 'Zeenat sits opposite Tanuja, and the third seat to Zeenat’s right is Pranav’s.',
    options: ['Yogesh', 'Zeenat', 'Pranav', 'Sameer'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took Zeenat’s right as if Zeenat faced the centre.', why: 'Zeenat faces outward, so Zeenat’s right is clockwise; Yogesh is third to Zeenat’s left.', key: true },
      b: { mistake: 'Stopped at Zeenat, the person sitting opposite Tanuja.', why: 'The question asks for the person third to the right of Zeenat.' },
      d: { mistake: 'Counted from Tanuja instead of from Zeenat, the person sitting opposite Tanuja.', why: 'The count starts from Zeenat, and goes towards Zeenat’s own right.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: the photographer’s problem'),
  cardsLevel(T, 2, 'Cards: rules of the seats'),
  questionLevel(T, 3, 'recognition', 'Left and right', 10, 0.8, {
    templateIds: ['Q17.row-north-neighbour', 'Q17.row-south-neighbour', 'Q17.circle-in-neighbour', 'Q17.circle-out-neighbour'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First puzzles', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 5),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(4) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Rows and two rows', 10, 0.7, {
    templateIds: ['Q17.row-kth-seat', 'Q17.row-position', 'Q17.two-rows-faces-neighbour', 'Q17.two-rows-from-end', 'Q17.two-rows-across-neighbour', 'Q17.row-likes-second'],
    handwrittenIds: hwIds(9),
  }),
  questionLevel(T, 7, 'medium', 'Round tables', 10, 0.7, {
    templateIds: ['Q17.circle-seven-kth', 'Q17.circle-out-kth', 'Q17.circle-in-count', 'Q17.circle-out-opposite-kth'],
    handwrittenIds: hwIds(6, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder puzzles', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(7, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(4, 7),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 12, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 90 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Own left and right', definition: 'The left and right of the sitting person, as that person faces; every clue uses them.' },
  { term: 'Immediately to the right', definition: 'The very next seat on a person’s right.' },
  { term: 'Second to the right', definition: 'The second seat counted from a person towards that person’s right, with one person between.' },
  { term: 'Next to', definition: 'In a neighbouring seat, on either side.' },
  { term: 'Between, next to both', definition: 'Said of a person whose two neighbours are the two people named.' },
  { term: 'Extreme end', definition: 'The end seat of a row on the people’s own left or right.' },
  { term: 'Facing the centre', definition: 'Sitting at a round table looking inward; going to the right is then anticlockwise seen from above.' },
  { term: 'Facing outward', definition: 'Sitting at a round table looking away from the centre; going to the right is then clockwise seen from above.' },
  { term: 'Opposite', definition: 'Directly across the table, or, in two rows, the person faced.' },
  { term: 'Diagonally opposite', definition: 'In two rows facing each other, the end seat of the other row that is at the far end, not the one faced.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U11',
    unitTitle: 'Seating Arrangements',
    title: 'Seating arrangements',
    summary:
      'Seating puzzles in words: a row facing north or south, two rows facing each other, round tables facing the centre or facing outward, and puzzles where each person also likes a different thing.',
    order: 17,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
