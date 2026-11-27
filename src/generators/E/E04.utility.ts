/**
 * E04 cardinal utility: wants and utility (c1), total and marginal utility (c2), the law of
 * diminishing marginal utility (c3) and spending across goods (c4). Each figure verify reworks the
 * answer from the printed tables alone.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  ALLOCATIONS,
  ALL_SPENT,
  CONTINUOUS,
  GOODS,
  UTILS,
  WHOLE_UNITS,
  amount,
  amountsIn,
  answerIs,
  answerText,
  bundle,
  columnOf,
  count,
  err,
  exactAt,
  figureMcq,
  goodPair,
  mcqMeta,
  numbersIn,
  person,
  rowsOf,
  rupees,
  shows,
  sumTo,
  textMcq,
  utility,
  utilityFrom,
  withRetries,
  wordTemplate,
  type McqBody,
  type WordItem,
} from './E04.shared';

const at = <T,>(xs: readonly T[], i: number) => xs[i] as T;

/** The slips of a list other than the correct option, with the first of them marked key. */
const othersWithKey = (pool: CommonError<string>[], correct: string) =>
  pool.filter((e) => e.value !== correct).map((e, i) => (i === 0 ? { ...e, key: true as const } : e));

// ---------------------------------------------------------------- c1: wants and utility

const FEATURE_WRONG = [
  err('Wants are limited in number, so all of them can be met', 'Took one want being satiable for all wants being satiable.', 'A single want can be satisfied, but wants as a whole are unlimited.', true),
  err('Every want is felt with the same intensity', 'Ignored the differences in urgency.', 'Some wants are urgent and others less intensely felt, which is why choice matters.'),
  err('A want, once satisfied, never comes back', 'Ignored recurring wants.', 'Many wants, such as hunger, recur again and again.'),
  err('Each want can be met in only one way', 'Ignored alternative ways of meeting a want.', 'A want such as thirst may be met by water, juice or buttermilk.'),
  err('Wants stay the same across time, place and person', 'Treated wants as fixed.', 'Wants vary with time, place and person.'),
];

const wantHint = 'Think of your own wants over a week.';

export const wantFeatureTemplate = wordTemplate('feature-of-wants', 'c1', 'easy', [
  {
    stem: 'Which of these is a true statement about human wants?',
    correct: 'Wants as a whole are unlimited, though each single want can be satisfied',
    wrong: FEATURE_WRONG,
    hints: [wantHint],
    working: 'One want can be met, but others keep taking its place.',
    explanation: 'Wants are unlimited in number, while each single want is satiable.',
  },
  {
    stem: 'A limited income must be divided among buying a phone, paying fees and taking a holiday. Which feature of wants does this show?',
    correct: 'Wants compete with one another for limited resources',
    wrong: FEATURE_WRONG,
    hints: [wantHint],
    working: 'The same rupees cannot go to all three, so the wants compete.',
    explanation: 'Resources are scarce in relation to wants, so wants compete for satisfaction.',
  },
  {
    stem: 'A car is of no use to its owner without fuel. Which feature of wants does this show?',
    correct: 'Some wants are complementary: they need several goods together',
    wrong: FEATURE_WRONG,
    hints: [wantHint],
    working: 'The want for travel by car needs the car and the fuel together.',
    explanation: 'Some wants can be satisfied only by using more than one good.',
  },
  {
    stem: 'What can happen to a want that is repeated over a long time?',
    correct: 'It may become a habit or a custom',
    wrong: FEATURE_WRONG,
    hints: [wantHint],
    working: 'A morning cup of tea, taken daily, turns into a habit.',
    explanation: 'Wants may become habits and customs.',
  },
]);

const LIFE = 'Necessary for life';
const EFFICIENCY = 'Necessary for efficiency';
const CONVENTIONAL = 'Conventional necessary';
const COMFORT = 'Comfort';
const LUXURY = 'Luxury';

const CLASS_WRONG = [
  err(LIFE, 'Read every essential as a need of survival.', 'Necessaries for life are only the minimum needed to stay alive.'),
  err(EFFICIENCY, 'Read it as raising working energy.', 'Necessaries for efficiency keep a person fit and productive, beyond bare survival.'),
  err(CONVENTIONAL, 'Read it as forced by custom.', 'Conventional necessaries arise from habit or social custom, not from survival or efficiency.'),
  err(COMFORT, 'Read it as a pleasant extra.', 'Comforts make life easier and are less urgent than necessaries.'),
  err(LUXURY, 'Read it as superfluous and expensive.', 'Luxuries are costly and not essential for living.'),
];

