/**
 * E06 short-run production: the production function and the two runs (c5), total, average and
 * marginal product from tables (c6), and the stages of the law of variable proportions (c7). Numeric
 * questions read a printed schedule; each verify works from the table, never from the generator.
 */
import type { McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import { categoryTemplate, pickTemplate, statementTemplate, type Category, type Sided, type Statement } from './E01.shared';
import {
  AP_MEANS,
  AP_TWO_DP,
  MP_MEANS,
  SHORT_RUN,
  STAGE_LINES,
  WORKSHOPS,
  answerText,
  count,
  err,
  makeSchedule,
  mcqMeta,
  numbersIn,
  numericMcq,
  ordinal,
  own,
  readSchedule,
  roundSafe,
  scheduleTable,
  shows,
  textMcq,
  units2Format,
  unitsFormat,
  withRetries,
  workshopLead,
  type McqBody,
} from './E06.shared';

// ---------------------------------------------------------------- c5: short run or long run

export const SHORT = 'short run';
export const LONG = 'long run';

export const RUN_ITEMS: Sided[] = [
  { text: 'A bakery hires two more bakers but keeps the same oven.', side: SHORT, why: 'One input stays fixed, so this is the short run.', mistake: 'Thought adding any input makes it the long run.', trap: true },
  { text: 'A textile mill runs an extra shift on its existing looms.', side: SHORT, why: 'The looms stay fixed while labour varies.', mistake: 'Took more output for a change in all inputs.' },
  { text: 'A farmer uses more fertiliser on the same plot.', side: SHORT, why: 'The plot stays fixed while one input varies.', mistake: 'Took more of one input for a change in scale.' },
  { text: 'A press buys more paper and ink but cannot add a printing machine.', side: SHORT, why: 'At least one input, the machine, is fixed.', mistake: 'Thought more materials mean all inputs have changed.' },
  { text: 'A steel firm builds a second plant, adding machines and staff.', side: LONG, why: 'The firm can vary every input, including plant, so this is the long run.', mistake: 'Thought a long run must mean a certain number of years.', trap: true },
  { text: 'A hospital adds wards, equipment and staff, all as it needs.', side: LONG, why: 'No input is fixed.', mistake: 'Took a change in all inputs for a short-run change.' },
  { text: 'A retailer moves to a bigger shop and takes on more staff and stock.', side: LONG, why: 'Building, labour and stock all vary.', mistake: 'Ignored the change in the building.' },
  { text: 'A dairy doubles its land, herd, machines and workers.', side: LONG, why: 'All inputs are varied together.', mistake: 'Thought the law of variable proportions applies when all inputs vary.' },
];

export const shortOrLongRunTemplate = own(
  pickTemplate({
    name: 'short-or-long-run',
    conceptId: 'c5',
    difficulty: 'easy',
    asks: { [SHORT]: 'Which of these is a change in the short run?', [LONG]: 'Which of these is a change in the long run?' },
    leads: [
      () => 'The two runs are told apart by what the firm can change, not by the calendar.',
      (c) => `${c.who} is reading the business pages of a paper in ${c.town}.`,
    ],
    items: RUN_ITEMS,
    hints: ['The short run has at least one fixed input. In the long run all inputs can be varied.'],
  }),
);

export const FUNCTION_STATEMENTS: Statement[] = [
  { text: 'A production function states the technological relationship between inputs and output.', truth: true, reason: 'It shows the maximum output from given inputs under a given state of technology.', mistake: 'Thought a production function is about money costs.', why: 'It is a physical relationship.' },
  { text: 'A production function assumes that the output shown is the maximum obtainable from each input combination.', truth: true, reason: 'This is one of its three assumptions, along with a specific period and given technology.', mistake: 'Thought it shows any output the inputs might give.', why: 'It gives the most that can be obtained.' },
  { text: 'A production function relates to a specific period: output is a rate, not a total accumulated over time.', truth: true, reason: 'Q is output per period, not accumulated output.', mistake: 'Treated output as piling up over time.', why: 'It is a flow per period.' },
  { text: 'An innovation changes the production function, because the same inputs can now give a different output.', truth: true, reason: 'The function holds for a given state of technology.', mistake: 'Thought technology is one of the inputs that may vary along the function.', why: 'A new technique gives a new function.' },
  { text: 'In the original Cobb-Douglas function Q = K L^a C^(1−a), the exponents add up to one.', truth: true, reason: 'a + (1 − a) = 1, which gives constant returns to scale.', mistake: 'Misread the exponents.', why: 'The exponents add to one by construction.' },
  { text: 'The Cobb-Douglas study found that labour contributed about three-fourths of the rise in manufacturing output and capital about one-fourth.', truth: true, reason: 'That was the conclusion of the study of American manufacturing.', mistake: 'Swapped the shares of labour and capital.', why: 'Labour had the larger share.' },
  { text: 'The Cobb-Douglas study found that capital contributed about three-fourths of the rise in manufacturing output and labour about one-fourth.', truth: false, reason: 'It was the other way round: labour contributed about three-fourths and capital about one-fourth.', mistake: 'Swapped the shares of labour and capital.', why: 'Labour had the larger share.' },
  { text: 'The difference between the short run and the long run is fixed at one year.', truth: false, reason: 'The difference lies in whether any input is fixed, not in any measure of time.', mistake: 'Thought the two runs are measured by the calendar.', why: 'They depend on which inputs can vary.' },
  { text: 'In the long run at least one input remains fixed.', truth: false, reason: 'All inputs can be varied in the long run; a fixed input marks the short run.', mistake: 'Swapped the two runs.', why: 'A fixed input marks the short run.' },
  { text: 'A production function includes the prices of the inputs.', truth: false, reason: 'It is a physical relationship between quantities of input and output.', mistake: 'Mixed the production function with a cost function.', why: 'Prices enter when costs are studied.' },
  { text: 'A production function shows the most output for any technology a firm may adopt in future.', truth: false, reason: 'It holds for a given state of technology only.', mistake: 'Thought the function covers all technologies.', why: 'Technology is held given.' },
  { text: 'The original Cobb-Douglas study was of a single small firm.', truth: false, reason: 'It applied to the whole of manufacturing in the United States.', mistake: 'Thought the study was of one firm.', why: 'It covered an entire manufacturing sector.' },
];

export const functionIdeasTemplate = own(
  statementTemplate({
    name: 'production-function-ideas',
    version: 2,
    conceptId: 'c5',
    difficulty: 'medium',
    leads: [() => 'Think about the production function.', (c) => `${c.who} has noted four points on the production function.`],
    statements: FUNCTION_STATEMENTS,
    hints: ['A production function is a physical relationship for a given period and state of technology.'],
  }),
);

// ---------------------------------------------------------------- c6: reading a schedule

export const mpFromTpTemplate: Template<McqQuestion> = {
  ...mcqMeta('mp-from-tp', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const L = rng.int(2, s.z - 1);
    const tp = s.tp[L - 1] as number;
    const before = s.tp[L - 2] as number;
    const answer = tp - before;
    const next = s.tp[L] as number;
    const slips = [
      err(next - tp, 'Took the gap to the next row.', `That is the marginal product of worker ${L + 1}; the ${ordinal(L)} worker’s is the rise from row ${L - 1} to row ${L}.`, true),
      err(tp, 'Gave total product.', 'Marginal product is the rise in total product, not total product itself.'),
      ...(tp % L === 0 ? [err(tp / L, 'Gave average product.', 'Dividing by the number of workers gives the average, not the addition by one worker.')] : []),
      ...(L >= 3 ? [err(tp - (s.tp[L - 3] as number), 'Subtracted the total two rows back.', 'Marginal product compares neighbouring rows.')] : []),
      err(before - (L >= 3 ? (s.tp[L - 3] as number) : 0), 'Took the gap to the row before.', `That is the marginal product of worker ${L - 1}.`),
    ];
    return numericMcq(rng, {
      prompt: rich(`${workshopLead(w)} What is the marginal product of the ${ordinal(L)} worker?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, MP_MEANS],
      hints: ['Marginal product is the rise in total product when one more worker joins.'],
      working: [{ title: 'Marginal product', text: `${count(tp)} − ${count(before)} = ${count(answer)} ${w.output}` }],
      explanation: `The ${ordinal(L)} worker raises output from ${count(before)} to ${count(tp)}, so adds ${count(answer)} ${w.output}.`,
      answer,
      errors: slips,
      format: unitsFormat(w.output),
    });
  }),
  verify(q) {
    const { mp } = readSchedule(q);
    const L = Number(/the (\d+)(?:st|nd|rd|th) worker\?/.exec(q.prompt.text)?.[1]);
    return shows(q, mp[L - 1] ?? NaN);
  },
};

export const apFromTpTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-from-tp', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const L = rng.int(2, s.n);
    if (L === s.k) return null;
    const tp = s.tp[L - 1] as number;
    const ap = roundSafe(tp / L, 2);
    if (ap === null) return null;
    const mp = s.mp[L - 1] as number;
    return numericMcq(rng, {
      prompt: rich(`${workshopLead(w)} What is the average product when ${L} workers are employed?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, AP_MEANS, AP_TWO_DP],
      hints: ['Average product is total product divided by the number of workers.'],
      working: [{ title: 'Average product', text: `${count(tp)} ÷ ${L} = ${ap.toFixed(2)} ${w.output}` }],
      explanation: `${count(tp)} ${w.output} shared over ${L} workers is ${ap.toFixed(2)} a worker.`,
      answer: tp / L,
      errors: [
        err(mp, 'Gave marginal product.', 'Marginal product is the rise from the row above; the average divides the whole of total product.', true),
        err(tp / (L + 1), 'Divided by one worker too many.', `There are ${L} workers, not ${L + 1}.`),
        err(tp / (L - 1), 'Divided by one worker too few.', `There are ${L} workers, not ${L - 1}.`),
        err(s.tp[L - 2] as number / L, 'Used the total from the row above.', `Total product with ${L} workers is ${count(tp)}.`),
      ],
      format: units2Format(w.output),
    });
  }),
  verify(q) {
    const { tp } = readSchedule(q);
    const L = Number(/when (\d+) workers/.exec(q.prompt.text)?.[1]);
    return shows(q, (tp[L - 1] ?? NaN) / L);
  },
};

