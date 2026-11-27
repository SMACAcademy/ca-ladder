/**
 * Examiner probe for E01. The topic is theory only, so "recomputing" an answer means classifying
 * the printed question again with the examiner's own rulings, written here as keyword tables that
 * do not read the side, truth or owner fields of the banks. Seeds 1000 to 1400 are built for every
 * template; each answer must be the one the examiner's table gives for the printed prompt and
 * options, and every branch (each side or verdict asked, each bank item as the subject or the
 * answer, each term in both directions) must appear. Text checks cover the corrections: the
 * environmental scope uses the current seven parts, the near-fits barred from feature-at-work and
 * environment-part never appear, and the cotton-mill item states its assumptions.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/E/E01';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const keyText = (q: McqQuestion) => q.options.find((o) => o.id === q.errors.find((e) => e.key === true)?.value)?.text ?? '';

/** The label of the first rule whose keyword the text contains; throws when none or several labels match. */
function classify(text: string, rules: [string, string[]][]): string {
  const hits = rules.filter(([, words]) => words.some((w) => text.includes(w))).map(([label]) => label);
  const labels = [...new Set(hits)];
  if (labels.length !== 1) throw new Error(`examiner table: ${labels.length} labels for “${text}”`);
  return labels[0] as string;
}

// ---------------------------------------------------------------- examiner rulings, by keyword

const MICRO_MACRO: [string, string[]][] = [
  ['micro', ['price of onions', 'one company’s scooters', 'cement industry', 'a household divides', 'weavers in the handloom']],
  ['macro', ['national income of a country', 'general level of prices', 'unemployment in the whole economy', 'Total saving and investment', 'growth of a country’s output']],
];

const POSITIVE_NORMATIVE: [string, string[]][] = [
  ['positive', ['price of petrol reduces', 'tax on cigarettes will reduce smoking', 'minimum wage is set above', 'rose from ₹ 20 to ₹ 25', 'Higher interest rates make home loans']],
  ['normative', ['ought to give free school meals', 'should pay a larger share', 'more important than reducing unemployment', 'should be cut to ₹ 15', 'It is unfair', 'pollute rivers should']],
];

const SCIENCE_ART: [string, string[]][] = [
  ['science', ['systematic body of knowledge', 'establishes cause-and-effect', 'used to predict', 'tested by observing']],
  ['art', ['manager uses its principles', 'practical application of rules', 'uses a sales forecast to decide', 'needs skill and judgement']],
];

const ISSUES: [string, string[]][] = [
  ['operational', ['Forecasting how many units', 'Deciding the price of the firm’s new product', 'raw material to keep in stock', 'Choosing between two machines', 'which of the firm’s products earns', 'how much the firm should borrow']],
  ['environmental', ['rate of inflation in the country', 'government’s import duties', 'growth of national income', 'policy rate of the central bank', 'labour laws passed', 'attitudes in society']],
];

/** Ruling 7: the outside change is environmental, the firm's response operational; a union across the industry is environmental. */
const RESPONSES: [string, string[]][] = [
  ['environmental', ['The central bank raises its policy rate', 'lowers the customs duty', 'inflation in the economy rises sharply', 'join a union', 'Society turns against']],
  ['operational', ['decides to put off buying', 'revises the price list', 'estimates how many more units', 'how much finished stock', 'make a component itself']],
];

/** Ruling 2: the pair for each grid statement. */
const GRID: [string, string[]][] = [
  ['Positive and microeconomic', ['price of milk in Pune', 'reduce the number of cigarettes a tobacco company', 'cotton textile industry fell']],
  ['Positive and macroeconomic', ['unemployment rate rose last year', 'total investment in the economy falls', 'each rupee buys less']],
  ['Normative and microeconomic', ['Sugar mills ought to pay', 'cinema should lower', 'steel company should install']],
  ['Normative and macroeconomic', ['keep inflation low and stable', 'more important than balancing', 'ought to be shared more equally']],
];

/** Ruling 3: the feature each scene mainly shows. */
const FEATURE_SCENES: [string, string[]][] = [
  ['Pragmatic', ['small bakery skips', 'patchy information']],
  ['Normative (prescriptive)', ['recommends that it launch', 'ought to charge in the off season']],
  ['Interdisciplinary', ['statistical demand forecast, cost figures', 'mathematical models, accounting ratios']],
  ['Based largely on microeconomics', ['estimating the demand for its tyres', 'adds a second kiln']],
  ['Uses elements of macroeconomics', ['expected growth of national income', 'exchange rate of the rupee and the growth']],
];

