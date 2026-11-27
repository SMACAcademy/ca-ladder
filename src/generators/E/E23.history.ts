/**
 * E23 banks from the past to the end of the control era: the early economy and ancient thought (c1),
 * the colonial impact (c2), planning after independence (c3), and the green revolution and the
 * controls that followed (c4). Dates and figures here are historic, so they stay literal.
 */
import { err } from '../shared/objective';
import { fixedMcqTemplate, pickTemplate, statementTemplate, termTemplate, tfStatementTemplate } from './E01.shared';
import type { FixedMcq, Sided, Statement, Term } from './E01.shared';
import { own } from './E23.shared';

// ---------------------------------------------------------------- c1 easy: terms

export const ANCIENT_TERMS: Term[] = [
  { term: 'Arthashastra', definition: 'The ancient Indian work on statecraft and economic policy attributed to Kautilya.', confused: 'Artha' },
  { term: 'Artha', definition: 'Material well-being in the widest sense, of which wealth is only a part.', confused: 'Arthashastra' },
  { term: 'The seven elements of the state', definition: 'King, ministers, farmland, forts, treasury, army and allies, which together preserve the good of the people.', confused: 'Fair and simple taxation' },
  { term: 'Fair and simple taxation', definition: 'Taxes that are just to all, fall alike on private and state concerns, and can be understood by the subjects.', confused: 'The seven elements of the state' },
  { term: 'Self-sufficient village', definition: 'A rural unit that met most of its own needs, with farming joined to a simple division of labour.', confused: 'Trading city' },
  { term: 'Trading city', definition: 'An urban centre of commerce, pilgrimage and administration, offering more varied occupations than the countryside.', confused: 'Self-sufficient village' },
];

export const ancientTermTemplate = own(
  termTemplate({
    name: 'ancient-terms',
    conceptId: 'c1',
    difficulty: 'easy',
    terms: ANCIENT_TERMS,
    noun: 'idea of the early Indian economy',
    hint: 'Separate the work itself from the ideas in it, and the village from the city.',
  }),
);

// ---------------------------------------------------------------- c1 easy: true or false

export const EARLY_TF: Statement[] = [
  {
    text: 'From about the first to the seventeenth century AD, India is believed to have had the largest economy in the world.',
    truth: true,
    reason: 'It was prosperous and self-reliant, and is believed to have held between a quarter and a third of the wealth of the world.',
    mistake: 'Did not know how large the early Indian economy was.',
    why: 'Before colonial rule, India is believed to have led the world economy.',
  },
  {
    text: 'Farming was the main livelihood in early India, but skilled artisans also sold fine goods to world markets.',
    truth: true,
    reason: 'Agriculture dominated, and craftsmen made textiles and handicrafts of high quality for buyers abroad.',
    mistake: 'Thought early India had farming alone.',
    why: 'Its textiles and handicrafts were sold worldwide.',
  },
  {
    text: 'In the Arthashastra, artha covers the material well-being of people, not wealth alone.',
    truth: true,
    reason: 'Artha takes in all that sustains people, chiefly wealth and then land, so it is wider than wealth.',
    mistake: 'Took artha to mean money alone.',
    why: 'The word is wider than wealth.',
  },
  {
    text: 'Kautilya linked a strong treasury to good farming.',
    truth: true,
    reason: 'The work stresses the productive use of land, because abundant harvests fill the treasury of the state.',
    mistake: 'Did not connect the harvest with state revenue.',
    why: 'Harvests fed the treasury.',
  },
  {
    text: 'Early India exported no manufactured goods.',
    truth: false,
    reason: 'Indian textiles and handicrafts of high quality were sold in markets around the world.',
    mistake: 'Read back the colonial pattern of trade into the earlier period.',
    why: 'India became an exporter of raw materials only under British rule.',
  },
  {
    text: 'The Arthashastra deals with religion and has no bearing on economic policy.',
    truth: false,
    reason: 'It is a broad work on statecraft that covers economics, politics, diplomacy, military strategy and the function of the state.',
    mistake: 'Did not know the subject of the work.',
    why: 'Economic policy is one of its main subjects.',
  },
  {
    text: 'Kautilya held that a ruler’s own wishes come before the good of the subjects.',
    truth: false,
    reason: 'True kingship, in that account, means putting the good of the people above the ruler’s own desires.',
    mistake: 'Reversed the idea of kingship.',
    why: 'The ruler’s policies were to serve the greatest good of the subjects.',
  },
  {
    text: 'Cities in early India were places of worship only.',
    truth: false,
    reason: 'They were centres of commerce and administration as well as pilgrimage, and they offered varied trades.',
    mistake: 'Gave cities a single function.',
    why: 'Trade and administration also centred on them.',
  },
];