export const tpFromMpTemplate: Template<McqQuestion> = {
  ...mcqMeta('tp-from-mp', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const p = rng.int(3, Math.min(6, s.z - 1));
    const mps = s.mp.slice(0, p);
    const sum = mps.reduce((a, b) => a + b, 0);
    const last = mps[p - 1] as number;
    return numericMcq(rng, {
      prompt: rich(`${w.firm} has ${w.fixed}. The marginal product of each worker is given below. What is total product when ${p} workers are employed?`, [
        table(
          ['Worker', `Marginal product (${w.output})`],
          mps.map((m, i) => [String(i + 1), count(m)]),
        ),
      ]),
      conventions: [SHORT_RUN, 'With no workers, output is zero.'],
      hints: ['Total product is what all the workers have added between them.'],
      working: [{ title: 'Total product', text: `${mps.map(count).join(' + ')} = ${count(sum)} ${w.output}` }],
      explanation: `Adding each worker’s marginal product gives ${count(sum)} ${w.output}.`,
      answer: sum,
      errors: [
        err(last * p, 'Multiplied the last worker’s marginal product by the number of workers.', 'Each worker adds a different amount, so the marginal products must be added up.', true),
        err(sum - last, 'Left the last worker out.', 'The total includes every worker’s addition.'),
        err(sum / p, 'Gave average product.', 'Dividing the sum by the number of workers gives the average.'),
        err(sum + (s.mp[p] as number), 'Added one worker too many.', `Only ${p} workers are employed.`),
      ],
      format: unitsFormat(w.output),
    });
  }),
  verify(q) {
    const p = Number(/when (\d+) workers/.exec(q.prompt.text)?.[1]);
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    if (rows.length !== p) return false;
    return shows(q, rows.reduce((a, r) => a + Number((r[1] ?? '').replace(/,/g, '')), 0));
  },
};