/** Ruling 5: the eight operational areas. */
const AREA_SCENES: [string, string[]][] = [
  ['Demand analysis and forecasting', ['soap maker', 'mobile phone retailer']],
  ['Production and cost analysis', ['third shift', '2,000 shirts']],
  ['Inventory management', ['weeks’ supply of each medicine', 'flour spoiling']],
  ['Market structure and pricing policies', ['new airline', 'tea grower']],
  ['Resource allocation', ['fans and coolers', 'thirty engineers']],
  ['Capital and investment decisions', ['scanner that will serve', 'chilling plant']],
  ['Profit analysis', ['restaurant wants to know how many meals', 'printing press asks which']],
  ['Risk and uncertainty analysis', ['20% lower than forecast', 'swings sharply']],
];

/** Ruling 6 (as corrected): the seven parts of the environment. */
const ENV_SCENES: [string, string[]][] = [
  ['The economic system', ['mostly to private firms or mostly to the state', 'towards a mixed economy']],
  ['The stage of the business cycle', ['turning down into a recession', 'slump in the economy has reached']],
  ['Trends in national income, employment, prices, saving and investment', ['expected to grow more slowly', 'households are saving less']],
  ['Government economic policies', ['tax on sugary drinks', 'industrial policy that opens']],
  ['The working of the financial sector and capital market', ['raise funds from banks and the stock market', 'slower and stricter in lending']],
  ['Socio-economic organisations', ['formed a cooperative', 'joined one union']],
  ['Social and political environment', ['refuse plastic packaging', 'stable government after the elections']],
];

/** Ruling 8: the seven basic decisions. */
const DECISION_SCENES: [string, string[]][] = [
  ['What to produce', ['add office chairs', 'breakfast cereals or frozen snacks']],
  ['How much to produce', ['how many tonnes to produce', 'how many copies of its new diary']],
  ['How to produce', ['moulding bricks by hand', 'skilled tailors or by an automatic']],
  ['What price to charge', ['multigrain loaf', 'fee for its new weekend course']],
  ['Whether and where to invest', ['new spinning unit', 'twenty more rooms']],
  ['How to finance', ['bank loan and more capital from its owners', 'out of its past profits or with a loan']],
  ['How to promote sales', ['television advertisements', 'local radio']],
];

const TERMS: [string, string[]][] = [
  ['Economics', ['satisfy wants that are many']],
  ['Business economics', ['decision problems that a business firm faces']],
  ['Microeconomics', ['studies individual units']],
  ['Macroeconomics', ['studies the economy as a whole']],
  ['Positive economics', ['what is, was or will be']],
  ['Normative economics', ['says what ought to be']],
];

const FEATURE_TERMS: [string, string[]][] = [
  ['Pragmatic', ['practical in approach']],
  ['Normative (prescriptive)', ['what a firm should do']],
  ['Interdisciplinary', ['draws on other subjects']],
  ['Based largely on microeconomics', ['problems of an individual firm']],
  ['Uses elements of macroeconomics', ['economy-wide conditions']],
];

