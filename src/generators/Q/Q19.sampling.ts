/**
 * Q19 templates on census and sampling (c7, c8): when a sample survey is the right choice, the terms
 * of sampling, sampling and non-sampling errors, the principles of sample surveys, the methods of
 * sampling, and the counts behind them (possible samples, proportional allocation, systematic
 * selection). Theory verifies find the printed situation in their pool; numeric verifies recount from
 * the figures in the prompt.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { isWhole } from '@/engine/math/money';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  COUNT,
  answerText,
  arrange,
  cast,
  choose,
  classifyMcq,
  classifyOk,
  count,
  err,
  mcqMeta,
  numericMcq,
  readNumber,
  rowsOf,
  rupees,
  shows,
  textMcq,
  withRetries,
  type Cast,
  type McqBody,
  type Meanings,
  type Scenario,
} from './Q19.shared';

const chose = (label: string) => `Chose “${label}”.`;

// ---------------------------------------------------------------- c7: census or sample survey

interface Task {
  marker: string;
  text: (c: Cast) => string;
  /** Why this task needs (or does not need) every unit. */
  why: string;
}

export const SAMPLE_TASKS: Task[] = [
  { marker: 'how long the bulbs', text: (c) => `Finding how long the bulbs made by a lamp factory in ${c.town} in a month burn before they fail`, why: 'Testing every bulb to failure would leave none to sell, so only a sample can be tested.' },
  { marker: 'whether a lot of crackers', text: (c) => `Checking whether a lot of crackers made by a fireworks unit in ${c.town} burst properly`, why: 'Firing every cracker would destroy the whole lot, so only a sample can be tested.' },
  { marker: 'average yield of paddy', text: () => 'Estimating the average yield of paddy per hectare in a state', why: 'An estimate for a very large population is enough, and a sample gives it far more quickly and cheaply.' },
  { marker: 'blood sugar', text: (c) => `Testing a patient’s blood sugar at a clinic in ${c.town}`, why: 'A few drops of blood stand for the whole; testing all of it is impossible.' },
];

export const CENSUS_TASKS: Task[] = [
  { marker: 'salary sheet', text: (c) => `Preparing the salary sheet of the 25 employees of ${c.firm}`, why: 'Every employee must be paid, so the figures of every employee are needed.' },
  { marker: 'electoral roll', text: (c) => `Preparing the electoral roll of a ward in ${c.town}`, why: 'An electoral roll must list every voter, so every unit has to be covered.' },
  { marker: 'merit list', text: () => 'Preparing the merit list of all candidates who sat an entrance test', why: 'Every candidate must be ranked, so every unit has to be covered.' },
  { marker: 'admission register', text: (c) => `Recording the date of birth of every student admitted to a school in ${c.town}, for its admission register`, why: 'The register needs an entry for every student.' },
];

const ASK_SAMPLE = 'For which of these tasks is a sample survey the right choice rather than a complete enumeration (census)?';
const ASK_CENSUS = 'For which of these tasks is a complete enumeration (census) needed rather than a sample survey?';