export const mpFromApTemplate: Template<McqQuestion> = {
  ...mcqMeta('mp-from-ap', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(WORKSHOPS);
    const L = rng.int(4, 9);
    const ap1 = rng.step(40, 200, 5);
    const d = rng.pick([2, 3, 4, 5, 6, 8, 10]);
    const rise = rng.bool();
    const ap2 = rise ? ap1 + d : ap1 - d;
    const tp1 = (L - 1) * ap1;
    const tp2 = L * ap2;
    const answer = tp2 - tp1;
    if (answer <= 0) return null;
    return numericMcq(rng, {
      prompt: rich(`${w.firm} has ${w.fixed}. Average product at two levels of employment is given below. What is the marginal product of the ${ordinal(L)} worker?`, [
        table(['Workers', `Average product (${w.output})`], [
          [String(L - 1), count(ap1)],
          [String(L), count(ap2)],
        ]),
      ]),
      conventions: [SHORT_RUN, MP_MEANS, AP_MEANS],
      hints: ['Turn each average back into a total first.', 'Total product = average product × number of workers.'],
      working: [
        { title: `Total with ${L - 1} workers`, text: `${L - 1} × ${count(ap1)} = ${count(tp1)}` },
        { title: `Total with ${L} workers`, text: `${L} × ${count(ap2)} = ${count(tp2)}` },
        { title: 'Marginal product', text: `${count(tp2)} − ${count(tp1)} = ${count(answer)} ${w.output}` },
      ],
      explanation: `Marginal product is the rise in the total, so both averages must first become totals: ${count(tp2)} − ${count(tp1)} = ${count(answer)}.`,
      answer,
      errors: [
        err(ap2, 'Took the new average to be the marginal product.', 'The two are equal only where average product is at its highest.', true),
        err(L * d, 'Multiplied the change in the average by the workers.', 'The two totals use different numbers of workers, so this skips a step.'),
        err(tp2, 'Stopped at total product.', 'Marginal product is the rise in total product, so the earlier total is subtracted.'),
        err(ap1, 'Took the earlier average to be the marginal product.', 'That is the average with one worker fewer.'),
      ],
      format: unitsFormat(w.output),
    });
  }),
  verify(q) {
    const rows = q.prompt.tables?.[0]?.rows ?? [];
    const [l1, a1] = (rows[0] ?? []).map((c) => Number(c.replace(/,/g, '')));
    const [l2, a2] = (rows[1] ?? []).map((c) => Number(c.replace(/,/g, '')));
    if (l1 === undefined || a1 === undefined || l2 === undefined || a2 === undefined) return false;
    // The average of l2 workers is the average of l1 workers shifted by the newcomer's share.
    return shows(q, a1 + l2 * (a2 - a1));
  },
};