/** Ruling on each statement-bank text: true or false, by keyword. */
const TRUE_WORDS = [
  // economics and business economics
  'applies economic theory to the decision problems', 'also known as managerial economics', 'arises because resources are scarce',
  'bridges the gap', 'has to deal with risk and uncertainty',
  // micro and macro
  'Microeconomics is often called price theory', 'Macroeconomics is often called income theory', 'An industry, even a very large one',
  'depend on each other', 'draws mostly on microeconomics, but',
  'Unemployment in a country as a whole is a subject of macroeconomics', 'demand for tea at a tea auction', 'The theory of the firm',
  'forecasts the firm’s own sales uses microeconomics',
  // positive and normative
  'can be tested against facts, even if', 'rests on value judgements, so economists', 'Business economics is mainly normative',
  'Normative advice is usually built', 'Words such as ought', '‘The government should cut the GST rate on medicines’ is normative',
  '‘A fall in the price of tomatoes raises the quantity bought’ is positive', 'may turn out to be false and still', 'agree on every fact about a tax',
  // science and art
  'is both a science and an art.', 'As a science, business economics explains', 'still a science, though', 'The art side of business economics needs judgement',
  'hold on average and under stated conditions',
  // nature
  'called pragmatic because', 'normative in nature, even though', 'needs macroeconomics, because', 'is interdisciplinary: it draws',
  // scope
  'Demand forecasting is an operational issue', 'tax policy is an environmental issue', 'stock of raw materials to hold is part of',
  'must study its environment',
  // decisions
  'choosing the best course of action', 'has to choose because its resources', 'taken under uncertainty, because', 'helps decision making by supplying',
  'are linked, so a change',
];
const FALSE_WORDS = [
  'concerned with the economy as a whole and not with individual firms', 'purely theoretical subject', 'still be needed in the same way',
  'uses only the ideas of economics', 'also treats every future figure as certain',
  'Macroeconomics studies the price of each good separately', 'An industry is a macroeconomic unit', 'are independent, so the manager',
  'general price level is a subject of microeconomics', 'deals only with the government', 'wage rate in the steel industry belongs to macroeconomics',
  'study of large firms', 'is studied in microeconomics because it concerns prices', 'Microeconomics is concerned with national income',
  'is positive, because it does not use the word should', 'every economist agrees with', 'is normative, because it is about a tax',
  'lie outside economics', 'positive only if it is true', 'proved or disproved by collecting', 'Positive economics tells a firm what it ought',
  'purely positive subject that never', 'contains figures is always',
  'tells a firm how to reach its goals, and as an art', 'only an art, because', 'as exactly as the laws of physics', 'a science only, since',
  'cannot be a science and an art',
  'purely positive, because it only describes', 'can ignore the state of the economy', 'has no need for economic theory', 'so it is a branch of macroeconomics',
  'outside the scope of business economics, because it is a matter', 'Inflation in the economy is an operational issue', 'covers only the internal working',
  'is an environmental issue, because the money is borrowed',
  'only when the firm has a single course', 'involve no uncertainty at all', 'are separate, so each', 'takes the decision for the manager',
  'never needs to choose between uses',
];
function truthOf(text: string): boolean {
  const t = TRUE_WORDS.some((w) => text.includes(w));
  const f = FALSE_WORDS.some((w) => text.includes(w));
  if (t === f) throw new Error(`examiner truth table: ambiguous or missing for “${text}”`);
  return t;
}

/** Ruling on each hand-made item: a keyword of the prompt and a keyword of the right answer. */
const FIXED: [string, string][] = [
  ['An economist shows that', 'The first is economic theory'],
  ['business economist working for a cement company', 'How much cement should the company plan'],
  ['Many economic models assume', 'Real decisions concern the future'],
  ['correctly compares economics with business economics', 'covers both individual units and the whole economy'],
  ['A student says', 'It is applied and prescriptive'],
  ['dairy cooperative studies its records', 'shows the science side; choosing the price to meet the target shows the art side'],
  ['correctly matches each side', 'Science: explains what happens and why.'],
  ['A critic says', 'systematic and can be tested'],
  ['Two managers of a footwear company', 'is an art that calls for judgement'],
  ['Why is it useful that', 'Its science gives reliable knowledge'],
  ['called normative, yet', 'first measures and explains'],
  ['NOT a feature of the nature', 'concerned mainly with the economy as a whole'],
  ['described as largely microeconomic', 'Its decisions are those of an individual firm'],
  ['hospital chain adapts the model', 'Pragmatic: theory is adapted'],
  ['Which statement about the nature of business economics is correct?', 'joins economic theory with business practice'],
  ['how many scooters to produce', 'A forecast of the demand for its scooters'],
  ['sell more than it can make', 'Pricing, using analysis of demand'],
  ['A cotton mill can spin', 'The technique that uses many workers'],
  ['already decided to build a new plant', 'How to finance the plant'],
  ['each costing ₹ 50 lakh', 'The returns lie in the future'],
];

// ---------------------------------------------------------------- the probes