const classItem = (stem: string, correct: string, working: string): WordItem => ({
  stem,
  correct,
  wrong: othersWithKey(CLASS_WRONG, correct),
  hints: ['Ask what would be lost without it: life, efficiency, social standing, ease, or only display.'],
  working,
  explanation: 'The classification is not rigid: the same item can move between classes across people and over time.',
});

export const classifyWantTemplate = wordTemplate('classify-want', 'c1', 'easy', [
  classItem('For a daily wage worker, the bare minimum of food and shelter needed to stay alive is which class of want?', LIFE, 'It meets the minimum physical needs of staying alive.'),
  classItem('For a student preparing for examinations, nourishing food and clean water that keep up energy for work are which class of want?', EFFICIENCY, 'They go beyond survival and keep the student fit to work.'),
  classItem('In a village where custom demands it, the cost of a community feast at a family wedding is which class of want?', CONVENTIONAL, 'It arises from social custom, not from survival or efficiency.'),
  classItem('For a salaried family, a washing machine that saves labour at home is which class of want?', COMFORT, 'It makes life easier but is less urgent than a necessary.'),
  classItem('For a trader, an exclusive vintage car kept mainly for show is which class of want?', LUXURY, 'It is costly and superfluous.'),
]);

export const utilityMeaningTemplate = wordTemplate('meaning-of-utility', 'c1', 'medium', [
  {
    stem: 'Tobacco harms health, yet a smoker wants it and gets satisfaction from it. Has tobacco any utility in the economic sense for this smoker?',
    correct: 'Yes: it has the power to satisfy this person’s want',
    wrong: [
      err('No: a harmful good has no utility', 'Brought in moral or health judgement.', 'Utility has no concern with moral or ethical values.', true),
      err('No: only a useful good has utility', 'Mixed utility with usefulness.', 'Utility is different from usefulness.'),
      err('No: only necessaries have utility', 'Limited utility to necessaries.', 'Comforts and luxuries satisfy wants too.'),
    ],
    hints: ['Utility asks whether a want is satisfied, not whether the want is good.'],
    working: 'The good satisfies a want of this consumer, so it has utility for this consumer.',
    explanation: 'In economics utility is want-satisfying power, whatever the good’s moral value.',
  },
  {
    stem: 'A woollen coat gives great satisfaction in a hill town in winter and almost none in a coastal town in May. What does this show about utility?',
    correct: 'Utility is relative: it varies with place, time and person',
    wrong: [
      err('Utility is a fixed physical property of the good', 'Took utility to lie in the good itself.', 'The same coat gives different satisfaction in different settings.', true),
      err('Utility is the same as the price of the good', 'Mixed utility with price.', 'The coat’s price need not change between the two towns.'),
      err('Utility can be measured exactly and is equal for all', 'Took utility to be objective.', 'Utility is subjective and psychological.'),
    ],
    hints: ['Has the coat changed, or the setting?'],
    working: 'The coat is the same; the want for it differs with the setting.',
    explanation: 'Wants vary with time, place and person, and so does utility.',
  },
  {
    stem: 'Which description of utility fits its economic meaning?',
    correct: 'The want-satisfying power of a good or service',
    wrong: [
      err('The usefulness of a good to society', 'Mixed utility with usefulness.', 'A good may satisfy a want without being useful to society.', true),
      err('The market price of a good', 'Mixed utility with price.', 'Price is what is paid; utility is the satisfaction expected.'),
      err('The cost of producing a good', 'Mixed utility with cost.', 'Utility is about the consumer’s want, not the producer’s cost.'),
    ],
    hints: ['It depends on the intensity of a want.'],
    working: 'A good has utility when it can satisfy a want.',
    explanation: 'Utility is a psychological idea: the power of a good to satisfy a want.',
  },
]);

// ---------------------------------------------------------------- c2: total and marginal utility

const tuTable = (tu: readonly number[], units: number) =>
  table(['Units', 'Total utility (utils)'], tu.slice(0, units).map((v, i) => [String(i + 1), count(v)]));

