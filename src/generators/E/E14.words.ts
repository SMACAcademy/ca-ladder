/**
 * E14 recognition templates: the circular flow (c1), the words of the consumption and saving
 * functions (c2), autonomous and induced spending and the investment decision (c3), leakages,
 * injections and the equilibrium condition (c8), and the paradox of thrift. Each verify classifies
 * the prompt from its own marker words, without the generator's choice.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  ANALYSTS,
  ECONOMIES,
  answerText,
  err,
  mcqMeta,
  opener,
  textMcq,
  withRetries,
  type McqBody,
} from './E14.shared';

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

// ---------------------------------------------------------------- c1: real or money flow

type FlowKind = 'Real flow from households to firms' | 'Real flow from firms to households' | 'Money flow from households to firms' | 'Money flow from firms to households';

const FLOW_KINDS: FlowKind[] = [
  'Real flow from households to firms',
  'Real flow from firms to households',
  'Money flow from households to firms',
  'Money flow from firms to households',
];

const FLOWS: { kind: FlowKind; texts: string[]; why: string }[] = [
  {
    kind: 'Real flow from households to firms',
    texts: [
      'Households supply labour, land, capital and enterprise to firms.',
      'Workers in households give their working hours to factories and offices.',
      'Households let firms use the land and buildings they own.',
    ],
    why: 'Factor services are real things, and they pass from the households that own them to the firms that use them.',
  },
  {
    kind: 'Real flow from firms to households',
    texts: [
      'Firms deliver goods and services to households.',
      'Bakeries and textile mills send bread and clothes to the families that buy them.',
      'Firms provide haircuts, bus rides and phone calls to households.',
    ],
    why: 'Goods and services are real things, and they pass from the firms that make them to the households that use them.',
  },
  {
    kind: 'Money flow from households to firms',
    texts: [
      'Households pay firms for the goods and services they buy.',
      'Families pay shops and service providers for what they consume.',
      'Household spending on consumption reaches firms as sales revenue.',
    ],
    why: 'Consumption spending is money, and it passes from the buying households to the selling firms.',
  },
  {
    kind: 'Money flow from firms to households',
    texts: [
      'Firms pay wages, rent, interest and profit to households.',
      'Factories pay salaries to their workers and rent to the owners of their land.',
      'Companies pay interest to the households that lent them money and profit to their owners.',
    ],
    why: 'Factor incomes are money, and they pass from the firms that hire factors to the households that own them.',
  },
];

function sameDirectionOtherType(k: FlowKind): FlowKind {
  return (k.startsWith('Real') ? k.replace('Real', 'Money') : k.replace('Money', 'Real')) as FlowKind;
}

export const realOrMoneyFlowTemplate: Template<McqQuestion> = {
  ...mcqMeta('circular-flow-real-or-money', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const flow = rng.pick(FLOWS);
    const text = rng.pick(flow.texts);
    const key = sameDirectionOtherType(flow.kind);
    const errors: CommonError<string>[] = FLOW_KINDS.filter((k) => k !== flow.kind).map((k) => {
      const sameType = k.split(' ')[0] === flow.kind.split(' ')[0];
      return err(
        k,
        k === key ? 'Mixed up a real flow with a money flow.' : sameType ? 'Read the direction of the flow the wrong way round.' : 'Mixed up both the kind of flow and its direction.',
        flow.why,
        k === key ? true : undefined,
      );
    });
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} In its two-sector circular flow of income, which kind of flow is this?\n\n“${text}”`),
      conventions: ['A real flow is a flow of goods, services or factor services; a money flow is a flow of payments.'],
      hints: ['Is something being made or used, or is money changing hands?', 'Who gives it, and who receives it?'],
      working: [
        { title: 'What moves', text: flow.kind.startsWith('Real') ? 'Goods, services or factor services: a real flow.' : 'Payments: a money flow.' },
        { title: 'Direction', text: flow.kind.endsWith('to firms') ? 'From households to firms.' : 'From firms to households.' },
      ],
      explanation: `${flow.why} So it is a ${lowerFirst(flow.kind)}.`,
      correct: flow.kind,
      errors,
    });
  }),
  verify(q) {
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const hits = FLOWS.filter((f) => f.texts.includes(quoted));
    return hits.length === 1 && answerText(q) === hits[0]?.kind;
  },
};

// ---------------------------------------------------------------- c1: which sectors a flow joins

type Pair = 'Households and firms' | 'Households and the government' | 'Firms and the government' | 'The domestic economy and the rest of the world';

const PAIR_ITEMS: Record<Pair, string[]> = {
  'Households and firms': ['Wages paid by firms to their workers', 'Rent and interest paid by firms for land and capital', 'Household spending on goods made by domestic firms'],
  'Households and the government': ['Income tax paid by households', 'Old-age pensions paid by the government', 'Scholarships paid by the government to students'],
  'Firms and the government': ['Corporation tax paid by companies', 'Government purchases of uniforms from textile mills', 'Subsidies paid by the government to fertiliser makers'],
  'The domestic economy and the rest of the world': ['Payments received from abroad for exports', 'Payments made abroad for imports', 'Spending by foreign tourists visiting the country'],
};

/** For each asked pair, the pair whose items are most easily mistaken for it. */
const NEAR_PAIR: Record<Pair, Pair> = {
  'Households and firms': 'Households and the government',
  'Households and the government': 'Firms and the government',
  'Firms and the government': 'Households and the government',
  'The domestic economy and the rest of the world': 'Households and firms',
};

