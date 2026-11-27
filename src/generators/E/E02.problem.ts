/**
 * E02 templates on scarcity and the basic problems: why a problem of choice exists at all (c1) and
 * the four questions every society must answer (c2). The key confusions are taking scarcity for a
 * small absolute quantity, and taking the mix of goods for the technique that makes them.
 */
import {
  categoryTemplate,
  err,
  fixedMcqTemplate,
  statementTemplate,
  termTemplate,
  tfStatementTemplate,
  type Category,
  type FixedMcq,
  type Statement,
  type Term,
} from './E01.shared';
import { own, stated } from './E02.shared';

// ---------------------------------------------------------------- c1 easy: terms

export const SCARCITY_TERMS: Term[] = [
  { term: 'Scarcity', definition: 'Resources are limited in relation to the wants they could satisfy.', confused: 'Alternative uses' },
  { term: 'Alternative uses', definition: 'One resource can serve several different purposes, so using it for one means not using it for another.', confused: 'Scarcity' },
  { term: 'Basic economic problems', definition: 'The questions of what to produce, how to produce, for whom to produce and what provision to make for economic growth.', confused: 'Economic system' },
  { term: 'Economic system', definition: 'The sum of the arrangements through which a society produces and distributes goods and services.', confused: 'Basic economic problems' },
  { term: 'Choice', definition: 'Deciding which wants to satisfy and which to leave unmet, because all cannot be met.', confused: 'Scarcity' },
];

export const scarcityTermTemplate = own(
  termTemplate({
    name: 'scarcity-term',
    conceptId: 'c1',
    difficulty: 'easy',
    terms: SCARCITY_TERMS,
    noun: 'term',
    hint: 'Scarcity is about resources set against wants; a system is the set of arrangements a society uses to deal with it.',
  }),
);

// ---------------------------------------------------------------- c1 medium: statements on scarcity

export const SCARCITY_STATEMENTS: Statement[] = [
  stated('In economics, scarcity is relative: it compares the resources available with the wants for them.', true, 'Scarcity is a comparison with wants, so a large stock can still be scarce.', 'Thought scarcity is measured by quantity alone.'),
  stated('Even a very rich country faces scarcity.', true, 'Its wants also run ahead of what its resources can provide, so it too must choose.', 'Thought wealth removes the need to choose.'),
  stated('Scarcity limits households, business firms and governments alike.', true, 'Each of them has limited means set against many demands on those means.', 'Thought some bodies are free of scarcity.'),
  stated('Money, time and machines are all resources that can be scarce.', true, 'Each is limited and each has more than one possible use.', 'Thought only natural resources can be scarce.'),
  stated('The scarcity of resources relative to wants is known as the central economic problem.', true, 'Every society faces it, and it divides into the four basic problems.', 'Did not know what the central economic problem is.'),
  stated('Capitalist, socialist and mixed economies all have to face scarcity.', true, 'The systems differ in how they answer the problem, not in whether they face it.', 'Thought one kind of system escapes scarcity.'),
  stated('The economic problem needs both limited resources and more than one use for them.', true, 'With unlimited resources or with only one use, no choice among uses would be left to make.', 'Thought limited quantity alone creates the problem of choice.'),
  stated('Scarcity is a problem of poor countries only.', false, 'Rich countries also have wants beyond their resources, so scarcity is universal.', 'Took scarcity for poverty.'),
  stated('Scarcity means that a good cannot be had at all.', false, 'A scarce good exists; it is simply not enough for all the wants for it.', 'Took scarcity for total absence.'),
  stated('Sharing income equally among all the people would end scarcity.', false, 'Equal shares change who gets the output, not how much can be produced against total wants.', 'Mixed up the distribution of income with the quantity of resources.'),
  stated('If everybody became very rich in money, scarcity would disappear.', false, 'More money does not create more land, labour or machines, so real resources still fall short of wants.', 'Took money for real resources.'),
  stated('The discovery of a new mineral deposit ends the economic problem for good.', false, 'It adds to one resource for a time, but resources remain limited against wants.', 'Thought more of one resource removes scarcity altogether.'),
  stated('Governments do not face scarcity because they can always raise more taxes.', false, 'A government’s money and the real resources it can command are limited, so it must choose too.', 'Thought governments stand outside scarcity.'),
];

export const scarcityStatementTemplate = own(
  statementTemplate({
    name: 'scarcity-statements',
    conceptId: 'c1',
    difficulty: 'medium',
    leads: [
      () => 'Scarcity is the starting point of economics.',
      (c) => `${c.who} is revising what economists mean by scarcity.`,
      (c) => `A college in ${c.town} is holding a discussion on why societies must choose.`,
    ],
    statements: SCARCITY_STATEMENTS,
    hints: ['Scarcity compares resources with wants. Ask whether the statement changes that comparison or only talks about money, wealth or sharing.'],
    keyTexts: ['Scarcity is a problem of poor countries only.', 'Even a very rich country faces scarcity.'],
  }),
);

// ---------------------------------------------------------------- c1 easy: true or false

