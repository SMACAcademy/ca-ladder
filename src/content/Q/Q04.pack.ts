/**
 * Q04 Linear inequalities: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). The lesson opens with a home kitchen choosing what to make, and uses one drawn region;
 * questions describe regions in words, lists of points and tables. Paper 3 conventions: a point is
 * written (x, y), x ≥ 0 and y ≥ 0 are stated where they apply, and no answer is rounded.
 */
import { formatRupees as r } from '@/engine/math/money';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q04';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Solution space on a number line',
    oneLiner: 'The values that satisfy an inequality form its solution space; on a number line a filled circle keeps the end point in and a hollow circle leaves it out.',
    links: ['c2', 'c3'],
  },
  {
    id: 'c2',
    title: 'Solving in one variable',
    oneLiner: 'Solve as for an equation, but multiplying or dividing both sides by a negative number turns the sign round.',
    links: ['c1'],
  },
  {
    id: 'c3',
    title: 'One limit in two variables',
    oneLiner: 'Replace the sign by = to get the boundary line, draw it from its two axis points, and test a point to pick the side; a strict sign leaves the line out.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c4',
    title: 'Common region and corner points',
    oneLiner: 'The feasible region is where all the limits hold together; its corners are where boundary lines meet inside every limit, and it is bounded if a circle can enclose it.',
    links: ['c3', 'c6'],
  },
  {
    id: 'c5',
    title: 'Writing limits from words',
    oneLiner: '“At most” gives ≤, “at least” gives ≥, each row of a table gives one limit, a rule per person gives a limit like y ≤ 3x, and counts add x ≥ 0 and y ≥ 0.',
    links: ['c3', 'c7'],
  },
  {
    id: 'c6',
    title: 'Objective function at the corners',
    oneLiner: 'The best value of a linear objective function is at a corner of the feasible region; the matrix product EC lists its value at every corner, and a side with the same slope gives many best points.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c7',
    title: 'Word problems and unused resources',
    oneLiner: 'Formulate the limits and the objective, find the corners, test them, then put the best plan back into each limit to see what stays unused.',
    links: ['c5', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story: x kaju boxes and y laddu boxes; cooking 2x + y ≤ 14, packing x + 2y ≤ 16; profit ₹ 300 and ₹ 200. */
const PROFIT = { kaju: 300, laddu: 200 };
const STORY_CORNERS: [number, number][] = [
  [0, 0],
  [7, 0],
  [4, 6],
  [0, 8],
];
const storyProfit = ([x, y]: [number, number]) => PROFIT.kaju * x + PROFIT.laddu * y;

/** The kitchen's feasible region: x from 0 to 16 at 16 px a unit, y from 0 to 14 at 12 px a unit. */
function regionDiagram(): string {
  const X = (x: number) => 40 + 16 * x;
  const Y = (y: number) => 210 - 12 * y;
  const pts = STORY_CORNERS.map(([x, y]) => `${X(x)},${Y(y)}`).join(' ');
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 240">',
    `<polygon points="${pts}" fill="currentColor" fill-opacity="0.15" stroke="none"/>`,
    '<g stroke="currentColor" stroke-width="1.5" fill="none">',
    `<line x1="${X(0)}" y1="${Y(0)}" x2="326" y2="${Y(0)}"/>`,
    `<line x1="${X(0)}" y1="${Y(0)}" x2="${X(0)}" y2="16"/>`,
    `<line x1="${X(0)}" y1="${Y(14)}" x2="${X(7)}" y2="${Y(0)}"/>`,
    `<line x1="${X(0)}" y1="${Y(8)}" x2="${X(16)}" y2="${Y(0)}"/>`,
    '</g>',
    '<g fill="currentColor" font-size="12">',
    `<text x="${X(0) + 6}" y="${Y(14) + 4}">2x + y = 14</text>`,
    `<text x="${X(8)}" y="${Y(5)}">x + 2y = 16</text>`,
    `<text x="${X(4) + 8}" y="${Y(6) - 4}">(4, 6)</text>`,
    `<text x="${X(7) - 14}" y="228">(7, 0)</text>`,
    `<text x="4" y="${Y(8) + 4}">(0, 8)</text>`,
    `<text x="14" y="228">(0, 0)</text>`,
    `<text x="${X(1) + 4}" y="${Y(2)}">Feasible</text>`,
    '<text x="330" y="205" text-anchor="end">x</text>',
    '<text x="28" y="24">y</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q04:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'Which of these points lies in the solution space of 3x + 2y ≤ 12?' },
    conventions: ['A point is written (x, y).'],
    hints: ['Put each point’s x and y into 3x + 2y and compare with 12.'],
    working: [{ title: 'Test', text: 'At (2, 2): 3 × 2 + 2 × 2 = 10, and 10 ≤ 12 holds.' }],
    explanation: 'At (2, 2) the left side is 10, within the limit of 12. The other three points each give more than 12.',
    options: [
      { id: 'a', text: '(4, 1)' },
      { id: 'b', text: '(2, 2)' },
      { id: 'c', text: '(5, 0)' },
      { id: 'd', text: '(3, 2)' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Took the wrong side of the line.', why: 'At (4, 1) the left side is 14, which is more than 12.', key: true },
      { value: 'c', mistake: 'Took the wrong side of the line.', why: 'At (5, 0) the left side is 15, which is more than 12.' },
      { value: 'd', mistake: 'Added x and y without their coefficients.', why: 'At (3, 2) the left side is 13, not 5.' },
    ],
  },
  {
    id: 'lesson:Q04:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c6',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'A feasible region has corners (0, 0), (5, 0), (4, 3) and (0, 6). What is the maximum value of Z = 2x + 3y?' },
    conventions: ['The best value of the objective function is found at a corner point of the feasible region.'],
    hints: ['Work out Z at all four corners.'],
    working: [{ title: 'Z at each corner', text: '0; 10; 17; 18' }],
    explanation: 'The largest of 0, 10, 17 and 18 is 18, at (0, 6).',
    options: [
      { id: 'a', text: '17' },
      { id: 'b', text: '10' },
      { id: 'c', text: '18' },
      { id: 'd', text: '30' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Assumed the best point is always where two lines meet.', why: 'Every corner must be tested, and (0, 6) gives more.', key: true },
      { value: 'b', mistake: 'Tested only the corner on the x-axis.', why: 'Every corner must be tested.' },
      { value: 'd', mistake: 'Multiplied the largest x by the largest y.', why: 'Z is worked out at one corner at a time; 5 × 6 is not a value of Z.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**How many boxes?**',
      `Zoya runs a home kitchen and makes sweets for the festival season: boxes of kaju katli and boxes of laddu. There are 14 hours of cooking and 16 hours of packing to spare this week. A kaju box takes 2 hours of cooking and 1 hour of packing. A laddu box takes 1 hour of cooking and 2 hours of packing. A kaju box earns ${r(PROFIT.kaju)} and a laddu box ${r(PROFIT.laddu)}.`,
      '',
      'Zoya’s first thought is to make only kaju, the dearer box. That fills the cooking hours after seven boxes, while packing hours sit idle. Making only laddu leaves cooking hours idle instead. Somewhere between lies a better mix.',
      '',
      'Each limit on hours is not an exact equation. It only says the hours used cannot go past the hours available. Such a statement is an inequality, and this topic is about finding every plan that respects all the limits, then picking the best one.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the sign turns for a negative number**',
      '4 is more than 3, so 4 > 3. Multiply both sides by −1 and you get −4 and −3, and now −4 is the smaller: −4 < −3. Multiplying by a negative number reverses the order of numbers on the line, so the sign must turn. Adding, subtracting, and multiplying by a positive number keep the order, so the sign stays.',
      '',
      '**Why the best plan sits at a corner**',
      `All plans that give a profit of ${r(1800)} lie on one straight line. Plans that give more lie on a parallel line farther from the origin. Slide that line outward: the last point it touches before leaving the region is a corner. If the line lies along a side, it leaves along the whole side, and that side’s two corners tie.`,
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Inequality**: two quantities joined by <, ≤, > or ≥; also called an inequation. The values that satisfy it are its **solution space** (S.S.). On a number line, a filled circle keeps the end point in, a hollow one leaves it out.',
      '• **Solving in one variable**: as for an equation, except that multiplying or dividing both sides by a negative number turns the sign round.',
      '• **Two variables**: replace the sign by = to get the boundary line, and draw it through its two axis points. A limit on one variable alone, such as x ≤ 6, gives a line parallel to the other axis. Test a point, usually the origin, to pick the side. ≤ and ≥ keep the line in; < and > leave it out.',
      '• **Feasible region**: the common region where all the limits hold. It is also called the solution set, or a polygonal convex set. It is **bounded** if a large enough circle can enclose it.',
      '• **Formulating**: name the variables, write each limit (a limit on a plan is called a **constraint**), and add x ≥ 0 and y ≥ 0 when counts or quantities cannot be negative.',
      '• **Optimising**: check that the region is bounded; if it is not, look for a hidden condition, or there may be no solution. Then find the corner points (extreme points) by solving pairs of boundary lines, work out the objective function at each, and take the largest or the smallest. The best point is the **optimal solution**.',
      '• **Matrix form**: put the corners in a matrix E, one on each row, and the coefficients of the objective function in a column vector C. A row (x, y) times C with entries p and q gives px + qy, so each entry of EC is the objective function’s value at that corner.',
      '• **Unused resources**: put the best plan into each limit; any limit not met exactly has some of its resource left over.',
    ].join('\n'),
  },
  {
    type: 'diagram',
    svg: regionDiagram(),
    alt: 'The kitchen’s feasible region on x and y axes. The line 2x + y = 14 runs from (0, 14) to (7, 0). The line x + 2y = 16 runs from (0, 8) to (16, 0). The shaded region under both lines has four corners: (0, 0), (7, 0), (4, 6) and (0, 8). On the x-axis the nearer line limits the region at (7, 0), and on the y-axis the nearer line limits it at (0, 8).',
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'The kitchen’s profit at each corner of the feasible region',
      head: ['Corner (x, y)', 'Cooking hours', 'Packing hours', 'Profit'],
      rows: STORY_CORNERS.map((c) => [`(${c[0]}, ${c[1]})`, String(2 * c[0] + c[1]), String(c[0] + 2 * c[1]), r(storyProfit(c))]),
    },
  },
  { type: 'check', question: lessonChecks[1] as Question },
  {
    type: 'steps',
    title: 'Worked example: Zoya’s best mix',
    steps: [
      { title: 'Name the variables', md: 'Let x be the kaju boxes and y the laddu boxes.' },
      { title: 'Write the limits', md: 'Cooking 2x + y ≤ 14; packing x + 2y ≤ 16; and x ≥ 0, y ≥ 0.' },
      { title: 'Write the objective', md: `Maximise Z = ${PROFIT.kaju}x + ${PROFIT.laddu}y.` },
      { title: 'Find the corners', md: 'Axis points of the two lines: (7, 0) and (0, 14); (16, 0) and (0, 8). Only the nearer one on each axis meets both limits: (7, 0) and (0, 8). Solving both lines together gives (4, 6). With the origin, that makes four corners.' },
      { title: 'Test the corners', md: `Z = ${r(0)}, ${r(storyProfit([7, 0]))}, ${r(storyProfit([4, 6]))} and ${r(storyProfit([0, 8]))}.` },
      { title: 'Decide', md: `Make 4 kaju boxes and 6 laddu boxes, for ${r(storyProfit([4, 6]))}. Both limits are met exactly, so no hours stay unused.` },
    ],
  },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q04.card-${String(n).padStart(2, '0')}`,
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
    'Solution space',
    'The solution space (S.S.) of an inequality is the set of all values that satisfy it. A linear inequality is a linear expression with an inequality sign, in one variable or more.',
    'For x > 2, the values 2.5, 3 and 100 are in the solution space; 2 is not.',
    'Thinking an inequality has a single answer, as an equation usually does.',
  ),
  card(
    2,
    'c1',
    'Solution space on a number line',
    'Mark the end point. A filled circle keeps it in (≤, ≥); a hollow circle leaves it out (<, >). Run the thick line right for larger values and left for smaller ones.',
    'x ≥ 0: a filled circle at 0, with the line running right. x < 0: a hollow circle at 0, with the line running left.',
    'Swapping the circles, so that x > 0 is drawn with 0 included.',
  ),
  card(
    3,
    'c1',
    'Counting whole numbers in a range',
    'Find the first and the last whole number allowed by the signs. Count = last − first + 1.',
    '3 ≤ x < 9 runs from 3 to 8, which is 8 − 3 + 1 = 6 numbers.',
    'Stopping at 9 − 3 = 6 for every range, which fails when both ends are in or both are out.',
  ),
  card(
    4,
    'c2',
    'Solving a linear inequality in one variable',
    'Move terms across as in an equation, changing their signs. Dividing by a positive number leaves the inequality sign alone.',
    '3x + 4 ≤ 19 gives 3x ≤ 15, so x ≤ 5.',
    'Turning the sign whenever a term moves across.',
  ),
  card(
    5,
    'c2',
    'Multiplying or dividing by a negative number',
    'Multiplying or dividing both sides of an inequality by a negative number turns the sign round.',
    '−2x < 8 gives x > −4. Check: x = 0 satisfies both.',
    'Writing x < −4, which keeps the sign.',
  ),
  card(
    6,
    'c2',
    'Double inequality',
    'Do the same thing to all three parts. Each sign stays in its own place when you divide by a positive number.',
    '−1 ≤ 2x + 3 < 9: take 3 from all three parts, −4 ≤ 2x < 6, then −2 ≤ x < 3.',
    'Changing the middle only.',
  ),
  card(
    7,
    'c3',
    'Graphing a limit in two variables',
    'Replace the sign by = to get the boundary line. Find its two axis points by putting x = 0, then y = 0, and join them. Then test a point to pick the side.',
    '3x + 2y ≤ 12: the line joins (4, 0) and (0, 6). The origin gives 0 ≤ 12, true, so shade the origin side.',
    'Reading the axis points the wrong way: (6, 0) and (0, 4).',
  ),
  card(
    8,
    'c3',
    'Limits on one variable, and the intercept form',
    'x ≤ a gives a line parallel to the y-axis; y ≤ b gives a line parallel to the x-axis. ax + by = c can be written x/(c/a) + y/(c/b) = 1, which shows both axis points at once.',
    '3x + 2y = 60 is x/20 + y/30 = 1, meeting the axes at (20, 0) and (0, 30).',
    'Taking x ≤ 6 as a single point instead of a whole line.',
  ),
  card(
    9,
    'c3',
    'Strict and non-strict signs on a graph',
    '≤ and ≥ include the boundary line; < and > leave it out. The test for the side is the same for both.',
    '(2, 3) is on x + y = 5, so it satisfies x + y ≤ 5 but not x + y < 5.',
    'Counting a point on the line as a solution of a strict inequality.',
  ),
  card(
    10,
    'c4',
    'Feasible region',
    'The common region where every limit holds is the feasible region, also called the solution set or a polygonal convex set. Find it by laying the regions of all the limits over one another.',
    'x ≥ 0, y ≥ 0, x ≤ 5, y ≤ 8, x + y ≤ 11 give a five-sided region. (4, 5) is in it; (5, 8) is not.',
    'Taking every point that satisfies at least one limit, when it must satisfy all of them.',
  ),
  card(
    11,
    'c4',
    'Corner points',
    'A corner (extreme point) is where two boundary lines meet and every other limit also holds. On an axis, take the nearer of the two axis points when all limits are ≤.',
    '3x + 4y ≤ 24 and 5x + 2y ≤ 20: the axis corners are (4, 0) and (0, 6), not (8, 0) or (0, 10).',
    'Keeping the farther axis point, which breaks the other limit.',
  ),
  card(
    12,
    'c4',
    'Bounded and unbounded regions',
    'A region is bounded if a large enough circle can enclose it. Limits that are all ≥ in the first quadrant leave it running on without end.',
    '3x + 2y ≥ 12, x + 3y ≥ 9, x ≥ 0, y ≥ 0 is unbounded. Change both signs to ≤, and it is bounded.',
    'Assuming that a region with corner points must be closed.',
  ),
  card(
    13,
    'c4',
    'An equation with an inequality',
    'An equation keeps you on its line, so the solution set is the piece of that line that satisfies the inequality, not a region.',
    'x + 3y = 9 and x − y ≤ 1 with x, y ≥ 0: the piece from (0, 3) to (3, 2).',
    'Treating the inequality as a second equation and giving one point.',
  ),
  card(
    14,
    'c5',
    'Words into signs',
    'At most, not more than, up to, cannot exceed: ≤. At least, no fewer than, a minimum of: ≥. Counts and quantities also add x ≥ 0 and y ≥ 0.',
    'Hours: at most 60, with 2 for each chair and 3 for each table: 2x + 3y ≤ 60.',
    'Reading “at least” as ≤, or leaving out x ≥ 0 and y ≥ 0.',
  ),
  card(
    15,
    'c5',
    'A rule per person',
    'Try small numbers. “Not more than 3 trainees (y) for each senior (x)” allows y = 3 when x = 1, so y ≤ 3x.',
    '“At least 2 skilled workers (x) for each helper (y)” needs x = 2 when y = 1, so x ≥ 2y.',
    'Putting the figure on the wrong letter: x ≤ 3y for the first rule.',
  ),
  card(
    16,
    'c6',
    'Steps of the graphical method',
    'Formulate the limits and objective. Find the region and check that it is bounded. Find the corners. Work out the objective function at each. Take the largest for a maximum, the smallest for a minimum.',
    'Maximise Z = 300x + 200y with corners (0, 0), (7, 0), (4, 6), (0, 8): Z = 0, 2,100, 2,400, 1,600, so the maximum is 2,400.',
    'Testing only some corners, or assuming that the meeting point of two lines is always best.',
  ),
  card(
    17,
    'c6',
    'Matrices E and C',
    'Put the corners in a matrix E, one on each row, and the coefficients of the objective function in a column vector C. Each entry of EC is the objective function at that corner; its row points to the corner.',
    'E has rows (0, 5) and (4, 3), C has entries 3 and 2: EC has entries 10 and 18.',
    'Taking the entries of C in the wrong order.',
  ),
  card(
    18,
    'c6',
    'Many optimal solutions',
    'If the objective function has the same slope as a side of the region, and that side is the best, every point of the side is optimal. The optimal value is still one number.',
    'Z = 2x + 4y with side x + 2y = 10 from (10, 0) to (4, 3): Z = 20 all along that side.',
    'Reporting only one corner as the optimal solution.',
  ),
  card(
    19,
    'c7',
    'Least cost on an unbounded region',
    'Requirements give ≥ limits and a region that runs away from the origin. With positive costs the least cost is still at a corner. In a maximisation an unbounded region means a hidden condition has been missed, or there is no solution: a practical problem has no unlimited profit.',
    '3x + y ≥ 12, x + 2y ≥ 14: corners (14, 0), (2, 6), (0, 12).',
    'Testing the origin, which fails the requirements.',
  ),
  card(
    20,
    'c7',
    'Unused resources at the best plan',
    'Put the best plan into each limit. Unused amount = available − used. A limit met exactly has none left.',
    'Best plan (5, 3) with 2x + 3y ≤ 30: used 19, so 11 hours stay unused.',
    'Giving the amount used instead of the amount left.',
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

const CORNER = 'The best value of the objective function is found at a corner point of the feasible region.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'How is the solution space of x ≥ 0 shown on a number line?',
    conventions: ['x is a real number.'],
    hints: ['≥ keeps the end point in.'],
    working: [['Read the sign', 'x is 0 or larger: a filled circle at 0 and a line going to the right.']],
    explanation: 'The sign includes 0, so the circle is filled, and larger numbers lie to the right.',
    options: ['A hollow circle at 0, with a line going to the right', 'A filled circle at 0, with a line going to the left', 'A filled circle at 0, with a line going to the right', 'A hollow circle at 0, with a line going to the left'],
    answer: 'c',
    errors: {
      a: { mistake: 'Left the end point out.', why: 'x ≥ 0 allows x = 0, so the circle is filled.', key: true },
      b: { mistake: 'Went the wrong way along the line.', why: 'Numbers larger than 0 lie to the right.' },
      d: { mistake: 'Drew x < 0 instead.', why: 'x ≥ 0 keeps 0 and goes right.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Solve 7 − 2x < 15.',
    conventions: ['x is a real number.'],
    hints: ['Take 7 from both sides first.', 'Dividing by −2 turns the sign.'],
    working: [
      ['Take 7 from both sides', '−2x < 8'],
      ['Divide by −2', 'x > −4'],
    ],
    explanation: 'Dividing by a negative number turns the sign, so x > −4. Check: x = 0 gives 7 < 15, which is true.',
    options: ['x > −4', 'x < −4', 'x > 4', 'x < 11'],
    answer: 'a',
    errors: {
      b: { mistake: 'Kept the sign when dividing by a negative number.', why: 'Dividing by −2 turns the sign.', key: true },
      c: { mistake: 'Dropped the minus sign of the divisor from the figure.', why: '8 ÷ (−2) = −4.' },
      d: { mistake: 'Divided 15 + 7 by 2 and kept the sign.', why: 'The 7 must be taken away, and the divisor is −2.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Does the point (2, 3) lie in the solution space of 4x + y > 11?',
    conventions: ['A point is written (x, y).'],
    hints: ['Work out 4x + y at the point.', 'Compare it with 11, minding that the sign is strict.'],
    working: [
      ['Left side', '4 × 2 + 3 = 11'],
      ['Compare', '11 > 11 is false.'],
    ],
    explanation: 'The point lies on the boundary line, and the strict sign leaves the line out.',
    options: ['Yes: the left side is 11, and the boundary line belongs to the solution space', 'Yes: the left side is 14, which is more than 11', 'No: the left side is 11, and the strict sign leaves the boundary line out', 'Yes: the point has positive x and y'],
    answer: 'c',
    errors: {
      a: { mistake: 'Treated > as ≥.', why: 'A strict sign leaves the boundary line out.', key: true },
      b: { mistake: 'Put the values in the wrong way round.', why: 'x = 2 and y = 3, so the left side is 8 + 3.' },
      d: { mistake: 'Tested only x ≥ 0 and y ≥ 0.', why: 'The point must satisfy the inequality given.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'A stall stocks x large bouquets and y small bouquets, and its table holds no more than 15 bouquets in all. Which set of conditions states everything this situation requires?',
    conventions: ['A number of bouquets cannot be negative.'],
    hints: ['“No more than” gives ≤.', 'Think about what a count of bouquets can never be.'],
    working: [['Conditions', 'x + y ≤ 15, with x ≥ 0 and y ≥ 0']],
    explanation: 'Besides the limit on the total, a count of bouquets cannot be negative, and those two conditions are part of the statement.',
    options: ['x + y ≥ 15, x ≥ 0, y ≥ 0', 'x + y ≤ 15, x ≥ 0, y ≥ 0', 'x + y < 15, x ≥ 0, y ≥ 0', 'x + y ≤ 15 alone'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read “no more than” as “at least”.', why: 'The total is capped at 15.' },
      c: { mistake: 'Used a strict sign.', why: 'A total of exactly 15 is allowed.' },
      d: { mistake: 'Left out the hidden conditions x ≥ 0 and y ≥ 0.', why: 'x = −3, y = 5 satisfies x + y ≤ 15 alone, yet no stall can stock −3 bouquets.', key: true },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'Which of these is the test for a feasible region to be bounded?',
    conventions: [],
    hints: ['Think of enclosing the region.'],
    working: [['Test', 'A bounded region fits entirely within some large enough circle.']],
    explanation: 'A region is bounded if a large enough circle can enclose it. A region that runs on without end cannot be enclosed.',
    options: ['It has at least one corner point', 'It holds the origin', 'It lies in the first quadrant', 'A large enough circle can enclose all of it'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took having a corner point as being closed in.', why: 'An unbounded region can have corner points too.', key: true },
      b: { mistake: 'Took the origin as the test.', why: 'A closed region can sit away from the origin, and an unbounded one can hold it.' },
      c: { mistake: 'Took the first quadrant as the test.', why: 'The whole first quadrant lies there and runs on without end.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'In a maximisation, E is the matrix of extreme points and C the column vector of the objective function. The largest entry of EC is in its third row. Where is the optimal solution?',
    conventions: ['E has one extreme point on each row.'],
    hints: ['Each row of EC comes from the same row of E.'],
    working: [['Match the rows', 'Row 3 of EC is Z at the point in row 3 of E.']],
    explanation: 'Each entry of EC is the objective function at the point in the same row of E, so the third row of E holds the optimal point.',
    options: ['At the point in the third row of E', 'At the point whose coordinates add up to the largest number', 'At the third entry of C', 'At the last row of E, whatever EC shows'],
    answer: 'a',
    errors: {
      b: { mistake: 'Looked at the coordinates alone.', why: 'The best point depends on the coefficients of the objective function too.' },
      c: { mistake: 'Looked in C for a row number.', why: 'C holds only the two coefficients of the objective function.', key: true },
      d: { mistake: 'Took the last row as always best.', why: 'The rows of E can be listed in any order.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'The objective function has the same slope as the side of the feasible region where it reaches its maximum. Which statement is true?',
    conventions: ['The feasible region is bounded.'],
    hints: ['Slide a line of equal Z outward: how does it leave the region?'],
    working: [['Leaving the region', 'The line of equal Z leaves along the whole side.']],
    explanation: 'Every point of that side gives the same Z, so there are many optimal solutions but only one optimal value.',
    options: ['There is no maximum', 'Many points are optimal, and they share one optimal value', 'Only the two end corners are optimal', 'The two end corners give different maximum values'],
    answer: 'b',
    errors: {
      a: { mistake: 'Took a tie as no answer.', why: 'A bounded region has a maximum; here it is reached many times.' },
      c: { mistake: 'Stopped at the corners.', why: 'Every point between the two corners gives the same value.', key: true },
      d: { mistake: 'Assumed that different points give different values.', why: 'The two end corners lie on one line of equal Z.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'The best plan for a week is x = 5 and y = 3, under the limits 2x + 3y ≤ 30, x + y ≤ 8 and 3x + y ≤ 18. How many hours of the first resource stay unused?',
    conventions: ['Each limit is in hours.', 'Hours unused = hours available − hours used.'],
    hints: ['Put the plan into 2x + 3y.'],
    working: [
      ['Used', '2 × 5 + 3 × 3 = 19'],
      ['Unused', '30 − 19 = 11'],
    ],
    explanation: 'The plan uses 19 of the 30 hours, leaving 11. The second and third limits are met exactly, and their lines meet at this corner.',
    options: ['11 hours', '19 hours', '0 hours', '9 hours'],
    answer: 'a',
    errors: {
      b: { mistake: 'Gave the hours used.', why: 'The question asks what is left.', key: true },
      c: { mistake: 'Worked out the second limit instead.', why: '5 + 3 = 8 meets the second limit exactly, but the question is about the first.' },
      d: { mistake: 'Multiplied each value by the other coefficient.', why: '2 goes with x and 3 with y: 3 × 5 + 2 × 3 = 21 is not the hours used.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'What is the common region of x + y ≤ 2 and x + y ≥ 5, with x ≥ 0 and y ≥ 0?',
    conventions: [],
    hints: ['Can the same x + y be both at most 2 and at least 5?'],
    working: [['Compare', 'x + y cannot be at most 2 and at least 5 at once.']],
    explanation: 'The two lines are parallel, and the two limits point away from each other, so no point satisfies both. There is no feasible region.',
    options: ['The strip between the two lines', 'The triangle with corners (0, 0), (2, 0), (0, 2)', 'The region beyond x + y = 5', 'There is no common region'],
    answer: 'd',
    errors: {
      a: { mistake: 'Shaded the part that satisfies neither limit.', why: 'A point in the strip has x + y between 2 and 5, so it fails both.', key: true },
      b: { mistake: 'Used the first limit only.', why: 'Those points fail x + y ≥ 5.' },
      c: { mistake: 'Used the second limit only.', why: 'Those points fail x + y ≤ 2.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: `A cattle mix uses x kg of feed P at ${r(50)} a kg and y kg of feed Q at ${r(40)} a kg. It must hold at least 12 units of protein and at least 14 units of fibre, where 3x + y ≥ 12 and x + 2y ≥ 14. What is the least cost?`,
    conventions: ['x ≥ 0 and y ≥ 0 also hold.', 'The feasible region is unbounded, away from the origin. With positive costs the least cost is still found at a corner point.'],
    hints: ['Corners: one on each axis, and where the two lines meet.', 'Solve 3x + y = 12 and x + 2y = 14 together.'],
    working: [
      ['Corners', '(14, 0), (2, 6), (0, 12)'],
      ['Cost', `${r(700)}, ${r(340)}, ${r(480)}`],
    ],
    explanation: `The cheapest corner is (2, 6), at ${r(340)}. The origin is not a corner, because it fails both requirements.`,
    options: [r(480), r(340), r(700), r(380)],
    answer: 'b',
    errors: {
      a: { mistake: 'Stopped at a corner on an axis.', why: '(2, 6) meets both requirements more cheaply.' },
      c: { mistake: 'Picked the largest corner value.', why: 'A cost is to be made as small as possible.', key: true },
      d: { mistake: 'Multiplied each quantity by the other feed’s cost.', why: `2 kg of P cost ${r(50)} each.` },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: how many boxes?'),
  cardsLevel(T, 2, 'Cards: limits, regions and corners'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['Q04.read-number-line', 'Q04.which-side-of-line', 'Q04.which-point-satisfies', 'Q04.express-at-most', 'Q04.express-at-least'],
    handwrittenIds: hwIds(1, 3, 4),
  }),
  questionLevel(T, 4, 'practice', 'First calculations', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Regions and corners', 10, 0.7, {
    templateIds: [
      'Q04.line-with-inequality',
      'Q04.system-for-region',
      'Q04.corner-where-lines-meet',
      'Q04.list-corner-points',
      'Q04.bounded-and-corners',
      'Q04.double-inequality',
      'Q04.x-on-both-sides',
      'Q04.common-of-two-limits',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'Limits and best values', 10, 0.7, {
    templateIds: ['Q04.express-ratio-rule', 'Q04.system-from-table', 'Q04.maximise-on-region', 'Q04.matrix-product-ec', 'Q04.spare-hours'],
    handwrittenIds: hwIds(6, 7, 8),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 10) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(7, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 60 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Linear inequality', definition: 'A linear expression joined by <, ≤, > or ≥ to another, in one variable or more; also called a linear inequation.' },
  { term: 'Solution space', definition: 'The set of all values that satisfy an inequality; written S.S. for short.' },
  { term: 'Boundary line', definition: 'The straight line got by replacing the inequality sign by =.' },
  { term: 'Constraint', definition: 'A limit that a plan must obey, written as an inequality.' },
  { term: 'Feasible region', definition: 'The common region where every limit holds; also called the solution set or a polygonal convex set.' },
  { term: 'Feasible point', definition: 'Any point of the feasible region.' },
  { term: 'Corner point', definition: 'A point of the feasible region where two boundary lines meet; also called an extreme point.' },
  { term: 'Bounded region', definition: 'A region that a large enough circle can enclose.' },
  { term: 'Objective function', definition: 'The linear expression to be made as large or as small as possible, such as profit or cost.' },
  { term: 'Optimal solution', definition: 'A feasible point at which the objective function reaches its best value.' },
  { term: 'Matrix of extreme points', definition: 'The matrix E with one corner point on each row, multiplied by the column vector C of the objective function’s coefficients to give EC.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U3',
    unitTitle: 'Linear Inequalities',
    title: 'Linear inequalities',
    summary:
      'Limits instead of exact equations: solution spaces on a line, solving in one variable, graphing a limit in two variables, the feasible region and its corner points, writing limits from words, and finding the best plan by testing the corners.',
    order: 4,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