export const muFromTuTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-from-total', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const u = utility(rng);
    const n = rng.int(2, 4);
    const good = rng.pick(GOODS);
    const tn = at(u.tu, n - 1);
    const tp = at(u.tu, n - 2);
    const ans = tn - tp;
    return figureMcq(rng, {
      prompt: rich(`${person(rng)} records the total utility from ${good.many}, one unit after another. What is the marginal utility of unit ${n}?`, [tuTable(u.tu, 6)]),
      conventions: [CONTINUOUS],
      hints: ['Marginal utility is the addition made to total utility by one more unit.', `Take the total at ${n - 1} units from the total at ${n} units.`],
      working: [{ title: 'Marginal utility', text: `MU = ${count(tn)} − ${count(tp)} = ${count(ans)} utils` }],
      explanation: `Unit ${n} raises total utility from ${count(tp)} to ${count(tn)} utils, so it adds ${count(ans)} utils.`,
      answer: ans,
      errors: exactAt(
        [
          err(tn, `Gave total utility at ${n} units.`, 'Marginal utility is the extra from the last unit, not the total so far.', true),
          err(tn / n, 'Gave the average utility per unit.', 'Dividing the total by the units gives an average, not the addition from the last unit.'),
          err(at(u.tu, n) - tn, `Used the step to unit ${n + 1}.`, `Unit ${n}’s marginal utility is the step from ${n - 1} to ${n} units.`),
          err(tp - (n >= 3 ? at(u.tu, n - 3) : 0), `Used the step to unit ${n - 1}.`, `Unit ${n}’s marginal utility is the step from ${n - 1} to ${n} units.`),
          err(tn + tp, 'Added the two totals.', 'The two totals are subtracted.'),
        ],
        0,
      ),
      format: UTILS,
    });
  }),
  verify(q) {
    const tu = columnOf(q, 1);
    const n = amount(/unit (\d)/.exec(q.prompt.text)?.[0]);
    return shows(q, at(tu, n - 1) - at(tu, n - 2));
  },
};

export const tuFromMuTemplate: Template<McqQuestion> = {
  ...mcqMeta('total-from-marginal', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const u = utility(rng);
    const n = rng.int(3, 5);
    const good = rng.pick(GOODS);
    const ans = at(u.tu, n - 1);
    const mn = at(u.mu, n - 1);
    return figureMcq(rng, {
      prompt: rich(`The marginal utility of successive ${good.many} for ${person(rng)} is given below. What is the total utility of ${n} units?`, [
        table(['Unit', 'Marginal utility (utils)'], u.mu.slice(0, 6).map((v, i) => [String(i + 1), count(v)])),
      ]),
      conventions: [CONTINUOUS],
      hints: ['Total utility is the sum of the marginal utilities up to that unit.'],
      working: [{ title: 'Add', text: `${u.mu.slice(0, n).map(count).join(' + ')} = ${count(ans)} utils` }],
      explanation: `Total utility is the sum of the marginal utilities of all ${n} units.`,
      answer: ans,
      errors: [
        err(mn * n, 'Multiplied the last marginal utility by the units.', 'Each unit has its own marginal utility, and earlier units give more.', true),
        err(mn, 'Gave the marginal utility of the last unit.', 'Total utility adds up every unit, not only the last.'),
        err(at(u.tu, n - 2), 'Left out the last unit.', `The sum runs to unit ${n}.`),
        err(at(u.mu, 0) * n, 'Multiplied the first marginal utility by the units.', 'Later units add less than the first.'),
        err(at(u.tu, n), 'Added one unit too many.', `The sum stops at unit ${n}.`),
      ],
      format: UTILS,
    });
  }),
  verify(q) {
    const mu = columnOf(q, 1);
    const n = amount(/of (\d) units/.exec(q.prompt.text)?.[0]);
    return shows(q, sumTo(mu, n));
  },
};

