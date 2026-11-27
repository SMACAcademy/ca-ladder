/**
 * Q16 Direction tests: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 is MCQ-only, so every question here is a four-option MCQ whose wrong options are
 * named slips. Every walk is described in words; the one diagram, a compass of the eight directions,
 * is in the lesson as teaching, and no question needs it.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q16';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'The eight directions and turning',
    oneLiner: 'The eight directions sit 45° apart clockwise from north; a right turn is 90° clockwise, a left turn 90° anticlockwise.',
    links: ['c2', 'c6'],
  },
  {
    id: 'c2',
    title: 'Facing at the end of a walk',
    oneLiner: 'Only the turns decide the final facing: follow them one by one, and the last stretch gives the direction faced.',
    links: ['c1', 'c5'],
  },
  {
    id: 'c3',
    title: 'Net displacement',
    oneLiner: 'Add the east–west stretches with east as plus and the north–south stretches with north as plus; opposite stretches cancel.',
    links: ['c4', 'c5'],
  },
  {
    id: 'c4',
    title: 'Shortest distance from the start',
    oneLiner: 'The two net figures are at right angles, so the straight-line distance is √(east² + north²), never their sum.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c5',
    title: 'Direction from the start',
    oneLiner: 'The signs of the two net figures give the direction of the end point from the start; the start from the end is the opposite.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c6',
    title: 'Shadows and the sun',
    oneLiner: 'The sun is in the east in the morning and in the west in the evening, so a shadow points west in the morning and east in the evening.',
    links: ['c1'],
  },
  {
    id: 'c7',
    title: 'Positions of places',
    oneLiner: 'Place each village from the statements on one east–north grid, then read the gap between any two of them.',
    links: ['c4', 'c5'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: a rider goes 6 km north and then 8 km east; the shop is 10 km away in a straight line. */
const STORY = { north: 6, east: 8 };
const storyStraight = Math.hypot(STORY.north, STORY.east);