export const mpMeetsApTemplate: Template<McqQuestion> = {
  ...mcqMeta('mp-meets-ap', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const workers = (n: number) => `${n} workers`;
    const body = textMcq(rng, {
      prompt: rich(`${workshopLead(w)} Beyond the first worker, at what employment does marginal product equal average product?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, MP_MEANS, AP_MEANS],
      hints: ['Work out both columns. Marginal product pulls the average up while it is above it and down once it is below it.'],
      working: [
        { title: 'At the meeting point', text: `With ${s.k} workers, marginal product = ${count(s.mp[s.k - 1] as number)} and average product = ${count(s.tp[s.k - 1] as number)} ÷ ${s.k} = ${count(s.ap[s.k - 1] as number)}.` },
        { title: 'What it means', text: 'Average product stops rising where marginal product meets it.' },
      ],
      explanation: `Marginal product equals average product at ${workers(s.k)}, where average product is at its highest.`,
      correct: workers(s.k),
      errors: [
        err(workers(s.peak), 'Chose the employment where marginal product is highest.', 'Marginal product peaks before it meets average product.', true),
        err(workers(s.z), 'Chose the employment where marginal product is zero.', 'That is where total product is highest, not where the two meet.'),
        err(workers(s.z + 1), 'Chose the first worker with negative marginal product.', 'By then marginal product is far below average product.'),
      ],
    });
    return body;
  }),
  verify(q) {
    const { mp, ap } = readSchedule(q);
    const L = Number(/^(\d+) workers/.exec(answerText(q))?.[1]);
    const hits = mp.map((m, i) => (i > 0 && Math.abs(m - (ap[i] ?? NaN)) < 1e-9 ? i + 1 : 0)).filter((x) => x > 0);
    return hits.length === 1 && hits[0] === L;
  },
};

export const apAfterHireTemplate: Template<McqQuestion> = {
  ...mcqMeta('ap-after-hire', 'c6', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const w = rng.pick(WORKSHOPS);
    const L = rng.int(4, 12);
    const a = rng.step(40, 160, 5);
    const m = a + rng.pick([-30, -25, -20, -15, -10, 10, 15, 20, 25, 30]);
    const tp = L * a;
    const answer = (tp + m) / (L + 1);
    if (m <= 0 || roundSafe(answer, 2) === null) return null;
    const verb = m > a ? 'rises' : 'falls';
    return numericMcq(rng, {
      prompt: rich(`${w.firm} has ${w.fixed} and employs ${L} workers, whose average product is ${a} ${w.output} a day. It hires one more worker, whose marginal product is ${m} ${w.output}. What is the new average product?`),
      conventions: [SHORT_RUN, AP_MEANS, AP_TWO_DP],
      hints: ['Find total product first, add the new worker’s output, and share it over all the workers.'],
      working: [
        { title: 'Old total', text: `${L} × ${a} = ${count(tp)}` },
        { title: 'New total', text: `${count(tp)} + ${m} = ${count(tp + m)}` },
        { title: 'New average', text: `${count(tp + m)} ÷ ${L + 1} = ${answer.toFixed(2)} ${w.output}` },
      ],
      explanation: `The new worker adds ${m > a ? 'more' : 'less'} than the old average, so the average ${verb} to ${answer.toFixed(2)}.`,
      answer,
      errors: [
        err((a + m) / 2, 'Took the simple average of the old average and the marginal product.', `The old average stands for ${L} workers, so it carries ${L} times the weight of the newcomer.`, true),
        err((tp + m) / L, 'Divided by the old number of workers.', `There are now ${L + 1} workers.`),
        err(a + m / (L + 1), 'Added the newcomer’s share to the old average without resharing the old total.', 'The old total must also be shared over one more worker.'),
        err(tp / (L + 1), 'Left the new worker’s output out.', 'The new total includes the marginal product.'),
      ],
      format: units2Format(w.output),
    });
  }),
  verify(q) {
    const nums = numbersIn(q.prompt.text.replace(/^.*?employs/, ''));
    const [L, a, m] = [nums[0], nums[1], nums[2]];
    if (L === undefined || a === undefined || m === undefined) return false;
    return shows(q, a + (m - a) / (L + 1));
  },
};

// ---------------------------------------------------------------- c7: the stages

export const PHASE_A = 'Stage 1, while marginal product is rising';
export const PHASE_B = 'Stage 1, after marginal product has begun to fall';
export const PHASE_C = 'Stage 2';
export const PHASE_D = 'Stage 3';

export const PHASES: Category[] = [
  {
    name: PHASE_A,
    meaning: 'Total product rises at an increasing rate, and marginal and average product both rise.',
    confused: PHASE_B,
    scenes: [
      'Total product is rising at an increasing rate and average product is rising.',
      'Each extra worker adds more than the one before, and the fixed machine is still under-used.',
      'The total product curve has not yet reached its point of inflexion.',
    ],
  },
  {
    name: PHASE_B,
    meaning: 'Total product rises at a falling rate; marginal product falls but stays above average product, so the average still rises.',
    confused: PHASE_C,
    scenes: [
      'Marginal product is falling but is still above average product, which goes on rising.',
      'Total product is rising at a diminishing rate while average product is still rising.',
      'The point of inflexion on the total product curve has passed, and average product has not yet reached its highest point.',
    ],
  },
  {
    name: PHASE_C,
    meaning: 'Marginal and average product both fall and are positive, and total product rises to its maximum.',
    confused: PHASE_B,
    scenes: [
      'Marginal and average product are both falling and both are positive.',
      'Total product is rising at a diminishing rate while average product is falling.',
      'Marginal product is below average product but still above zero.',
    ],
  },
  {
    name: PHASE_D,
    meaning: 'Total product falls and marginal product is negative.',
    confused: PHASE_C,
    scenes: [
      'Total product is falling and marginal product is below zero.',
      'Workers get in each other’s way, and removing one of them would raise output.',
      'The variable factor is so excessive relative to the fixed factor that output declines.',
    ],
  },
];

export const stageFromBehaviourTemplate = own(
  categoryTemplate({
    name: 'stage-from-behaviour',
    version: 2,
    conceptId: 'c7',
    difficulty: 'medium',
    categories: PHASES,
    ask: 'Where in the law of variable proportions is this firm?',
    hint: 'Stage 1 ends where average product is highest; stage 2 ends where total product is highest and marginal product is zero.',
  }),
);

export const marginalFallsFromTemplate: Template<McqQuestion> = {
  ...mcqMeta('marginal-falls-from', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const who = (n: number) => `The ${ordinal(n)} worker`;
    return textMcq(rng, {
      prompt: rich(`${workshopLead(w)} Starting from which worker does each extra worker add less to output than the worker before?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, MP_MEANS],
      hints: ['Work out marginal product row by row and find where it first falls.'],
      working: [
        { title: 'Marginal products', text: s.mp.map((m, i) => `${i + 1}: ${m < 0 ? `−${count(-m)}` : count(m)}`).join('; ') },
        { title: 'First fall', text: `Marginal product is highest at worker ${s.peak} and first falls at worker ${s.peak + 1}.` },
      ],
      explanation: `Diminishing marginal returns set in with worker ${s.peak + 1}, even though total product goes on rising until worker ${s.z}.`,
      correct: who(s.peak + 1),
      errors: [
        err(who(s.k + 1), 'Waited for average product to fall.', 'Marginal product starts to fall before average product does.', true),
        err(who(s.peak), 'Named the worker with the highest marginal product.', 'That worker adds the most; the fall comes with the next one.'),
        err(who(s.z + 1), 'Waited for total product to fall.', 'Diminishing returns mean smaller additions, not a fall in the total.'),
      ],
    });
  }),
  verify(q) {
    const { mp } = readSchedule(q);
    const L = Number(/^The (\d+)/.exec(answerText(q))?.[1]);
    const first = mp.findIndex((m, i) => i > 0 && m < (mp[i - 1] ?? 0)) + 1;
    return first === L;
  },
};