export const relationTemplate = wordTemplate('total-and-marginal-relation', 'c2', 'medium', [
  {
    stem: 'Over a range of units, marginal utility is positive but falling. What is happening to total utility?',
    correct: 'It is rising at a falling rate',
    wrong: [
      err('It is falling', 'Read a falling marginal utility as a falling total.', 'While each unit still adds something, the total goes up.', true),
      err('It is rising at a rising rate', 'Missed that the additions are shrinking.', 'Smaller additions mean a slower rise.'),
      err('It is constant', 'Took a falling marginal utility for a zero one.', 'The total is constant only where marginal utility is zero.'),
    ],
    hints: ['Marginal utility is what each unit adds to the total.'],
    working: 'Each unit adds a positive amount, but a smaller one than before.',
    explanation: 'Positive additions raise the total; shrinking additions make it rise more slowly.',
  },
  {
    stem: 'The marginal utility of one more unit is exactly zero. What is true of total utility at this point?',
    correct: 'It is at its maximum',
    wrong: [
      err('It is zero', 'Took zero marginal utility for zero total utility.', 'Zero marginal utility means the last unit added nothing, while the total stays at its high point.', true),
      err('It is falling', 'Took zero marginal utility for a negative one.', 'The total falls only when marginal utility is negative.'),
      err('It is rising at a falling rate', 'Took zero for a small positive addition.', 'A unit that adds nothing does not raise the total.'),
    ],
    hints: ['What does the extra unit add to the total?'],
    working: 'The unit adds nothing, and the next would take something away.',
    explanation: 'Where marginal utility is zero, total utility is at its maximum and constant.',
  },
  {
    stem: 'Marginal utility has become negative. What happens to total utility as one more unit is consumed?',
    correct: 'It falls',
    wrong: [
      err('It stops changing', 'Took negative marginal utility for zero.', 'The total stops changing only where marginal utility is zero.', true),
      err('It rises at a falling rate', 'Took a negative addition for a small positive one.', 'A negative addition reduces the total.'),
      err('It rises at a rising rate', 'Ignored the minus sign.', 'A negative addition takes away from the total.'),
    ],
    hints: ['Add a negative number to the total.'],
    working: 'The extra unit takes away from the total.',
    explanation: 'When marginal utility is negative, total utility starts to decrease.',
  },
  {
    stem: 'For the very first unit consumed, how are total utility and marginal utility related?',
    correct: 'They are equal',
    wrong: [
      err('Total utility is greater than marginal utility', 'Applied the later pattern to the first unit.', 'There is nothing yet to add to, so the first unit’s utility is the whole total.', true),
      err('Marginal utility is greater than total utility', 'Reversed the two measures.', 'With positive marginal utility the total is never smaller than the last addition.'),
      err('Total utility is zero', 'Took the row for no units.', 'Total utility is zero only before anything is consumed.'),
    ],
    hints: ['Total utility is the sum of marginal utilities. How many are there so far?'],
    working: 'The sum has one term, so the total equals that term.',
    explanation: 'At the first unit, TU = MU.',
  },
]);