/** A compass of the eight directions, 45° apart. */
function compassDiagram(): string {
  const cx = 170;
  const cy = 130;
  const r = 82;
  const names = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const lines: string[] = [];
  const labels: string[] = [];
  names.forEach((n, i) => {
    const a = (i * Math.PI) / 4;
    const x = Math.round(cx + r * Math.sin(a));
    const y = Math.round(cy - r * Math.cos(a));
    const lx = Math.round(cx + (r + 22) * Math.sin(a));
    const ly = Math.round(cy - (r + 22) * Math.cos(a) + 5);
    lines.push(`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}"${i % 2 === 1 ? ' stroke-dasharray="4 4"' : ''}/>`);
    labels.push(`<text x="${lx}" y="${ly}">${n}</text>`);
  });
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 260">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    `<circle cx="${cx}" cy="${cy}" r="${r}"/>`,
    ...lines,
    '</g>',
    '<g fill="currentColor" font-size="13" text-anchor="middle">',
    ...labels,
    '<text x="250" y="250">clockwise: N, NE, E, SE …</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q16:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Kavya walks 9 km north, then turns right and walks 12 km. How far is Kavya from the starting point, in a straight line?' },
    conventions: ['The distance between two places means the straight-line (shortest) distance.'],
    hints: ['The two stretches meet at a right angle: use Pythagoras.'],
    working: [{ title: 'Pythagoras', text: '√(9² + 12²) = √225 = 15 km' }],
    explanation: 'The stretches are the two shorter sides of a right-angled triangle, so the straight line back is √(81 + 144) = 15 km.',
    options: [
      { id: 'a', text: '21 km' },
      { id: 'b', text: '15 km' },
      { id: 'c', text: '3 km' },
      { id: 'd', text: '225 km' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Added the two stretches instead of using Pythagoras.', why: '21 km is the distance walked; the straight line across is shorter.', key: true },
      { value: 'c', mistake: 'Took the difference of the two stretches.', why: 'Stretches at right angles combine by Pythagoras, not by subtraction.' },
      { value: 'd', mistake: 'Left out the square root.', why: '225 is the square of the distance; its square root is 15.' },
    ],
  },
  {
    id: 'lesson:Q16:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'At sunset, Ritu stands facing north. On which side of Ritu does the shadow fall?' },
    conventions: ['The sun rises in the east and sets in the west, so a shadow falls towards the west in the morning and towards the east in the evening.'],
    hints: ['At sunset the sun is in the west, so the shadow points east.', 'Facing north, east is on your right.'],
    working: [
      { title: 'Shadow', text: 'Sun in the west, so the shadow points east.' },
      { title: 'Side', text: 'Facing north, east is to the right.' },
    ],
    explanation: 'The evening shadow points east, and for someone facing north east is on the right.',
    options: [
      { id: 'a', text: 'To the left' },
      { id: 'b', text: 'Behind' },
      { id: 'c', text: 'In front' },
      { id: 'd', text: 'To the right' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Put the shadow on the same side as the sun.', why: 'A shadow points away from the sun; at sunset the sun is in the west, so the shadow points east.', key: true },
      { value: 'b', mistake: 'Assumed a shadow always falls behind the person.', why: 'A shadow falls behind only when the person faces the sun.' },
      { value: 'c', mistake: 'Put the shadow on the side the person faces.', why: 'The way a person faces does not move the sun or the shadow.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Fourteen kilometres for a ten-kilometre trip**',
      `A rider leaves a sweet shop, rides ${STORY.north} km north along the highway and then turns right and rides ${STORY.east} km to a village. The meter reads ${STORY.north + STORY.east} km.`,
      '',
      `A drone flying straight from the shop to the village covers only ${storyStraight} km. The rider’s two stretches meet at a right angle, so the straight line between the ends is the long side of a right-angled triangle, shorter than the two other sides together.`,
      '',
      'Every direction question is a version of this ride: follow the turns to get each stretch’s direction, net the stretches east–west and north–south, and only then measure.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the straight line is not the sum**',
      `East and north are at right angles, so the net east figure and the net north figure are the two short sides of a right-angled triangle. By Pythagoras the straight line is √(${STORY.east}² + ${STORY.north}²) = √${STORY.east ** 2 + STORY.north ** 2} = ${storyStraight}. Adding the sides gives ${STORY.east + STORY.north}, the distance travelled, which is never shorter than the straight line.`,
      'Stretches in opposite directions are different again: 9 km north and then 5 km south leave you 4 km north. They cancel before any Pythagoras is done.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: compassDiagram(),
    alt: 'A circle with eight spokes from the centre: north at the top, then north-east, east on the right, south-east, south at the bottom, south-west, west on the left and north-west, each 45° from the next going clockwise.',
  },
  {
    type: 'table',
    table: {
      caption: 'Turning from north',
      head: ['Turn', 'Angle', 'Facing after'],
      rows: [
        ['Right', '90° clockwise', 'East'],
        ['Left', '90° anticlockwise', 'West'],
        ['About-turn', '180°', 'South'],
        ['45° to the right', '45° clockwise', 'North-east'],
        ['135° to the left', '135° anticlockwise', 'South-west'],
      ],
    },
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: a four-stretch walk',
    steps: [
      { title: 'The walk', md: 'Imran walks 50 m north, turns right and walks 30 m, turns right and walks 20 m, and then turns left and walks 10 m.' },
      { title: 'Direction of each stretch', md: 'North; a right turn gives east; another right gives south; a left turn from south gives east.' },
      { title: 'Net the stretches', md: 'East–west: 30 + 10 = 40 m east. North–south: 50 − 20 = 30 m north.' },
      { title: 'Distance', md: '√(40² + 30²) = √2500 = 50 m, not the 110 m walked and not 40 + 30 = 70 m.' },
      { title: 'Direction', md: 'East and north of the start: north-east. Imran faces east at the end, which is a different question.' },
    ],
  },
  {
    type: 'text',
    md: [
      '**The rules in one place**',
      '• **Eight directions**: N, NE, E, SE, S, SW, W, NW, clockwise, 45° apart. Right = 90° clockwise, left = 90° anticlockwise, about-turn = 180°.',
      '• **Final facing**: follow the turns one at a time; distances do not matter. The last stretch is the direction faced.',
      '• **Net displacement**: east plus, west minus; north plus, south minus.',
      '• **Shortest distance**: √(net east² + net north²). Whole answers come from triples such as 3, 4, 5 and 5, 12, 13; otherwise give the simplest root form.',
      '• **Direction from the start**: the signs of the two nets. North and east together is north-east, whatever the angle. The start, seen from the end, is the opposite direction.',
      '• **Shadows**: morning sun in the east, shadow west; evening sun in the west, shadow east. Your right is 90° clockwise from the way you face.',
      '• **Places**: put the first place at the centre and fix every other place from the statements before measuring.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why turns alone fix the facing**',
      'A distance moves you along the direction you already face; it never turns you. So the facing after a walk depends only on the turns: add +90° for each right and −90° for each left. Reading right and left the wrong way round flips every one of those signs, which is why it is the slip that costs most marks.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q16.card-${String(n).padStart(2, '0')}`,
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
    'The eight directions',
    'Going clockwise from north: north, north-east, east, south-east, south, south-west, west, north-west. Next-door directions are 45° apart; opposite directions are 180° apart.',
    'North-east is 45° clockwise from north, and its opposite is south-west, 180° away.',
    'Mixing up north-east and north-west: east is to the right of north, west to the left.',
  ),
  card(
    2,
    'c1',
    'Right and left turns',
    'A right turn is a quarter turn (90°) clockwise; a left turn is a quarter turn anticlockwise. An about-turn is a half turn (180°).',
    'Facing south-west, a right turn (90° clockwise) gives north-west and a left turn gives south-east.',
    'Turning the wrong way, or moving only one step (45°) round the eight directions for a 90° turn.',
  ),
  card(
    3,
    'c1',
    'Turns through stated angles',
    'Count each turn in steps of 45°, clockwise plus and anticlockwise minus, and add them. The net turn moves the facing that far.',
    'Facing north, 135° clockwise and then 45° anticlockwise is a net 90° clockwise: east.',
    'Adding the two angles as if both were clockwise.',
  ),
  card(
    4,
    'c1',
    'Working back to the starting direction',
    'To find where a person faced before some turns, undo them: turn the net amount the other way from the final direction.',
    'After 90° clockwise and then 45° clockwise a person faces south; 135° anticlockwise from south is north-east.',
    'Making the turns again from the final direction instead of undoing them.',
  ),
  card(
    5,
    'c2',
    'Facing at the end of a walk',
    'Distances do not turn anyone. Follow the right and left turns one by one; the direction of the last stretch is the direction faced.',
    'Walk 20 m north, then turn right, right and left, walking 10 m each time: north, east, south, east. The person ends facing east.',
    'Giving the direction of the end point from the start when the facing is asked.',
  ),
  card(
    6,
    'c2',
    'Right and left read the wrong way',
    'Reading every right turn as left flips the sign of every turn. After an odd number of quarter turns this gives the opposite of the true facing.',
    'Starting north, three quarter turns right, right, left (+90°, +90°, −90°) face east; read the other way round (left, left, right) they face west.',
    'Picturing the turn from the reader’s seat instead of from the walker’s.',
  ),
  card(
    7,
    'c3',
    'Net displacement',
    'Add the east–west stretches with east as plus and west as minus, and the north–south stretches with north as plus and south as minus. Opposite stretches cancel.',
    '12 km east, 5 km west and 8 km east leave the walker 15 km east of the start.',
    'Adding every distance walked, as if none of them cancelled.',
  ),
  card(
    8,
    'c3',
    'Back on the starting line',
    'When the stretches in one pair of directions cancel, the walker ends on a line through the start, and the distance is just the net of the other pair.',
    '7 km south, right 13 km, right 7 km: the two 7 km stretches cancel, so the walker is 13 km west of the start.',
    'Measuring from a corner of the walk instead of from the start.',
  ),
  card(
    9,
    'c4',
    'Shortest distance by Pythagoras',
    'The net east–west figure and the net north–south figure are at right angles, so the straight-line distance is √(east² + north²).',
    'Net 24 m east and 7 m south: √(576 + 49) = √625 = 25 m.',
    'Adding the two net figures, which gives a distance walked, not the straight line.',
  ),
  card(
    10,
    'c4',
    'Triples and root forms',
    'Whole distances come from triples: 3, 4, 5; 5, 12, 13; 8, 15, 17; 7, 24, 25 and their multiples. Otherwise give the simplest root form.',
    'Net 6 km and 4 km: √(36 + 16) = √52 = 2√13 km. Net 30 m and 40 m: 50 m.',
    'Leaving out the square root, or subtracting the squares instead of adding them.',
  ),
  card(
    11,
    'c5',
    'Direction of the end point from the start',
    'The signs of the two net figures give it: east and north make north-east, west and south make south-west. A place that is both north and east of another is north-east of it, whatever the angle.',
    'Net 30 m west and 40 m north: the end point is north-west of the start.',
    'Giving the final facing direction instead of the direction from the start.',
  ),
  card(
    12,
    'c5',
    'A from B, or B from A',
    '“The direction of A from B” means standing at B and looking towards A. The direction of B from A is exactly the opposite.',
    'If the end point is 3 km east and 4 km north of the start (north-east), the start is 3 km west and 4 km south of the end point (south-west).',
    'Answering the question the wrong way round.',
  ),
  card(
    13,
    'c6',
    'Shadows in the morning and the evening',
    'A shadow points away from the sun. The sun rises in the east, so a morning shadow points west; it sets in the west, so an evening shadow points east.',
    'At 7 a.m. a pole’s shadow points west; at 5:30 p.m. it points east.',
    'Putting the shadow on the same side as the sun.',
  ),
  card(
    14,
    'c6',
    'Facing, from a shadow at the side',
    'Your right is 90° clockwise from the way you face. If the shadow’s direction is on your right, you face 90° anticlockwise from it; on your left, 90° clockwise from it.',
    'At 7 a.m. the shadow points west; with it to the right the person faces south. At 5:30 p.m. it points east; with it to the right the person faces north.',
    'Giving the direction of the shadow, or of the sun, as the direction faced.',
  ),
  card(
    15,
    'c7',
    'Placing villages from statements',
    'Put one village at the centre. Each statement “A is 6 km north of B” fixes A from B, or B from A by going the opposite way. Fix every village before measuring.',
    'Sonpur is 8 km north of Rampur and Devgaon is 6 km west of Sonpur: Devgaon is 6 km west and 8 km north of Rampur.',
    'Reading “A is north of B” as “B is north of A”.',
  ),
  card(
    16,
    'c7',
    'Distance and direction between two places',
    'Once both places are fixed, take the east–west and north–south gaps between them: Pythagoras gives the distance and the signs give the direction.',
    'Devgaon 6 km west and 8 km north of Rampur: Devgaon is 10 km north-west of Rampur.',
    'Adding the stated distances, or measuring from the wrong village.',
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

const EIGHT =
  'The eight directions, going clockwise, are north, north-east, east, south-east, south, south-west, west and north-west, each 45° from the next.';
const TURNS = 'A right turn is a quarter turn (90°) clockwise and a left turn is a quarter turn (90°) anticlockwise.';
const BETWEEN =
  'A place that is both north and east of another is north-east of it, whatever the angle; south-east, south-west and north-west are read the same way.';
const SHORTEST = 'The distance between two places means the straight-line (shortest) distance.';
const SUN = 'The sun rises in the east and sets in the west, so a shadow falls towards the west in the morning and towards the east in the evening.';
const FACING_LAST = 'At the end of a walk a person faces the direction of the last stretch walked.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'Nandini stands on a terrace facing west, and turns 135° clockwise. Which direction is Nandini facing now?',
    conventions: [EIGHT],
    hints: ['135° is three steps of 45°.', 'Clockwise from west goes to north-west, then north.'],
    working: [['Turn', 'West → north-west → north → north-east: three steps clockwise.']],
    explanation: 'Three 45° steps clockwise from west reach north-east.',
    options: ['South-east', 'North-east', 'South', 'South-west'],
    answer: 'b',
    errors: {
      a: { mistake: 'Turned anticlockwise instead of clockwise.', why: 'Clockwise from west goes towards north, not towards south.', key: true },
      c: { mistake: 'Took 135° as three quarter turns.', why: '135° is three steps of 45°, not three steps of 90°.' },
      d: { mistake: 'Gave the direction behind instead of the direction faced.', why: 'South-west is directly behind someone facing north-east.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Anil walks 20 m north, turns right and walks 15 m, turns right and walks 30 m, and then turns left and walks 10 m. Which direction is Anil facing at the end of the walk?',
    conventions: [TURNS, FACING_LAST],
    hints: ['Only the turns matter here.', 'Write the direction of each stretch in turn.'],
    working: [['Stretches', 'North, then east, then south, then east.']],
    explanation: 'Right from north is east, right again is south, and left from south is east: Anil faces east.',
    options: ['West', 'South-east', 'East', 'South'],
    answer: 'c',
    errors: {
      a: { mistake: 'Read every right turn as left and every left turn as right.', why: 'A right turn from north leads east, not west.', key: true },
      b: { mistake: 'Gave the direction of the end point from the start, not the direction faced.', why: 'Anil ends 25 m east and 10 m south of the start, but faces east.' },
      d: { mistake: 'Left out the last turn.', why: 'The left turn before the last stretch takes Anil from south to east.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Kavya walks 12 km east from the bus stand, then 5 km west, and then 8 km east. How far, and in which direction, is Kavya now from the bus stand?',
    conventions: [SHORTEST],
    hints: ['Count east as plus and west as minus.'],
    working: [['Net', '12 − 5 + 8 = 15 km east']],
    explanation: 'The 5 km west cancels part of the walking east, leaving 15 km east.',
    options: ['25 km east', '15 km west', '7 km east', '15 km east'],
    answer: 'd',
    errors: {
      a: { mistake: 'Added the distances instead of finding the net displacement.', why: 'The 5 km west takes Kavya back towards the bus stand.', key: true },
      b: { mistake: 'Gave the opposite direction.', why: 'More of the walking went east than west.' },
      c: { mistake: 'Left out the last stretch.', why: 'The last 8 km east also moves Kavya.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'Suresh walks 9 km south from the library, then turns left and walks 12 km. How far is Suresh now from the library, in a straight line?',
    conventions: [TURNS, SHORTEST],
    hints: ['The two stretches meet at a right angle: use Pythagoras.'],
    working: [['Pythagoras', '√(9² + 12²) = √225 = 15 km']],
    explanation: 'The two stretches are the short sides of a right-angled triangle, so the distance is 15 km.',
    options: ['21 km', '3 km', '15 km', '12 km'],
    answer: 'c',
    errors: {
      a: { mistake: 'Added the two stretches instead of using Pythagoras.', why: '21 km is the distance walked; the straight line back is shorter.', key: true },
      b: { mistake: 'Took the difference of the two stretches.', why: 'Stretches at right angles combine by Pythagoras, not by subtraction.' },
      d: { mistake: 'Gave the longer stretch.', why: 'The straight line back is the third side of the triangle.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'Fatima walks 30 m west from the school gate, then turns right and walks 40 m. In which direction is Fatima now from the school gate?',
    conventions: [EIGHT, TURNS, BETWEEN],
    hints: ['A right turn from west leads north.', 'West and north of the start together make one of the in-between directions.'],
    working: [
      ['Stretches', '30 m west, then 40 m north.'],
      ['Direction', 'West and north of the start: north-west.'],
    ],
    explanation: 'Fatima ends 30 m west and 40 m north of the school gate, so Fatima is north-west of it.',
    options: ['North-west', 'North', 'South-east', 'North-east'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the final facing direction instead of the direction from the start.', why: 'Fatima faces north on the last stretch but stands north-west of the gate.', key: true },
      c: { mistake: 'Gave the direction of the school gate from Fatima, the opposite way round.', why: 'The question asks where Fatima is, seen from the gate.' },
      d: { mistake: 'Mixed up east and west.', why: 'The first stretch went west, so the end point is on the west side.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'easy',
    text: 'At sunset, Rohan stands in an open field facing south. In which direction does Rohan’s shadow fall?',
    conventions: [SUN],
    hints: ['A shadow always points away from the sun.'],
    working: [['Sun and shadow', 'At sunset the sun is in the west, so the shadow points east.']],
    explanation: 'The evening sun is in the west, so the shadow points east, whichever way Rohan faces.',
    options: ['West', 'South', 'North', 'East'],
    answer: 'd',
    errors: {
      a: { mistake: 'Put the shadow on the same side as the sun.', why: 'At sunset the sun is in the west, so the shadow points the other way.', key: true },
      b: { mistake: 'Gave the direction the person faces.', why: 'The shadow’s direction depends on the sun, not on the way Rohan faces.' },
      c: { mistake: 'Assumed a shadow always falls behind the person.', why: 'A shadow falls behind only when the person faces the sun.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Sonpur is 8 km north of Rampur. Devgaon is 6 km west of Sonpur. How far, and in which direction, is Devgaon from Rampur?',
    conventions: [EIGHT, BETWEEN, SHORTEST],
    hints: ['Put Rampur at the centre and place the other two villages.', 'Use Pythagoras on the two gaps.'],
    working: [
      ['Positions', 'Sonpur: 8 km north of Rampur. Devgaon: 6 km west and 8 km north of Rampur.'],
      ['Distance', '√(6² + 8²) = 10 km'],
      ['Direction', 'West and north: north-west.'],
    ],
    explanation: 'Devgaon is 6 km west and 8 km north of Rampur, which is 10 km north-west.',
    options: ['14 km north-west', '10 km south-east', '10 km north-west', '10 km north-east'],
    answer: 'c',
    errors: {
      a: { mistake: 'Added the two gaps instead of using Pythagoras.', why: 'The gaps are at right angles; the straight line is √(36 + 64) = 10 km.', key: true },
      b: { mistake: 'Gave the direction of Rampur from Devgaon, the opposite way round.', why: '“Devgaon from Rampur” means standing at Rampur and looking towards Devgaon.' },
      d: { mistake: 'Mixed up east and west.', why: 'Devgaon is west of Sonpur, so it is on the west side of Rampur.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Harish walks 35 m north from the post office, turns right and walks 21 m, and then turns right and walks 15 m. How far is Harish now from the post office, in a straight line?',
    conventions: [TURNS, SHORTEST],
    hints: ['Net the north and south stretches first.', 'Then use Pythagoras.'],
    working: [
      ['Stretches', '35 m north, 21 m east, 15 m south.'],
      ['Net', '21 m east and 35 − 15 = 20 m north.'],
      ['Pythagoras', '√(21² + 20²) = √841 = 29 m'],
    ],
    explanation: 'Net, Harish is 21 m east and 20 m north of the post office, so the straight-line distance is 29 m.',
    options: ['41 m', '29 m', '71 m', '1 m'],
    answer: 'b',
    errors: {
      a: { mistake: 'Added the two net legs instead of using Pythagoras.', why: 'The net legs are at right angles; the straight line is √(441 + 400).', key: true },
      c: { mistake: 'Added the distances walked instead of finding the net displacement.', why: 'The 15 m south cancels part of the 35 m north.' },
      d: { mistake: 'Took the difference of the net legs.', why: 'Legs at right angles combine by Pythagoras, not by subtraction.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'At sunrise, Meera stands in a park with the shadow falling straight behind. Meera then turns 135° anticlockwise. Which direction is Meera facing now?',
    conventions: [SUN, EIGHT],
    hints: ['At sunrise the shadow points west; with it behind, Meera faces east.', '135° is three steps of 45°.'],
    working: [
      ['Start', 'Shadow west and behind, so Meera faces east.'],
      ['Turn', 'East → north-east → north → north-west.'],
    ],
    explanation: 'Meera starts facing east, and three 45° steps anticlockwise reach north-west.',
    options: ['North-west', 'South-east', 'South-west', 'North'],
    answer: 'a',
    errors: {
      b: { mistake: 'Put the shadow on the same side as the sun.', why: 'At sunrise the shadow points west, so with it behind Meera faces east, not west.', key: true },
      c: { mistake: 'Turned clockwise instead of anticlockwise.', why: 'Anticlockwise from east goes towards north.' },
      d: { mistake: 'Took the 135° turn as a quarter turn.', why: '135° is three steps of 45°; a quarter turn is only two.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c5',
    difficulty: 'complex',
    text: 'Arjun and Zoya start together from the temple. Arjun walks 5 km north and then turns left and walks 3 km. Zoya walks 2 km south and then turns right and walks 4 km. In which direction is Arjun now from Zoya?',
    conventions: [EIGHT, TURNS, BETWEEN],
    hints: ['Find where each person ends, east–west and north–south of the temple.', 'Then take Zoya’s position from Arjun’s.'],
    working: [
      ['Arjun', '3 km west and 5 km north of the temple.'],
      ['Zoya', '4 km west and 2 km south of the temple.'],
      ['Gap', 'Arjun is 1 km east and 7 km north of Zoya: north-east.'],
    ],
    explanation: 'Comparing the two end points, Arjun is east and north of Zoya, so Arjun is north-east of Zoya.',
    options: ['South-west', 'North-east', 'North-west', 'West'],
    answer: 'b',
    errors: {
      a: { mistake: 'Gave the direction of Zoya from Arjun, the opposite way round.', why: '“Arjun from Zoya” means standing where Zoya is and looking towards Arjun.', key: true },
      c: { mistake: 'Gave the direction of Arjun from the temple, not from Zoya.', why: 'Zoya has moved too, so the view is from where Zoya ends.' },
      d: { mistake: 'Gave the direction Arjun faces at the end.', why: 'Facing is not position: the answer comes from where the two people stand.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: fourteen kilometres for a ten-kilometre trip'),
  cardsLevel(T, 2, 'Cards: directions, turns and shadows'),
  questionLevel(T, 3, 'recognition', 'Spot the direction', 10, 0.8, {
    templateIds: ['Q16.turn-once', 'Q16.turn-angles', 'Q16.shadow-which-way', 'Q16.end-direction-two-leg', 'Q16.place-chain'],
    handwrittenIds: hwIds(1, 6),
  }),
  questionLevel(T, 4, 'practice', 'First walks', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4, 5),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(7) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Walks and distances', 10, 0.7, {
    templateIds: ['Q16.net-axis', 'Q16.walk-distance', 'Q16.end-direction-walk', 'Q16.start-from-end', 'Q16.place-chain-distance'],
    handwrittenIds: hwIds(8),
  }),
  questionLevel(T, 7, 'medium', 'Turns, shadows and places', 10, 0.7, {
    templateIds: ['Q16.turn-sequence', 'Q16.final-facing', 'Q16.shadow-facing', 'Q16.shadow-each-other', 'Q16.shadow-walk', 'Q16.place-chain-direction'],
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
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Cardinal directions', definition: 'North, east, south and west, 90° apart.' },
  { term: 'In-between directions', definition: 'North-east, south-east, south-west and north-west, each halfway between two cardinal directions.' },
  { term: 'Clockwise', definition: 'The way the hands of a clock turn: from north towards east, south and west.' },
  { term: 'Anticlockwise', definition: 'The opposite way to clockwise: from north towards west, south and east.' },
  { term: 'About-turn', definition: 'A half turn (180°), which leaves a person facing the opposite way.' },
  { term: 'Net displacement', definition: 'How far, and which way, the end of a walk is from its start, after opposite stretches cancel.' },
  { term: 'Shortest distance', definition: 'The straight-line distance between two places; for a walk, √(net east² + net north²).' },
  { term: 'Pythagorean triple', definition: 'Three whole numbers a, b and c with a² + b² = c², such as 3, 4, 5, which give a whole straight-line distance.' },
  { term: 'Final facing', definition: 'The direction a person faces at the end of a walk: the direction of the last stretch.' },
  { term: 'Shadow rule', definition: 'A shadow points away from the sun: west in the morning, east in the evening.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U10',
    unitTitle: 'Direction Tests',
    title: 'Direction tests',
    summary:
      'The eight directions and right, left and angled turns, the direction faced at the end of a walk, net displacement, the shortest distance back to the start by Pythagoras, the direction of the end point from the start, shadows in the morning and the evening, and the positions of places fixed by a chain of statements.',
    order: 16,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
