/**
 * E16 fiscal policy templates: objectives, types and instruments (c5), automatic stabilisers (c6)
 * and crowding out (c7). The multiplier question uses the simple Keynesian model of the earlier
 * national income topic (closed economy, lump-sum taxes, prices unchanged).
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { spendingMultiplier, taxMultiplier } from './E16.math';
import {
  CRORE,
  categoryTemplate,
  correctText,
  crore,
  err,
  fixedMcqTemplate,
  fixedTfTemplate,
  mcqMeta,
  numericMcq,
  readNumber,
  shows,
  textMcq,
  withRetries,
  type Category,
  type FixedMcq,
  type FixedTf,
  type McqBody,
} from './E16.shared';

// ---------------------------------------------------------------- c5 easy: the right stance

interface Measure {
  text: string;
  expansionary: boolean;
  mirror: string;
}

export const MEASURES: Measure[] = [
  { text: 'Raise government spending on roads and other public works', expansionary: true, mirror: 'Cut government spending on roads and other public works' },
  { text: 'Cut government spending on roads and other public works', expansionary: false, mirror: 'Raise government spending on roads and other public works' },
  { text: 'Cut personal income tax rates', expansionary: true, mirror: 'Raise personal income tax rates' },
  { text: 'Raise personal income tax rates', expansionary: false, mirror: 'Cut personal income tax rates' },
  { text: 'Raise transfer payments to households, such as pensions', expansionary: true, mirror: 'Cut transfer payments to households, such as pensions' },
  { text: 'Cut transfer payments to households, such as pensions', expansionary: false, mirror: 'Raise transfer payments to households, such as pensions' },
  { text: 'Lower the rates of GST on consumer goods', expansionary: true, mirror: 'Raise the rates of GST on consumer goods' },
  { text: 'Raise the rates of GST on consumer goods', expansionary: false, mirror: 'Lower the rates of GST on consumer goods' },
];

export const SLUMP_SCENES = [
  'An economy is in a recession: demand is weak, output is falling and unemployment is rising.',
  'Aggregate demand falls short of the level needed for full employment, and factories are working well below capacity.',
  'Sales are falling across the economy, firms are laying off workers and prices are steady.',
];
export const BOOM_SCENES = [
  'Demand is running ahead of what the economy can produce at full employment, and prices are rising fast.',
  'An economy already at full employment faces rapidly rising prices driven by excess demand.',
  'Spending is growing much faster than output can, and inflation keeps climbing.',
];

const findMeasure = (text: string) => MEASURES.find((m) => m.text === text);

export const policyStanceTemplate: Template<McqQuestion> = {
  ...mcqMeta('policy-stance', 'c5', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const slump = rng.bool();
    const s = rng.pick(slump ? SLUMP_SCENES : BOOM_SCENES);
    const right = rng.pick(MEASURES.filter((m) => m.expansionary === slump));
    const opposite = MEASURES.filter((m) => m.expansionary !== slump);
    const mirror = opposite.find((m) => m.text === right.mirror);
    if (mirror === undefined) return null;
    const stance = slump ? 'expansionary' : 'contractionary';
    const effect = (m: Measure) => (m.expansionary ? 'It adds to demand, which would feed the rise in prices.' : 'It takes spending power out of the economy, which would deepen the slump.');
    return textMcq(rng, {
      prompt: rich(`${s}\n\nWhich fiscal measure suits this situation?`),
      conventions: [],
      hints: ['When demand is too low, the government adds to it; when demand is too high, it takes some away.'],
      working: [{ title: 'Stance', text: `The situation calls for ${stance} fiscal policy. ${right.text} is ${stance}.` }],
      explanation: `${right.text}. ${slump ? 'Expansionary policy raises spending or cuts taxes to lift demand and employment.' : 'Contractionary policy cuts spending or raises taxes to curb excess demand and inflation.'}`,
      correct: right.text,
      errors: [
        err(mirror.text, 'Turned the right measure the wrong way round.', effect(mirror), true),
        ...opposite.filter((m) => m.text !== mirror.text).map((m) => err(m.text, `Chose ${slump ? 'a contractionary' : 'an expansionary'} measure.`, effect(m))),
      ],
    });
  }),
  verify(q) {
    const s = q.prompt.text.split('\n\n')[0] ?? '';
    const slump = SLUMP_SCENES.includes(s);
    if (!slump && !BOOM_SCENES.includes(s)) return false;
    const right = findMeasure(correctText(q));
    const wrongs = q.options.filter((o) => o.id !== q.answer).map((o) => findMeasure(o.text));
    return right?.expansionary === slump && wrongs.every((m) => m !== undefined && m.expansionary !== slump);
  },
};

// ---------------------------------------------------------------- c5 medium: objectives

export const OBJECTIVES: Category[] = [
  {
    name: 'Economic growth',
    meaning: 'Raising the economy’s capacity to produce over time, mainly through investment.',
    confused: 'Full employment',
    scenes: [
      'The government raises its capital spending on ports, railways and power plants to expand what the economy can produce in the years ahead.',
      'Tax concessions are offered to firms that invest in new factories and machinery.',
    ],
  },
  {
    name: 'Full employment',
    meaning: 'Creating work so that people willing to work at current wages can find jobs.',
    confused: 'Equitable distribution of income',
    scenes: [
      'A rural public works programme offers paid work on village roads and ponds to anyone who asks for it.',
      'With many workers idle, the government starts labour-intensive building projects to absorb them.',
    ],
  },
  {
    name: 'Price stability',
    meaning: 'Keeping the general price level from rising too fast.',
    confused: 'Economic growth',
    scenes: [
      'With prices rising rapidly because demand exceeds supply, the government cuts its own spending and raises taxes.',
      'To cool an overheating economy, the government postpones new projects and aims for a budget surplus.',
    ],
  },
  {
    name: 'Equitable distribution of income',
    meaning: 'Reducing inequality of income and wealth through taxes and spending.',
    confused: 'Full employment',
    scenes: [
      'The government raises the top rate of income tax and uses the money for free meals for children from poor families.',
      'Higher taxes on luxury goods pay for pensions for poor elderly people.',
    ],
  },
  {
    name: 'Balance of payments equilibrium',
    meaning: 'Narrowing a deficit in the country’s external accounts.',
    confused: 'Economic growth',
    scenes: [
      'Customs duties on imported luxury cars are raised, and exporters are given tax relief.',
      'Facing a wide gap between imports and exports, the government gives tax concessions to export industries.',
    ],
  },
];

export const fiscalObjectiveTemplate = categoryTemplate({
  name: 'fiscal-objective',
  conceptId: 'c5',
  difficulty: 'medium',
  categories: OBJECTIVES,
  ask: 'Which objective of fiscal policy does this measure mainly serve?',
  hint: 'Ask what the measure is meant to change: capacity, jobs, prices, inequality or the external accounts.',
});

// ---------------------------------------------------------------- c5 complex: the multiplier at work

const MPCS = [60, 75, 80, 90] as const;
const MULT_CONVENTIONS = [
  'The economy is closed, taxes are lump-sum and the marginal propensity to consume (MPC) does not change.',
  'Prices and interest rates do not change, so there is no crowding out.',
  'All amounts are in ₹ crore.',
];

type MultKind = 'spend' | 'taxcut' | 'gap';

export const fiscalMultiplierTemplate: Template<McqQuestion> = {
  ...mcqMeta('fiscal-multiplier', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const mpc100 = rng.pick(MPCS);
    const mpc = (mpc100 / 100).toFixed(2);
    const mps = ((100 - mpc100) / 100).toFixed(2);
    const k = spendingMultiplier(mpc100);
    const kt = taxMultiplier(mpc100);
    const kind = rng.pick<MultKind>(['spend', 'taxcut', 'gap']);
    if (kind === 'spend' || kind === 'taxcut') {
      const d = rng.step(2000, 20000, 500);
      const spend = kind === 'spend';
      const answer = spend ? d * k : d * kt;
      return numericMcq(rng, {
        prompt: rich(
          spend
            ? `To fight a slowdown, the government raises its spending by ${crore(d)}. The MPC is ${mpc}. By how much does equilibrium national income rise?`
            : `To fight a slowdown, the government cuts lump-sum taxes by ${crore(d)}. The MPC is ${mpc}. By how much does equilibrium national income rise?`,
        ),
        conventions: MULT_CONVENTIONS,
        hints: spend
          ? ['Government spending multiplier = 1 ÷ (1 − MPC).']
          : ['A tax cut raises disposable income, but only the part that is spent adds to demand in the first round.', 'Tax multiplier = MPC ÷ (1 − MPC).'],
        working: spend
          ? [
              { title: 'Multiplier', text: `1 ÷ (1 − ${mpc}) = 1 ÷ ${mps} = ${k}` },
              { title: 'Rise in income', text: `${crore(d)} × ${k} = ${crore(answer)}` },
            ]
          : [
              { title: 'Tax multiplier', text: `${mpc} ÷ (1 − ${mpc}) = ${mpc} ÷ ${mps} = ${kt}` },
              { title: 'Rise in income', text: `${crore(d)} × ${kt} = ${crore(answer)}` },
            ],
        explanation: spend
          ? `Every rupee the government spends becomes someone’s income, and ${mpc} of it is spent again, round after round, so income rises by ${k} times the spending.`
          : `Households save ${mps} of every rupee of tax cut, so only ${mpc} of it enters the first round of spending; the tax multiplier (${kt}) is one less than the spending multiplier (${k}).`,
        answer,
        errors: spend
          ? [
              err(d * kt, 'Used the tax multiplier for a rise in spending.', 'Government spending enters demand in full in the first round, so its multiplier is 1 ÷ (1 − MPC).', true),
              err(d / (mpc100 / 100), 'Divided by the MPC instead of by 1 − MPC.', 'The multiplier is 1 ÷ MPS, and MPS = 1 − MPC.'),
              err(d * (mpc100 / 100), 'Multiplied the spending by the MPC.', 'That is only the second round of spending; the rounds continue and add up to 1 ÷ (1 − MPC) times the spending.'),
              err(d, 'Ignored the multiplier.', 'The extra spending is re-spent round after round, so income rises by more than the spending.'),
            ]
          : [
              err(d * k, 'Used the spending multiplier for a tax cut.', 'Part of a tax cut is saved at the start, so its multiplier is MPC ÷ (1 − MPC), smaller than for spending.', true),
              err(d * (mpc100 / 100), 'Counted only the first round of spending.', 'The first round of spending is re-spent again and again, so the total is MPC ÷ (1 − MPC) times the tax cut.'),
              err(d, 'Ignored the multiplier.', 'The spending out of the tax cut is re-spent round after round.'),
              err(d / (mpc100 / 100), 'Divided the tax cut by the MPC.', 'The tax multiplier is MPC ÷ (1 − MPC).'),
            ],
        format: CRORE,
      });
    }
    const gap = rng.step(10000, 60000, 1000);
    const answer = gap / k;
    return numericMcq(rng, {
      prompt: rich(
        `Equilibrium national income is ${crore(gap)} below the full-employment level. The MPC is ${mpc}. By how much must government spending rise to reach full employment?`,
      ),
      conventions: MULT_CONVENTIONS,
      hints: ['The rise in income needed = rise in spending × multiplier.', 'So the rise in spending = rise in income needed ÷ multiplier.'],
      working: [
        { title: 'Multiplier', text: `1 ÷ (1 − ${mpc}) = ${k}` },
        { title: 'Spending needed', text: `${crore(gap)} ÷ ${k} = ${crore(answer)}` },
      ],
      explanation: `Because each rupee of spending raises income by ${k} rupees, spending has to rise by only ${crore(answer)} to close the gap of ${crore(gap)}.`,
      answer,
      errors: [
        err(gap * (mpc100 / 100), 'Multiplied the gap by the MPC.', 'The spending needed is the gap divided by the multiplier, that is, the gap × (1 − MPC).', true),
        err(gap, 'Ignored the multiplier.', 'Spending is multiplied as it is re-spent, so less than the full gap is needed.'),
        err(gap / kt, 'Worked out the tax cut needed instead.', 'A tax cut works through the smaller tax multiplier; the question asks for the rise in spending.'),
        err(gap * k, 'Multiplied the gap by the multiplier.', 'The multiplier turns spending into income; to go from income back to spending, divide by it.'),
      ],
      format: CRORE,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const mpc = Number(/MPC is (0\.\d+)/.exec(t)?.[1]);
    const amount = readNumber(/(₹ [\d,]+) crore/.exec(t)?.[1]);
    if (!(mpc > 0 && mpc < 1) || !Number.isFinite(amount)) return false;
    const mps = 1 - mpc;
    let expected: number;
    if (t.includes('raises its spending by')) expected = amount + (amount * mpc) / mps; // first round plus induced rounds
    else if (t.includes('cuts lump-sum taxes by')) expected = (amount * mpc) / mps;
    else expected = amount * mps;
    return shows(q, expected);
  },
};

// ---------------------------------------------------------------- c6 medium: automatic or discretionary

interface Stabiliser {
  text: string;
  automatic: boolean;
  trap: string;
  why: string;
}

export const STABILISERS: Stabiliser[] = [
  {
    text: 'A progressive personal income tax',
    automatic: true,
    trap: 'Thought any tax needs a fresh decision to act on demand.',
    why: 'Its collections rise faster than incomes in a boom and fall faster in a slump, with no new decision.',
  },
  {
    text: 'Unemployment benefits paid to everyone who loses a job',
    automatic: true,
    trap: 'Thought paying benefits is a new spending decision each time.',
    why: 'Payments rise on their own as unemployment rises in a slump and fall as people find work.',
  },
  {
    text: 'Corporation tax charged as a share of company profits',
    automatic: true,
    trap: 'Thought a tax rate set in the budget cannot act by itself.',
    why: 'Collections move with profits, rising in a boom and falling in a slump, without a change in the rate.',
  },
  {
    text: 'Welfare payments that rise as more families fall below an income limit',
    automatic: true,
    trap: 'Thought welfare spending is always a deliberate choice.',
    why: 'More families qualify in a slump, so payments rise without any new decision.',
  },
  {
    text: 'A new highway programme announced to fight a slowdown',
    automatic: false,
    trap: 'Thought spending aimed at a slowdown must be automatic.',
    why: 'It needs a fresh decision by the government, so it is discretionary.',
  },
  {
    text: 'A temporary cut in income tax rates passed to boost demand',
    automatic: false,
    trap: 'Treated a deliberate tax cut as if it were the built-in working of a progressive tax.',
    why: 'Changing the rates is a deliberate decision; the built-in stabiliser works with rates unchanged.',
  },
  {
    text: 'A special relief package approved by Parliament during a recession',
    automatic: false,
    trap: 'Thought any recession spending is automatic.',
    why: 'It has to be designed and approved, so it is discretionary.',
  },
  {
    text: 'A one-time rise in excise duties decided to cool demand',
    automatic: false,
    trap: 'Thought any tax that curbs demand in a boom is automatic.',
    why: 'Raising the duty is a deliberate decision, so it is discretionary.',
  },
];

const findStabiliser = (text: string) => STABILISERS.find((s) => s.text === text);

export const stabiliserIdentifyTemplate: Template<McqQuestion> = {
  ...mcqMeta('automatic-or-discretionary', 'c6', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const askAutomatic = rng.bool();
    const right = rng.pick(STABILISERS.filter((s) => s.automatic === askAutomatic));
    const wrong = rng.shuffle(STABILISERS.filter((s) => s.automatic !== askAutomatic)).slice(0, 3);
    const label = askAutomatic ? 'an automatic stabiliser' : 'a discretionary fiscal measure';
    return textMcq(rng, {
      prompt: rich(`Which of these is ${label}?`),
      conventions: [],
      hints: ['An automatic stabiliser works through the tax and benefit rules already in place; a discretionary measure needs a new decision.'],
      working: [{ title: 'Test', text: `${right.text}: ${right.why}` }],
      explanation: `${right.text} is ${label}. ${right.why}`,
      correct: right.text,
      errors: wrong.map((s, i) => err(s.text, s.trap, s.why, i === 0 ? true : undefined)),
    });
  }),
  verify(q) {
    const askAutomatic = q.prompt.text === 'Which of these is an automatic stabiliser?';
    if (!askAutomatic && q.prompt.text !== 'Which of these is a discretionary fiscal measure?') return false;
    const right = findStabiliser(correctText(q));
    const others = q.options.filter((o) => o.id !== q.answer).map((o) => findStabiliser(o.text));
    return right?.automatic === askAutomatic && others.every((s) => s !== undefined && s.automatic !== askAutomatic);
  },
};

// ---------------------------------------------------------------- c6 complex: how stabilisers work

export const STABILISER_ITEMS: FixedMcq[] = [
  {
    prompt: 'During a boom, household incomes rise by 10%. The personal income tax is progressive and its rates are not changed. What happens to income tax collections, and with what effect?',
    correct: 'They rise by more than 10%, which slows the growth of spending and cools the boom.',
    wrong: [
      err('They rise by exactly 10%, so they have no stabilising effect.', 'Treated a progressive tax as proportional.', 'Under a progressive tax, higher incomes are taxed at higher rates, so collections rise faster than incomes.', true),
      err('They fall, which adds to spending.', 'Got the direction of the change wrong.', 'Higher incomes mean higher collections, not lower.'),
      err('They stay the same, because the rates were not changed.', 'Thought collections change only when rates change.', 'Collections depend on incomes as well as rates.'),
    ],
    working: 'Rising incomes move people into higher tax brackets, so taxes take a bigger share of income and damp the rise in spending.',
    explanation: 'A progressive tax is an automatic stabiliser: in a boom it takes a rising share of income without any decision being made.',
  },
  {
    prompt: 'A recession throws many people out of work. Unemployment benefits are in place and the government takes no new decision. What happens?',
    correct: 'Benefit payments rise on their own, supporting incomes and spending.',
    wrong: [
      err('Nothing happens until Parliament passes a new relief package.', 'Confused automatic stabilisers with discretionary policy.', 'Benefits are paid under rules already in place, so they rise as soon as people lose their jobs.', true),
      err('Benefit payments fall because the government collects less tax.', 'Linked benefits to tax collections.', 'Benefits depend on how many people qualify, and more qualify in a recession.'),
      err('Tax collections rise, cutting spending further.', 'Got the direction of tax collections wrong.', 'In a recession incomes fall, so tax collections fall too.'),
    ],
    working: 'As unemployment rises, more people qualify for benefits under the existing rules, so payments rise automatically.',
    explanation: 'Unemployment benefits are an automatic stabiliser: they cushion the fall in incomes during a recession.',
  },
  {
    prompt: 'A recession sets in and the government changes neither tax rates nor spending programmes. What happens to its budget deficit?',
    correct: 'It widens, as tax collections fall and benefit payments rise.',
    wrong: [
      err('It stays the same, because no policy was changed.', 'Thought the deficit moves only with policy decisions.', 'Tax collections and benefit payments depend on incomes and jobs, so the deficit moves with the economy.', true),
      err('It narrows, because the government spends less in a recession.', 'Got the direction of spending wrong.', 'Spending on benefits rises in a recession under the existing rules.'),
      err('It turns into a surplus, because benefits stop in a recession.', 'Misread how benefits behave.', 'Benefits rise, not stop, when unemployment rises.'),
    ],
    working: 'With rates unchanged, lower incomes cut tax collections while more people draw benefits, so the deficit widens automatically.',
    explanation: 'Automatic stabilisers make the budget deficit widen in a slump and narrow in a boom without any new decision.',
  },
  {
    prompt: 'Why are automatic stabilisers said to avoid the time lags of discretionary fiscal policy?',
    correct: 'They act as soon as incomes change, without waiting for the problem to be recognised and a decision to be taken.',
    wrong: [
      err('Parliament passes them faster than other measures each year.', 'Thought stabilisers have to be passed afresh each year.', 'They need no fresh decision at all; they are built into the existing tax and benefit rules.', true),
      err('They are large enough to remove any recession on their own.', 'Overstated what stabilisers can do.', 'They reduce swings in income but cannot by themselves end a deep recession.'),
      err('They are decided by the central bank rather than the government.', 'Confused fiscal stabilisers with monetary policy.', 'Automatic stabilisers are features of the government’s own tax and spending system.'),
    ],
    working: 'Discretionary policy must wait for the problem to be recognised, a decision to be taken and the measure to take effect; stabilisers skip the first two steps.',
    explanation: 'Automatic stabilisers respond at once, which is their main advantage over discretionary measures.',
  },
  {
    prompt: 'Which statement about automatic stabilisers is correct?',
    correct: 'They reduce the size of swings in income but cannot by themselves end a deep recession.',
    wrong: [
      err('They always restore full employment without any other policy.', 'Overstated what stabilisers can do.', 'They only soften swings; a deep recession may still need discretionary action.', true),
      err('They make the economy less stable by adding to demand in booms.', 'Got their effect the wrong way round.', 'In a boom they take demand out of the economy through higher taxes and lower benefits.'),
      err('They work only after the government announces them.', 'Confused stabilisers with discretionary policy.', 'They work through rules already in place, without any announcement.'),
    ],
    working: 'Stabilisers dampen fluctuations automatically, but their size is limited by the existing tax and benefit rules.',
    explanation: 'Automatic stabilisers soften the business cycle; they do not replace discretionary policy in a severe downturn.',
  },
];

export const stabiliserWorkingTemplate = fixedMcqTemplate({
  name: 'stabiliser-at-work',
  conceptId: 'c6',
  difficulty: 'complex',
  items: STABILISER_ITEMS,
  hint: 'Follow what happens to tax collections and benefit payments when incomes change, with every rule left as it is.',
});

// ---------------------------------------------------------------- c6 complex: true or false on stabilisers and policy types

export const STABILISER_FACTS: FixedTf[] = [
  {
    statement: 'Automatic stabilisers need a fresh decision by the government each time the economy slows down.',
    answer: false,
    reason: 'They work through tax and benefit rules already in place, so they need no new decision.',
    mistake: 'Confused automatic stabilisers with discretionary policy.',
    why: 'Only discretionary measures need a new decision.',
  },
  {
    statement: 'A progressive income tax acts as an automatic stabiliser.',
    answer: true,
    reason: 'Its collections rise faster than incomes in a boom and fall faster in a slump, damping swings in spending.',
    mistake: 'Thought a tax can stabilise only when its rates are changed.',
    why: 'With rates fixed, collections still move more than in proportion to income.',
  },
  {
    statement: 'In a boom, automatic stabilisers push the budget towards a surplus.',
    answer: true,
    reason: 'Tax collections rise and benefit payments fall as incomes and jobs grow.',
    mistake: 'Got the direction of the budget balance wrong.',
    why: 'Higher incomes raise taxes and cut benefits, which narrows a deficit.',
  },
  {
    statement: 'Automatic stabilisers remove the need for any discretionary policy, even in a deep recession.',
    answer: false,
    reason: 'They soften swings but are limited in size, so a deep recession may still need discretionary measures.',
    mistake: 'Overstated what stabilisers can do.',
    why: 'Stabilisers reduce fluctuations; they do not by themselves restore full employment.',
  },
  {
    statement: 'A one-time stimulus package announced in a recession is an automatic stabiliser.',
    answer: false,
    reason: 'A package that must be designed and announced is discretionary fiscal policy.',
    mistake: 'Thought any recession spending is automatic.',
    why: 'Automatic stabilisers act without any new decision.',
  },
  {
    statement: 'Discretionary fiscal policy works with time lags, such as the time needed to recognise a problem and to pass new measures.',
    answer: true,
    reason: 'Recognising the problem, deciding on measures, passing them and their taking effect all take time.',
    mistake: 'Thought discretionary policy acts at once.',
    why: 'Each step from recognition to effect takes time, which is a key limitation of discretionary policy.',
  },
];

export const tfStabiliserTemplate: Template<TfQuestion> = fixedTfTemplate({
  name: 'tf-stabilisers',
  conceptId: 'c6',
  difficulty: 'complex',
  list: STABILISER_FACTS,
  hint: 'Ask whether the measure needs a new decision, and what it does to the budget as incomes change.',
});

// ---------------------------------------------------------------- c7 medium: the crowding-out mechanism

export const CROWDING_ITEMS: FixedMcq[] = [
  {
    prompt: 'A government whose economy is close to full employment borrows heavily in the market to finance a larger deficit. What is the most likely result?',
    correct: 'Interest rates rise and private investment falls, offsetting part of the rise in demand.',
    wrong: [
      err('Interest rates fall and private investment rises.', 'Got the effect of borrowing on interest rates the wrong way round.', 'More borrowing raises the demand for loanable funds, which pushes interest rates up.', true),
      err('Private investment is unaffected, because the government borrows only from banks.', 'Thought government borrowing does not compete with firms.', 'Funds lent to the government are not available to firms, so they compete for the same savings.'),
      err('National income rises by the full multiplier effect of the extra spending.', 'Ignored the fall in private investment.', 'Crowding out offsets part of the rise in demand, so income rises by less.'),
    ],
    working: 'Government borrowing competes with firms for savings; interest rates rise and interest-sensitive private investment falls.',
    explanation: 'This is crowding out: borrowing-financed government spending pushes up interest rates and displaces some private investment.',
  },
  {
    prompt: 'What is meant by crowding out?',
    correct: 'A fall in private spending, especially investment, caused by higher government spending financed by borrowing.',
    wrong: [
      err('A fall in government spending caused by a rise in private investment.', 'Reversed the direction of crowding out.', 'It is private spending that is pushed aside by government borrowing, not the other way round.', true),
      err('The rise in prices when new money is created to pay for the government’s spending.', 'Confused crowding out with the inflation from money-financed deficits.', 'Crowding out works through higher interest rates when the deficit is financed by borrowing.'),
      err('Too many public sector firms competing in one market.', 'Took the phrase literally.', 'Crowding out is about government borrowing displacing private spending, not about the number of firms.'),
    ],
    working: 'Crowding out is the displacement of private spending by government spending financed through borrowing.',
    explanation: 'Crowding out reduces the net effect of expansionary fiscal policy on demand.',
  },
  {
    prompt: 'Through which link does government borrowing usually crowd out private investment?',
    correct: 'Higher demand for loanable funds raises interest rates, making borrowing dearer for firms.',
    wrong: [
      err('Higher taxes on firms reduce their profits.', 'Confused borrowing with taxation.', 'The question is about borrowing; the link is the rise in interest rates, not taxes.', true),
      err('Lower interest rates persuade firms to save rather than invest.', 'Got the direction of interest rates wrong.', 'Government borrowing pushes interest rates up, not down.'),
      err('Government spending reduces the money supply.', 'Invented a link through the money supply.', 'Borrowing from the public draws on existing savings; the link to investment is the higher interest rate.'),
    ],
    working: 'Government borrowing adds to the demand for loanable funds; the interest rate rises and firms invest less.',
    explanation: 'The interest rate is the channel through which borrowing crowds out private investment.',
  },
  {
    prompt: 'A government raises its spending by ₹ 10,000 crore, financed by borrowing. Interest rates rise and private investment falls by ₹ 4,000 crore. What has happened?',
    correct: 'Partial crowding out: part of the boost to demand is offset by the fall in private investment.',
    wrong: [
      err('Complete crowding out: the policy has no effect on demand.', 'Called a partial offset complete.', 'Complete crowding out would mean private investment falls by the full ₹ 10,000 crore.', true),
      err('Crowding in: private investment has been encouraged.', 'Mixed up crowding in and crowding out.', 'Private investment fell, so it was crowded out, not in.'),
      err('No crowding out, because government spending rose.', 'Thought a rise in government spending rules out crowding out.', 'Crowding out is the fall in private spending that comes with the rise in government spending.'),
    ],
    working: 'Investment fell by ₹ 4,000 crore against a ₹ 10,000 crore rise in spending, so demand still rose, by less: partial crowding out.',
    explanation: 'Crowding out is partial when private spending falls by less than the rise in government spending.',
  },
];

export const crowdingOutTemplate = fixedMcqTemplate({
  name: 'crowding-out',
  conceptId: 'c7',
  difficulty: 'medium',
  items: CROWDING_ITEMS,
  hint: 'Follow the chain: more government borrowing, demand for loanable funds, interest rates, private investment.',
});

// ---------------------------------------------------------------- c7 complex: when crowding out is large or small

export const CROWDING_CONDITIONS: FixedMcq[] = [
  {
    prompt: 'In which situation is crowding out likely to be largest?',
    correct: 'The economy is at full employment, and private investment is very sensitive to interest rates.',
    wrong: [
      err('The economy is in a deep recession, with idle savings and spare capacity.', 'Thought a slump makes crowding out worse.', 'With idle funds, government borrowing barely raises interest rates, so little investment is pushed aside.', true),
      err('Private investment does not respond to interest rates at all.', 'Ignored how investment reacts to interest rates.', 'If investment does not respond, a rise in interest rates crowds out little of it.'),
      err('The central bank supplies enough money to stop interest rates rising.', 'Ignored the role of interest rates.', 'If interest rates do not rise, the main channel of crowding out is closed.'),
    ],
    working: 'Crowding out is largest when borrowing pushes interest rates up sharply (no spare funds or capacity) and investment reacts strongly to them.',
    explanation: 'At full employment with interest-sensitive investment, government borrowing displaces the most private investment.',
  },
  {
    prompt: 'In which situation is crowding out likely to be smallest?',
    correct: 'The economy is in a deep recession, with large idle savings and spare capacity.',
    wrong: [
      err('The economy is at full employment, with little spare capacity.', 'Thought crowding out is smallest at full employment.', 'At full employment, extra government demand competes directly for scarce funds and resources.', true),
      err('Firms’ investment plans are very sensitive to interest rates.', 'Ignored how investment reacts to interest rates.', 'The more sensitive investment is, the more a rise in interest rates crowds it out.'),
      err('The government borrows heavily from a small, tight market for loans.', 'Ignored the pressure on interest rates.', 'Heavy borrowing in a tight market drives interest rates up sharply.'),
    ],
    working: 'In a deep recession, savings lie idle, so government borrowing barely moves interest rates.',
    explanation: 'Crowding out is weakest in a deep recession, which is when expansionary fiscal policy works best.',
  },
  {
    prompt: 'Government borrowing raises interest rates a little, but private investment hardly changes. What best explains the small crowding out?',
    correct: 'Private investment is not very sensitive to interest rates.',
    wrong: [
      err('Private investment is very sensitive to interest rates.', 'Got the role of interest sensitivity the wrong way round.', 'Highly sensitive investment would fall sharply even with a small rise in rates.', true),
      err('The economy is at full employment.', 'Linked small crowding out to full employment.', 'Crowding out tends to be larger, not smaller, at full employment.'),
      err('The government borrowed more than usual.', 'Thought more borrowing means less crowding out.', 'Heavier borrowing would push interest rates up further and crowd out more.'),
    ],
    working: 'If firms’ investment barely reacts to interest rates, a rise in rates displaces little investment.',
    explanation: 'The interest sensitivity of investment decides how much a rise in rates crowds out.',
  },
  {
    prompt: 'Public spending on roads and power makes private firms more profitable, and they invest more. What is this effect called?',
    correct: 'Crowding in',
    wrong: [
      err('Crowding out', 'Mixed up crowding in and crowding out.', 'Private investment rose because of the public spending, so it was crowded in.', true),
      err('Automatic stabilisation', 'Confused it with automatic stabilisers.', 'Automatic stabilisers are tax and benefit rules that move with income; here public investment raised private investment.'),
      err('Conversion of debt', 'Picked a method of debt management.', 'Conversion replaces costly loans with cheaper ones; it has nothing to do with private investment.'),
    ],
    working: 'Public investment that raises the returns to private investment encourages, or crowds in, private investment.',
    explanation: 'Crowding in is the opposite of crowding out: public investment encourages private investment.',
  },
  {
    prompt: 'Why does crowding out do the most harm when the borrowing pays for current spending rather than investment?',
    correct: 'Private capital that would have been built is lost, and the public spending adds no productive capital, so future output is lower.',
    wrong: [
      err('Because current spending creates assets that compete with private ones.', 'Thought current spending creates assets.', 'Current spending, such as salaries and subsidies, creates no asset.', true),
      err('Because interest rates always fall over the long run.', 'Got the effect on interest rates wrong.', 'Heavy borrowing tends to keep interest rates higher, not lower.'),
      err('Because crowding out happens only with external debt.', 'Linked crowding out to external debt only.', 'Crowding out comes from borrowing in the home market for loanable funds.'),
    ],
    working: 'If borrowing displaces private investment and itself builds nothing, the economy ends up with less capital and lower future output.',
    explanation: 'Crowding out is most costly when the government spending it finances adds nothing to productive capacity.',
  },
];

export const crowdingConditionsTemplate = fixedMcqTemplate({
  name: 'crowding-out-conditions',
  conceptId: 'c7',
  difficulty: 'complex',
  items: CROWDING_CONDITIONS,
  hint: 'Crowding out is large when borrowing pushes interest rates up a lot and investment reacts strongly to them.',
});

// ---------------------------------------------------------------- c7 medium: true or false on crowding out

export const CROWDING_FACTS: FixedTf[] = [
  {
    statement: 'Crowding out happens when higher government borrowing raises interest rates and reduces private investment.',
    answer: true,
    reason: 'Government borrowing competes with firms for loanable funds, so interest rates rise and private investment falls.',
    mistake: 'Thought government borrowing leaves private investment untouched.',
    why: 'Both draw on the same pool of savings.',
  },
  {
    statement: 'Crowding out makes expansionary fiscal policy more powerful.',
    answer: false,
    reason: 'The fall in private investment offsets part of the rise in government spending, so the policy is weaker.',
    mistake: 'Got the effect of crowding out the wrong way round.',
    why: 'Crowding out subtracts from the boost to demand.',
  },
  {
    statement: 'Crowding out is likely to be small in a deep recession with idle savings.',
    answer: true,
    reason: 'With idle funds, government borrowing barely raises interest rates, so little private investment is displaced.',
    mistake: 'Thought crowding out is the same at every stage of the cycle.',
    why: 'The pressure on interest rates depends on how much spare saving there is.',
  },
  {
    statement: 'Crowding out is complete when the fall in private spending equals the rise in government spending.',
    answer: true,
    reason: 'Then total demand does not change at all, and the fiscal expansion has no effect on income.',
    mistake: 'Confused complete and partial crowding out.',
    why: 'Partial crowding out offsets only some of the rise in government spending.',
  },
  {
    statement: 'If private investment does not respond to interest rates, crowding out through interest rates is large.',
    answer: false,
    reason: 'If investment does not respond, a rise in interest rates displaces little of it, so crowding out is small.',
    mistake: 'Got the role of interest sensitivity the wrong way round.',
    why: 'Crowding out works only to the extent that investment falls as interest rates rise.',
  },
  {
    statement: 'Crowding out is caused by a fall in government spending.',
    answer: false,
    reason: 'It is caused by a rise in government spending financed by borrowing, which pushes up interest rates.',
    mistake: 'Reversed the cause of crowding out.',
    why: 'Lower government borrowing would ease interest rates, not crowd out investment.',
  },
];

export const tfCrowdingTemplate: Template<TfQuestion> = fixedTfTemplate({
  name: 'tf-crowding-out',
  conceptId: 'c7',
  difficulty: 'medium',
  list: CROWDING_FACTS,
  hint: 'Follow the chain from government borrowing to interest rates to private investment.',
});