export const tfEarlyTemplate = own(
  tfStatementTemplate({
    name: 'tf-early-economy',
    conceptId: 'c1',
    difficulty: 'easy',
    leads: [(c) => `${c.who} is checking a note on India before British rule.`, () => 'Consider this statement.'],
    statements: EARLY_TF,
    hints: ['Early India was prosperous, had skilled crafts as well as farming, and had a body of economic thought of its own.'],
  }),
);

// ---------------------------------------------------------------- c2 easy: causes and consequences

export const MANUFACTURES = 'manufactures';
export const FARMING = 'farming';

const FARM_SLIP = 'Took a result on the farm for a cause of the fall of manufactures.';
const MAKER_SLIP = 'Took a cause of the fall of manufactures for a result on the farm.';

export const COLONIAL_ITEMS: Sided[] = [
  { text: 'Heavy duties on finished goods leaving India', side: MANUFACTURES, why: 'They made Indian goods dearer abroad, so these makers lost their foreign buyers.', mistake: MAKER_SLIP, trap: true },
  { text: 'Light duties on goods entering India from Britain', side: MANUFACTURES, why: 'They made British goods cheap in India, so local makers lost their home buyers.', mistake: MAKER_SLIP },
  { text: 'Competition from cheap machine-made imports', side: MANUFACTURES, why: 'Hand-made goods could not match the price of factory goods.', mistake: MAKER_SLIP },
  { text: 'A shift of Indian tastes towards foreign goods', side: MANUFACTURES, why: 'Home demand for local products fell as buyers turned to foreign goods.', mistake: MAKER_SLIP },
  { text: 'Subdivision and fragmentation of holdings', side: FARMING, why: 'More people had to live on the same land, so plots became smaller.', mistake: FARM_SLIP, trap: true },
  { text: 'Excessive rents demanded by zamindars', side: FARMING, why: 'Crowding on the land raised the demand for tenancy, and zamindars used it to extract more.', mistake: FARM_SLIP },
  { text: 'Heavy debt owed to moneylenders', side: FARMING, why: 'Poor cultivators fell into the hands of exploitative moneylenders.', mistake: FARM_SLIP },
  { text: 'Absentee landlords who neglected productivity', side: FARMING, why: 'Owners took rent from a distance and put little into the land.', mistake: FARM_SLIP },
];

export const colonialPickTemplate = own(
  pickTemplate({
    name: 'colonial-effects',
    conceptId: 'c2',
    difficulty: 'easy',
    asks: {
      [MANUFACTURES]: 'Which of these helped to bring down Indian manufactures under British rule?',
      [FARMING]: 'Which of these was a consequence seen in Indian farming under British rule?',
    },
    leads: [(c) => `${c.who} is revising the colonial period for a test in ${c.town}.`, () => 'Think about the Indian economy between 1757 and 1947.'],
    items: COLONIAL_ITEMS,
    hints: ['First the craft and manufacturing base fell, and then the displaced people crowded on to the land.'],
  }),
);

// ---------------------------------------------------------------- c2 medium: statements

