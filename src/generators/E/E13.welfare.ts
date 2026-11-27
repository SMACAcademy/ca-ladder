/**
 * E13 welfare and limitation templates (c9): why GDP is a poor measure of welfare, and the
 * difficulties of measuring national income. Each scenario is written to show exactly one
 * limitation; verify looks the scenario up and checks the answer is that limitation.
 */
import type { McqQuestion, TfQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  correctText,
  err,
  fixedItems,
  fixedVerdict,
  mcqMeta,
  textMcq,
  tfTemplate,
  withRetries,
  type FixedTf,
  type McqBody,
} from './E13.shared';

interface Category {
  name: string;
  meaning: string;
  confused: string;
  scenes: string[];
}

function categoryTemplate(p: {
  name: string;
  difficulty: 'easy' | 'medium' | 'complex';
  categories: Category[];
  ask: string;
  hint: string;
}): Template<McqQuestion> {
  return {
    ...mcqMeta(p.name, 'c9', p.difficulty),
    generate: withRetries((rng): McqBody | null => {
      const target = rng.pick(p.categories);
      const scene = rng.pick(target.scenes);
      const others = p.categories.filter((c) => c.name !== target.name);
      return textMcq(rng, {
        prompt: rich(`${scene}\n\n${p.ask}`),
        conventions: [],
        hints: [p.hint],
        working: [{ title: 'Match', text: `${target.name}: ${target.meaning}` }],
        explanation: `${target.name}. ${target.meaning}`,
        correct: target.name,
        errors: others.map((c) =>
          err(
            c.name,
            c.name === target.confused ? `Mixed up “${target.name}” with “${c.name}”.` : `Picked “${c.name}”, which is a different problem.`,
            `${c.name}: ${c.meaning}`,
            c.name === target.confused ? true : undefined,
          ),
        ),
      });
    }),
    verify(q) {
      const scene = q.prompt.text.split('\n\n')[0] ?? '';
      const owner = p.categories.filter((c) => c.scenes.includes(scene));
      return owner.length === 1 && owner[0]?.name === correctText(q);
    },
  };
}

// ---------------------------------------------------------------- c9: GDP and welfare

export const WELFARE: Category[] = [
  {
    name: 'Harm from externalities',
    meaning: 'GDP counts the output but not the damage it does to others, such as pollution.',
    confused: 'Composition of output',
    scenes: [
      'A new chemical plant raises the region’s output, but its waste pollutes the river on which villages downstream depend.',
      'More trucks on the roads add to transport output, while the air in the cities becomes harder to breathe.',
    ],
  },
  {
    name: 'Non-market activities',
    meaning: 'Unpaid work at home is left out of GDP, so moving it to the market raises GDP without any more being done.',
    confused: 'Leisure',
    scenes: [
      'More families hire paid cooks instead of cooking at home; the same meals are eaten, but GDP rises.',
      'A parent gives up caring for a child at home and pays a crèche to do it; GDP rises although the care given is the same.',
    ],
  },
  {
    name: 'Distribution of income',
    meaning: 'GDP shows the total, not how it is shared; a rise that goes to a few may leave most people no better off.',
    confused: 'Change in population',
    scenes: [
      'GDP grows by 7% in a year, but almost all of the increase goes to the richest tenth of households.',
      'Two countries have the same GDP per head, but in one of them a small group earns most of the income.',
    ],
  },
  {
    name: 'Composition of output',
    meaning: 'GDP adds up all output alike, whether it raises living standards or not, such as weapons or repairs after a disaster.',
    confused: 'Harm from externalities',
    scenes: [
      'GDP rises because the government spends far more on weapons, while spending on schools and hospitals stays the same.',
      'After a flood, spending on rebuilding damaged houses raises GDP, though people are no better housed than before the flood.',
    ],
  },
  {
    name: 'Leisure',
    meaning: 'GDP ignores the value of free time, so longer working hours can raise GDP while people are worse off.',
    confused: 'Non-market activities',
    scenes: [
      'Workers put in much longer hours, so output rises, but they have far less rest and time with their families.',
      'A country’s GDP rises after the working week is lengthened from five days to six.',
    ],
  },
  {
    name: 'Change in population',
    meaning: 'Total GDP can rise while each person gets less, if the population grows faster than output.',
    confused: 'Distribution of income',
    scenes: [
      'GDP grows by 3% in a year while the population grows by 4%.',
      'A country’s total output doubles over twenty years, but its population more than doubles in the same time.',
    ],
  },
];