export const partialScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('gap-in-the-schedule', 'c2', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const u = utility(rng);
    const good = rng.pick(GOODS);
    const tu2 = at(u.tu, 1);
    const tu5 = at(u.tu, 4);
    const mu3 = at(u.mu, 2);
    const mu5 = at(u.mu, 4);
    const ans = at(u.mu, 3);
    return figureMcq(rng, {
      prompt: rich(`Part of ${person(rng)}’s utility schedule for ${good.many} has been lost. From what remains, find the marginal utility of unit 4.`, [
        table(['Units', 'Total utility (utils)', 'Marginal utility (utils)'], [
          ['1', '—', '—'],
          ['2', count(tu2), '—'],
          ['3', '—', count(mu3)],
          ['4', '—', '—'],
          ['5', count(tu5), count(mu5)],
        ]),
      ]),
      conventions: [CONTINUOUS],
      hints: ['First find total utility at 3 units, going up from 2.', 'Then find total utility at 4 units, coming down from 5.'],
      working: [
        { title: 'Total at 3 units', text: `${count(tu2)} + ${count(mu3)} = ${count(tu2 + mu3)} utils` },
        { title: 'Total at 4 units', text: `${count(tu5)} − ${count(mu5)} = ${count(tu5 - mu5)} utils` },
        { title: 'Unit 4', text: `${count(tu5 - mu5)} − ${count(tu2 + mu3)} = ${count(ans)} utils` },
      ],
      explanation: 'A marginal utility is the step between two totals, so find the totals on each side of unit 4.',
      answer: ans,
      errors: exactAt(
        [
          err(tu5 - tu2 - mu3, 'Took the total at 5 units as the total at 4.', 'The figure in the fifth row includes unit 5, which must come off.', true),
          err(tu5 - tu2, 'Took the whole step from 2 to 5 units.', 'That step covers units 3, 4 and 5 together.'),
          err(tu5 - mu5 - mu3, 'Left out the total at 2 units.', 'The total at 3 units is the total at 2 plus the third unit’s marginal utility.'),
          err((tu5 - tu2) / 3, 'Took the average of units 3 to 5.', 'Marginal utility falls from unit to unit, so an average is not unit 4’s figure.'),
          err((tu5 - tu2 - mu3) / 2, 'Split the step from 3 to 5 units equally between units 4 and 5.', 'Unit 5’s marginal utility is given, so the total at 4 units comes from taking it off the total at 5; the two units do not add the same.'),
        ],
        0,
      ),
      format: UTILS,
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const tu2 = amount(at(rows, 1)[1]);
    const mu3 = amount(at(rows, 2)[2]);
    const tu5 = amount(at(rows, 4)[1]);
    const mu5 = amount(at(rows, 4)[2]);
    return shows(q, tu5 - mu5 - (tu2 + mu3));
  },
};

// ---------------------------------------------------------------- c3: the law

export const lawStatementTemplate = wordTemplate('law-of-diminishing-marginal-utility', 'c3', 'easy', [
  {
    stem: 'What does the law of diminishing marginal utility say?',
    correct: 'Each extra unit of a good adds less satisfaction than the unit before it',
    wrong: [
      err('Total satisfaction falls with every extra unit of a good', 'Took total utility for marginal utility.', 'The law is about the extra from each unit. Total utility keeps rising while that extra is positive.', true),
      err('A consumer buys more of a good when its price falls', 'Gave the law of demand.', 'That is about price and quantity; this law is about satisfaction from units.'),
      err('Each extra unit of a good costs more than the unit before it', 'Took a statement about cost for one about satisfaction.', 'The law concerns what a consumer gets, not what a unit costs.'),
    ],
    hints: ['Which word in the law’s name tells you what is shrinking?'],
    working: 'The law concerns marginal utility: the extra satisfaction from one more unit.',
    explanation: 'As a consumer takes more units, the extra satisfaction from each further unit goes on falling.',
  },
  {
    stem: 'As a consumer takes more and more units of a good, which measure does the law of diminishing marginal utility say goes on declining?',
    correct: 'The utility added by each extra unit',
    wrong: [
      err('The total utility from all units, starting from the first unit', 'Took total utility for marginal utility.', 'Total utility rises as long as marginal utility is positive.', true),
      err('The price of the good', 'Took a statement about satisfaction for one about price.', 'The law says nothing about the good’s price.'),
      err('The income of the consumer', 'Brought in income.', 'The consumer’s income is held unchanged.'),
    ],
    hints: ['Marginal means the extra from one more.'],
    working: 'It is marginal utility, not total utility, that declines.',
    explanation: 'It is the marginal and not the total utility that declines with more consumption.',
  },
  {
    stem: 'On which fact about wants does the law of diminishing marginal utility rest?',
    correct: 'Each single want can be satisfied, though wants as a whole cannot',
    wrong: [
      err('Wants as a whole are limited', 'Took one want being satiable for all wants being satiable.', 'Wants as a whole are virtually unlimited; it is each single want that is satiable.', true),
      err('Every want is equally urgent', 'Ignored differences of intensity.', 'Wants differ in intensity, and a want grows weaker as it is met.'),
      err('Wants never change', 'Treated wants as fixed.', 'Tastes are held unchanged only as an assumption of the law.'),
    ],
    hints: ['What happens to a want as you go on meeting it?'],
    working: 'As the want is met, its intensity falls, so each further unit adds less.',
    explanation: 'Because each want is satiable, its intensity falls as more units are consumed.',
  },
]);

const LAW_GAP = 'Consumption must be continuous, with no long gap between units';
const LAW_SIZE = 'Units must be of a standard, suitable size';
const LAW_SAME = 'Units must be identical in all respects';
const LAW_TASTE = 'Tastes and habits must stay unchanged';
const LAW_GOLD = 'The law may not apply to things like gold and cash, where having more can raise the desire for more';

const LAW_WRONG = [
  err(LAW_GAP, 'Blamed a time gap.', 'A gap matters only when the units are spread out in time.'),
  err(LAW_SIZE, 'Blamed the size of the unit.', 'Unit size matters only when a unit is too small to meet the want.'),
  err(LAW_SAME, 'Blamed a difference between units.', 'This applies only when the units differ from one another.'),
  err(LAW_TASTE, 'Blamed a change of taste.', 'This applies only when the consumer’s liking has changed.'),
  err(LAW_GOLD, 'Reached for the exception for gold and cash.', 'That exception concerns things where having more raises the desire for more.'),
];

const lawItem = (stem: string, correct: string, working: string): WordItem => ({
  stem,
  correct,
  wrong: othersWithKey(LAW_WRONG, correct),
  hints: ['Go through the conditions: same units, standard size, no gap, unchanged tastes.'],
  working,
  explanation: 'The law holds only under its assumptions, so a case that breaks one of them does not disprove it.',
});

export const lawAssumptionsTemplate = wordTemplate('assumption-of-the-law', 'c3', 'medium', [
  lawItem('A very thirsty runner is handed water a few drops at a time, and the second lot of drops satisfies more than the first. Which condition of the law is not met?', LAW_SIZE, 'A few drops are too small a unit to meet the want.'),
  lawItem('A family enjoys the same restaurant meal as much on its second visit, a month after the first. Which condition of the law is not met?', LAW_GAP, 'A month separates the two units.'),
  lawItem('Over one evening a listener plays one song three times. The third playing gives more pleasure than the first, because the listener has grown to love the song. Which condition of the law is not met?', LAW_TASTE, 'The song and the sitting are the same; the listener’s liking has changed along the way.'),
  lawItem('A diner’s second dish is a far better dish than the first and gives more satisfaction. Which condition of the law is not met?', LAW_SAME, 'The two dishes are not the same good.'),
  lawItem('A collector’s wish for one more gold coin grows stronger with every coin added. Which point about the law explains this?', LAW_GOLD, 'A larger stock of gold can raise the desire for it.'),
]);

const LAW_STEPS = [
  [12, 9, 6, 2],
  [10, 8, 5, 3],
  [14, 9, 7, 4],
  [15, 11, 6, 2],
  [13, 10, 7, 3],
] as const;

const falling = (xs: number[]) => xs.every((x, i) => i === 0 || x < at(xs, i - 1));

export const scheduleShowingLawTemplate: Template<McqQuestion> = {
  ...mcqMeta('schedule-that-shows-the-law', 'c3', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const k = rng.pick([1, 2, 3]);
    const d = rng.pick(LAW_STEPS).map((x) => x * k) as [number, number, number, number];
    const [a, b, c, e] = rng.shuffle(['Meera', 'Arjun', 'Farah', 'Rohan', 'Kavya', 'Imran', 'Neha', 'Anil']) as [string, string, string, string];
    const good = rng.pick(GOODS);
    const columns: [string, number[]][] = rng.shuffle<[string, number[]]>([
      [a, d],
      [b, [...d].reverse()],
      [c, [d[1], d[1], d[1], d[1]]],
      [e, [d[1], d[0], d[2], d[3]]],
    ]);
    const totals = columns.map(([, steps]) => utilityFrom(steps).tu);
    const rows = [0, 1, 2, 3].map((i) => [String(i + 1), ...totals.map((t) => count(at(t, i)))]);
    return textMcq(rng, {
      prompt: rich(`The table gives the total utility in utils that four consumers get from ${good.many}. Whose marginal utility diminishes at every unit?`, [
        table(['Units', ...columns.map(([n]) => n)], rows),
      ]),
      conventions: [CONTINUOUS],
      hints: ['Find each person’s marginal utilities first.', 'All four totals rise, so the rise alone tells you nothing.'],
      working: [
        { title: `Marginal utilities for ${a}`, text: `${d.map(count).join(', ')} utils` },
        { title: 'Check', text: 'Each addition is smaller than the one before.' },
      ],
      explanation: `${a}’s total rises by less at each step, which is what the law describes.`,
      correct: a,
      errors: [
        err(e, 'Looked only at the later units.', `${e}’s marginal utility rises at the second unit before it falls.`, true),
        err(b, 'Took the total that speeds up as showing the law.', `${b}’s additions grow, so marginal utility is rising.`),
        err(c, 'Took equal additions as diminishing.', `${c}’s additions stay the same, so marginal utility is constant.`),
      ],
    });
  }),
  verify(q) {
    const head = q.prompt.tables?.[0]?.head ?? [];
    const hits = head.slice(1).filter((_, c) => {
      const tu = columnOf(q, c + 1);
      return falling(tu.map((t, i) => t - (i === 0 ? 0 : at(tu, i - 1))));
    });
    return hits.length === 1 && answerText(q) === hits[0];
  },
};