export const COLONIAL_STATEMENTS: Statement[] = [
  {
    text: 'The Industrial Revolution made Britain look to India for raw materials and for markets for finished goods.',
    truth: true,
    reason: 'Rising factory output in Britain needed more inputs and more buyers.',
    mistake: 'Did not link British industry with colonial trade.',
    why: 'Output in Britain drove the new pattern of trade.',
  },
  {
    text: 'Under British rule, India changed from an exporter of manufactures to an exporter of raw materials.',
    truth: true,
    reason: 'The nature of its foreign trade was virtually reversed.',
    mistake: 'Did not know that the pattern of trade was reversed.',
    why: 'Finished goods came to be imported and raw materials exported.',
  },
  {
    text: 'British rule had two stages: the East India Company from 1757 to 1858, and the British government from 1858 to 1947.',
    truth: true,
    reason: 'Those are the two sub-periods of colonial rule.',
    mistake: 'Did not know the two stages of British rule.',
    why: 'Company rule came first and direct rule followed.',
  },
  {
    text: 'Modern factory production in India began to grow only around the middle of the nineteenth century.',
    truth: true,
    reason: 'There was no factory-based production in India before 1850.',
    mistake: 'Dated factories too early.',
    why: 'Modern enterprises date from the mid-nineteenth century.',
  },
  {
    text: 'Cotton and jute mills grew strongly under British rule, while producer goods industries lagged.',
    truth: true,
    reason: 'The growth of modern industry was lopsided: consumer-type mills expanded, and capital-type industries did not.',
    mistake: 'Thought all industries grew alike.',
    why: 'Growth was concentrated in a few industries.',
  },
  {
    text: 'Even in 1946, large-scale manufacturing was only about 7 per cent of net domestic product.',
    truth: true,
    reason: 'Industrial growth was too small to change the structure of the economy.',
    mistake: 'Overestimated colonial industrialisation.',
    why: 'The share stayed very small up to the end of British rule.',
  },
  {
    text: 'Britain taxed finished goods leaving India lightly and its own goods entering India heavily.',
    truth: false,
    reason: 'It was the other way round: Indian exports of finished goods faced heavy duties and imports faced light ones.',
    mistake: 'Reversed the two duties.',
    why: 'Discriminatory tariffs worked against Indian makers on both sides.',
  },
  {
    text: 'British policy actively built up producer goods industries in India.',
    truth: false,
    reason: 'English producers pressed for policies that discouraged Indian industries likely to compete with them.',
    mistake: 'Took the growth of a few mills for support to heavy industry.',
    why: 'Producer goods industries lagged for this reason.',
  },
  {
    text: 'The fall of handicrafts moved workers out of farming and into factories.',
    truth: false,
    reason: 'Displaced artisans found no other work and had to depend on agriculture, which raised the pressure on land.',
    mistake: 'Reversed the movement of workers.',
    why: 'Factory employment was tiny, so people went to the land.',
  },
  {
    text: 'By 1947, industry had transformed the economic structure of India.',
    truth: false,
    reason: 'Industrial growth did not bring a general transformation, and factory employment stayed a very small share of the population.',
    mistake: 'Took the success of a few mills for a transformation.',
    why: 'Agriculture still dominated the economy at independence.',
  },
  {
    text: 'The zamindari system gave tenants secure holdings at low rents.',
    truth: false,
    reason: 'Zamindars used the crowding on the land to extract high rents, and their interests lay in keeping British rule in place.',
    mistake: 'Took zamindars for protectors of tenants.',
    why: 'The system worked against cultivators.',
  },
];

