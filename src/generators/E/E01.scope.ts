/**
 * E01 templates on the scope of business economics: the operational (internal) issues a firm can
 * control, met with microeconomics (c6); the environmental (external) issues around it, studied with
 * macroeconomics (c7); and the basic business decisions (c8). The key confusion is taking a firm's
 * own response to an outside change for part of its environment, or the reverse.
 */
import {
  categoryTemplate,
  err,
  fixedMcqTemplate,
  pickTemplate,
  statementTemplate,
  tfStatementTemplate,
  type Category,
  type FixedMcq,
  type Sided,
  type Statement,
} from './E01.shared';

export const OPERATIONAL = 'Operational';
export const ENVIRONMENTAL = 'Environmental';

const OPERATIONAL_WHY = 'It arises inside the firm and the firm controls it, so it is an operational issue.';
const ENVIRONMENTAL_WHY = 'It arises in the economy around the firm and the firm cannot control it, so it is an environmental issue.';

// ---------------------------------------------------------------- c6 easy: internal or external?

export const ISSUE_ITEMS: Sided[] = [
  {
    text: 'Forecasting how many units of its own product the firm will sell next year',
    side: OPERATIONAL,
    why: `${OPERATIONAL_WHY} Demand forecasting uses microeconomics.`,
    mistake: 'Took a forecast of the firm’s own sales for an economy-wide condition.',
  },
  {
    text: 'Deciding the price of the firm’s new product',
    side: OPERATIONAL,
    why: `${OPERATIONAL_WHY} Pricing is a decision of the firm.`,
    mistake: 'Thought the firm’s own price is set by its environment.',
  },
  {
    text: 'Choosing how much raw material to keep in stock',
    side: OPERATIONAL,
    why: `${OPERATIONAL_WHY} Inventory management is in the firm’s own hands.`,
    mistake: 'Took a stock decision for an outside condition.',
  },
  {
    text: 'Choosing between two machines for a new production line',
    side: OPERATIONAL,
    why: `${OPERATIONAL_WHY} The choice of technique and investment is the firm’s.`,
    mistake: 'Took the firm’s own investment choice for part of its environment.',
  },
  {
    text: 'Working out which of the firm’s products earns the most profit',
    side: OPERATIONAL,
    why: `${OPERATIONAL_WHY} Profit analysis studies the firm’s own figures.`,
    mistake: 'Took the firm’s own profit analysis for an outside condition.',
  },
  {
    text: 'Deciding how much the firm should borrow to build a new plant',
    side: OPERATIONAL,
    why: 'How much to borrow is the firm’s own decision, an operational issue, even though the interest rate it pays is set outside the firm.',
    mistake: 'Thought any question involving borrowing is an environmental issue.',
    trap: true,
  },
  {
    text: 'A rise in the rate of inflation in the country',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} Inflation is a macroeconomic condition.`,
    mistake: 'Thought inflation is internal because it raises the firm’s costs.',
  },
  {
    text: 'A change in the government’s import duties',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} Trade policy is set by the government.`,
    mistake: 'Took a government policy for the firm’s own decision.',
  },
  {
    text: 'The rate of growth of national income',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} National income is an economy-wide total.`,
    mistake: 'Took the growth of the whole economy for the growth of the firm.',
  },
  {
    text: 'A change in the policy rate of the central bank',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} Monetary policy is decided by the central bank.`,
    mistake: 'Thought the cost of borrowing is an internal matter because the firm pays it.',
    trap: true,
  },
  {
    text: 'New labour laws passed by Parliament',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} Laws are made outside the firm.`,
    mistake: 'Took a change in the law for the firm’s own staffing decision.',
  },
  {
    text: 'Changing attitudes in society towards plastic packaging',
    side: ENVIRONMENTAL,
    why: `${ENVIRONMENTAL_WHY} Social values are part of the setting in which the firm works.`,
    mistake: 'Thought only economic conditions count as the firm’s environment.',
    trap: true,
  },
];

export const issueSideTemplate = pickTemplate({
  name: 'operational-or-environmental',
  conceptId: 'c6',
  difficulty: 'easy',
  asks: { [OPERATIONAL]: 'Which of these is an operational (internal) issue for the firm?', [ENVIRONMENTAL]: 'Which of these is an environmental (external) issue for the firm?' },
  leads: [
    (c) => `The business economist of a firm in ${c.town} lists four matters that need attention.`,
    () => 'The scope of business economics covers operational issues and environmental issues.',
    (c) => `${c.who} is sorting a firm’s concerns into internal and external ones.`,
  ],
  items: ISSUE_ITEMS,
  hints: ['Operational issues arise inside the firm and are under its control; environmental issues arise in the economy around it.'],
});

// ---------------------------------------------------------------- c6 medium: which microeconomic area?

export const DEMAND = 'Demand analysis and forecasting';
export const COST = 'Production and cost analysis';
export const INVENTORY = 'Inventory management';
export const PRICING = 'Market structure and pricing policies';
export const ALLOCATION = 'Resource allocation';
export const CAPITAL = 'Capital and investment decisions';
export const PROFIT = 'Profit analysis';
export const RISK = 'Risk and uncertainty analysis';

export const OPERATIONAL_AREAS: Category[] = [
  {
    name: DEMAND,
    meaning: 'Estimating what drives the demand for the firm’s product and how much it can expect to sell.',
    confused: PRICING,
    scenes: [
      'A soap maker wants to know how much its sales would change if household incomes in its markets rose, and how much it is likely to sell over the next two years.',
      'Before opening new outlets, a mobile phone retailer estimates next year’s sales in each district from past sales and the growth of population.',
    ],
  },
  {
    name: COST,
    meaning: 'Finding how output and costs change with the scale and method of production, so the firm can produce at the least cost.',
    confused: PROFIT,
    scenes: [
      'A cement company wants to know how its cost per tonne will change if it runs its kiln for a third shift.',
      'A garment unit compares its cost per shirt when it makes 2,000 shirts a month with its cost per shirt when it makes 5,000.',
    ],
  },
  {
    name: INVENTORY,
    meaning: 'Deciding how much raw material and finished stock to hold, balancing the cost of holding stock against the risk of running out.',
    confused: COST,
    scenes: [
      'A pharmacy chain wants to decide how many weeks’ supply of each medicine to keep in its warehouse.',
      'A biscuit factory runs short of flour in some months and has flour spoiling in others, and wants a rule for how much to keep.',
    ],
  },
  {
    name: PRICING,
    meaning: 'Understanding the kind of market the firm sells in and the competition it faces, and setting its prices to suit.',
    confused: DEMAND,
    scenes: [
      'A new airline must set its fares on a route where two large airlines already fly and closely match each other’s fares.',
      'A tea grower who sells at an auction alongside hundreds of other growers asks whether it can set its own price at all.',
    ],
  },
  {
    name: ALLOCATION,
    meaning: 'Dividing the firm’s limited money, machines and staff among competing uses to get the best result.',
    confused: CAPITAL,
    scenes: [
      'A firm making both fans and coolers has limited factory space and must decide how much of it to give to each product.',
      'A software firm has thirty engineers and three projects, and must decide how many engineers to put on each.',
    ],
  },
  {
    name: CAPITAL,
    meaning: 'Choosing which long-term projects to spend capital on, comparing their cost with the returns expected over the years.',
    confused: ALLOCATION,
    scenes: [
      'A hospital is choosing between buying a scanner that will serve for ten years and adding a new ward, and compares the returns each is expected to bring.',
      'A dairy weighs whether to spend ₹ 2 crore on a chilling plant whose savings will come in over many years.',
    ],
  },
  {
    name: PROFIT,
    meaning: 'Studying how costs, prices and the volume of sales affect profit, and planning for the profit the firm aims at.',
    confused: COST,
    scenes: [
      'A restaurant wants to know how many meals a month it must sell at its present prices to cover all its costs.',
      'A printing press asks which of its three services adds the most to its profit.',
    ],
  },
  {
    name: RISK,
    meaning: 'Allowing for the chance that the future differs from what is expected, so that decisions hold up when conditions change.',
    confused: DEMAND,
    scenes: [
      'A firm planning a new factory asks how its plan would fare if demand turned out 20% lower than forecast.',
      'An exporter weighs a contract that may become unprofitable if the price of its raw material swings sharply during the coming year.',
    ],
  },
];

export const operationalAreaTemplate = categoryTemplate({
  name: 'operational-area',
  conceptId: 'c6',
  difficulty: 'medium',
  categories: OPERATIONAL_AREAS,
  ask: 'Which area of business economics does this problem mainly fall in?',
  hint: 'Ask what the firm is trying to find out: future sales, cost at each output, how much stock, how to price against rivals, how to share out resources, which long-term project, what earns profit, or what if the future differs.',
});

// ---------------------------------------------------------------- c6 medium: true or false on the scope

export const SCOPE_TF: Statement[] = [
  {
    text: 'Demand forecasting is an operational issue of a firm, handled with the tools of microeconomics.',
    truth: true,
    reason: 'Forecasting the firm’s own sales is a matter inside the firm, and it uses microeconomic analysis of demand.',
    mistake: 'Thought demand forecasting is an environmental issue.',
    why: 'The firm’s own sales are an internal matter it plans for.',
  },
  {
    text: 'A change in the government’s tax policy is an environmental issue for a firm, because the firm cannot control it.',
    truth: true,
    reason: 'Tax policy is decided outside the firm, so it is part of the environment the firm must allow for.',
    mistake: 'Thought a tax the firm pays is an internal matter.',
    why: 'The firm pays the tax but does not decide it.',
  },
  {
    text: 'Deciding how much stock of raw materials to hold is part of the scope of business economics.',
    truth: true,
    reason: 'Inventory management is one of the operational issues that business economics deals with.',
    mistake: 'Thought stock decisions lie outside business economics.',
    why: 'Holding stock has costs and risks that economic analysis can weigh.',
  },
  {
    text: 'A firm must study its environment, because a decision that suits the firm may fail if the economy moves against it.',
    truth: true,
    reason: 'A slowdown, inflation or a change in policy can upset a plan that looked sound inside the firm.',
    mistake: 'Thought a firm can plan without regard to the economy around it.',
    why: 'The environment sets the conditions every internal decision must work in.',
  },
  {
    text: 'Inventory management is outside the scope of business economics, because it is a matter for the stores department.',
    truth: false,
    reason: 'Inventory management is an operational issue within the scope of business economics, because holding stock has costs and risks that must be weighed.',
    mistake: 'Thought inventory is only a clerical matter.',
    why: 'How much stock to hold is an economic decision.',
  },
  {
    text: 'Inflation in the economy is an operational issue, because it changes the firm’s costs.',
    truth: false,
    reason: 'Inflation arises in the economy as a whole and the firm cannot control it, so it is an environmental issue even though it affects the firm’s costs.',
    mistake: 'Thought anything that affects the firm’s costs is internal.',
    why: 'Whether an issue is operational depends on who controls it, not on whether it touches the firm.',
  },
  {
    text: 'The scope of business economics covers only the internal working of the firm.',
    truth: false,
    reason: 'It also covers the environmental issues, such as national income, prices, policy and social factors, that the firm must allow for.',
    mistake: 'Left environmental issues out of the scope.',
    why: 'Business economics uses macroeconomics to study the firm’s environment.',
  },
  {
    text: 'Choosing between two investment projects is an environmental issue, because the money is borrowed from banks.',
    truth: false,
    reason: 'Which project to invest in is the firm’s own decision, so it is an operational issue, wherever the money comes from.',
    mistake: 'Thought outside finance makes the investment decision external.',
    why: 'The firm chooses the project; the lender does not.',
  },
];

export const tfScopeTemplate = tfStatementTemplate({
  name: 'tf-scope',
  conceptId: 'c6',
  difficulty: 'medium',
  leads: [() => 'Here is a statement about the scope of business economics.', (c) => `${c.who} writes this sentence in a revision note on the scope of business economics.`],
  statements: SCOPE_TF,
  hints: ['Operational issues are inside the firm and under its control; environmental issues are in the economy around it. Business economics covers both.'],
});

// ---------------------------------------------------------------- c7 medium: which part of the environment?

export const SYSTEM = 'The economic system';
export const CYCLE = 'The stage of the business cycle';
export const TRENDS = 'Trends in national income, employment, prices, saving and investment';
export const POLICY = 'Government economic policies';
export const FINANCE = 'The working of the financial sector and capital market';
export const ORGANISATIONS = 'Socio-economic organisations';
export const SOCIAL = 'Social and political environment';

export const ENVIRONMENT_PARTS: Category[] = [
  {
    name: SYSTEM,
    meaning: 'Whether the country leaves decisions mainly to markets, to the state or to a mix of the two, which sets how freely a firm can act.',
    confused: POLICY,
    scenes: [
      'A company planning to invest in another country first asks whether that country leaves production mostly to private firms or mostly to the state.',
      'Firms in a country that is moving from state control of industry towards a mixed economy expect more freedom to choose their own output and prices.',
    ],
  },
  {
    name: CYCLE,
    meaning: 'Whether the economy is in a boom, a downturn, a slump or a recovery, which changes the demand for most products for a time.',
    confused: POLICY,
    alsoFits: [TRENDS],
    scenes: [
      'After two years of boom, a cement company asks whether the economy is now turning down into a recession.',
      'A truck maker studies whether the slump in the economy has reached its lowest point and a recovery is about to begin.',
    ],
  },
  {
    name: TRENDS,
    meaning: 'The economy-wide movement of output, jobs, the price level, saving and investment, which drives the demand for most products.',
    confused: POLICY,
    alsoFits: [CYCLE],
    scenes: [
      'A car maker cuts its sales plan after learning that the country’s output is expected to grow more slowly and unemployment is rising.',
      'A builder of houses notes that prices across the economy are rising fast and that households are saving less.',
    ],
  },
  {
    name: POLICY,
    meaning: 'The government’s economic policies, such as its industrial, competition, fiscal, foreign trade and globalisation policies, which change the rules and the costs for every firm.',
    confused: SYSTEM,
    scenes: [
      'A soft-drink company recalculates its prices after the government raises the tax on sugary drinks.',
      'A machine-tool maker revises its plans after the government announces an industrial policy that opens its industry to foreign firms.',
    ],
  },
  {
    name: FINANCE,
    meaning: 'How banks, stock markets and other lenders work, and how easily firms can raise funds from them.',
    confused: POLICY,
    scenes: [
      'A growing company studies how easily firms of its size can raise funds from banks and the stock market.',
      'A small manufacturer finds that banks have become slower and stricter in lending to all small firms, and wants to know whether this will last.',
    ],
  },
  {
    name: ORGANISATIONS,
    meaning: 'Bodies such as trade unions, producers’ and consumers’ associations and cooperatives, which bargain with firms and press their members’ interests.',
    confused: SOCIAL,
    scenes: [
      'A sugar mill learns that the cane growers of its district have formed a cooperative to sell their cane together.',
      'A textile firm expects harder wage talks now that workers across the industry have joined one union.',
    ],
  },
  {
    name: SOCIAL,
    meaning: 'Society’s values and attitudes and the stability of the political system, which shape what a firm can sell and how it must behave.',
    confused: POLICY,
    scenes: [
      'A packaged-food firm notices that more and more buyers refuse plastic packaging out of concern for the environment.',
      'A foreign investor delays building a factory until it is clear whether the country will have a stable government after the elections.',
    ],
  },
];

export const environmentPartTemplate = categoryTemplate({
  name: 'environment-part',
  conceptId: 'c7',
  difficulty: 'medium',
  categories: ENVIRONMENT_PARTS,
  ask: 'Which part of the firm’s environment is being studied here?',
  hint: 'Ask what is changing outside the firm: the kind of economy, the phase of boom or slump, economy-wide output and prices, a government policy, the lenders and markets for funds, organised groups such as unions, or society and politics.',
  // v2: the parts are the seven of the current treatment. Foreign trade is no longer a part of its own
  // (trade policy sits under government policies); the business cycle and socio-economic
  // organisations are added. The cycle and the economy-wide trends are never offered against each other.
  // v3: government policies are listed as in the current material (industrial, competition, fiscal,
  // foreign trade and globalisation).
  version: 3,
});

// ---------------------------------------------------------------- c7 complex: the outside change or the firm's response?

export const RESPONSE_ITEMS: Sided[] = [
  {
    text: 'The central bank raises its policy rate, making loans dearer for every borrower in the country.',
    side: ENVIRONMENTAL,
    why: 'A change in monetary policy happens outside the firm and applies to everyone, so it is part of the firm’s environment.',
    mistake: 'Thought a change in the cost of loans is internal because the firm borrows.',
  },
  {
    text: 'The government lowers the customs duty on imported machines.',
    side: ENVIRONMENTAL,
    why: 'Trade policy is decided by the government, outside the firm’s control.',
    mistake: 'Took a policy change for the firm’s own decision to buy machines.',
  },
  {
    text: 'The rate of inflation in the economy rises sharply over the year.',
    side: ENVIRONMENTAL,
    why: 'Inflation is an economy-wide condition that the firm cannot control.',
    mistake: 'Thought inflation is internal because it raises the firm’s costs.',
  },
  {
    text: 'Workers across the industry join a union that bargains for higher wages for all its members.',
    side: ENVIRONMENTAL,
    why: 'Trade unions are organisations in the firm’s social and economic environment; whether they form is not the firm’s decision.',
    mistake: 'Took the rise of a union across the industry for the firm’s own wage decision.',
    trap: true,
  },
  {
    text: 'Society turns against single-use plastic and new rules follow.',
    side: ENVIRONMENTAL,
    why: 'Social values and the laws that follow them are part of the firm’s environment.',
    mistake: 'Thought only economic changes are environmental.',
  },
  {
    text: 'Because loans have become dearer, the firm decides to put off buying a new machine.',
    side: OPERATIONAL,
    why: 'The dearer loans are environmental, but the decision to put off the purchase is the firm’s own investment decision.',
    mistake: 'Classed the firm’s own response as part of its environment because an outside change caused it.',
    trap: true,
  },
  {
    text: 'Because inflation is rising, the firm revises the price list of its own products.',
    side: OPERATIONAL,
    why: 'Inflation is environmental, but setting its own prices is the firm’s decision, an operational issue.',
    mistake: 'Classed the firm’s pricing decision as environmental because inflation prompted it.',
    trap: true,
  },
  {
    text: 'The firm estimates how many more units it could sell if it cut its price by 5%.',
    side: OPERATIONAL,
    why: 'Estimating the response of its own sales to its own price is demand analysis, an operational issue.',
    mistake: 'Took the firm’s own demand estimate for an outside condition.',
  },
  {
    text: 'The firm decides how much finished stock to keep in each of its warehouses.',
    side: OPERATIONAL,
    why: 'Inventory decisions are in the firm’s own hands, so they are operational.',
    mistake: 'Took an inventory decision for an outside condition.',
  },
  {
    text: 'The firm chooses whether to make a component itself or to buy it from a supplier.',
    side: OPERATIONAL,
    why: 'Choosing between making and buying is a production and cost decision of the firm.',
    mistake: 'Took the firm’s own sourcing decision for an outside condition.',
  },
];

export const responseTemplate = pickTemplate({
  name: 'change-or-response',
  conceptId: 'c7',
  difficulty: 'complex',
  asks: {
    [ENVIRONMENTAL]: 'Which of these is an environmental issue for the firm, rather than an operational one?',
    [OPERATIONAL]: 'Which of these is an operational issue for the firm, rather than an environmental one?',
  },
  leads: [
    (c) => `A manufacturer in ${c.town} reviews a busy year.`,
    (c) => `${c.who}, the business economist of a mid-sized firm, sorts the year’s events.`,
    () => 'A firm faces changes outside it and makes choices of its own.',
  ],
  items: RESPONSE_ITEMS,
  hints: [
    'Ask who controls it. A change in the economy around the firm is environmental; the firm’s own choice in response to that change is operational.',
  ],
});

// ---------------------------------------------------------------- c8 easy: which decision?

export const WHAT = 'What to produce';
export const HOW_MUCH = 'How much to produce';
export const HOW = 'How to produce';
export const PRICE = 'What price to charge';
export const INVEST = 'Whether and where to invest';
export const FINANCE_DECISION = 'How to finance';
export const PROMOTE = 'How to promote sales';

export const DECISIONS: Category[] = [
  {
    name: WHAT,
    meaning: 'Choosing which goods or services the firm will make or offer.',
    confused: HOW_MUCH,
    scenes: [
      'A furniture maker is deciding whether to add office chairs to its range of home furniture.',
      'A food company is choosing whether to start making breakfast cereals or frozen snacks.',
    ],
  },
  {
    name: HOW_MUCH,
    meaning: 'Fixing the level of output of a product for the coming period.',
    confused: WHAT,
    scenes: ['A fertiliser plant must fix how many tonnes to produce in the coming season.', 'A printing press decides how many copies of its new diary to print for next year.'],
  },
  {
    name: HOW,
    meaning: 'Choosing the technique of production and the mix of labour, machines and materials.',
    confused: INVEST,
    scenes: [
      'A brick kiln chooses between moulding bricks by hand and using a machine that needs fewer workers.',
      'A garment unit decides whether its cloth should be cut by skilled tailors or by an automatic cutting machine.',
    ],
  },
  {
    name: PRICE,
    meaning: 'Setting the price of the firm’s product in the light of its costs, its demand and its rivals.',
    confused: PROMOTE,
    scenes: ['A bakery must decide what to charge for a new multigrain loaf.', 'A coaching centre is fixing the fee for its new weekend course.'],
  },
  {
    name: INVEST,
    meaning: 'Deciding whether to commit capital to long-term assets such as plant and buildings, and to which project.',
    confused: FINANCE_DECISION,
    scenes: [
      'A textile mill is deciding whether to set up a new spinning unit that will last fifteen years.',
      'A hotel considers building twenty more rooms, which will pay for themselves only over several years.',
    ],
  },
  {
    name: FINANCE_DECISION,
    meaning: 'Choosing the sources of the funds the firm needs, such as owners’ capital, loans or past profits.',
    confused: INVEST,
    scenes: [
      'Having decided to build a warehouse, a trading company chooses between a bank loan and more capital from its owners.',
      'A small firm decides whether to pay for a delivery van it has chosen out of its past profits or with a loan.',
    ],
  },
  {
    name: PROMOTE,
    meaning: 'Choosing how to reach buyers, through advertising, publicity or dealers.',
    confused: PRICE,
    scenes: [
      'A shampoo maker weighs spending on television advertisements against giving away free samples in shops.',
      'A new bicycle brand decides between advertising on local radio and sponsoring school sports events.',
    ],
  },
];

export const decisionTemplate = categoryTemplate({
  name: 'decision-area',
  conceptId: 'c8',
  difficulty: 'easy',
  categories: DECISIONS,
  ask: 'Which business decision is the firm facing?',
  hint: 'Pin down what is being chosen: the product, the quantity, the method, the price, the project, the source of funds, or the way to reach buyers.',
});

// ---------------------------------------------------------------- c8 medium: statements about decision making

export const DECISION_STATEMENTS: Statement[] = [
  {
    text: 'Business decision making is choosing the best course of action from the alternatives open to the firm.',
    truth: true,
    reason: 'A decision means a choice, and the firm aims to pick the alternative that best meets its objectives.',
    mistake: 'Did not see decision making as a choice among alternatives.',
    why: 'Without alternatives there is nothing to decide.',
  },
  {
    text: 'A firm has to choose because its resources are limited and each can be put to more than one use.',
    truth: true,
    reason: 'Scarce resources with alternative uses force the firm to choose how to use them.',
    mistake: 'Did not connect business decisions with scarcity.',
    why: 'If resources were unlimited, the firm could do everything at once.',
  },
  {
    text: 'Most business decisions are taken under uncertainty, because they depend on future demand, costs and prices.',
    truth: true,
    reason: 'A decision taken today works out in a future that cannot be known for certain.',
    mistake: 'Thought business decisions are made with certain knowledge.',
    why: 'The future figures a decision depends on are only estimates.',
  },
  {
    text: 'Business economics helps decision making by supplying tools such as demand forecasting, cost analysis and the appraisal of investment.',
    truth: true,
    reason: 'These tools turn economic theory into figures a manager can compare when choosing.',
    mistake: 'Did not see how business economics helps decisions.',
    why: 'The tools of business economics are built for comparing alternatives.',
  },
  {
    text: 'Decisions on output, price and investment are linked, so a change in one usually affects the others.',
    truth: true,
    reason: 'The price chosen affects the quantity sold, which affects the output needed and the plant required.',
    mistake: 'Thought each business decision stands alone.',
    why: 'Price, output and capacity depend on one another.',
  },
  {
    text: 'A business decision arises only when the firm has a single course of action open to it.',
    truth: false,
    reason: 'A decision needs at least two alternatives; with a single course of action there is nothing to choose.',
    mistake: 'Did not see that a decision is a choice among alternatives.',
    why: 'Choice needs alternatives.',
  },
  {
    text: 'Once a firm has collected enough information, its decisions involve no uncertainty at all.',
    truth: false,
    reason: 'Information reduces uncertainty, but the future can still differ from every estimate, so risk always remains.',
    mistake: 'Thought information removes all uncertainty.',
    why: 'Nobody can know future demand, costs and prices for certain.',
  },
  {
    text: 'Decisions on price, output and investment are separate, so each can be taken without regard to the others.',
    truth: false,
    reason: 'They are linked: the price affects sales, sales decide the output, and output decides the plant needed.',
    mistake: 'Thought business decisions are independent of one another.',
    why: 'A change in price changes the quantity sold and so the output and capacity needed.',
  },
  {
    text: 'Business economics takes the decision for the manager, so no judgement is needed.',
    truth: false,
    reason: 'Business economics supplies analysis and tools; the manager still has to weigh risks and judge which alternative is best.',
    mistake: 'Thought the analysis decides by itself.',
    why: 'Applying analysis to a decision is an art that needs judgement.',
  },
  {
    text: 'A large firm has so many resources that it never needs to choose between uses.',
    truth: false,
    reason: 'Every firm’s resources are limited in relation to the uses it could put them to, so every firm must choose.',
    mistake: 'Thought scarcity applies only to small firms.',
    why: 'Scarcity is relative to the uses open to the firm, whatever its size.',
  },
];

export const decisionStatementTemplate = statementTemplate({
  name: 'decision-making-statements',
  conceptId: 'c8',
  difficulty: 'medium',
  leads: [
    (c) => `${c.who} is revising how business economics helps a firm decide.`,
    () => 'Read these statements about business decision making.',
    (c) => `At a training session for new managers in ${c.town}, four statements are put up for discussion.`,
  ],
  statements: DECISION_STATEMENTS,
  hints: ['A decision is a choice among alternatives, forced by scarcity, made under uncertainty, and helped by the tools of business economics.'],
  keyTexts: ['Once a firm has collected enough information, its decisions involve no uncertainty at all.'],
});

// ---------------------------------------------------------------- c8 complex: decisions and the analysis behind them

export const DECISION_CASES: FixedMcq[] = [
  {
    prompt: 'A two-wheeler company wants to decide how many scooters to produce next year. Which analysis should it rely on first?',
    correct: 'A forecast of the demand for its scooters',
    wrong: [
      err('An analysis of the sources of finance open to it', 'Mixed up the output decision with the financing decision.', 'How to finance comes after the firm knows what it plans to produce; the quantity to produce depends first on expected demand.', true),
      err('A study of the country’s exports and imports', 'Chose an environmental study for an internal decision.', 'Foreign trade may matter as background, but the output decision rests on the demand for the firm’s own scooters.'),
      err('A review of whether the country has a mixed economy', 'Chose a question about the economic system.', 'The economic system is part of the firm’s setting, not the basis for next year’s output.'),
    ],
    working: 'How much to produce depends on how much the firm expects to sell, so demand forecasting comes first.',
    explanation: 'The output decision is built on a demand forecast; finance, costs and the environment are brought in after that.',
  },
  {
    prompt:
      'A firm finds that at its present price it can sell more than it can make, while a rival with a similar product charges 15% more and still sells steadily. The firm cannot add capacity this year. Which decision area and tool fit the situation best?',
    correct: 'Pricing, using analysis of demand and of the competition it faces',
    wrong: [
      err('Investment, using appraisal of a new plant', 'Reached for an investment decision though capacity cannot be added this year.', 'With capacity fixed for the year, the open question is the price: demand at the present price exceeds what the firm can supply.', true),
      err('Financing, using a comparison of loans', 'Picked a financing question where no new funds are needed.', 'Nothing in the situation calls for new funds; the issue is the price of the present output.'),
      err('What to produce, using a study of social attitudes', 'Thought the firm should change its product.', 'The product sells well; the evidence points to a price that is too low.'),
    ],
    working: 'Demand exceeds the output the firm can make, and a rival sells steadily at a higher price, so the firm’s price is the decision to review.',
    explanation: 'This is a pricing decision, informed by demand analysis and by how the rival prices.',
  },
  {
    prompt:
      'A cotton mill can spin the same yarn, in the same quantity, with many workers and simple machines or with few workers and costly automatic machines. Wages in its region are low and borrowing is expensive. Other things being equal, which choice does business economics point to, and why?',
    correct: 'The technique that uses many workers, because it uses more of the cheaper factor and less of the costly one',
    wrong: [
      err('The automatic technique, because modern machines always cost less', 'Thought the most modern technique is always the cheapest.', 'The least-cost technique depends on the prices of the factors; with cheap labour and costly capital, the labour-intensive method is cheaper.', true),
      err('Either, because the choice of technique does not affect cost', 'Thought the technique does not change cost.', 'Different techniques use different amounts of labour and capital, so their costs differ when factor prices differ.'),
      err('Neither; the mill should change its product instead', 'Turned a question of how to produce into one of what to produce.', 'The mill is choosing a method for the same product.'),
    ],
    working: 'How to produce: compare the cost of each technique at the local prices of labour and capital.',
    explanation: 'The choice of technique depends on the relative prices of the factors; where labour is cheap and capital dear, the labour-intensive method costs less.',
  },
  {
    prompt: 'A company has already decided to build a new plant. It now has to choose between a bank loan at 11% a year and raising more capital from its shareholders. Which decision is it taking?',
    correct: 'How to finance the plant',
    wrong: [
      err('Whether to invest in the plant', 'Took the choice of funds for the decision to invest, which has already been taken.', 'The investment decision is made; the remaining choice is between sources of funds.', true),
      err('How much to produce', 'Took a financing choice for an output decision.', 'The choice is about where the money comes from, not about the level of output.'),
      err('What price to charge', 'Took a financing choice for a pricing decision.', 'Nothing is being priced; the company is choosing how to raise funds.'),
    ],
    working: 'Investment answers whether to build; financing answers where the money comes from.',
    explanation: 'Choosing between a loan and new capital is a financing decision.',
  },
  {
    prompt: 'A firm must choose between two projects, each costing ₹ 50 lakh. One is expected to return ₹ 9 lakh a year for ten years, the other ₹ 14 lakh a year for four years. Why does business economics treat this as a decision under uncertainty?',
    correct: 'The returns lie in the future and may differ from the estimates, so the choice must allow for risk as well as the expected figures.',
    wrong: [
      err('It is not uncertain, because the returns have been estimated.', 'Took an estimate for a certainty.', 'An estimate of future returns can turn out wrong; that is what uncertainty means.', true),
      err('Because the two projects cost the same, the choice is certain.', 'Thought equal costs remove uncertainty.', 'The uncertainty lies in the future returns, not in the cost paid now.'),
      err('Because investment decisions are environmental issues outside the firm’s control.', 'Took an investment decision for an environmental issue.', 'Which project to invest in is the firm’s own operational decision.'),
    ],
    working: 'Both projects pay back over future years, and nobody knows for certain what those years will bring.',
    explanation: 'Investment decisions rest on forecasts of future returns, so business economics weighs the risk that the forecasts are wrong.',
  },
];

export const decisionCaseTemplate = fixedMcqTemplate({
  name: 'decision-reasoning',
  conceptId: 'c8',
  difficulty: 'complex',
  items: DECISION_CASES,
  hint: 'Name what is being chosen first, then the analysis that informs that choice.',
  // v2: the cotton-mill item states that both techniques give the same output and that other things
  // are equal, which the least-cost answer depends on.
  version: 2,
});