// ---------------------------------------------------------------- c4: spending across goods

export const equalRatioTemplate = wordTemplate('equal-marginal-utility-per-rupee', 'c4', 'easy', [
  {
    stem: 'A consumer divides a fixed income between goods X and Y. At the division that gives the greatest satisfaction, which condition holds?',
    correct: 'MU of X ÷ price of X = MU of Y ÷ price of Y',
    wrong: [
      err('MU of X = MU of Y', 'Equated marginal utilities and ignored prices.', 'A dearer good must give more utility to be worth its price, so each MU is divided by its price.', true),
      err('Price of X = price of Y', 'Equated the prices.', 'Prices are given by the market; the consumer adjusts quantities.'),
      err('Total utility of X = total utility of Y', 'Equated total utilities.', 'What is equalised is the extra from the last rupee on each good.'),
      err('MU of X × price of X = MU of Y × price of Y', 'Multiplied by price instead of dividing.', 'Utility per rupee is MU divided by price.'),
    ],
    hints: ['Compare what the last rupee buys on each good.'],
    working: 'If the last rupee gives more on one good, moving spending to it raises satisfaction.',
    explanation: 'Satisfaction is greatest when the last rupee spent on each good adds the same utility.',
  },
  {
    stem: 'What does marginal utility divided by price tell a consumer about a good?',
    correct: 'The satisfaction added by the last rupee spent on it',
    wrong: [
      err('The total satisfaction from the good', 'Took a marginal figure for a total.', 'It looks only at the last unit, so it says nothing about the whole.', true),
      err('The most the consumer would pay for the good', 'Took it for worth in rupees.', 'That is the marginal utility itself expressed in money.'),
      err('The quantity of the good that the consumer will buy', 'Took it for a quantity.', 'It is utility per rupee, not a quantity.'),
    ],
    hints: ['Utils divided by rupees gives utils per what?'],
    working: 'Utils ÷ rupees = utils per rupee at the margin.',
    explanation: 'It measures how much satisfaction the last rupee on that good brings.',
  },
  {
    stem: 'The last rupee spent on tea adds more utility than the last rupee spent on biscuits. What should the consumer do to raise satisfaction?',
    correct: 'Move spending from biscuits to tea',
    wrong: [
      err('Move spending from tea to biscuits', 'Reversed the rule.', 'A rupee moved to the good with more utility per rupee gains more than it gives up.', true),
      err('Leave spending as it is', 'Took this as the best division.', 'At the best division the last rupee adds the same on both goods.'),
      err('Spend less on both and hold the rest as cash', 'Thought cutting both helps.', 'The gain comes from shifting between the goods, not from spending less.'),
    ],
    hints: ['Where does a rupee do more?'],
    working: 'Each rupee moved gains more on tea than it loses on biscuits.',
    explanation: 'As spending moves to tea, its marginal utility falls and that of biscuits rises, until the two are equal per rupee.',
  },
]);