export const colonialStatementTemplate = own(
  statementTemplate({
    name: 'colonial-statements',
    conceptId: 'c2',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is summing up the economy under British rule.`, (c) => `A history club in ${c.town} is discussing colonial India.`, () => 'Read these statements about the colonial economy.'],
    statements: COLONIAL_STATEMENTS,
    hints: ['Colonial policy served British producers; a few mills grew, while crafts fell and farming suffered.'],
    keyTexts: ['Britain taxed finished goods leaving India lightly and its own goods entering India heavily.', 'The fall of handicrafts moved workers out of farming and into factories.'],
  }),
);

// ---------------------------------------------------------------- c2 complex: reasoning

export const COLONIAL_CASES: FixedMcq[] = [
  {
    prompt: 'Under British rule, a weaver loses work when cheap mill cloth arrives from abroad. There is no factory nearby and no other trade to enter. What is the likely chain of events?',
    correct: 'The weaver turns to farm work, which adds to the pressure on land, shrinks holdings and lowers productivity.',
    wrong: [
      err('The weaver joins a factory, because new factories absorbed the artisans who lost their work.', 'Assumed factories took in the displaced artisans.', 'Factory employment stayed a tiny share of the population, so most had to fall back on the land.', true),
      err('The weaver sells more abroad, because Indian cloth faced low duties on leaving the country.', 'Reversed the duty on Indian finished goods.', 'Indian finished goods faced heavy duties, so foreign sales were falling.'),
      err('The weaver’s income recovers at once, because home buyers refused foreign goods.', 'Ignored the change in tastes.', 'Many Indian buyers moved towards imported goods, which made matters worse.'),
    ],
    working: 'Crafts fall, alternatives are absent, and people crowd on to the land. Then holdings shrink and productivity falls.',
    explanation: 'The loss of crafts was felt on the farm: overcrowding, subdivision, subsistence farming and poverty.',
  },
  {
    prompt: 'A colonial government puts a high duty on finished cloth leaving India and a low duty on British cloth entering India. What happens to Indian makers?',
    correct: 'Their goods become dearer abroad and foreign goods become cheaper at home, so they lose both markets.',
    wrong: [
      err('They lose the foreign market but keep the home market untouched.', 'Saw only the duty on exports.', 'The low duty on imports also cheapened British cloth inside India.', true),
      err('They gain abroad, because a duty raises what they earn on each piece.', 'Thought the seller keeps the duty.', 'A duty adds to the price paid by the buyer and goes to the government.'),
      err('They gain at home, because the low duty makes British cloth dearer.', 'Read a low duty as a high one.', 'A low duty keeps the imported cloth cheap.'),
    ],
    working: 'The high export duty hits sales abroad, and the low import duty hits sales at home.',
    explanation: 'Discriminatory tariffs took away the competitiveness of Indian goods in both markets.',
  },
  {
    prompt: 'By the early twentieth century, Indian cotton and jute mills were doing well in world markets. Why did this still not transform the economy?',
    correct: 'Growth was narrow: producer goods lagged, and factories employed only a tiny share of the people.',
    wrong: [
      err('Because there was no modern industry at all in colonial India.', 'Denied the growth that did occur.', 'Modern mills did grow, and some reached global standards.', true),
      err('Because cotton and jute goods could not compete abroad.', 'Missed the success of these mills.', 'They were competitive; the trouble was that they were few.'),
      err('Because all modern industry was owned by the state.', 'Read later public-sector policy back into the colonial period.', 'State ownership of industry is not the reason; the growth itself was narrow.'),
    ],
    working: 'A few strong mills cannot change the structure of an economy when most people remain on the land.',
    explanation: 'Modern industry in the colonial period grew, but it was lopsided and too small to change the economy as a whole.',
  },
  {
    prompt: 'With no other work available, more and more people in a colonial district want land on tenancy. What is the zamindar of the area most likely to do?',
    correct: 'Raise rents and other payments, because the demand for land has gone up.',
    wrong: [
      err('Spend on raising productivity, because rent depends on a good harvest.', 'Thought landlords invested in the land.', 'Absentee landlordism meant little was spent on the productivity of land.', true),
      err('Lower rents to keep the tenants content.', 'Reversed the effect of higher demand for land.', 'More tenants competing for land gives the zamindar the upper hand.'),
      err('Give the land to the tenants, since they have no other work.', 'Took the zamindar for a land reformer.', 'The system created a class whose interest lay in keeping things as they were.'),
    ],
    working: 'Excess demand for tenancy gives the owner the power to extract more.',
    explanation: 'Pressure on land let zamindars extract excessive rents, which was part of the collapse of agriculture.',
  },
  {
    prompt: 'Why did producer goods industries show so little growth in colonial India, while some mills grew?',
    correct: 'English producers influenced policy to discourage Indian industries likely to compete with them.',
    wrong: [
      err('Indian law forbade all factories until independence.', 'Thought all factories were banned.', 'Factories did exist, as the cotton and jute mills show.', true),
      err('India already made all the machinery it needed.', 'Reversed the shortage.', 'India lacked a strong producer goods base.'),
      err('Producer goods have no use in an industrial economy.', 'Did not see the role of producer goods.', 'Machinery and basic inputs are the base of a wider industrial structure.'),
    ],
    working: 'The lag came from policy shaped by those who feared competition.',
    explanation: 'Pressure from English producers on policy is the most important reason given for the lag in producer goods.',
  },
];

export const colonialCaseTemplate = own(
  fixedMcqTemplate({
    name: 'colonial-reasoning',
    conceptId: 'c2',
    difficulty: 'complex',
    items: COLONIAL_CASES,
    hint: 'Follow the chain from policy to the craftsman, and from the craftsman to the land.',
  }),
);

// ---------------------------------------------------------------- c3 easy: terms

export const PLANNING_TERMS: Term[] = [
  { term: 'Industrial Policy Resolution, 1948', definition: 'Gave the state strategic areas such as atomic energy, arms and railways, and placed private industry under licensing.', confused: 'Industrial Policy Resolution, 1956' },
  { term: 'Industrial Policy Resolution, 1956', definition: 'Greatly widened the scope of the public sector, which dampened private initiative.', confused: 'Industrial Policy Resolution, 1948' },
  { term: 'Planning Commission', definition: 'The body that drew up, carried out and monitored the five-year plans.', confused: 'Nehruvian model' },
  { term: 'Nehruvian model', definition: 'Industrialisation directed by the state, with heavy industry and social and economic redistribution.', confused: 'Gandhian approach' },
  { term: 'Gandhian approach', definition: 'Stress on small-scale and cottage industry and on village republics.', confused: 'Nehruvian model' },
  { term: 'Hindu growth rate', definition: 'A name for the modest average growth of about 3.5 per cent a year from 1950 to 1980.', confused: 'Mixed economy' },
  { term: 'Mixed economy', definition: 'An economy in which private firms carry on, while the state plans, licenses and runs key industries.', confused: 'Nehruvian model' },
];

export const planningTermTemplate = own(
  termTemplate({
    name: 'planning-terms',
    conceptId: 'c3',
    difficulty: 'easy',
    terms: PLANNING_TERMS,
    noun: 'idea of the planning era',
    hint: 'Keep the two Industrial Policy Resolutions apart: the later one went much further in favour of the public sector.',
  }),
);

// ---------------------------------------------------------------- c3 medium: statements

export const PLANNING_STATEMENTS: Statement[] = [
  {
    text: 'In 1951, literacy was just above 18 per cent and life expectancy about 32 years, so India was poor in human capital as well as income.',
    truth: true,
    reason: 'Poverty at independence went beyond income: people lacked education and health too.',
    mistake: 'Thought poverty at independence was a matter of income alone.',
    why: 'Human capital was also very low.',
  },
  {
    text: 'Early planning sought rapid growth together with equity and distributive justice.',
    truth: true,
    reason: 'Planned development on socialistic lines had both aims.',
    mistake: 'Left out one of the aims.',
    why: 'Growth and equity were to go together.',
  },
  {
    text: 'In the first decade and a half of planning, the thrust was on capital goods such as dams, power plants and heavy industry.',
    truth: true,
    reason: 'Capital-intensive projects came ahead of consumer goods.',
    mistake: 'Did not know the priority of the early plans.',
    why: 'Heavy industry was at the centre of the strategy.',
  },
  {
    text: 'India’s trade and foreign investment policies were fairly open until the late 1950s.',
    truth: true,
    reason: 'A balance of payments crisis in 1958 led to tighter controls, and comprehensive import controls lasted until 1966.',
    mistake: 'Thought controls were tight from the first day.',
    why: 'The tightening followed the crisis of 1958.',
  },
  {
    text: 'India’s planned economy was mixed: private firms carried on, while the state planned, licensed and ran key industries.',
    truth: true,
    reason: 'The state gave the direction, and the private sector worked under licensing.',
    mistake: 'Thought the state owned everything.',
    why: 'The private sector continued within the plan.',
  },
  {
    text: 'Policy in the 1950s drew on two philosophies: Nehru’s stress on heavy industry and Gandhi’s on cottage industry and villages.',
    truth: true,
    reason: 'Both influenced policy in that decade.',
    mistake: 'Knew only one of the two philosophies.',
    why: 'The two ran side by side.',
  },
  {
    text: 'The Industrial Policy Resolution of 1956 narrowed the public sector and freed private enterprise.',
    truth: false,
    reason: 'It greatly enlarged the scope of the public sector, and private investment was discouraged as a result.',
    mistake: 'Reversed the direction of the 1956 Resolution.',
    why: 'Its guiding idea was the expansion of the public sector.',
  },
  {
    text: 'The Planning Commission was set up to fix bank interest rates.',
    truth: false,
    reason: 'Its work was to plan development through the five-year plans.',
    mistake: 'Confused planning with monetary control.',
    why: 'Interest rates were not its task.',
  },
  {
    text: 'Growth averaged about 7 per cent a year from 1950 to 1980.',
    truth: false,
    reason: 'The average was a modest 3.5 per cent or so, often called the Hindu growth rate.',
    mistake: 'Took a post-reform growth rate for the early decades.',
    why: 'Growth in those decades was about half that.',
  },
  {
    text: 'The early plans put consumer goods ahead of capital goods.',
    truth: false,
    reason: 'The thrust was on capital goods and capital-intensive projects.',
    mistake: 'Reversed the priority of the early plans.',
    why: 'Dams, power and heavy industry came first.',
  },
  {
    text: 'After independence, the direction of the economy was left wholly to private firms and markets.',
    truth: false,
    reason: 'Centralised planning and state direction were at the core of the strategy.',
    mistake: 'Read the post-1991 approach back into the 1950s.',
    why: 'The state led, and the market was not left to itself.',
  },
];

export const planningStatementTemplate = own(
  statementTemplate({
    name: 'planning-statements',
    conceptId: 'c3',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is writing notes on the first decades after independence.`, (c) => `A study circle in ${c.town} is discussing the planning era.`, () => 'Read these statements about India after independence.'],
    statements: PLANNING_STATEMENTS,
    hints: ['The state led through planning, heavy industry came first, and growth stayed modest.'],
    keyTexts: ['The Industrial Policy Resolution of 1956 narrowed the public sector and freed private enterprise.'],
  }),
);