function pickProbe(id: string, rules: [string, string[]][], askOf: (prompt: string) => string, trapTexts: string[] = []) {
  const asked = new Set<string>();
  const answers = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const side = askOf(q.prompt.text);
    asked.add(side);
    const fits = q.options.filter((o) => classify(o.text, rules) === side);
    expect(fits, `${id} ${seed}`).toHaveLength(1);
    expect(q.answer, `${id} ${seed}`).toBe(fits[0]?.id);
    answers.add(answerText(q));
    const trapShown = q.options.find((o) => o.id !== q.answer && trapTexts.some((t) => o.text.includes(t)));
    if (trapShown) expect(trapTexts.some((t) => keyText(q).includes(t)), `${id} ${seed} key`).toBe(true);
  }
  expect(asked.size, id).toBe(2);
  const items = rules.flatMap(([, w]) => w).length;
  expect(answers.size, `${id}: every item is the answer for some seed`).toBe(items);
}

function categoryProbe(id: string, rules: [string, string[]][], barred: [string, string][] = []) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const scene = q.prompt.text.split('\n\n')[0] ?? '';
    const owner = classify(scene, rules);
    seen.add(scene);
    expect(answerText(q), `${id} ${seed}`).toBe(owner);
    const names = new Set(rules.map(([n]) => n));
    for (const o of q.options) expect(names.has(o.text), `${id} ${seed} option`).toBe(true);
    for (const [target, bar] of barred) {
      if (owner === target) expect(q.options.map((o) => o.text), `${id} ${seed} barred`).not.toContain(bar);
    }
  }
  expect(seen.size, `${id}: every scene appears`).toBe(rules.flatMap(([, w]) => w).length);
}

function termProbe(id: string, rules: [string, string[]][]) {
  const dirs = new Set<string>();
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    if (q.prompt.text.startsWith('“') && !q.prompt.text.startsWith('Which')) {
      dirs.add('definition');
      const term = classify(q.prompt.text.split('\n\n')[0] ?? '', rules);
      expect(answerText(q), `${id} ${seed}`).toBe(term);
      seen.add(`d:${term}`);
    } else {
      dirs.add('term');
      const term = /“([^”]+)”\?$/.exec(q.prompt.text)?.[1] ?? '';
      expect(classify(answerText(q), rules), `${id} ${seed}`).toBe(term);
      seen.add(`t:${term}`);
    }
  }
  expect(dirs.size, id).toBe(2);
  expect(seen.size, `${id}: every term in both directions`).toBe(rules.length * 2);
}

function statementProbe(id: string, poolSize: number) {
  const asks = new Set<boolean>();
  const answers = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const askCorrect = q.prompt.text.endsWith('Which of these statements is correct?');
    asks.add(askCorrect);
    const fits = q.options.filter((o) => truthOf(o.text) === askCorrect);
    expect(fits, `${id} ${seed}`).toHaveLength(1);
    expect(q.answer, `${id} ${seed}`).toBe(fits[0]?.id);
    answers.add(answerText(q));
  }
  expect(asks.size, id).toBe(2);
  expect(answers.size, `${id}: every statement is the answer for some seed`).toBe(poolSize);
}

function tfProbe(id: string, poolSize: number) {
  const seen = new Set<string>();
  const verdicts = new Set<boolean>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    expect(q.answer, `${id} ${seed}`).toBe(truthOf(quoted));
    verdicts.add(q.answer);
    seen.add(quoted);
  }
  expect(verdicts.size, id).toBe(2);
  expect(seen.size, `${id}: every statement appears`).toBe(poolSize);
}

function fixedProbe(id: string, prompts: string[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    const hits = FIXED.filter(([p]) => q.prompt.text.includes(p));
    expect(hits, `${id} ${seed}`).toHaveLength(1);
    const [p, right] = hits[0] as [string, string];
    expect(answerText(q), `${id} ${seed}`).toContain(right);
    seen.add(p);
  }
  expect([...seen].sort(), id).toEqual([...prompts].sort());
}