const PAIRS = Object.keys(PAIR_ITEMS) as Pair[];

export const flowBetweenSectorsTemplate: Template<McqQuestion> = {
  ...mcqMeta('circular-flow-sectors', 'c1', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const asked = rng.pick(PAIRS);
    const correct = rng.pick(PAIR_ITEMS[asked]);
    const near = NEAR_PAIR[asked];
    const others = PAIRS.filter((p) => p !== asked && p !== near);
    const errors: CommonError<string>[] = [
      err(rng.pick(PAIR_ITEMS[near]), `Picked a flow between ${lowerFirst(near)}.`, `That flow passes between ${lowerFirst(near)}, not between ${lowerFirst(asked)}.`, true),
      ...others.map((p) => err(rng.pick(PAIR_ITEMS[p]), `Picked a flow between ${lowerFirst(p)}.`, `That flow passes between ${lowerFirst(p)}.`)),
    ];
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} Its circular flow has four sectors: households, firms, the government and the rest of the world. Which of these flows passes between ${lowerFirst(asked)}?`),
      conventions: ['Count a flow as passing between the two sectors that pay and receive it.'],
      hints: ['For each flow, ask who pays and who receives.'],
      working: [{ title: 'Who pays and who receives', text: `${correct}: between ${lowerFirst(asked)}.` }],
      explanation: `${correct} passes between ${lowerFirst(asked)}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const asked = PAIRS.find((p) => q.prompt.text.includes(`passes between ${lowerFirst(p)}?`));
    if (!asked) return false;
    const hits = q.options.filter((o) => PAIR_ITEMS[asked].includes(o.text));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: leakage or injection

const PAIRS_LI: { leak: string; inject: string; link: string }[] = [
  { leak: 'Saving by households', inject: 'Investment by firms', link: 'Saving is income not spent; investment is spending by firms that does not come out of household consumption.' },
  { leak: 'Taxes paid to the government', inject: 'Government purchases of goods and services', link: 'Taxes take income out of the flow; government purchases put spending back in.' },
  { leak: 'Spending on imports', inject: 'Earnings from exports', link: 'Imports send spending abroad; exports bring spending in from abroad.' },
];
const LEAKS = PAIRS_LI.map((p) => p.leak);
const INJECTS = PAIRS_LI.map((p) => p.inject);

export const leakageOrInjectionTemplate: Template<McqQuestion> = {
  ...mcqMeta('leakage-or-injection', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const askLeak = rng.bool();
    const pair = rng.pick(PAIRS_LI);
    const correct = askLeak ? pair.leak : pair.inject;
    const wrong = askLeak ? INJECTS : LEAKS;
    const errors = wrong.map((w) => {
      const partner = PAIRS_LI.find((p) => p.leak === w || p.inject === w);
      return err(
        w,
        askLeak ? 'Took an injection for a leakage.' : 'Took a leakage for an injection.',
        `“${w}” is ${askLeak ? 'an injection' : 'a leakage'}. ${partner?.link ?? ''}`.trim(),
        w === (askLeak ? pair.inject : pair.leak) ? true : undefined,
      );
    });
    const ask = askLeak ? 'a leakage (a withdrawal) from' : 'an injection into';
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} Which of these is ${ask} the circular flow of income?`),
      conventions: [],
      hints: ['A leakage is income that is not passed on as spending on domestic output; an injection is spending that does not come from household consumption out of domestic income.'],
      working: [
        { title: 'Leakages', text: 'Saving, taxes and imports.' },
        { title: 'Injections', text: 'Investment, government purchases and exports.' },
      ],
      explanation: `“${correct}” is ${askLeak ? 'a leakage' : 'an injection'}. ${pair.link}`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const askLeak = /a leakage \(a withdrawal\) from/.test(q.prompt.text);
    const set = askLeak ? LEAKS : INJECTS;
    const hits = q.options.filter((o) => set.includes(o.text));
    return hits.length === 1 && hits[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c8: the equilibrium condition

const COND = {
  si: 'Planned saving equals planned investment: S = I',
  sti: 'Planned S + T equals planned I + G',
  stm: 'Planned S + T + M equals planned I + G + X',
  actual: 'Actual saving equals actual investment, which holds at every level of income',
  cy: 'Consumption equals income: C = Y',
  szero: 'Saving is zero: S = 0',
} as const;

const SECTOR_TEXT: Record<2 | 3 | 4, string> = {
  2: 'has two sectors, households and firms, with no government and no foreign trade',
  3: 'has households, firms and a government that taxes and spends, but no foreign trade',
  4: 'has households, firms, a government that taxes and spends, and foreign trade',
};

export const equilibriumConditionTemplate: Template<McqQuestion> = {
  ...mcqMeta('equilibrium-condition', 'c8', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const n = rng.pick<2 | 3 | 4>([2, 3, 4]);
    const actual = err<string>(COND.actual, 'Took the accounting identity for the equilibrium condition.', 'Actual (ex-post) saving and investment are equal at every income, because unplanned stock changes count as investment; equilibrium needs planned (ex-ante) amounts to match.');
    const cy = err<string>(COND.cy, 'Took the break-even point of the consumption function for equilibrium.', 'C = Y is where saving is zero; equilibrium is where planned leakages equal planned injections.');
    const szero = err<string>(COND.szero, 'Took zero saving as the condition.', 'Saving is zero only at the break-even income; at equilibrium saving equals the injections.');
    let correct: string;
    let errors: CommonError<string>[];
    if (n === 2) {
      correct = COND.si;
      errors = [{ ...actual, key: true }, cy, szero];
    } else if (n === 3) {
      correct = COND.sti;
      errors = [err(COND.si, 'Left the government out of the condition.', 'Taxes are a leakage and government purchases an injection, so both belong in the condition.', true), actual, cy];
    } else {
      correct = COND.stm;
      errors = [err(COND.sti, 'Left foreign trade out of the condition.', 'Imports are a leakage and exports an injection, so both belong in the condition.', true),
        err(COND.si, 'Kept only the two-sector condition.', 'With government and trade, taxes and imports are leakages and government purchases and exports are injections.'),
        actual,
      ];
    }
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} The economy ${SECTOR_TEXT[n]}. National income is in equilibrium when:`),
      conventions: ['S is saving, I investment, T taxes, G government purchases, X exports and M imports.'],
      hints: ['List the leakages and the injections this economy has.', 'Equilibrium needs the planned amounts to match.'],
      working: [
        { title: 'Leakages', text: n === 2 ? 'Saving.' : n === 3 ? 'Saving and taxes.' : 'Saving, taxes and imports.' },
        { title: 'Injections', text: n === 2 ? 'Investment.' : n === 3 ? 'Investment and government purchases.' : 'Investment, government purchases and exports.' },
      ],
      explanation: `Income settles where planned leakages equal planned injections: ${lowerFirst(correct)}.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const want = t.includes(SECTOR_TEXT[2]) ? COND.si : t.includes(SECTOR_TEXT[3]) ? COND.sti : t.includes(SECTOR_TEXT[4]) ? COND.stm : '';
    return want !== '' && answerText(q) === want;
  },
};

// ---------------------------------------------------------------- c2: what a term means

interface Term {
  term: string;
  definition: string;
  confused: string;
  marker: RegExp;
}

const TERMS: Term[] = [
  { term: 'Marginal propensity to consume', definition: 'The share of an extra rupee of income that is spent on consumption: ΔC ÷ ΔY.', confused: 'Average propensity to consume', marker: /extra rupee of income that is spent/ },
  { term: 'Average propensity to consume', definition: 'Total consumption as a share of total income: C ÷ Y.', confused: 'Marginal propensity to consume', marker: /Total consumption as a share/ },
  { term: 'Marginal propensity to save', definition: 'The share of an extra rupee of income that is saved: ΔS ÷ ΔY.', confused: 'Average propensity to save', marker: /extra rupee of income that is saved/ },
  { term: 'Average propensity to save', definition: 'Total saving as a share of total income: S ÷ Y.', confused: 'Marginal propensity to save', marker: /Total saving as a share/ },
  { term: 'Autonomous consumption', definition: 'Consumption that takes place even when income is zero: the intercept a in C = a + bY.', confused: 'Induced consumption', marker: /even when income is zero/ },
  { term: 'Induced consumption', definition: 'The part of consumption that rises with income: the term bY in C = a + bY.', confused: 'Autonomous consumption', marker: /part of consumption that rises with income/ },
  { term: 'Break-even level of income', definition: 'The level of income at which consumption equals income, so saving is zero.', confused: 'Autonomous consumption', marker: /consumption equals income, so saving is zero/ },
  { term: 'Consumption function', definition: 'The relation between consumption and income at each level of income, such as C = a + bY.', confused: 'Saving function', marker: /relation between consumption and income/ },
  { term: 'Saving function', definition: 'The relation between saving and income at each level of income, such as S = −a + (1 − b)Y.', confused: 'Consumption function', marker: /relation between saving and income/ },
];

export const termDefinitionTemplate: Template<McqQuestion> = {
  ...mcqMeta('term-definition', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const who = rng.pick(ANALYSTS);
    const target = rng.pick(TERMS);
    const askTerm = rng.bool();
    const others = rng.shuffle(TERMS.filter((t) => t.term !== target.term));
    const where = rng.pick(['a revision sheet', 'a class test', 'a newspaper column on spending', 'a lecture on income', 'a mock paper', 'a quiz on Keynes']);
    const errors = others.map((t) =>
      err(
        askTerm ? t.term : t.definition,
        t.term === target.confused ? `Mixed up “${target.term}” with “${t.term}”.` : `Picked “${t.term}”, which means something else.`,
        `${t.term}: ${lowerFirst(t.definition)}`,
        t.term === target.confused ? true : undefined,
      ),
    );
    const text = askTerm
      ? rng.pick([
          `${who} reads this line in ${where}: “${target.definition}” Which term does it describe?`,
          `Which term matches this description, found by ${who} in ${where}?\n\n${target.definition}`,
        ])
      : rng.pick([`${who} meets the term “${target.term}” in ${where}. What does it mean?`, `In ${where}, ${who} sees the term “${target.term}”. Which description fits?`]);
    return textMcq(rng, {
      prompt: rich(text),
      conventions: ['C is consumption, S saving and Y income; Δ means “change in”.'],
      hints: [askTerm ? 'Marginal means “out of an extra rupee”; average means “out of total income”.' : 'Picture an income of ₹ 100 and what is spent or saved out of it.'],
      working: [{ title: 'Meaning', text: `${target.term}: ${lowerFirst(target.definition)}` }],
      explanation: `${target.term} means ${lowerFirst(target.definition)}`,
      correct: askTerm ? target.term : target.definition,
      errors,
    });
  }),
  verify(q) {
    const answer = answerText(q);
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const byMarker = (s: string) => TERMS.filter((t) => t.marker.test(s)).map((t) => t.term);
    const named = TERMS.find((t) => t.term === quoted);
    if (named) return byMarker(answer).join() === named.term;
    return byMarker(q.prompt.text).join() === answer;
  },
};

// ---------------------------------------------------------------- c3: autonomous or induced

type Spend = 'Autonomous investment' | 'Induced investment' | 'Autonomous consumption' | 'Induced consumption';
const SPENDS: Spend[] = ['Autonomous investment', 'Induced investment', 'Autonomous consumption', 'Induced consumption'];

const SCENES: Record<Spend, string[]> = {
  'Autonomous investment': [
    'Firms build new factories because a new technology has been invented, whatever the current level of income.',
    'Power companies invest in solar plants because an invention has cut the cost of panels, whatever the level of national income.',
    'Builders start new warehouses next to a newly opened port, though national income has not changed.',
  ],
  'Induced investment': [
    'Firms add machines because national income, and with it the demand for their goods, has risen.',
    'Car makers expand their plants only because incomes, and so car sales, have gone up.',
    'Cement firms build new kilns because rising national income has raised the demand for houses.',
  ],
  'Autonomous consumption': [
    'Families with no income this year still buy food and medicines by drawing on past savings.',
    'Households keep buying basic needs by borrowing in a year when their income falls to zero.',
  ],
  'Induced consumption': [
    'Households spend more on clothes and travel because their incomes have risen.',
    'A rise in salaries leads families to eat out more often.',
    'Farmers spend more on two-wheelers after a good harvest raises their incomes.',
  ],
};

const OTHER_TYPE: Record<Spend, Spend> = {
  'Autonomous investment': 'Induced investment',
  'Induced investment': 'Autonomous investment',
  'Autonomous consumption': 'Induced consumption',
  'Induced consumption': 'Autonomous consumption',
};

const SPEND_WHY: Record<Spend, string> = {
  'Autonomous investment': 'Spending by firms on new capital that does not depend on the level of income is autonomous investment.',
  'Induced investment': 'Spending by firms on new capital that rises because income has risen is induced investment.',
  'Autonomous consumption': 'Household spending that goes on even at zero income is autonomous consumption.',
  'Induced consumption': 'Household spending that rises because income has risen is induced consumption.',
};

export const autonomousOrInducedTemplate: Template<McqQuestion> = {
  ...mcqMeta('autonomous-or-induced', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick(SPENDS);
    const scene = rng.pick(SCENES[kind]);
    const key = OTHER_TYPE[kind];
    const errors = SPENDS.filter((s) => s !== kind).map((s) =>
      err(
        s,
        s === key ? 'Missed whether the spending depends on income.' : 'Mixed up who is spending: firms on capital, or households on consumption.',
        SPEND_WHY[kind],
        s === key ? true : undefined,
      ),
    );
    return textMcq(rng, {
      prompt: rich(`${opener(rng)} Which kind of spending is this?\n\n“${scene}”`),
      conventions: ['Autonomous spending does not depend on the level of income; induced spending changes when income changes.'],
      hints: ['Who is spending: firms on new capital, or households on consumption?', 'Would the spending happen even if income had not changed?'],
      working: [
        { title: 'Who spends', text: kind.endsWith('investment') ? 'Firms, on new capital: investment.' : 'Households, on goods and services: consumption.' },
        { title: 'Link to income', text: kind.startsWith('Autonomous') ? 'It does not depend on income: autonomous.' : 'It rises because income rose: induced.' },
      ],
      explanation: SPEND_WHY[kind],
      correct: kind,
      errors,
    });
  }),
  verify(q) {
    const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
    const hits = SPENDS.filter((s) => SCENES[s].includes(quoted));
    return hits.length === 1 && answerText(q) === hits[0];
  },
};

// ---------------------------------------------------------------- c3: invest or not (MEC against the rate of interest)

const DECIDE = {
  investAbove: 'Invest, because the expected return is above the rate of interest',
  skipBelow: 'Do not invest, because the expected return is below the rate of interest',
  investBelow: 'Invest, because the rate of interest is above the expected return',
  skipAbove: 'Do not invest, because the expected return is above the rate of interest',
} as const;

const PROJECTS = ['a new packing line', 'a cold-storage unit', 'a fleet of delivery vans', 'a solar power plant', 'a second weaving shed', 'a software system for its shops', 'a new bottling plant'] as const;
const FIRMS = ['Narmada Polymers Ltd.', 'Sahyadri Foods Ltd.', 'Kaveri Traders', 'Malabar Spices Ltd.', 'Deccan Castings Ltd.', 'Teesta Tea Company', 'Konark Packaging Ltd.', 'Thar Solar Ltd.'] as const;

export const investmentDecisionTemplate: Template<McqQuestion> = {
  ...mcqMeta('invest-mec-vs-interest', 'c3', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const mec = rng.int(6, 18);
    const r = rng.int(5, 14);
    if (mec === r) return null;
    const firm = rng.pick(FIRMS);
    const project = rng.pick(PROJECTS);
    const invest = mec > r;
    const correct = invest ? DECIDE.investAbove : DECIDE.skipBelow;
    const errors: CommonError<string>[] = invest
      ? [
          err(DECIDE.skipAbove, 'Reversed the rule: turned down a project that earns more than it costs.', `A return of ${mec}% is above the ${r}% the funds cost, so the project adds to profit.`, true),
          err(DECIDE.skipBelow, 'Read the return as below the rate of interest.', `${mec}% is above ${r}%.`),
          err(DECIDE.investBelow, 'Took a high rate of interest as a reason to invest.', 'A higher rate of interest makes borrowing dearer, so it discourages investment.'),
        ]
      : [
          err(DECIDE.investBelow, 'Reversed the rule: invested because borrowing costs more than the project earns.', `A return of ${mec}% is below the ${r}% the funds cost, so the project would lose money.`, true),
          err(DECIDE.investAbove, 'Read the return as above the rate of interest.', `${mec}% is below ${r}%.`),
          err(DECIDE.skipAbove, 'Gave the right decision for the wrong reason.', `The expected return of ${mec}% is below, not above, the rate of interest of ${r}%.`),
        ];
    return textMcq(rng, {
      prompt: rich(`${firm} expects ${project} to earn ${mec}% a year on its cost (its marginal efficiency of capital). The market rate of interest is ${r}% a year. What should the firm decide?`),
      conventions: ['The firm can borrow, or lend its own funds, at the market rate of interest.'],
      hints: ['Compare what the project earns with what the funds cost.'],
      working: [{ title: 'Compare', text: `Marginal efficiency of capital ${mec}% ${invest ? '>' : '<'} rate of interest ${r}%.` }],
      explanation: invest
        ? `The project earns ${mec}%, more than the ${r}% the funds cost, so investing adds to profit.`
        : `The project earns ${mec}%, less than the ${r}% the funds cost, so the firm should not invest.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const mec = Number(/earn (\d+)% a year/.exec(q.prompt.text)?.[1]);
    const r = Number(/rate of interest is (\d+)% a year/.exec(q.prompt.text)?.[1]);
    if (!Number.isFinite(mec) || !Number.isFinite(r) || mec === r) return false;
    return answerText(q) === (mec > r ? DECIDE.investAbove : DECIDE.skipBelow);
  },
};