// ---------------------------------------------------------------- c4 medium: statements

export const CONTROL_STATEMENTS: Statement[] = [
  {
    text: 'After the droughts of 1966 and 1967, India had to rely on food aid from the United States under PL 480.',
    truth: true,
    reason: 'Failed monsoons brought a serious food problem, which made productivity the first priority.',
    mistake: 'Did not know about the food crisis of the 1960s.',
    why: 'Food aid filled the gap in those years.',
  },
  {
    text: 'The green revolution rested on high-yielding seeds with intensive use of water, fertiliser and pesticides.',
    truth: true,
    reason: 'It was a technological change in farming that raised productivity, wheat above all.',
    mistake: 'Did not know what the green revolution consisted of.',
    why: 'New farm technology was its core.',
  },
  {
    text: 'Before the green revolution, farm policy relied on institutional change such as land reform and cooperatives.',
    truth: true,
    reason: 'These measures had only modest success, and little attention went to research and irrigation.',
    mistake: 'Dated the technological approach too early.',
    why: 'The institutional model came first.',
  },
  {
    text: 'Fourteen banks were nationalised in 1969, and six more in 1980.',
    truth: true,
    reason: 'These were part of a wave of state intervention.',
    mistake: 'Did not know the two rounds of nationalisation.',
    why: 'There were two rounds.',
  },
  {
    text: 'The MRTP Act, 1969 limited the licensing, capacity addition, mergers and acquisitions of large firms.',
    truth: true,
    reason: 'It was aimed at firms with large market power.',
    mistake: 'Did not know the purpose of the Act.',
    why: 'Its target was large firms.',
  },
  {
    text: 'From 1967, many products were reserved for manufacture by the small-scale sector.',
    truth: true,
    reason: 'The aim was labour-intensive growth and a shift of income towards lower earners.',
    mistake: 'Did not know of the reservation policy.',
    why: 'It was a tool of redistribution.',
  },
  {
    text: 'The green revolution relied mainly on giving land to the landless.',
    truth: false,
    reason: 'It moved away from institutional change towards technology that raised productivity.',
    mistake: 'Took land reform for the green revolution.',
    why: 'Seeds, water and fertiliser were its means, not land transfers.',
  },
  {
    text: 'When farm policy changed in the 1960s, the government also relaxed its trade and licensing controls.',
    truth: false,
    reason: 'Controls on trade and industrial licensing became stricter, and a wave of nationalisation followed.',
    mistake: 'Assumed a change in farm policy meant a change in industrial policy.',
    why: 'Farm policy and industrial policy moved in opposite directions.',
  },
  {
    text: 'Six banks were nationalised in 1969, and fourteen more in 1980.',
    truth: false,
    reason: 'It was the other way round: fourteen in 1969 and six in 1980.',
    mistake: 'Swapped the two rounds of nationalisation.',
    why: 'The larger round came first.',
  },
  {
    text: 'Reservation for small units made India a strong exporter of labour-intensive goods.',
    truth: false,
    reason: 'Big firms were kept out of labour-intensive industries, and India could not compete in world markets for those goods.',
    mistake: 'Thought protection of small units built exports.',
    why: 'Export markets need the scale that the policy prevented.',
  },
  {
    text: 'The years from 1965 to 1981 gave the best growth of independent India.',
    truth: false,
    reason: 'That period had the worst performance in independent India, mainly through a decline in productivity.',
    mistake: 'Did not know how poor those years were.',
    why: 'Controls and external shocks held growth down.',
  },
  {
    text: 'The MRTP Act was passed to help big business houses to expand.',
    truth: false,
    reason: 'It restricted large firms so as to check the concentration of market power.',
    mistake: 'Reversed the purpose of the Act.',
    why: 'Its aim was restraint, not support.',
  },
];