export const SCARCITY_TF: Statement[] = [
  stated('If resources were unlimited, no economic problem would arise.', true, 'With unlimited resources every want could be met, so nothing would have to be chosen.', 'Did not see that the problem depends on resources being limited.'),
  stated('A socialist economy faces the same central problem as a capitalist economy.', true, 'Scarcity of resources against wants exists in every economic system.', 'Thought planning removes scarcity.'),
  stated('A large stock of a resource can still be scarce.', true, 'Scarcity depends on the stock compared with the wants for it, not on its size alone.', 'Measured scarcity by size alone.'),
  stated('Choice is forced on a society because it cannot satisfy every want.', true, 'Limited resources mean that meeting one want leaves another unmet.', 'Did not link scarcity to choice.'),
  stated('Scarcity means a resource is rare in nature.', false, 'Scarcity is relative to wants: even a common resource is scarce if wants exceed what is available.', 'Took scarcity to mean rarity.'),
  stated('Only firms have to make economic choices; households do not.', false, 'Households too have limited means set against many wants, so they also choose.', 'Thought only business faces scarcity.'),
  stated('The economic problem has been solved in developed countries.', false, 'Wants keep growing and resources stay limited there too, so the problem remains.', 'Thought development ends scarcity.'),
  stated('An economy with equal incomes has no economic problem.', false, 'Equal shares do not make resources sufficient for all wants.', 'Mixed up equality with plenty.'),
];

export const tfScarcityTemplate = own(
  tfStatementTemplate({
    name: 'tf-scarcity',
    conceptId: 'c1',
    difficulty: 'easy',
    leads: [() => 'Consider this statement on scarcity.', (c) => `${c.who} wrote this sentence in a class test.`],
    statements: SCARCITY_TF,
    hints: ['Compare resources with wants; ask whether the statement treats scarcity as a comparison.'],
  }),
);

// ---------------------------------------------------------------- c2 easy: which basic problem?

export const WHAT = 'What to produce?';
export const HOW = 'How to produce?';
export const FOR_WHOM = 'For whom to produce?';
export const GROWTH = 'What provision for economic growth?';

export const BASIC_PROBLEMS: Category[] = [
  {
    name: WHAT,
    meaning: 'Which goods and services to make, and how many units of each.',
    confused: HOW,
    scenes: [
      'A state has land for more sugarcane or more pulses next season, and must settle how much of each to grow.',
      'A town must settle how many clinics and how many playgrounds to build with the money and land it has.',
      'A country must settle how many buses and how many private cars its plants will turn out next year.',
      'A river valley can raise more fish or more rice, and its people must settle the quantity of each.',
    ],
  },
  {
    name: HOW,
    meaning: 'Which technique to use: more labour (labour-intensive) or more machines and capital (capital-intensive).',
    confused: WHAT,
    scenes: [
      'A road can be laid by hundreds of workers with hand tools or by a few workers with paving machines, and one method must be picked.',
      'Bricks can be moulded by hand or pressed by machine, and the maker must pick the method.',
      'A paddy crop can be planted by hand or with mechanical seeders, and the farmers must pick the method.',
      'A laundry can wash the same clothes with many staff or with a few staff and large automatic machines, and must pick the method.',
    ],
  },
  {
    name: FOR_WHOM,
    meaning: 'How the total output is shared out among the members of society.',
    confused: WHAT,
    scenes: [
      'A city has built 2,000 new flats and must settle how many go to poorer and how many to better-off families.',
      'A society asks what share of the national output should reach each group of its people.',
      'A limited stock of vaccine has been made, and a state must settle which groups of people receive it and how much.',
      'After a good harvest, a village must settle how the grain is shared among its families.',
    ],
  },
  {
    name: GROWTH,
    meaning: 'How much of current consumption to give up, through saving and investment, so that future capacity rises.',
    confused: WHAT,
    scenes: [
      'A country must settle how much of this year’s income to save and invest rather than consume, so that output can rise later.',
      'A village can eat all its grain now or keep part of it back as seed for a larger crop next year.',
      'A government weighs lower consumption today against greater productive capacity ten years from now.',
      'A state must settle how much to set aside now for future progress and how much to let people spend at once.',
    ],
  },
];

export const basicProblemTemplate = own(
  categoryTemplate({
    name: 'basic-problem',
    conceptId: 'c2',
    difficulty: 'easy',
    categories: BASIC_PROBLEMS,
    ask: 'Which basic economic problem is being faced here?',
    hint: 'Ask what is being settled: the goods, the technique, who receives the output, or how much of today is set aside for the future.',
  }),
);

// ---------------------------------------------------------------- c2 complex: reasoning