export const stageFromScheduleTemplate: Template<McqQuestion> = {
  ...mcqMeta('stage-from-schedule', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
    const pools: [string, number[]][] = [
      [PHASE_A, range(2, s.peak)],
      [PHASE_B, range(s.peak + 1, s.k - 1)],
      [PHASE_C, range(s.k + 1, s.z - 1)],
      [PHASE_D, range(s.z + 1, s.n)],
    ];
    const live = pools.filter(([, ls]) => ls.length > 0);
    const [phase, ls] = rng.pick(live);
    const L = rng.pick(ls);
    const mp = s.mp[L - 1] as number;
    const ap = s.ap[L - 1] as number;
    const before = s.mp[L - 2] as number;
    const fmt = (x: number) => (x < 0 ? `−${count(-x)}` : Number.isInteger(x) ? count(x) : x.toFixed(2));
    const key = phase === PHASE_A ? PHASE_B : phase === PHASE_B ? PHASE_C : phase === PHASE_C ? PHASE_B : PHASE_C;
    const slip = (name: string) => {
      const why = PHASES.find((c) => c.name === name)?.meaning ?? '';
      return err(name, name === PHASE_A ? 'Looked only at total product rising.' : name === PHASE_B ? 'Looked only at marginal product falling.' : name === PHASE_C ? 'Did not compare marginal product with average product.' : 'Took a fall in marginal product for a fall in total product.', `${name}: ${why}`, name === key ? true : undefined);
    };
    return textMcq(rng, {
      prompt: rich(`${workshopLead(w)} In which part of the law of variable proportions does the ${ordinal(L)} worker fall?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, MP_MEANS, AP_MEANS, STAGE_LINES],
      hints: ['Find the marginal and average product of this worker, and compare each with the row before.'],
      working: [
        { title: 'This worker', text: `Marginal product ${fmt(mp)}, against ${fmt(before)} for the worker before. Average product ${fmt(ap)}.` },
        { title: 'Markers', text: `Marginal product equals average product at ${s.k} workers and is zero at ${s.z} workers.` },
      ],
      explanation: `With marginal product equal to average product at ${s.k} workers and zero at ${s.z} workers, the ${ordinal(L)} worker is in: ${phase}.`,
      correct: phase,
      errors: [PHASE_A, PHASE_B, PHASE_C, PHASE_D].filter((n) => n !== phase).map(slip),
    });
  }),
  verify(q) {
    const { mp, ap } = readSchedule(q);
    const L = Number(/the (\d+)(?:st|nd|rd|th) worker fall/.exec(q.prompt.text)?.[1]);
    const m = mp[L - 1] as number;
    const prev = mp[L - 2] as number;
    const a = ap[L - 1] as number;
    const want = m < 0 ? PHASE_D : m < a ? PHASE_C : m > prev ? PHASE_A : PHASE_B;
    return answerText(q) === want;
  },
};

export const stageTwoRangeTemplate: Template<McqQuestion> = {
  ...mcqMeta('stage-two-range', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = makeSchedule(rng);
    if (s === null) return null;
    const w = rng.pick(WORKSHOPS);
    const span = (a: number, b: number) => `From ${a} to ${b} workers`;
    return textMcq(rng, {
      prompt: rich(`${workshopLead(w)} Over what range of employment will a rational producer operate?`, [scheduleTable(s, w.output)]),
      conventions: [SHORT_RUN, MP_MEANS, AP_MEANS, STAGE_LINES],
      hints: ['A rational producer stays out of stage 1 and stage 3.', 'Find where marginal product meets average product, and where it reaches zero.'],
      working: [
        { title: 'Start of stage 2', text: `Marginal product equals average product at ${s.k} workers.` },
        { title: 'End of stage 2', text: `Marginal product is zero at ${s.z} workers.` },
      ],
      explanation: `Stage 2, from ${s.k} to ${s.z} workers, is the only stage a rational producer chooses. In stage 1 it would pay to add workers, since the average is still rising; in stage 3 it would pay to remove them.`,
      correct: span(s.k, s.z),
      errors: [
        err(span(1, s.k), 'Chose stage 1, where output per worker is rising.', 'Stopping there leaves the fixed factor under-used, since adding workers still raises the average.', true),
        err(span(s.z, s.n), 'Chose stage 3.', 'Marginal product is negative there, so the same firm could produce more with fewer workers.'),
        // With the peak at k − 1, average product is already at its highest there, so that span is not offered.
        s.peak < s.k - 1
          ? err(span(s.peak, s.z), 'Started from the highest marginal product.', 'Stage 2 starts where marginal product equals average product, not where marginal product is highest.')
          : err(span(s.k, s.n), 'Ran on into stage 3.', 'Stage 2 ends where marginal product is zero; after that it is negative.'),
      ],
    });
  }),
  verify(q) {
    const { mp, ap } = readSchedule(q);
    const m = /^From (\d+) to (\d+) workers/.exec(answerText(q));
    const start = mp.findIndex((x, i) => i > 0 && Math.abs(x - (ap[i] ?? NaN)) < 1e-9) + 1;
    const end = mp.indexOf(0) + 1;
    return Number(m?.[1]) === start && Number(m?.[2]) === end;
  },
};

export const LAW_STATEMENTS: Statement[] = [
  { text: 'A rational producer operates in stage 2, where marginal and average product are falling but positive.', truth: true, reason: 'Stages 1 and 3 are stages of economic absurdity, so production stays in stage 2.', mistake: 'Thought a firm must stop where average product is rising.', why: 'Falling but positive returns are where the choice lies.' },
  { text: 'Even if the variable factor were free, a rational producer would stop before stage 3.', truth: true, reason: 'In stage 3 fewer workers would give more output, so more workers are never worth having.', mistake: 'Thought a free factor should be used without limit.', why: 'Negative marginal product lowers output.' },
  { text: 'Increasing returns occur at first because the indivisible fixed factor comes to be used more fully and labour can specialise.', truth: true, reason: 'Fuller use of the fixed factor and division of labour both raise output faster.', mistake: 'Thought better technology causes the first stage.', why: 'Technology is held given under the law.' },
  { text: 'Diminishing returns arise because the fixed factor becomes inadequate and factors are imperfect substitutes.', truth: true, reason: 'With a perfect substitute for the scarce fixed factor, the scarcity could be made up.', mistake: 'Thought diminishing returns come from workers becoming less able.', why: 'Workers are assumed alike under the law.' },
  { text: 'The law assumes that technology is given and that at least one input is held fixed.', truth: true, reason: 'If technology improved or all inputs varied, the law would not apply.', mistake: 'Thought the law covers changing technology.', why: 'It is studied under a given state of technology.' },
  { text: 'The exact point chosen within stage 2 depends on the prices of the factors.', truth: true, reason: 'Physical stages show the range; factor prices and revenue settle the point in it.', mistake: 'Thought the law alone gives the exact employment.', why: 'The law gives only the range.' },
  { text: 'The law of variable proportions applies when all inputs are varied in the same proportion.', truth: false, reason: 'When all inputs vary together, returns to scale apply; this law needs a fixed input.', mistake: 'Mixed up the law with returns to scale.', why: 'The proportion cannot change when all inputs change alike.' },
  { text: 'A rational producer prefers stage 1, because average product is rising there.', truth: false, reason: 'In stage 1 the firm does not make the best use of the fixed factor and should add workers.', mistake: 'Thought rising returns mean the best point.', why: 'Stage 1 leaves opportunities unused.' },
  { text: 'Total product starts to fall as soon as marginal product starts to fall.', truth: false, reason: 'Total product goes on rising as long as marginal product is positive.', mistake: 'Took a smaller addition for a fall.', why: 'A falling but positive addition still raises the total.' },
  { text: 'When inputs must be used in fixed proportions, adding one input alone gives diminishing but positive returns.', truth: false, reason: 'In that case the marginal product of the extra input is zero, so the law does not apply.', mistake: 'Applied the law where proportions cannot change.', why: 'The law requires that proportions can vary.' },
  { text: 'Average product is at its highest where marginal product is zero.', truth: false, reason: 'Average product is highest where it equals marginal product; total product is highest where marginal product is zero.', mistake: 'Swapped the highest points of average and total product.', why: 'Each peak has its own marker.' },
];

export const lawIdeasTemplate = own(
  statementTemplate({
    name: 'law-of-variable-proportions-ideas',
    conceptId: 'c7',
    difficulty: 'complex',
    leads: [() => 'Think about the law of variable proportions.', (c) => `${c.who} is checking notes on the law of variable proportions.`],
    statements: LAW_STATEMENTS,
    hints: ['The law needs a fixed input and given technology. Stage 1 ends where average product is highest; stage 2 ends where marginal product is zero.'],
    keyTexts: [LAW_STATEMENTS[6]?.text ?? '', LAW_STATEMENTS[7]?.text ?? ''],
  }),
);