export const controlStatementTemplate = own(
  statementTemplate({
    name: 'green-control-statements',
    conceptId: 'c4',
    difficulty: 'medium',
    leads: [(c) => `${c.who} is listing what happened from the mid-1960s to 1980.`, (c) => `A student in ${c.town} is revising the green revolution and the control era.`, () => 'Read these statements about the period from the mid-1960s.'],
    statements: CONTROL_STATEMENTS,
    hints: ['Farming turned to technology, while industry and trade came under still tighter control.'],
    keyTexts: ['The green revolution relied mainly on giving land to the landless.'],
  }),
);

// ---------------------------------------------------------------- c4 complex: reasoning

export const CONTROL_CASES: FixedMcq[] = [
  {
    prompt: 'Growth slowed sharply for about two decades from the mid-1960s. Which explanation fits best?',
    correct: 'Productivity fell under licensing and closed-economy policies, and wars, droughts and oil shocks made it worse.',
    wrong: [
      err('Too much foreign competition under open trade policies damaged Indian firms.', 'Took a closed economy for an open one.', 'India was practically closed in those years and missed the growth of world trade.', true),
      err('Heavy private investment after delicensing overheated the economy.', 'Read the later reforms into this period.', 'Controls held private investment back in those years.'),
      err('The green revolution reduced the output of food.', 'Reversed the result of the green revolution.', 'It raised food output and helped India to overcome the food problem.'),
    ],
    working: 'The internal causes were controls and falling productivity. The external ones were wars, droughts and the oil shocks of 1973 and 1979.',
    explanation: 'Both internal policy and external shocks lie behind the slowdown, and the main channel was productivity.',
  },
  {
    prompt: 'In the 1970s, garments are reserved for small units to spread wage income. A large firm sees export demand for garments. What happens?',
    correct: 'The firm stays out, so India’s labour-intensive goods lack the scale to compete in world markets.',
    wrong: [
      err('The firm enters through the automatic route and exports freely.', 'Used a term from the reforms after 1991.', 'Reservation kept big firms out of those industries in this period.', true),
      err('The firm enters and pays higher wages, because reservation raises pay.', 'Thought reservation applied to wages.', 'Reservation limits who may produce; it does not set pay.'),
      err('The firm must first be nationalised before it can export.', 'Confused reservation with nationalisation.', 'Reservation for small units has nothing to do with state ownership.'),
    ],
    working: 'Reservation excluded large firms, so the scale needed for exports could not be built.',
    explanation: 'The policy was meant to help small units and spread income, yet it cost India its chance in world markets for those goods.',
  },
  {
    prompt: 'In the 1970s, a large business house wants to add capacity and buy a smaller rival. What does it face?',
    correct: 'Limits under the MRTP Act on licensing, capacity addition and mergers.',
    wrong: [
      err('No limits, because the MRTP Act applied only to small firms.', 'Reversed the target of the Act.', 'The Act was aimed at large firms with market power.', true),
      err('Reservation of its output for public sector buyers.', 'Confused two different controls.', 'The restriction on large firms came from the MRTP Act.'),
      err('Compulsory sale of a government stake to the public.', 'Used a term from the reforms after 1991.', 'Disinvestment concerns public sector enterprises.'),
    ],
    working: 'The Act restricted the licensing, capacity addition, mergers and acquisitions of large firms.',
    explanation: 'The MRTP Act kept big business houses out of all but a few capital-intensive sectors.',
  },
  {
    prompt: 'Many policies of the 1960s and 1970s aimed at equal distribution of income and wealth. What was their effect on growth?',
    correct: 'They weakened the incentive to create wealth, so they worked against growth.',
    wrong: [
      err('They strengthened the incentive to create wealth, so growth reached record levels.', 'Assumed that equity policies always help growth.', 'Growth in those years was the weakest of independent India.', true),
      err('They had no effect, because no such policies were ever carried out.', 'Denied the policies.', 'Measures such as reservation and the MRTP Act were in force.'),
      err('They shifted growth to exports, because firms had no home market left.', 'Invented an export boom.', 'India remained practically closed and missed world growth.'),
    ],
    working: 'A policy that limits the reward of expansion gives firms less reason to expand.',
    explanation: 'Equity-driven policies were largely anti-growth, which is the main lesson of the period.',
  },
  {
    prompt: 'Land reforms and cooperatives had brought only modest gains in farm productivity by the mid-1960s. What was the shift in strategy after the droughts?',
    correct: 'From institutional change towards raising productivity through technology.',
    wrong: [
      err('From technology towards more land reform.', 'Reversed the direction of the shift.', 'The earlier strategy was institutional, and the new one was technological.', true),
      err('From food crops towards an end to all farm support.', 'Took the shift for a withdrawal of the state.', 'Raising farm productivity became the highest priority.'),
      err('From home production towards permanent dependence on food aid.', 'Took the temporary aid for the strategy.', 'The aim was to raise output and overcome the need for aid.'),
    ],
    working: 'Before: land reform and cooperatives. After: seeds, water, fertiliser and pesticides.',
    explanation: 'The green revolution relied less on institutions and more on enhancing productivity, especially of wheat.',
  },
];

export const controlCaseTemplate = own(
  fixedMcqTemplate({
    name: 'control-era-reasoning',
    conceptId: 'c4',
    difficulty: 'complex',
    items: CONTROL_CASES,
    hint: 'Ask what each policy allowed or prevented, and remember that the economy was nearly closed in this period.',
  }),
);