describe('E01 examiner probe, seeds 1000 to 1400', () => {
  it('easy pick templates: the one option on the asked side is the answer; the traps are the key when shown', () => {
    pickProbe('E01.micro-or-macro', MICRO_MACRO, (p) => (p.endsWith('studied in macroeconomics?') ? 'macro' : 'micro'), ['cement industry', 'general level of prices']);
    pickProbe('E01.positive-or-normative', POSITIVE_NORMATIVE, (p) => (p.endsWith('a positive statement?') ? 'positive' : 'normative'));
    pickProbe('E01.science-or-art', SCIENCE_ART, (p) => (p.endsWith('as a science?') ? 'science' : 'art'));
    pickProbe('E01.operational-or-environmental', ISSUES, (p) => (p.endsWith('an operational (internal) issue for the firm?') ? 'operational' : 'environmental'));
    pickProbe('E01.change-or-response', RESPONSES, (p) => (p.endsWith('rather than an operational one?') ? 'environmental' : 'operational'));
  });

  it('grid: the answer is the examiner’s pair, all four pairs are offered, and the key differs from it on one axis', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E01.positive-normative-micro-macro', seed);
      const quoted = /^“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      const pair = classify(quoted, GRID);
      seen.add(quoted);
      expect(answerText(q), String(seed)).toBe(pair);
      expect(new Set(q.options.map((o) => o.text))).toEqual(new Set(GRID.map(([p]) => p)));
      const [a1, b1] = pair.split(' and ');
      const [a2, b2] = keyText(q).split(' and ');
      expect(Number(a1 !== a2) + Number(b1 !== b2), `${seed} key flips one axis`).toBe(1);
    }
    expect(seen.size).toBe(12);
    // Ruling 2, pinned: sugar mills are normative and micro; unemployment with factories is positive and macro.
    expect(classify('Sugar mills ought to pay cane farmers within two weeks of delivery.', GRID)).toBe('Normative and microeconomic');
    expect(classify('The country’s unemployment rate rose last year as factories cut their output.', GRID)).toBe('Positive and macroeconomic');
  });

  it('category templates: the scene’s owner is the answer, and barred near-fits never appear', () => {
    categoryProbe('E01.feature-at-work', FEATURE_SCENES, [
      ['Normative (prescriptive)', 'Based largely on microeconomics'],
      ['Pragmatic', 'Based largely on microeconomics'],
    ]);
    categoryProbe('E01.operational-area', AREA_SCENES);
    categoryProbe('E01.environment-part', ENV_SCENES, [
      ['The stage of the business cycle', 'Trends in national income, employment, prices, saving and investment'],
      ['Trends in national income, employment, prices, saving and investment', 'The stage of the business cycle'],
    ]);
    categoryProbe('E01.decision-area', DECISION_SCENES);
  });

  it('term templates: each term and definition match, both ways', () => {
    termProbe('E01.branch-term', TERMS);
    termProbe('E01.feature-term', FEATURE_TERMS);
  });

  it('statement templates: one statement of the asked verdict by the examiner’s truth table', () => {
    statementProbe('E01.economics-and-business-economics', 10);
    statementProbe('E01.micro-macro-statements', 10);
    statementProbe('E01.positive-normative-statements', 10);
    statementProbe('E01.science-and-art-statements', 10);
    statementProbe('E01.decision-making-statements', 10);
  });

  it('true/false templates: the verdict is the examiner’s, over every statement', () => {
    tfProbe('E01.tf-positive-normative', 8);
    tfProbe('E01.tf-micro-macro', 8);
    tfProbe('E01.tf-scope', 8);
    tfProbe('E01.tf-nature', 8);
  });

  it('hand-made reasoning items: every item appears with its right answer', () => {
    fixedProbe('E01.theory-and-application', FIXED.slice(0, 5).map(([p]) => p));
    fixedProbe('E01.science-and-art-at-work', FIXED.slice(5, 10).map(([p]) => p));
    fixedProbe('E01.nature-reasoning', FIXED.slice(10, 15).map(([p]) => p));
    fixedProbe('E01.decision-reasoning', FIXED.slice(15, 20).map(([p]) => p));
  });

  it('the corrections hold in what a learner sees', () => {
    const seen: string[] = [];
    for (const t of templates) for (const seed of SEEDS.slice(0, 120)) seen.push(...visibleStrings(buildQuestion(t, seed).question));
    const all = seen.join('\n');
    expect(all).not.toContain('Trends in foreign trade');
    expect(all).toContain('Socio-economic organisations');
    expect(all).toContain('The stage of the business cycle');
    const mill = FIXED.find(([p]) => p.startsWith('A cotton mill'));
    expect(mill).toBeDefined();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('E01.decision-reasoning', seed);
      if (q.prompt.text.includes('A cotton mill')) {
        expect(q.prompt.text).toContain('Other things being equal');
        expect(q.prompt.text).toContain('the same yarn, in the same quantity');
      }
    }
  });

  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