export const PROBLEM_CASES: FixedMcq[] = [
  {
    prompt: 'A country uses all its resources for current consumption, year after year, and saves and invests nothing. What is the likely result?',
    correct: 'Its productive capacity does not grow, so living standards stagnate and may later fall.',
    wrong: [
      err('Living standards keep rising, because consumption is at its highest possible level.', 'Thought high consumption today secures high living standards later.', 'Without saving and investment, capacity does not rise, so future living standards cannot rise either.', true),
      err('Its capacity grows on its own, because consumers’ spending builds new factories.', 'Thought consumption itself adds to capacity.', 'Capacity rises through investment, which needs part of current consumption to be given up.'),
      err('Scarcity disappears, because no resources are being kept back.', 'Thought spending everything removes scarcity.', 'Resources stay limited against wants however they are used.'),
    ],
    working: 'Provision for growth means giving up some consumption now. With no provision, future capacity stays where it is.',
    explanation: 'With no saving and investment, production capacity does not increase, so incomes stay stagnant and the standard of living may decline in future.',
  },
  {
    prompt: 'In a country, labour is plentiful and cheap, while capital is short and dear. If it wants the best use of its resources, how is it most likely to answer the question “how to produce?”',
    correct: 'With labour-intensive techniques, which use more of the relatively cheap factor.',
    wrong: [
      err('With capital-intensive techniques, because machines are always the most efficient method.', 'Thought the most modern method is always the best.', 'The best technique depends on the availability and relative prices of the factors; here capital is the dear factor.', true),
      err('With whichever technique consumers say they like most.', 'Mixed up “how to produce” with “what to produce”.', 'Consumers’ preferences decide which goods are made; the technique depends on the relative prices of factors.'),
      err('With whichever technique gives the workers the highest wage.', 'Mixed up “how to produce” with “for whom to produce”.', 'Wages shape the sharing of output; the technique is chosen for the best use of resources.'),
    ],
    working: 'The choice of technique depends on factor availability and relative factor prices. Labour is the relatively cheap factor here, so techniques that use more labour make the best use of resources.',
    explanation: 'A labour-surplus country makes the best use of its resources through labour-intensive techniques.',
  },
  {
    prompt: 'A country has more capital than it can use, and capital is relatively cheap, while labour is relatively dear. If it wants the best use of its resources, how is it most likely to answer the question “how to produce?”',
    correct: 'With capital-intensive techniques, which use more of the relatively cheap factor.',
    wrong: [
      err('With labour-intensive techniques, because jobs must always be created.', 'Thought labour-intensive techniques are right everywhere.', 'The technique follows relative factor prices; here labour is the dear factor.', true),
      err('With whichever technique uses the least of both factors, since factor prices do not matter.', 'Ignored relative factor prices.', 'Relative prices are what make one factor cheaper to use than the other.'),
      err('With whichever goods the planners rank highest.', 'Mixed up “how to produce” with “what to produce”.', 'Ranking goods settles what to make, not the technique for making them.'),
    ],
    working: 'Capital is the relatively cheap factor here, so techniques that use more capital make the best use of resources.',
    explanation: 'A capital-surplus country, where capital is relatively cheap, chooses capital-intensive techniques.',
  },
  {
    prompt: 'A village has a spring that gives far more water than all its people and farms can ever use. Does an economic problem arise over this water?',
    correct: 'No: the water is not scarce relative to the wants for it, so no choice has to be made.',
    wrong: [
      err('Yes: water is a vital resource, so every use of it is an economic problem.', 'Thought importance makes a resource scarce.', 'A resource is scarce only if it falls short of the wants for it, however vital it is.', true),
      err('Yes: the villagers still have to decide who gets the water.', 'Applied “for whom” where nothing has to be rationed.', 'When all wants can be met in full, nobody’s share has to be cut.'),
      err('Yes: every resource in nature is scarce by definition.', 'Thought scarcity is automatic.', 'Scarcity is a comparison with wants, and here wants are fully met.'),
    ],
    working: 'The economic problem needs resources that fall short of wants. Here the water exceeds every want for it.',
    explanation: 'With no shortfall against wants there is nothing to choose, so no economic problem arises over this water.',
  },
  {
    prompt: 'A planning team has decided which goods to make, in what quantities and by which techniques. Which basic problems are still open?',
    correct: 'Who gets the output, and how much is set aside for economic growth.',
    wrong: [
      err('None: once the goods and techniques are fixed, the economic problem is over.', 'Thought the economic problem is only about production.', 'Deciding output leaves open its sharing and the provision for the future.', true),
      err('Only which goods to make, because that is the one problem that can never be settled.', 'Went back to a problem the team has already settled.', 'The question says the goods and quantities are decided.'),
      err('Only how to produce, because techniques must be chosen again once goods are chosen.', 'Went back to a problem the team has already settled.', 'The question says the techniques are decided.'),
    ],
    working: 'Four problems: what, how, for whom, and provision for growth. The first two are settled, so the last two remain.',
    explanation: 'What and how are settled; for whom and the provision for economic growth are still open.',
  },
];

export const problemCaseTemplate = own(
  fixedMcqTemplate({
    name: 'basic-problems-reasoning',
    conceptId: 'c2',
    difficulty: 'complex',
    items: PROBLEM_CASES,
    hint: 'Recall the four problems, and what each depends on: wants for goods, relative factor prices, shares of output, and saving and investment.',
  }),
);