export const welfareScenarioTemplate = categoryTemplate({
  name: 'gdp-and-welfare',
  difficulty: 'medium',
  categories: WELFARE,
  ask: 'Which limitation of GDP as a measure of welfare does this show?',
  hint: 'Ask what GDP counts in the situation, and what it misses that matters to people.',
});

// ---------------------------------------------------------------- c9: difficulties of measurement

export const DIFFICULTIES: Category[] = [
  {
    name: 'Non-monetised transactions',
    meaning: 'Goods produced for own use or bartered pass through no market, so their value has to be imputed.',
    confused: 'Lack of reliable records',
    scenes: [
      'Many farm families in remote villages grow and eat their own food and swap goods with neighbours instead of paying in cash.',
      'In hill villages, carpenters are often paid in grain rather than money.',
    ],
  },
  {
    name: 'Double counting',
    meaning: 'Counting intermediate goods as well as the final goods that contain them overstates output.',
    confused: 'Valuing depreciation',
    scenes: [
      'A statistician adds up the sales of the steel mills and also the sales of the car makers who buy that steel.',
      'An estimate adds the value of the flour sold to bakeries to the value of the bread they sell.',
    ],
  },
  {
    name: 'Lack of reliable records',
    meaning: 'Small and self-employed producers keep few accounts, so their output and income must be estimated.',
    confused: 'Non-monetised transactions',
    scenes: [
      'Street vendors, small repair shops and self-employed workers keep no written accounts of what they sell or earn.',
      'Most small family businesses in a district do not keep books, so their income has to be guessed from surveys.',
    ],
  },
  {
    name: 'Illegal and hidden activities',
    meaning: 'Output deliberately kept from the authorities, such as cash dealings to avoid tax, is missed by the estimates.',
    confused: 'Lack of reliable records',
    scenes: [
      'Some businesses deal only in cash and report no sales so as to avoid paying tax.',
      'Smuggled goods are sold in local markets without any record reaching the authorities.',
    ],
  },
  {
    name: 'Valuing depreciation',
    meaning: 'Wear and tear of fixed capital is not a market transaction, so estimates of it, and of net product, are uncertain.',
    confused: 'Double counting',
    scenes: [
      'Firms differ in how much they set aside for the wear and tear of their machines, so the consumption of fixed capital is hard to estimate.',
      'The statistics office finds that machines of the same age are written off at very different rates by different firms.',
    ],
  },
  {
    name: 'Separating transfer payments',
    meaning: 'Payments received without a service in return must be kept out of factor incomes, which records do not always make clear.',
    confused: 'Double counting',
    scenes: [
      'Household surveys record pensions, scholarships and gifts from relatives together with wages and rent.',
      'Bank records of incoming payments do not show which receipts are wages and which are gifts or pensions.',
    ],
  },
];

export const measurementDifficultyTemplate = categoryTemplate({
  name: 'measurement-difficulty',
  difficulty: 'medium',
  categories: DIFFICULTIES,
  ask: 'Which difficulty in measuring national income does this show?',
  hint: 'Ask what makes the item hard to count correctly: no market, no records, hiding, counting twice, or estimating.',
});

// ---------------------------------------------------------------- c9: true or false on GDP and welfare