// ---------------------------------------------------------------- c8: the paradox of thrift

const THRIFT = {
  saveMore: {
    correct: 'Income falls, and total saving ends up unchanged, equal to investment',
    key: 'Income is unchanged and total saving rises',
    others: [
      ['Income falls and total saving falls', 'Took saving to fall with income.', 'Income falls until saving is back to the unchanged investment, so total saving is neither higher nor lower.'],
      ['Income rises and total saving rises', 'Took more saving to mean more income.', 'Saving more means spending less, so demand and income fall.'],
      ['Income falls and total saving rises', 'Expected households to succeed in saving more in total.', 'At the new equilibrium saving must again equal the unchanged investment.'],
    ],
    story: 'Households decide to save a larger share of every level of income, so the MPS rises.',
  },
  saveLess: {
    correct: 'Income rises, and total saving ends up unchanged, equal to investment',
    key: 'Income is unchanged and total saving falls',
    others: [
      ['Income rises and total saving rises', 'Took saving to rise with income.', 'Income rises until saving is back to the unchanged investment, so total saving is neither higher nor lower.'],
      ['Income falls and total saving falls', 'Took less saving to mean less income.', 'Saving less means spending more, so demand and income rise.'],
      ['Income rises and total saving falls', 'Expected households to succeed in saving less in total.', 'At the new equilibrium saving must again equal the unchanged investment.'],
    ],
    story: 'Households decide to spend a larger share of every level of income, so the MPS falls.',
  },
} as const;