export const rearrangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('rearrange-spending', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const [a, b] = goodPair(rng);
    const pa = rng.pick([10, 20, 25]);
    const pb = rng.pick([40, 50, 80, 100]);
    const ra = rng.int(3, 6);
    const rb = rng.int(1, 2);
    const mua = ra * pa;
    const mub = rb * pb;
    if (mua >= mub) return null;
    const rows = rng.shuffle([
      [a.name, rupees(pa), count(mua)],
      [b.name, rupees(pb), count(mub)],
    ]);
    return textMcq(rng, {
      prompt: rich(`${person(rng)} is buying ${a.name} and ${b.name}. The table gives the price of each and the marginal utility of the last unit bought. How should the spending change to raise total satisfaction?`, [
        table(['Good', 'Price', 'Marginal utility (utils)'], rows),
      ]),
      conventions: [ALL_SPENT],
      hints: ['Divide each marginal utility by its price.', 'Spend more where the last rupee does more.'],
      working: [
        { title: a.name, text: `${count(mua)} ÷ ${pa} = ${ra} utils per rupee` },
        { title: b.name, text: `${count(mub)} ÷ ${pb} = ${rb} utils per rupee` },
      ],
      explanation: `The last rupee adds more on ${a.name}, even though the last unit of ${b.name} has the larger marginal utility.`,
      correct: `Spend more on ${a.name} and less on ${b.name}`,
      errors: [
        err(`Spend more on ${b.name} and less on ${a.name}`, 'Compared marginal utilities without dividing by price.', `${b.name} has the larger marginal utility but costs more, so it gives less per rupee.`, true),
        err('Keep the spending as it is', 'Took this as the best division.', 'The utility per rupee differs between the goods, so there is a gain from shifting.'),
        err('Spend less on both goods', 'Thought cutting both helps.', 'The whole income is spent on these goods, and the gain comes from shifting between them.'),
      ],
    });
  }),
  verify(q) {
    const rows = rowsOf(q);
    const ratio = (r: string[]) => amount(r[2]) / amount(r[1]);
    const [r0, r1] = [at(rows, 0), at(rows, 1)];
    const [hi, lo] = ratio(r0) > ratio(r1) ? [r0, r1] : [r1, r0];
    return ratio(r0) !== ratio(r1) && answerIs(q, `Spend more on ${hi[0]} and less on ${lo[0]}`);
  },
};