export const censusOrSampleTemplate: Template<McqQuestion> = {
  ...mcqMeta('census-or-sample', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const askSample = rng.bool();
    const fit = askSample ? SAMPLE_TASKS : CENSUS_TASKS;
    const unfit = askSample ? CENSUS_TASKS : SAMPLE_TASKS;
    const right = rng.pick(fit);
    const keyTask = askSample ? (unfit[1] as Task) : rng.pick(unfit.slice(0, 2));
    const [o1, o2] = rng.shuffle(unfit.filter((t) => t !== keyTask)) as [Task, Task];
    const errors: CommonError<string>[] = askSample
      ? [
          err(keyTask.text(c), 'Assumed a large population always calls for sampling.', keyTask.why, true),
          err(o1.text(c), 'Chose a task that needs the facts of every unit.', o1.why),
          err(o2.text(c), 'Chose a task that needs the facts of every unit.', o2.why),
        ]
      : [
          err(keyTask.text(c), 'Thought a census suits every enquiry because it is complete.', keyTask.why, true),
          err(o1.text(c), 'Chose a task where a sample is enough.', o1.why),
          err(o2.text(c), 'Chose a task where a sample is enough.', o2.why),
        ];
    const lead = rng.pick([
      `${c.who} has drawn up a list of enquiries for the coming month.`,
      `A statistics club in ${c.town} is discussing four enquiries.`,
      `${c.who} is helping ${c.firm} plan some enquiries.`,
    ]);
    return textMcq(rng, {
      prompt: { text: `${lead} ${askSample ? ASK_SAMPLE : ASK_CENSUS}` },
      conventions: [],
      hints: ['Does the task need the facts of every single unit, or only an estimate for the whole?', 'Would examining a unit destroy it?'],
      working: [{ title: 'The task', text: `${right.text(c)}: ${right.why.charAt(0).toLowerCase()}${right.why.slice(1)}` }],
      explanation: askSample
        ? 'A sample survey is the right choice when testing destroys the item, or when an estimate for a very large population is enough.'
        : 'A census is needed when the facts of every unit are wanted, as in a salary sheet, a register or a list of voters.',
      correct: right.text(c),
      errors,
    });
  }),
  verify(q) {
    const askSample = q.prompt.text.endsWith(ASK_SAMPLE);
    if (!askSample && !q.prompt.text.endsWith(ASK_CENSUS)) return false;
    const groupOf = (text: string) => (SAMPLE_TASKS.some((t) => text.includes(t.marker)) ? 'sample' : CENSUS_TASKS.some((t) => text.includes(t.marker)) ? 'census' : undefined);
    const fits = q.options.filter((o) => groupOf(o.text) === (askSample ? 'sample' : 'census'));
    return q.options.every((o) => groupOf(o.text) !== undefined) && fits.length === 1 && fits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c7: terms of sampling

interface Term {
  term: string;
  definition: string;
  confused: string;
  marker: string;
}

export const TERMS: Term[] = [
  { term: 'Population', definition: 'The whole group of units about which information is wanted in an enquiry.', confused: 'Sample', marker: 'whole group of units' },
  { term: 'Sample', definition: 'A part of the population chosen for study, from which conclusions about the whole are drawn.', confused: 'Population', marker: 'part of the population chosen' },
  { term: 'Sampling frame', definition: 'A complete list of the units of the population, from which the sample is drawn.', confused: 'Population', marker: 'complete list of the units' },
  { term: 'Sampling unit', definition: 'Each of the units, such as a household or a shop, into which the population is divided for selection.', confused: 'Sample', marker: 'into which the population is divided' },
  { term: 'Parameter', definition: 'A measure that describes the population, such as the population mean.', confused: 'Statistic', marker: 'describes the population' },
  { term: 'Statistic', definition: 'A measure worked out from the sample observations, such as the sample mean.', confused: 'Parameter', marker: 'worked out from the sample' },
  { term: 'Census', definition: 'The collection of information from every unit of the population.', confused: 'Sample', marker: 'from every unit of the population' },
];

const termOf = (name: string) => TERMS.find((t) => t.term === name) as Term;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const termDefinitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('sampling-terms', 'c7', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const keyTerm = termOf(target.confused);
    const others = rng.shuffle(TERMS.filter((t) => t !== target && t !== keyTerm)).slice(0, 2);
    const errors = [keyTerm, ...others].map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t === keyTerm ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${lower(t.definition)}`,
        t === keyTerm ? true : undefined,
      ),
    );
    const where = rng.pick([`a survey report of ${c.firm}`, 'a revision sheet', `a notice of a survey in ${c.town}`, 'a statistics workbook']);
    return textMcq(rng, {
      prompt: {
        text: askTerm
          ? `${c.who} reads this line in ${where}: “${target.definition}” Which term does it describe?`
          : `In ${where}, ${c.who} meets the term “${target.term}”. Which description fits it?`,
      },
      conventions: [],
      hints: [askTerm ? 'Does the description speak of the whole population, a part of it, a list, or a figure worked out?' : 'Think of a survey of households in a town and where the term fits in it.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lower(target.definition)}` }],
      explanation: `${target.term} means ${lower(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => TERMS.filter((t) => s.includes(t.marker)).map((t) => t.term);
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).length === 1 && byMarker(answer)[0] === named.term;
    const found = byMarker(q.prompt.text);
    return found.length === 1 && found[0] === answer;
  },
};

// ---------------------------------------------------------------- c7: sampling and non-sampling errors

interface Claim {
  id: string;
  text: string;
  /** For a false claim: the slip and why it is wrong. */
  mistake?: string;
  why?: string;
  /** For a true claim: the false claim it is most often confused with. */
  pair?: string;
}

export const TRUE_CLAIMS: Claim[] = [
  { id: 'T1', text: 'Sampling errors arise only in a sample survey; a census is free of them.', pair: 'F1' },
  { id: 'T2', text: 'Non-sampling errors can arise in a census as well as in a sample survey.', pair: 'F2' },
  { id: 'T3', text: 'Sampling errors can be reduced by taking a larger sample.', pair: 'F3' },
  { id: 'T4', text: 'Non-sampling errors are often larger in a census than in a sample survey, because far more people collect and handle the data.', pair: 'F1' },
  { id: 'T5', text: 'Bias that comes from a faulty method of selection does not go away when the sample is made larger.', pair: 'F5' },
];

export const FALSE_CLAIMS: Claim[] = [
  { id: 'F1', text: 'A census is free of every kind of error.', mistake: 'Thought complete coverage removes every error.', why: 'A census has no sampling error, but mistakes in asking, recording and processing still arise.' },
  { id: 'F2', text: 'Non-sampling errors arise only in sample surveys.', mistake: 'Took non-sampling errors as a feature of sampling.', why: 'They come from collecting and processing the data, which a census also involves.' },
  { id: 'F3', text: 'Sampling errors grow as the sample is made larger.', mistake: 'Reversed the effect of sample size.', why: 'A larger sample stands for the population better, so the sampling error falls.' },
  { id: 'F4', text: 'Sampling errors can be removed completely by careful recording of the answers.', mistake: 'Mixed up sampling errors with errors of recording.', why: 'Careful recording cuts non-sampling errors; sampling error comes from studying only a part of the population.' },
  { id: 'F5', text: 'Making the sample larger removes the bias caused by a faulty method of selection.', mistake: 'Thought a larger sample cures bias.', why: 'A faulty method keeps favouring the same kind of units however many are drawn.' },
];

export const errorsStatementTemplate: Template<McqQuestion> = {
  ...mcqMeta('errors-statement', 'c7', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const right = rng.pick(TRUE_CLAIMS);
    const key = FALSE_CLAIMS.find((f) => f.id === right.pair) as Claim;
    const others = rng.shuffle(FALSE_CLAIMS.filter((f) => f !== key)).slice(0, 2);
    return textMcq(rng, {
      prompt: {
        text: rng.pick([
          'Which statement about errors in statistical enquiries is correct?',
          `${c.who} is planning a survey for ${c.firm}. Which statement about the errors it may meet is correct?`,
          `A survey team in ${c.town} is weighing a census against a sample survey. Which statement about errors is correct?`,
        ]),
      },
      conventions: [],
      hints: ['Sampling error comes only from studying a part instead of the whole.', 'Non-sampling errors come from asking, recording and processing, wherever data are collected.'],
      working: [{ title: 'The correct statement', text: right.text }],
      explanation: `${right.text} Sampling error belongs to sample surveys and falls as the sample grows; non-sampling errors and bias arise in any enquiry.`,
      correct: right.text,
      errors: [key, ...others].map((f) => err(f.text, f.mistake as string, f.why as string, f === key ? true : undefined)),
    });
  }),
  verify(q) {
    const truths = q.options.filter((o) => TRUE_CLAIMS.some((t) => t.text === o.text));
    const known = q.options.every((o) => TRUE_CLAIMS.some((t) => t.text === o.text) || FALSE_CLAIMS.some((f) => f.text === o.text));
    return known && truths.length === 1 && truths[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c7: principles of sample surveys

const PRINCIPLES: Meanings = {
  'Law of statistical regularity': 'A sample of fair size chosen at random tends to show the features of the population.',
  'Principle of inertia of large numbers': 'Other things being equal, the larger the sample, the more stable and reliable the results.',
  'Principle of optimisation': 'A sampling plan should give the most efficiency for a given cost, or the least cost for a given efficiency.',
  'Principle of validity': 'A sampling design must allow valid estimates and tests about the population, which needs a known chance of selection for every unit.',
};

const REGULARITY_KEY = 'The point here is that a random sample resembles the population, not that a bigger sample is steadier.';
const INERTIA_KEY = 'The point here is the gain from a larger sample: results grow steadier as the sample grows.';
const OPTIMISATION_KEY = 'The point here is the balance of cost and efficiency, which is optimisation.';
const VALIDITY_KEY = 'The point here is whether sound estimates and tests are possible at all, which needs a known chance of selection.';

export const PRINCIPLE_SCENARIOS: Scenario[] = [
  { marker: 'picks 200 invoices at random', text: (c) => `${c.firm} picks 200 invoices at random from 20,000 and expects them to mirror the whole lot.`, answer: 'Law of statistical regularity', key: 'Principle of inertia of large numbers', keyWhy: REGULARITY_KEY },
  { marker: 'a handful drawn at random', text: (c) => `A buyer in ${c.town} judges a whole sack of rice from a handful drawn at random after mixing.`, answer: 'Law of statistical regularity', key: 'Principle of inertia of large numbers', keyWhy: REGULARITY_KEY },
  { marker: 'from 300 to 1,200 households', text: (c) => `A survey team in ${c.town} raises its sample from 300 to 1,200 households so that its estimates vary less from one sample to another.`, answer: 'Principle of inertia of large numbers', key: 'Law of statistical regularity', keyWhy: INERTIA_KEY },
  { marker: 'over 1,000 tosses of a coin', text: (c) => `${c.who} finds that the share of heads is far steadier over 1,000 tosses of a coin than over 10 tosses.`, answer: 'Principle of inertia of large numbers', key: 'Law of statistical regularity', keyWhy: INERTIA_KEY },
  { marker: 'the lowest cost that still gives', text: (c) => `${c.firm} chooses the sample design with the lowest cost that still gives estimates of the accuracy it needs.`, answer: 'Principle of optimisation', key: 'Principle of validity', keyWhy: OPTIMISATION_KEY },
  { marker: 'the most accurate design its fixed budget', text: () => `A research team picks the most accurate design its fixed budget of ${rupees(200000)} can pay for.`, answer: 'Principle of optimisation', key: 'Principle of validity', keyWhy: OPTIMISATION_KEY },
  { marker: 'every unit has a known chance', text: (c) => `A survey of shops in ${c.town} is designed so that every unit has a known chance of selection and sound estimates can be made.`, answer: 'Principle of validity', key: 'Principle of optimisation', keyWhy: VALIDITY_KEY },
  { marker: 'hand-picked samples cannot give', text: (c) => `${c.who} rejects a plan of hand-picked shops, because hand-picked samples cannot give valid estimates for the population.`, answer: 'Principle of validity', key: 'Principle of optimisation', keyWhy: VALIDITY_KEY },
];

export const samplingPrincipleTemplate: Template<McqQuestion> = {
  ...mcqMeta('sampling-principle', 'c7', 'medium'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: PRINCIPLE_SCENARIOS,
      meanings: PRINCIPLES,
      ask: (s) => `${s} Which principle of sample surveys does this rest on?`,
      hints: ['Is the point that a random sample resembles the population, that bigger samples are steadier, that cost is balanced against efficiency, or that valid estimates are possible?'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, PRINCIPLE_SCENARIOS),
};

// ---------------------------------------------------------------- c8: method of sampling

const METHODS: Meanings = {
  'Simple random sampling': 'Every unit has an equal chance of selection, as by lottery or random numbers.',
  'Stratified sampling': 'The population is split into groups that are alike within themselves, and a random sample is drawn from every group.',
  'Systematic sampling': 'After a random start, every k-th unit of a list is taken.',
  'Cluster sampling': 'Whole groups (clusters) are chosen at random and every unit in them is studied.',
  'Multistage sampling': 'Selection is made in stages: larger units first, then smaller units within those chosen.',
  'Purposive sampling': 'The investigator picks the units by judgement, with no random choice.',
};

const SRS_KEY = 'There is no fixed interval here; every unit has the same chance at every draw.';
const STRAT_KEY = 'Here a sample is drawn from every group; in cluster sampling only some groups are chosen and all their units studied.';
const SYS_KEY = 'Only the first unit is chosen at random; the rest follow at a fixed interval.';
const CLUSTER_KEY = 'Here only some groups are chosen and every unit in them is studied; stratified sampling draws from every group.';
const MULTI_KEY = 'Units are not studied in full within the chosen groups; a fresh random choice is made at each stage.';
const PURPOSIVE_KEY = 'Nothing is drawn at random; the units are hand-picked by judgement.';

export const METHOD_SCENARIOS: Scenario[] = [
  { marker: 'mixes them in a drum', text: (c) => `${c.firm} writes the codes of its 400 employees on slips, mixes them in a drum and draws 40 slips.`, answer: 'Simple random sampling', key: 'Systematic sampling', keyWhy: SRS_KEY },
  { marker: 'using a table of random numbers', text: (c) => `An auditor at ${c.firm} picks 30 of the 1,200 invoices using a table of random numbers.`, answer: 'Simple random sampling', key: 'Systematic sampling', keyWhy: SRS_KEY },
  { marker: 'first, second and third year', text: (c) => `A college in ${c.town} divides its students into first, second and third year and draws a random sample from each year in proportion to its size.`, answer: 'Stratified sampling', key: 'Cluster sampling', keyWhy: STRAT_KEY },
  { marker: 'urban, semi-urban and rural', text: () => 'A bank splits its branches into urban, semi-urban and rural groups and picks branches at random from each group.', answer: 'Stratified sampling', key: 'Cluster sampling', keyWhy: STRAT_KEY },
  { marker: 'and then every 20th household', text: (c) => `From a register of 1,000 households in ${c.town}, the 7th household is picked at random and then every 20th household after it.`, answer: 'Systematic sampling', key: 'Simple random sampling', keyWhy: SYS_KEY },
  { marker: 'every 50th packet', text: (c) => `A quality checker at ${c.firm} takes every 50th packet coming off the line after a random start.`, answer: 'Systematic sampling', key: 'Simple random sampling', keyWhy: SYS_KEY },
  { marker: 'interviews every household in those villages', text: (c) => `A survey picks 10 villages at random from a district near ${c.town} and interviews every household in those villages.`, answer: 'Cluster sampling', key: 'Stratified sampling', keyWhy: CLUSTER_KEY, exclude: ['Multistage sampling'] },
  { marker: 'checks every voucher in them', text: (c) => `An auditor picks 5 of the 60 boxes of vouchers of ${c.firm} at random and checks every voucher in them.`, answer: 'Cluster sampling', key: 'Stratified sampling', keyWhy: CLUSTER_KEY, exclude: ['Multistage sampling'] },
  { marker: 'then villages at random from those districts', text: () => 'A survey picks districts at random from a state, then villages at random from those districts, then households at random from those villages.', answer: 'Multistage sampling', key: 'Cluster sampling', keyWhy: MULTI_KEY },
  { marker: 'then a few classes in each chosen school', text: (c) => `A study picks schools in ${c.town} at random, then a few classes in each chosen school, then some students in each chosen class.`, answer: 'Multistage sampling', key: 'Cluster sampling', keyWhy: MULTI_KEY },
  { marker: 'thinks are typical', text: (c) => `A researcher hand-picks the five shops in ${c.town} that the researcher thinks are typical, without any random choice.`, answer: 'Purposive sampling', key: 'Simple random sampling', keyWhy: PURPOSIVE_KEY },
  { marker: 'by judgement to stand for all dealers', text: (c) => `${c.who} chooses the ten best-known dealers of ${c.firm} by judgement to stand for all dealers.`, answer: 'Purposive sampling', key: 'Simple random sampling', keyWhy: PURPOSIVE_KEY },
];

export const samplingMethodTemplate: Template<McqQuestion> = {
  ...mcqMeta('sampling-method', 'c8', 'easy'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: METHOD_SCENARIOS,
      meanings: METHODS,
      ask: (s) => `${s} Which method of sampling is this?`,
      hints: ['Is anything left to chance? If so, at which step?', 'Are units drawn from every group, or are whole groups chosen?'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, METHOD_SCENARIOS),
};

// ---------------------------------------------------------------- c8: number of possible samples

const POPULATIONS = [
  { units: 'branches', who: (c: Cast) => `${c.firm} has`, act: 'An inspection team picks' },
  { units: 'shops', who: (c: Cast) => `A market in ${c.town} has`, act: 'A survey team picks' },
  { units: 'members', who: (c: Cast) => `A committee in ${c.town} has`, act: 'A panel picks' },
  { units: 'machines', who: (c: Cast) => `A workshop of ${c.firm} has`, act: 'A checker picks' },
];

export const srsCountTemplate: Template<McqQuestion> = {
  ...mcqMeta('possible-samples', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const pop = rng.pick(POPULATIONS);
    const big = rng.int(5, 12);
    const n = rng.int(2, 3);
    const wr = rng.bool();
    const answer = wr ? big ** n : choose(big, n);
    const errors: CommonError<number>[] = wr
      ? [
          err(choose(big, n), 'Counted samples drawn without replacement.', `With replacement a unit can be drawn again, so each of the ${n} draws has ${big} choices.`, true),
          err(arrange(big, n), 'Did not allow a unit to be drawn twice.', 'Drawing with replacement puts each unit back, so repeats are possible.'),
          err(big * n, 'Multiplied the number of units by the sample size.', `The choices for each draw multiply: ${big} × ${big}${n === 3 ? ` × ${big}` : ''}.`),
          err(n ** big, 'Swapped the base and the power.', `There are ${big} choices at each of ${n} draws, so the count is ${big} to the power ${n}.`),
        ]
      : [
          err(big ** n, 'Allowed a unit to be drawn more than once.', 'Without replacement a unit once drawn is not put back, so the count is the number of selections.', true),
          err(arrange(big, n), 'Counted the order of drawing.', 'A sample is the same set of units whatever the order in which they were drawn.'),
          err(big * n, 'Multiplied the number of units by the sample size.', `The number of selections of ${n} from ${big} is ${big}C${n}.`),
        ];
    const how = wr ? 'with replacement' : 'without replacement';
    return numericMcq(rng, {
      prompt: rich(`${pop.who(c)} ${big} ${pop.units}. ${pop.act} a simple random sample of ${n} ${pop.units} ${how}. How many different samples are possible?`),
      conventions: [wr ? 'With replacement, a unit drawn is put back before the next draw, and samples are counted in the order drawn.' : 'Without replacement, a unit drawn is not put back, and a sample is counted once whatever the order of drawing.'],
      hints: [wr ? 'Each draw can be any of the units.' : 'Count the selections of the sample size from the population.'],
      working: [{ title: 'Count', text: wr ? `${big}^${n} = ${count(answer)}` : `${big}C${n} = ${count(answer)}` }],
      explanation: wr
        ? `Each of the ${n} draws can be any of ${big} units, so there are ${big}^${n} = ${count(answer)} samples.`
        : `A sample of ${n} without replacement is a selection of ${n} from ${big}: ${big}C${n} = ${count(answer)}.`,
      answer,
      errors,
      format: COUNT,
    });
  }),
  verify(q) {
    const m = / has (\d+) \S+\. .+ sample of (\d+) \S+ (with|without) replacement/.exec(q.prompt.text);
    if (!m) return false;
    const big = Number(m[1]);
    const n = Number(m[2]);
    // Count by listing: ordered draws with repeats, or increasing tuples of distinct units.
    let total = 0;
    const walk = (depth: number, from: number) => {
      if (depth === n) {
        total += 1;
        return;
      }
      for (let u = m[3] === 'with' ? 1 : from; u <= big; u++) walk(depth + 1, m[3] === 'with' ? 1 : u + 1);
    };
    walk(0, 1);
    return shows(q, total);
  },
};

export const samplesWithUnitTemplate: Template<McqQuestion> = {
  ...mcqMeta('samples-containing-unit', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const big = rng.int(6, 14);
    const n = rng.int(2, 5);
    if (n >= big - 1) return null;
    const answer = choose(big - 1, n - 1);
    const branch = c.town;
    return numericMcq(rng, {
      prompt: rich(`${c.firm} has ${big} branches, one of them in ${branch}. An inspection team picks ${n} branches by simple random sampling without replacement. In how many of the possible samples is the ${branch} branch included?`),
      conventions: ['A sample is counted once whatever the order in which its branches are drawn.'],
      hints: [`Fix the ${branch} branch in the sample.`, `Then choose the other ${n - 1} from the remaining ${big - 1} branches.`],
      working: [
        { title: 'Fix one branch', text: `The ${branch} branch takes one place; ${n - 1} places remain.` },
        { title: 'Choose the rest', text: `${big - 1}C${n - 1} = ${count(answer)}` },
      ],
      explanation: `Every sample containing the ${branch} branch is that branch plus a selection of ${n - 1} from the other ${big - 1}: ${big - 1}C${n - 1} = ${count(answer)}.`,
      answer,
      errors: [
        err(choose(big, n), 'Counted all possible samples.', `Only the samples that include the ${branch} branch are asked for.`, true),
        err(choose(big - 1, n), `Counted the samples that leave out the ${branch} branch.`, `Those are the selections of all ${n} from the other ${big - 1}.`),
        err(arrange(big - 1, n - 1), 'Counted the order of the other branches.', 'A sample is a set; the order of drawing does not matter.'),
        err(choose(big, n - 1), 'Chose the other branches from all of them, including the fixed one.', `The ${branch} branch is already in; the rest come from the other ${big - 1}.`),
        // NCn ÷ N = (N − 1)C(n − 1) ÷ n: offered only when it is a whole number of samples.
        ...(choose(big, n) % big === 0
          ? [err(choose(big, n) / big, `Divided all the samples equally among the ${big} branches.`, `Each sample holds ${n} branches, so a branch is in ${n} out of every ${big} samples, not 1 in ${big}.`)]
          : []),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /has (\d+) branches.+ picks (\d+) branches/.exec(q.prompt.text);
    if (!m) return false;
    const big = Number(m[1]);
    const n = Number(m[2]);
    // Share of all samples that hold a given unit is n/N.
    return shows(q, (choose(big, n) * n) / big);
  },
};

// ---------------------------------------------------------------- c8: proportional allocation in stratified sampling

const STRATA = [
  { units: 'students', of: (c: Cast) => `the students of a college in ${c.town}`, names: ['First year', 'Second year', 'Third year', 'Final year'] },
  { units: 'accounts', of: (c: Cast) => `the accounts of a bank branch in ${c.town}`, names: ['Savings', 'Current', 'Fixed deposit', 'Recurring deposit'] },
  { units: 'outlets', of: (c: Cast) => `the outlets of ${c.firm}`, names: ['Metro', 'Urban', 'Semi-urban', 'Rural'] },
  { units: 'farms', of: (c: Cast) => `the farms of a district near ${c.town}`, names: ['Marginal', 'Small', 'Medium', 'Large'] },
];

function strata(rng: Rng) {
  const s = rng.pick(STRATA);
  const k = rng.int(3, 4);
  const m = rng.pick([10, 20, 25, 50]);
  const sizes = Array.from({ length: k }, () => m * rng.int(4, 40));
  return { s, k, m, sizes, names: s.names.slice(0, k) };
}

const strataTable = (names: string[], sizes: number[], units: string) =>
  table(['Stratum', `Number of ${units}`], names.map((nm, i) => [nm, count(sizes[i] as number)]));

export const stratifiedAllocationTemplate: Template<McqQuestion> = {
  ...mcqMeta('stratified-allocation', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const { s, k, m, sizes, names } = strata(rng);
    const big = sizes.reduce((a, b) => a + b, 0);
    const n = big / m;
    const j = rng.int(0, k - 1);
    const nj = (sizes[j] as number) / m;
    const name = names[j] as string;
    return numericMcq(rng, {
      prompt: rich(`A stratified sample of ${count(n)} ${s.units} is to be drawn from ${s.of(c)}, with proportional allocation. How many should come from the ${name} stratum?`, [
        strataTable(names, sizes, s.units),
      ]),
      conventions: ['Under proportional allocation each stratum’s sample is in proportion to the stratum’s size.'],
      hints: ['Sample from a stratum = total sample × stratum size ÷ population size.'],
      working: [
        { title: 'Population', text: `${sizes.map(count).join(' + ')} = ${count(big)}` },
        { title: name, text: `${count(n)} × ${count(sizes[j] as number)} ÷ ${count(big)} = ${count(nj)}` },
      ],
      explanation: `The ${name} stratum holds ${count(sizes[j] as number)} of the ${count(big)} ${s.units}, so it gets the same share of the sample of ${count(n)}: ${count(nj)}.`,
      answer: nj,
      errors: [
        err(n / k, 'Split the sample equally among the strata.', 'Proportional allocation gives larger strata larger samples.', true),
        err((n * (sizes[j] as number)) / (big - (sizes[j] as number)), 'Divided by the size of the other strata instead of the whole population.', 'The stratum’s share is of the whole population.'),
        err((sizes[j] as number) / n, 'Divided the stratum size by the sample size.', 'The stratum’s sample is the sample size times the stratum’s share.'),
        err(((sizes[j] as number) * n) / 100, 'Took the sample size as a percentage of the stratum.', `The sampling fraction is ${count(n)} ÷ ${count(big)}, not ${count(n)}%.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const name = /come from the (.+) stratum\?$/.exec(q.prompt.text)?.[1];
    const n = readNumber(/sample of ([\d,]+)/.exec(q.prompt.text)?.[1]);
    const rows = rowsOf(q);
    const sizes = rows.map((r) => readNumber(r[1]));
    const row = rows.find((r) => r[0] === name);
    if (!row) return false;
    // The sampling fraction, applied to the stratum.
    const fraction = n / sizes.reduce((a, b) => a + b, 0);
    return shows(q, readNumber(row[1]) * fraction);
  },
};