export const paradoxOfThriftTemplate: Template<McqQuestion> = {
  ...mcqMeta('paradox-of-thrift', 'c8', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const way = rng.pick(['saveMore', 'saveLess'] as const);
    const s = THRIFT[way];
    const land = rng.pick(ECONOMIES);
    const who = rng.pick(ANALYSTS);
    const errors: CommonError<string>[] = [
      err(s.key, 'Ignored the effect of the change on income.', 'A change in spending changes income through the multiplier; income moves until planned saving again equals planned investment.', true),
      ...s.others.map(([v, m, w]) => err(v, m, w)),
    ];
    const lead = rng.pick([
      `${who} is studying the imaginary economy of ${land}.`,
      `${who} models the two-sector economy of ${land}.`,
      `${who} sets a question on the imaginary economy of ${land}.`,
    ]);
    return textMcq(rng, {
      prompt: rich(`${lead} ${s.story} Investment stays the same. What happens once income has settled at its new equilibrium?`),
      conventions: ['The economy has two sectors only: households and firms, with no government and no foreign trade.', 'Investment is autonomous: it does not change with income.'],
      hints: ['At equilibrium, planned saving equals planned investment.', 'Investment has not changed, so what must saving be at the new equilibrium?'],
      working: [
        { title: 'First effect', text: way === 'saveMore' ? 'Spending falls at every income, so demand falls short of output.' : 'Spending rises at every income, so demand exceeds output.' },
        { title: 'New equilibrium', text: `Income ${way === 'saveMore' ? 'falls' : 'rises'} until planned saving equals the unchanged investment again.` },
      ],
      explanation:
        way === 'saveMore'
          ? 'This is the paradox of thrift: trying to save more cuts demand and income, and total saving ends where it began, equal to the unchanged investment.'
          : 'Spending a larger share raises demand and income, and total saving ends where it began, equal to the unchanged investment: the paradox of thrift in reverse.',
      correct: s.correct,
      errors,
    });
  }),
  verify(q) {
    const more = /save a larger share/.test(q.prompt.text);
    const less = /spend a larger share/.test(q.prompt.text);
    if (more === less) return false;
    return answerText(q) === (more ? THRIFT.saveMore.correct : THRIFT.saveLess.correct);
  },
};