export const allocateTemplate: Template<McqQuestion> = {
  ...mcqMeta('best-bundle-from-marginal-utilities', 'c4', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const s = rng.pick(ALLOCATIONS);
    const [x, y] = goodPair(rng);
    const px = rng.pick([5, 10, 20]);
    const py = px * s.k;
    const [a, b] = s.best;
    const income = a * px + b * py;
    const mux = s.rx.map((r) => r * px);
    const muy = s.ry.map((r) => r * py);
    const ratio = at(s.rx, a - 1);
    const [ea, eb] = s.equalMu;
    return textMcq(rng, {
      prompt: rich(`${person(rng)} has ${rupees(income)} to spend on ${x.name} at ${rupees(px)} a unit and ${y.name} at ${rupees(py)} a unit. Which bundle gives the greatest total satisfaction?`, [
        table(['Unit', `MU of ${x.name} (utils)`, `MU of ${y.name} (utils)`], mux.map((m, i) => [String(i + 1), count(m), count(at(muy, i))])),
      ]),
      conventions: [ALL_SPENT, WHOLE_UNITS],
      hints: ['Divide each marginal utility by the good’s price.', 'Find a pair of units with equal utility per rupee that costs exactly the income.'],
      working: [
        { title: 'Utility per rupee', text: `At unit ${a} of ${x.name}: ${count(at(mux, a - 1))} ÷ ${px} = ${ratio}. At unit ${b} of ${y.name}: ${count(at(muy, b - 1))} ÷ ${py} = ${ratio}.` },
        { title: 'Spending', text: `${a} × ${rupees(px)} + ${b} × ${rupees(py)} = ${rupees(income)}` },
      ],
      explanation: 'The bundle equalises utility per rupee and uses the whole income, so no shift of spending can raise satisfaction.',
      correct: bundle(a, x, b, y),
      errors: [
        err(bundle(ea, x, eb, y), 'Equated marginal utilities and ignored prices.', 'This bundle costs the same, but only its marginal utilities match, not its marginal utilities per rupee.', true),
        err(bundle(a - 1, x, b - 1, y), 'Stopped at an equal ratio that leaves income unspent.', 'The ratios match here too, but the bundle does not use the whole income.'),
        err(bundle(a + 1, x, b + 1, y), 'Went to an equal ratio beyond the income.', 'The ratios match here too, but the bundle costs more than the income.'),
      ],
    });
  }),
  verify(q) {
    const [income, px, py] = amountsIn(q.prompt.text) as [number, number, number];
    const mux = columnOf(q, 1);
    const muy = columnOf(q, 2);
    let best = -1;
    let ties = 0;
    let found: [number, number] = [0, 0];
    for (let i = 0; i <= mux.length; i++) {
      for (let j = 0; j <= muy.length; j++) {
        if (i * px + j * py > income) continue;
        const u = sumTo(mux, i) + sumTo(muy, j);
        if (u > best) {
          best = u;
          ties = 1;
          found = [i, j];
        } else if (u === best) ties += 1;
      }
    }
    const shown = numbersIn(answerText(q));
    return ties === 1 && shown[0] === found[0] && shown[1] === found[1] && found[0] * px + found[1] * py === income;
  },
};