export const stratifiedOtherTemplate: Template<McqQuestion> = {
  ...mcqMeta('stratified-from-one-stratum', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const { s, m, sizes, names, k } = strata(rng);
    const big = sizes.reduce((a, b) => a + b, 0);
    const [a, b] = rng.shuffle(Array.from({ length: k }, (_, i) => i)) as [number, number];
    const na = (sizes[a] as number) / m;
    const nb = (sizes[b] as number) / m;
    if (na === nb) return null;
    const A = names[a] as string;
    const B = names[b] as string;
    const n = big / m;
    const inverted = (na * (sizes[a] as number)) / (sizes[b] as number);
    if (!isWhole(nb)) return null;
    return numericMcq(rng, {
      prompt: rich(`A stratified sample is drawn from ${s.of(c)} with proportional allocation. The ${A} stratum gives ${count(na)} ${s.units} to the sample. How many ${s.units} does the ${B} stratum give?`, [
        strataTable(names, sizes, s.units),
      ]),
      conventions: ['Under proportional allocation each stratum’s sample is in proportion to the stratum’s size.'],
      hints: [`Find the sampling fraction from the ${A} stratum first.`, `Apply the same fraction to the ${B} stratum.`],
      working: [
        { title: 'Sampling fraction', text: `${count(na)} ÷ ${count(sizes[a] as number)} = 1/${m}` },
        { title: B, text: `${count(sizes[b] as number)} × 1/${m} = ${count(nb)}` },
      ],
      explanation: `Every stratum is sampled at the same fraction, 1 in ${m}, so the ${B} stratum gives ${count(nb)}.`,
      answer: nb,
      errors: [
        err(na, 'Gave every stratum the same sample.', 'Proportional allocation gives larger strata larger samples.', true),
        err(inverted, 'Turned the ratio of the stratum sizes upside down.', `The ${B} stratum’s sample is ${count(na)} × ${count(sizes[b] as number)} ÷ ${count(sizes[a] as number)}.`),
        err(n, 'Gave the total sample.', `The question asks for the ${B} stratum alone.`),
        err((na * (sizes[b] as number)) / big, `Divided by the whole population instead of the size of the ${A} stratum.`, `${count(na)} is the sample from the ${A} stratum, not from the whole population.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /The (.+) stratum gives ([\d,]+) .+ does the (.+) stratum give\?$/.exec(q.prompt.text);
    if (!m) return false;
    const rows = rowsOf(q);
    const size = (nm: string | undefined) => readNumber(rows.find((r) => r[0] === nm)?.[1]);
    // Ratio of the two strata, applied to the known sample.
    return shows(q, readNumber(m[2]) * (size(m[3]) / size(m[1])));
  },
};

// ---------------------------------------------------------------- c8: systematic sampling

const LISTS = [
  { units: 'households', one: 'household', where: (c: Cast) => `a voters’ list of a ward in ${c.town}` },
  { units: 'invoices', one: 'invoice', where: (c: Cast) => `the sales register of ${c.firm}` },
  { units: 'members', one: 'member', where: (c: Cast) => `the register of a cooperative society in ${c.town}` },
  { units: 'policies', one: 'policy', where: (c: Cast) => `the policy register of an insurance office in ${c.town}` },
];

export const systematicSampleTemplate: Template<McqQuestion> = {
  ...mcqMeta('systematic-sample', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const c = cast(rng);
    const list = rng.pick(LISTS);
    const big = rng.pick([200, 300, 400, 500, 600, 800, 1000, 1200]);
    const k = rng.pick([5, 8, 10, 20, 25, 40, 50].filter((x) => big % x === 0 && big / x >= 8));
    const n = big / k;
    const r = rng.int(2, k);
    const pos = rng.int(3, Math.min(n, 15));
    const answer = r + (pos - 1) * k;
    const ord = (x: number) => `${x}${x % 100 >= 11 && x % 100 <= 13 ? 'th' : x % 10 === 1 ? 'st' : x % 10 === 2 ? 'nd' : x % 10 === 3 ? 'rd' : 'th'}`;
    return numericMcq(rng, {
      prompt: rich(`The ${count(big)} ${list.units} in ${list.where(c)} are numbered 1 to ${count(big)}. A systematic sample of ${n} ${list.units} is drawn, and the random start chosen from the first interval is number ${r}. What is the number of the ${ord(pos)} ${list.one} in the sample?`),
      conventions: ['The sampling interval is the population size divided by the sample size.', 'The random start is the first unit of the sample.'],
      hints: [`Interval k = ${count(big)} ÷ ${n}.`, 'The units drawn are r, r + k, r + 2k, and so on.'],
      working: [
        { title: 'Interval', text: `${count(big)} ÷ ${n} = ${k}` },
        { title: `${ord(pos)} unit`, text: `${r} + (${pos} − 1) × ${k} = ${count(answer)}` },
      ],
      explanation: `The sample runs ${r}, ${r + k}, ${r + 2 * k} and so on, ${k} apart; the ${ord(pos)} is ${r} + ${pos - 1} × ${k} = ${count(answer)}.`,
      answer,
      errors: [
        err(r + pos * k, 'Added the interval one time too many.', `The random start is already the 1st unit, so the ${ord(pos)} is ${pos - 1} intervals on.`, true),
        err(pos * k, 'Left out the random start.', `The sample starts at ${r}, not at 0.`),
        err((pos - 1) * k + 1, 'Started from number 1 instead of the random start.', `The first unit is the random start, ${r}.`),
        err(r + (pos - 1) * n, 'Used the sample size as the interval.', `The interval is ${count(big)} ÷ ${n} = ${k}.`),
      ],
      format: COUNT,
    });
  }),
  verify(q) {
    const m = /numbered 1 to ([\d,]+)\. A systematic sample of (\d+) .+ is number (\d+)\. What is the number of the (\d+)\S+ /.exec(q.prompt.text);
    if (!m) return false;
    const big = readNumber(m[1]);
    const n = Number(m[2]);
    const r = Number(m[3]);
    const pos = Number(m[4]);
    // List the sample unit by unit.
    const picked: number[] = [];
    for (let u = r; u <= big && picked.length < pos; u += big / n) picked.push(u);
    return picked.length === pos && shows(q, picked[pos - 1] as number);
  },
};