const WELFARE_FACTS: FixedTf[] = [
  {
    statement: 'A rise in GDP always means a rise in the welfare of the people.',
    answer: false,
    reason: 'GDP can rise while welfare does not, for example when the gain goes to a few, when pollution grows, or when the population grows faster.',
    mistake: 'Treated GDP as a measure of welfare.',
    why: 'GDP measures output, not how it is shared or what it costs in harm or leisure.',
  },
  {
    statement: 'GDP leaves out unpaid work done at home, such as a family member caring for children.',
    answer: true,
    reason: 'Unpaid household services are not sold in a market, so they are left out of GDP even though they add to welfare.',
    mistake: 'Thought all useful work is counted in GDP.',
    why: 'GDP counts mainly market output; unpaid household services are left out.',
  },
  {
    statement: 'Spending on cleaning up pollution is counted in GDP even though it only repairs harm already done.',
    answer: true,
    reason: 'The clean-up is paid-for output and is counted, while the harm from the pollution is not deducted.',
    mistake: 'Thought GDP deducts the cost of harm.',
    why: 'GDP adds up output; it makes no deduction for damage to the environment.',
  },
  {
    statement: 'Two countries with the same GDP must have the same standard of living.',
    answer: false,
    reason: 'Their populations, the sharing of income, the kinds of goods produced and the hours worked can all differ.',
    mistake: 'Compared welfare by total GDP alone.',
    why: 'Total GDP says nothing about population, distribution or what is produced.',
  },
  {
    statement: 'GDP per head can fall in a year in which GDP rises.',
    answer: true,
    reason: 'If the population grows faster than GDP, each person’s share falls.',
    mistake: 'Ignored population growth.',
    why: 'GDP per head divides GDP by the population.',
  },
  {
    statement: 'Longer working hours that raise output always make people better off.',
    answer: false,
    reason: 'GDP counts the extra output but not the leisure given up, so people can be worse off even though GDP rises.',
    mistake: 'Ignored the value of leisure.',
    why: 'Free time adds to welfare but has no price, so GDP leaves it out.',
  },
  {
    statement: 'A rise in GDP caused only by more spending on weapons may leave living standards unchanged.',
    answer: true,
    reason: 'GDP adds up all output alike; weapons add to GDP without adding to the goods and services people consume.',
    mistake: 'Thought every kind of output raises living standards equally.',
    why: 'The composition of output matters for welfare, but GDP does not weigh it.',
  },
  {
    statement: 'Rebuilding houses after a flood raises GDP even though people end up no better housed than before.',
    answer: true,
    reason: 'The rebuilding is new output and is counted, while the loss of the houses in the flood is not deducted.',
    mistake: 'Thought GDP deducts losses from disasters.',
    why: 'GDP counts production in the year; it does not subtract destruction.',
  },
  {
    statement: 'GDP takes account of the harm that factory smoke does to people’s health.',
    answer: false,
    reason: 'The factory’s output is counted at its market value, but the harm from the smoke has no price and is not deducted.',
    mistake: 'Thought GDP allows for externalities.',
    why: 'External costs fall on people outside the market and do not enter GDP.',
  },
  {
    statement: 'Hiring a paid cook in place of cooking at home raises GDP although the same meals are eaten.',
    answer: true,
    reason: 'The cook’s paid service is counted, while the unpaid cooking it replaces never was.',
    mistake: 'Thought unpaid household work is already in GDP.',
    why: 'Only the paid service enters GDP, so moving work to the market raises GDP.',
  },
  {
    statement: 'GDP per head is a better guide than total GDP to the average standard of living.',
    answer: true,
    reason: 'Dividing by the population allows for the number of people who share the output.',
    mistake: 'Preferred total GDP for comparing living standards.',
    why: 'A large country can have a large GDP and still a low income per person.',
  },
  {
    statement: 'GDP shows how income is shared among households.',
    answer: false,
    reason: 'GDP is a total; it says nothing about how income is divided between rich and poor.',
    mistake: 'Read a total as a measure of distribution.',
    why: 'Two economies with the same GDP can share it very differently.',
  },
];

export const tfWelfareTemplate: Template<TfQuestion> = tfTemplate({
  name: 'tf-welfare',
  conceptId: 'c9',
  difficulty: 'easy',
  items: fixedItems(WELFARE_FACTS),
  hints: ['GDP measures the market value of output; ask what it leaves out that matters to people.'],
  judge: (q) => fixedVerdict(WELFARE_FACTS, q),
});
