/**
 * E08 word-option templates: what a market and a price are, how markets are classified, the four
 * market structures, the language of revenue, the behavioural principles, and how shifts of demand
 * and supply move equilibrium. Bank templates are verified from the marker each prompt carries; the
 * custom ones (the sign of MR, a position on a straight-line demand curve, the shut-down decision)
 * recompute their answer from the printed figures.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import { formatRupees } from '@/engine/math/money';
import type { Template } from '../api';
import { CETERIS, IGNORE_SIGN, MR_RULE, answerText, bankTemplate, err, firm, mcqMeta, rupeesIn, textMcq, w, withRetries, type BankItem, type McqBody, type Wrong } from './E08.shared';

// ---------------------------------------------------------------- c1: market, price and value

const MEANING: BankItem[] = [
  {
    marker: 'market in economics',
    stems: ['What does the word market in economics mean?', 'Which statement best describes a market in economics?'],
    correct: 'All the buyers and sellers of a good or service whose dealings settle its price',
    wrong: [
      w('A fixed place where buyers and sellers meet in person', 'Took the everyday meaning of market.', 'A market needs no fixed place: goods sold online or through a classified advertisement still have a market.', true),
      w('The shops of one town selling one kind of good', 'Limited a market to one town.', 'A market extends as far as buyers and sellers can deal with each other.'),
      w('The government office that fixes the price of a good', 'Took a market as a price-fixing authority.', 'In a market, price comes from the dealings of buyers and sellers.'),
    ],
    hint: 'Ask whether a meeting place is really needed.',
    working: 'A market is a collection of buyers and sellers with the potential to trade; their dealings determine the price.',
    explanation: 'A market is defined by buyers and sellers who influence the price, not by a place.',
  },
  {
    marker: 'an element of a market',
    stems: ['Which of these is NOT an element of a market?', 'Pick the item that is not an element of a market.'],
    correct: 'A permanent building where trading takes place',
    wrong: [
      w('Buyers and sellers', 'Thought the parties to a trade are optional.', 'Buyers and sellers are the first element of a market.', true),
      w('A product or service', 'Thought a market needs nothing to trade.', 'There must be a good or service to exchange.'),
      w('Knowledge about market conditions', 'Thought market knowledge is not needed.', 'Buyers and sellers need to know market conditions to bargain.'),
      w('One price for the product at a given time', 'Dropped the single price from the list.', 'A single price at a given time is one of the elements.'),
    ],
    hint: 'Five elements are listed: parties, a product, bargaining, knowledge and one price.',
    working: 'The elements are buyers and sellers, a product or service, bargaining, knowledge of conditions and one price at a given time. A building is not among them.',
    explanation: 'A market can run online or by telephone, so a building is not an element of it.',
  },
  {
    marker: 'free good',
    stems: ['Which item is a free good?', 'Which of these would an economist call a free good?'],
    correct: 'Sunlight on an open field',
    wrong: [
      w('Bottled drinking water', 'Took anything natural as a free good.', 'Bottled water is scarce relative to demand, costs resources and commands a price, so it is an economic good.', true),
      w('A used car', 'Took a second-hand item as free.', 'A used car is scarce and has a price.'),
      w('A government notebook sold at a low price', 'Took a low price as a zero price.', 'A low price is still a price; the notebook uses scarce resources.'),
    ],
    hint: 'A free good is abundant and needs no sacrifice to obtain.',
    working: 'Free goods are so abundant that they have no opportunity cost and no price. Sunlight fits; the others use scarce resources.',
    explanation: 'Free goods are abundant and have no price; economic goods are scarce, have an opportunity cost and command a price.',
  },
  {
    marker: 'economic good',
    stems: ['What makes something an economic good?', 'An economic good is one that:'],
    correct: 'is scarce relative to its demand, has an opportunity cost and commands a price',
    wrong: [
      w('is abundant, so that it needs no cost to obtain', 'Described a free good.', 'Abundance with no cost describes a free good.', true),
      w('is produced only by the government', 'Linked the term to who produces.', 'The idea rests on scarcity, not on the producer.'),
      w('is used only by business firms', 'Linked the term to who uses it.', 'Households buy economic goods too.'),
    ],
    hint: 'Think of scarcity.',
    working: 'Scarcity relative to demand gives a good an opportunity cost, and so a price.',
    explanation: 'Scarcity is what makes a good economic: it is exchanged in the market and commands a price.',
  },
];

export const marketMeaningTemplate = bankTemplate('market-meaning', 'c1', 'easy', MEANING);

const VALUE: BankItem[] = [
  {
    marker: 'value in use',
    stems: ['What does value in use refer to?', 'The term value in use means:'],
    correct: 'The usefulness of a thing, its power to satisfy a human need',
    wrong: [
      w('The amount of other goods a thing can command in exchange', 'Gave value in exchange.', 'What a thing commands in exchange is its value in exchange, not its value in use.', true),
      w('The money value of a thing at market price', 'Gave price.', 'Price is exchange value expressed in money.'),
      w('The personal attachment an owner feels to a thing', 'Gave sentimental value.', 'A personal attachment is sentimental value.'),
    ],
    hint: 'The clue is the word use.',
    working: 'Value in use is utility: the attribute of satisfying a need.',
    explanation: 'Value in use is utility; value in exchange is what the thing commands in the market.',
  },
  {
    marker: 'value in exchange',
    stems: ['What does value in exchange refer to?', 'The term value in exchange means:'],
    correct: 'The amount of other goods and services a thing can command in the market',
    wrong: [
      w('The usefulness of a thing to its owner', 'Gave value in use.', 'Usefulness is value in use.', true),
      w('The cost of producing a thing', 'Took cost as exchange value.', 'Exchange value is what others give up to get the thing, whatever it cost to make.'),
      w('The sentimental worth of a thing to its owner', 'Gave sentimental value.', 'Sentimental value is subjective and has no standing in a market.'),
    ],
    hint: 'Ask what the thing fetches from others.',
    working: 'Value in exchange is measured by what someone will give up in other goods and services to get the thing.',
    explanation: 'Value in exchange is command over other goods; money measures it because money stands for all the other goods given up.',
  },
  {
    marker: 'concerned with',
    stems: ['Which kind of value is economics concerned with?', 'Economic analysis of a market is concerned with which kind of value?'],
    correct: 'Exchange value',
    wrong: [
      w('Sentimental value', 'Took personal worth as economic value.', 'Sentimental value is subjective and means little in a market economy.', true),
      w('Value in use alone', 'Stopped at usefulness.', 'Prices record what is exchanged, not usefulness alone.'),
      w('Value on the books of the seller', 'Took an accounting figure as economic value.', 'Book figures are not what buyers give up in the market.'),
    ],
    hint: 'A market records what people actually give up.',
    working: 'A price records exchange, so economics works with exchange value.',
    explanation: 'Economics is concerned with exchange value, which is settled in the market.',
  },
  {
    marker: 'expresses',
    stems: ['Price expresses which of the following?', 'In a market, the price of a good expresses what?'],
    correct: 'Its value in relation to money, the money for which it will exchange',
    wrong: [
      w('Its usefulness to the buyer', 'Took price as a measure of usefulness.', 'Water is highly useful and cheap; price measures exchange value, not usefulness.', true),
      w('Its cost of production alone', 'Took price as cost.', 'Price comes from buyers and sellers dealing in the market.'),
      w('Its sentimental worth to the seller', 'Took price as sentimental worth.', 'Sentimental worth does not set a market price.'),
    ],
    hint: 'What do you hand over to get a good?',
    working: 'Price is exchange value expressed in money: the purchasing power of the article in terms of money.',
    explanation: 'Price is the money expression of exchange value.',
  },
  {
    marker: 'command over commodities',
    stems: ['Which economist described exchange value as command over commodities in general?'],
    correct: 'David Ricardo',
    wrong: [
      w('Alfred Marshall', 'Took the economist of the time element.', 'Marshall conceived the time element in markets; the phrase on exchange value is Ricardo’s.', true),
      w('Adam Smith', 'Named the best-known classical economist.', 'The phrase on command over commodities is Ricardo’s.'),
      w('John Maynard Keynes', 'Named a macroeconomist.', 'The phrase on command over commodities is Ricardo’s.'),
    ],
    hint: 'The same economist is linked with the idea of power in exchange over goods.',
    working: 'Ricardo described exchange value as command over commodities in general, or power in exchange over purchasable goods.',
    explanation: 'Exchange value, to Ricardo, is command over commodities in general.',
  },
];

export const valueConceptsTemplate = bankTemplate('value-and-price', 'c1', 'medium', VALUE, [], 2);

// ---------------------------------------------------------------- c2: classification of markets

const CLASSES: BankItem[] = [
  {
    marker: 'very short period',
    stems: ['In the very short period, what is true of supply?', 'Which statement fits the market in the very short period?'],
    correct: 'Supply is fixed, so price depends on demand',
    wrong: [
      w('Supply can be raised by hiring more variable factors', 'Described the short period.', 'Variable factors can be added only in the short period.', true),
      w('All factors can be changed, so supply fully adjusts', 'Described the long period.', 'All factors vary only in the long period.'),
      w('Population and capital change, so supply follows them', 'Described the secular period.', 'Slow changes in population and capital belong to the very long period.'),
    ],
    hint: 'Think of today’s catch of fish on a stall.',
    working: 'Supply cannot be raised or lowered in this period, so price moves with demand alone.',
    explanation: 'In the very short period supply is fixed and price is demand-determined.',
  },
  {
    marker: 'short period market',
    stems: ['What can a producer do in the short period market?', 'In the short period market, a producer can:'],
    correct: 'Raise output by employing more variable factors with the fixed factors given',
    wrong: [
      w('Change every factor and the scale of production', 'Described the long period.', 'The scale can change only in the long period.', true),
      w('Do nothing, as supply is fixed', 'Described the very short period.', 'Supply is fixed only in the very short period.'),
      w('Wait for population and capital to change', 'Described the secular period.', 'Those slow changes belong to the very long period.'),
    ],
    hint: 'Fixed factors stay; variable factors can change.',
    working: 'Short-period supply adjusts moderately through variable factors, with fixed factors and technology given.',
    explanation: 'Because supply adjusts a little, a change in demand moves price less than in the very short period.',
  },
  {
    marker: 'normal price',
    stems: ['In which time period is normal price determined?', 'Which time period settles normal price?'],
    correct: 'The long period',
    wrong: [
      w('The very short period', 'Took the market period as the normal price period.', 'Very short period price rests on demand with fixed supply.', true),
      w('The short period', 'Took the short period as enough.', 'Normal price needs all factors to be variable.'),
      w('The spot market only', 'Mixed the time basis with the transaction basis.', 'Spot describes the nature of a transaction, not a time period of supply.'),
    ],
    hint: 'Normal price needs supply to adjust fully.',
    working: 'All factors vary in the long period, so supply fully adjusts and normal price emerges.',
    explanation: 'The long-run equilibrium price is also called normal price.',
  },
  {
    marker: 'factor market',
    stems: ['What is traded in a factor market?', 'A factor market is one where:'],
    correct: 'Firms buy land, labour, capital and entrepreneurship',
    wrong: [
      w('Households buy goods and services from firms', 'Described a product market.', 'Households buying goods is the product market.', true),
      w('Exporters sell goods to foreign buyers', 'Took factor to mean an export agent.', 'Factors here are productive resources.'),
      w('Wholesalers sell goods in bulk to retailers', 'Gave the wholesale market.', 'The wholesale market is a classification by volume of business.'),
    ],
    hint: 'Factors of production are what firms need.',
    working: 'Factor markets allocate productive resources to producers; their prices are factor prices.',
    explanation: 'Product markets allocate goods to consumers; factor markets allocate resources to producers.',
  },
  {
    marker: 'Spot markets',
    stems: ['Spot markets are those in which:', 'What marks Spot markets?'],
    correct: 'Goods are exchanged for money payable at once or within a short span',
    wrong: [
      w('A contract promises payment and delivery at a future date', 'Described a forward market.', 'A promise to pay and deliver later is a forward or future contract.', true),
      w('Goods are sold only in bulk between traders', 'Described a wholesale market.', 'That is a classification by volume of business.'),
      w('Dealing is under statute to stop unfair practices', 'Described a regulated market.', 'That is a classification by regulation.'),
    ],
    hint: 'Spot means on the spot.',
    working: 'The classification is by nature of transaction: immediate exchange is spot, and later delivery is forward.',
    explanation: 'A spot deal settles now or within a short span; a forward deal is a contract to settle at a future date.',
  },
  {
    marker: 'bases for classifying markets',
    stems: ['Which of these is NOT among the bases for classifying markets?', 'Pick the item that is not one of the bases for classifying markets.'],
    correct: 'Colour of the product',
    wrong: [
      w('Volume of business', 'Left out the wholesale and retail basis.', 'Wholesale and retail markets are a classification by volume of business.', true),
      w('Geographical area', 'Left out the area basis.', 'Local, regional, national and international markets are classed by area.'),
      w('Time', 'Left out the time basis.', 'Very short, short, long and very long periods are classed by time.'),
      w('Type of competition', 'Left out the competition basis.', 'Perfect and imperfect markets are classed by competition.'),
    ],
    hint: 'The bases are area, time, nature of transaction, regulation, volume of business and competition.',
    working: 'Six bases are used: area, time, transaction, regulation, volume and competition. Colour is not one.',
    explanation: 'Markets are classified by area, time, nature of transaction, regulation, volume of business and competition.',
  },
  {
    marker: 'secular',
    stems: ['What marks the very long or secular period?', 'Which changes belong to the secular period?'],
    correct: 'Slow movements in population, capital supply and raw materials',
    wrong: [
      w('A change in the scale of production with all factors variable', 'Described the long period.', 'Changing all factors and the scale is the long period.', true),
      w('A fixed supply of goods already on hand', 'Described the very short period.', 'Fixed supply is the very short period.'),
      w('More output from more variable factors', 'Described the short period.', 'Adding variable factors to fixed ones is the short period.'),
    ],
    hint: 'Think of changes that take many years.',
    working: 'In the very long or secular period, slow movements are recorded in population, capital supply and raw materials.',
    explanation: 'The secular period is the longest of the four time periods.',
  },
  {
    marker: 'time element',
    stems: ['Who conceived the time element in markets?', 'Which economist introduced the time element into the classification of markets?'],
    correct: 'Alfred Marshall',
    wrong: [
      w('David Ricardo', 'Took the economist of exchange value.', 'Ricardo is linked with exchange value as command over commodities.', true),
      w('Adam Smith', 'Named the best-known classical economist.', 'The time element is Marshall’s.'),
      w('John Maynard Keynes', 'Named a macroeconomist.', 'The time element is Marshall’s.'),
    ],
    hint: 'The same economist’s periods run from very short to very long.',
    working: 'Alfred Marshall conceived the time element, which gives the very short, short, long and very long periods.',
    explanation: 'The classification by time comes from Alfred Marshall.',
  },
  {
    marker: 'by area',
    stems: ['Why is classifying markets by area now thought more or less out of date?'],
    correct: 'Even highly perishable goods now have international markets',
    wrong: [
      w('Every good is now sold only in its local market', 'Reversed the trend.', 'Markets have widened, not narrowed.', true),
      w('Regulation has replaced all market areas', 'Mixed the area basis with the regulation basis.', 'Regulation is a separate basis.'),
      w('Area was never used as a basis', 'Denied the basis.', 'Local, regional, national and international markets are still the classes by area.'),
    ],
    hint: 'Think of how far fresh flowers travel today.',
    working: 'Perishable goods were once tied to local markets; today even these are traded internationally.',
    explanation: 'The classes by area remain, but the old link between perishable goods and local markets has weakened.',
  },
];

export const marketClassesTemplate = bankTemplate('market-classes', 'c2', 'easy', CLASSES, [], 2);

const EXAMPLES: BankItem[] = [
  {
    marker: 'welders for its plant',
    stems: ['A truck maker in Pune hires welders for its plant. Classified as a product or a factor market, where does this hiring take place?'],
    correct: 'Factor market',
    wrong: [
      w('Product market', 'Took every purchase by a firm as a product market.', 'Labour is a factor of production, and firms buy factors in the factor market.', true),
      w('Retail market', 'Answered on another basis.', 'Retail is a classification of goods sold in small quantities to final consumers.'),
      w('Spot market', 'Answered on another basis.', 'The question asks about product against factor markets.'),
    ],
    hint: 'Labour is a resource used to produce.',
    working: 'Labour is a factor of production; firms buy it in the factor market.',
    explanation: 'Hiring labour happens in a factor market; the trucks are later sold in a product market.',
  },
  {
    marker: 'fresh bread',
    stems: ['A village bakery sells fresh bread only to households nearby. On the basis of area, the bakery serves which market?'],
    correct: 'Local market',
    wrong: [
      w('National market', 'Ignored how perishable the good is.', 'Highly perishable goods are not usually carried far.', true),
      w('Regional market', 'Took a wider area than the facts give.', 'A regional market spreads across adjacent cities or parts of States.'),
      w('International market', 'Took a far wider area than the facts give.', 'International trade is typical of high-value goods of small bulk.'),
    ],
    hint: 'How far does a fresh loaf travel?',
    working: 'Buyers and sellers are limited to one locality, so this is a local market.',
    explanation: 'Perishable and bulky goods and locally supplied services usually have local markets.',
  },
  {
    marker: 'three months from now',
    stems: ['An importer in Chennai signs a contract today to buy US dollars at a stated rate, three months from now. By the nature of the transaction, this is which market?'],
    correct: 'Forward market',
    wrong: [
      w('Spot market', 'Went by the date the contract was signed.', 'Payment and delivery are both at a future date, so the deal is forward, even though it is signed today.', true),
      w('Regulated market', 'Answered on another basis.', 'Regulation is a separate basis; the question asks for the nature of the transaction.'),
      w('Wholesale market', 'Answered on another basis.', 'Wholesale is a classification by volume of business.'),
    ],
    hint: 'When do payment and delivery take place?',
    working: 'A promise to pay and deliver at a later date is a forward contract.',
    explanation: 'Forward or future markets deal in contracts to pay and deliver at a future date.',
  },
  {
    marker: 'weekly haat',
    stems: ['Villagers trade vegetables at a weekly haat with no statutory rules on the dealings. By regulation, this is which market?'],
    correct: 'Unregulated market',
    wrong: [
      w('Regulated market', 'Took any regular trading day as regulation.', 'A regulated market is one whose dealings are controlled by statute; a haat has no such stipulations.', true),
      w('Retail market', 'Answered on another basis.', 'Retail is a classification by volume of business.'),
      w('Local market', 'Answered on another basis.', 'Local is a classification by area.'),
    ],
    hint: 'Are there any legal stipulations on the deals?',
    working: 'With no statutory stipulations on dealings, this is an unregulated or free market.',
    explanation: 'Regulated markets are statutorily controlled to end unfair practices; unregulated ones are not.',
  },
  {
    marker: 'cartons of biscuits to retailers',
    stems: ['A distributor in Indore sells 800 cartons of biscuits to retailers. By volume of business, this is which market?'],
    correct: 'Wholesale market',
    wrong: [
      w('Retail market', 'Took any sale of finished goods as retail.', 'Retail sales are small sales to final consumers; bulk sales between traders are wholesale.', true),
      w('Spot market', 'Answered on another basis.', 'Spot is a classification by nature of transaction.'),
      w('National market', 'Answered on another basis.', 'National is a classification by area.'),
    ],
    hint: 'Who is the buyer, and in what quantity?',
    working: 'Bulk sales between traders (business to business) are wholesale.',
    explanation: 'Wholesale is business to business, in bulk; retail is business to consumer, in small quantities.',
  },
  {
    marker: 'caught this morning',
    stems: ['A fish stall in Kochi has only the fish caught this morning, and the stock cannot be added to today. By time, this is which market?'],
    correct: 'Very short period market',
    wrong: [
      w('Short period market', 'Thought more output can be arranged today.', 'No variable factor can add to today’s stock.', true),
      w('Long period market', 'Ignored the fixed stock.', 'In the long period all factors can vary.'),
      w('Secular period market', 'Took a far longer period than the facts give.', 'The secular period covers slow changes such as population.'),
    ],
    hint: 'Can supply change today?',
    working: 'Supply cannot be changed, so this is the very short or market period.',
    explanation: 'Perishable goods whose supply cannot change at once fall in the very short period; price then depends on demand.',
  },
  {
    marker: 'adjacent districts',
    stems: ['A dairy sells its sweets across a few adjacent districts of two States and nowhere else. By area, this is which market?'],
    correct: 'Regional market',
    wrong: [
      w('Local market', 'Took a limited spread as local.', 'A local market is one locality; several adjacent districts of two States make a region.', true),
      w('National market', 'Took any spread across States as national.', 'A national market reaches the whole country.'),
      w('International market', 'Took a far wider area than the facts give.', 'Nothing here crosses a border.'),
    ],
    hint: 'Wider than one town, narrower than the country.',
    working: 'A few adjacent cities, parts of States or a cluster of States is a regional market.',
    explanation: 'Regional markets lie between local and national markets.',
  },
  {
    marker: 'recognised stock exchange',
    stems: ['Shares change hands on a recognised stock exchange, where every deal follows rules laid down by statute to stop unfair practices. By regulation, this is which market?'],
    correct: 'Regulated market',
    wrong: [
      w('Unregulated market', 'Took any open trading as free of rules.', 'Dealings here are controlled by statute, so the market is regulated.', true),
      w('Wholesale market', 'Answered on another basis.', 'Wholesale is a classification by volume of business.'),
      w('International market', 'Answered on another basis.', 'International is a classification by area.'),
    ],
    hint: 'Does a statute control the deals?',
    working: 'Dealings controlled by statute to end unfair practices make a regulated market.',
    explanation: 'A regulated market may be set up for one product or a group of products; statute controls its dealings.',
  },
  {
    marker: 'polished diamonds',
    stems: ['A firm in Surat ships polished diamonds, of high value and small bulk, to buyers in many countries. By area, this is which market?'],
    correct: 'International market',
    wrong: [
      w('National market', 'Stopped at the border.', 'Buyers are in many countries, so the market crosses national boundaries.', true),
      w('Regional market', 'Took a far smaller area than the facts give.', 'A regional market covers a few adjacent cities or States.'),
      w('Local market', 'Took a far smaller area than the facts give.', 'A local market is limited to one locality.'),
    ],
    hint: 'How far can goods of high value and small bulk travel?',
    working: 'High-value goods of small bulk that are traded across countries have an international market.',
    explanation: 'Goods of high value and small bulk are the usual case of an international market.',
  },
  {
    marker: 'bars its export',
    stems: ['A trader sells a grain to buyers all over India, and trade policy bars its export. By area, this is which market?'],
    correct: 'National market',
    wrong: [
      w('International market', 'Ignored the bar on export.', 'Trade stops at the border, so the market is national.', true),
      w('Regional market', 'Took a smaller area than the facts give.', 'Buyers are all over the country, not in a few adjacent States.'),
      w('Local market', 'Took a far smaller area than the facts give.', 'A local market is limited to one locality.'),
    ],
    hint: 'Where do the buyers stop?',
    working: 'Demand limited to the boundaries of one country, here by trade policy, makes a national market.',
    explanation: 'A national market reaches the whole country and stops at its boundary.',
  },
];

export const classifyExampleTemplate = bankTemplate('classify-example', 'c2', 'medium', EXAMPLES, [], 2);

// ---------------------------------------------------------------- c3: market structures

const PERFECT = 'Perfect competition';
const MONOPOLISTIC = 'Monopolistic competition';
const OLIGOPOLY = 'Oligopoly';
const MONOPOLY = 'Monopoly';

/** One line on each structure, used as the plain reason a wrong structure does not fit. */
const PROFILE: Record<string, string> = {
  [PERFECT]: 'Perfect competition has very many sellers of an identical product and no control over price.',
  [MONOPOLISTIC]: 'Monopolistic competition has many sellers of slightly differentiated products and some control over price.',
  [OLIGOPOLY]: 'Oligopoly has a small number of sellers, who watch each other, and some control over price.',
  [MONOPOLY]: 'Monopoly has one seller, no close substitute and very considerable control over price.',
};

/** A structure item: the correct structure, and one tailored key mistake on another structure. */
function structure(marker: string, stems: string[], correct: string, keyName: string, keyMistake: string, keyWhy: string, others: [string, string, string, string], hint: string, working: string): BankItem {
  const wrong: Wrong[] = [w(keyName, keyMistake, keyWhy, true)];
  const [n1, m1, n2, m2] = others;
  wrong.push(w(n1, m1, PROFILE[n1] as string));
  wrong.push(w(n2, m2, PROFILE[n2] as string));
  return { marker, stems, correct, wrong, hint, working, explanation: working };
}

const FEATURES: BankItem[] = [
  structure(
    'identical products',
    ['Which market structure has a very large number of sellers selling identical products?', 'Many sellers offer identical products to many buyers. Which structure is this?'],
    PERFECT,
    MONOPOLISTIC,
    'Missed that the products are identical.',
    'Monopolistic competition also has many sellers, but with differentiated products.',
    [OLIGOPOLY, 'Ignored the number of sellers.', MONOPOLY, 'Ignored the number of sellers.'],
    'Look at the product: is there any difference between sellers?',
    'Very many sellers with identical products make perfect competition; each firm has no control over price.',
  ),
  structure(
    'differentiated products to many buyers',
    ['Which market structure has many sellers offering differentiated products to many buyers?'],
    MONOPOLISTIC,
    PERFECT,
    'Missed that the products differ.',
    'Perfect competition has identical products.',
    [OLIGOPOLY, 'Took differentiated products as enough for oligopoly.', MONOPOLY, 'Ignored the number of sellers.'],
    'Many sellers, but each product is a little different.',
    'Many sellers with slightly differentiated products make monopolistic competition; each firm has some control over price.',
  ),
  structure(
    'single seller',
    ['Which market structure has a single seller with no close substitutes for its product?', 'A single seller faces many buyers and no competing close substitute. Which structure is this?'],
    MONOPOLY,
    OLIGOPOLY,
    'Took one seller for a few sellers.',
    'Oligopoly has a few sellers; here there is exactly one.',
    [PERFECT, 'Ignored the number of sellers.', MONOPOLISTIC, 'Ignored the number of sellers.'],
    'Count the sellers.',
    'One seller with no close substitute is a monopoly, with very considerable control over price.',
  ),
  structure(
    'few sellers',
    ['Which market structure has only a few sellers of competing products?', 'A few sellers supply competing products to many buyers. Which structure is this?'],
    OLIGOPOLY,
    MONOPOLISTIC,
    'Ignored how few the sellers are.',
    'Monopolistic competition has many sellers; here each of a few sellers must watch what its rivals do.',
    [PERFECT, 'Ignored the number of sellers.', MONOPOLY, 'Took a few sellers for one.'],
    'Count the sellers.',
    'A few sellers make an oligopoly; each must be cautious of the reactions of the others.',
  ),
  structure(
    'infinite price elasticity',
    ['Under which market structure does the demand facing a firm have infinite price elasticity?'],
    PERFECT,
    MONOPOLY,
    'Linked market power with high elasticity.',
    'A monopolist faces a downward sloping demand curve; infinite elasticity means no power over price at all.',
    [OLIGOPOLY, 'Took a downward sloping demand as infinitely elastic.', MONOPOLISTIC, 'Took large elasticity for infinite elasticity.'],
    'Which firm cannot change the price at all?',
    'A perfectly competitive firm is a price taker, so its demand curve is a horizontal line at the market price.',
  ),
  structure(
    'very considerable control',
    ['Which market structure gives a firm very considerable control over price?'],
    MONOPOLY,
    OLIGOPOLY,
    'Took some control for very considerable control.',
    'An oligopolist has some control, limited by rivals’ reactions.',
    [PERFECT, 'Reversed the scale of control.', MONOPOLISTIC, 'Took some control for very considerable control.'],
    'Which firm has no competing seller?',
    'With no competing seller, a monopolist has very considerable control over price.',
  ),
];

export const structureFeatureTemplate = bankTemplate('structure-feature', 'c3', 'easy', FEATURES, [], 2);

const TRAITS: BankItem[] = [
  structure(
    'one quality of wheat',
    ['Thousands of farmers sell one quality of wheat, and no farmer can sell above the market rate. Which structure fits best?'],
    PERFECT,
    MONOPOLISTIC,
    'Missed that the product is the same for every seller.',
    'With the same grade from every seller there is no differentiation.',
    [OLIGOPOLY, 'Ignored the thousands of sellers.', MONOPOLY, 'Ignored the thousands of sellers.'],
    'Same product, very many sellers, no power over price.',
    'Very many sellers, an identical product and no control over price mean perfect competition.',
  ),
  structure(
    'own recipes and branding',
    ['Hundreds of restaurants in a city, each with its own recipes and branding, compete for diners. Which structure fits best?'],
    MONOPOLISTIC,
    PERFECT,
    'Ignored the differences between the restaurants.',
    'Own recipes and branding make the products differentiated.',
    [OLIGOPOLY, 'Took branding alone as a sign of oligopoly.', MONOPOLY, 'Took each brand as a separate monopoly.'],
    'Many sellers, each slightly different.',
    'Many sellers with differentiated products mean monopolistic competition.',
  ),
  structure(
    'three cement makers',
    ['Only three cement makers supply a State, and each studies the others’ prices before changing its own. Which structure fits best?'],
    OLIGOPOLY,
    MONOPOLY,
    'Took a small number of sellers as one seller.',
    'Three sellers watching each other are an oligopoly, not a monopoly.',
    [PERFECT, 'Ignored how few the sellers are.', MONOPOLISTIC, 'Ignored how few the sellers are.'],
    'What does each seller watch before acting?',
    'A few sellers whose decisions depend on each other’s reactions mean oligopoly.',
  ),
  structure(
    'sole licensed supplier',
    ['A town’s piped water comes from a sole licensed supplier, and residents have no close substitute. Which structure fits best?'],
    MONOPOLY,
    OLIGOPOLY,
    'Took a licensed seller as one of a few.',
    'There is one supplier here, and no rival to react.',
    [PERFECT, 'Ignored the single seller.', MONOPOLISTIC, 'Took the service as differentiated among many sellers.'],
    'How many sellers are there, and is there a close substitute?',
    'One seller and no close substitute mean monopoly.',
  ),
  structure(
    'elasticity of demand for its own product is large',
    ['A firm is one of many sellers, with slight product differences; the elasticity of demand for its own product is large but not infinite, and it has some control over price. Which structure fits best?'],
    MONOPOLISTIC,
    PERFECT,
    'Took large elasticity as infinite.',
    'Perfect competition gives infinite elasticity and no control over price.',
    [OLIGOPOLY, 'Ignored the many sellers.', MONOPOLY, 'Took some control for very considerable control.'],
    'Large, not infinite, elasticity; some control.',
    'Large elasticity with some control over price and slight differentiation mark monopolistic competition.',
  ),
];

export const structureTraitsTemplate = bankTemplate('structure-traits', 'c3', 'medium', TRAITS, [], 2);

// ---------------------------------------------------------------- c4: revenue terms

const TERMS: BankItem[] = [
  {
    marker: 'average revenue always equal',
    stems: ['What is average revenue always equal to?', 'In any market, average revenue always equals:'],
    correct: 'The price per unit',
    wrong: [
      w('Marginal revenue', 'Took AR and MR as the same in every market.', 'AR equals MR only when price is constant; a falling price puts MR below AR.', true),
      w('Total revenue × quantity', 'Multiplied where division is needed.', 'AR = TR ÷ Q, not TR × Q.'),
      w('The change in total revenue', 'Gave marginal revenue.', 'The change in total revenue for one more unit is MR.'),
    ],
    hint: 'AR = TR ÷ Q, and TR = P × Q.',
    working: 'AR = TR ÷ Q = (P × Q) ÷ Q = P.',
    explanation: 'Average revenue is the price per unit, which is why the AR curve is the firm’s demand curve.',
  },
  {
    marker: 'slope of the total revenue curve',
    stems: ['What does the slope of the total revenue curve show?', 'The slope of the total revenue curve at any output equals:'],
    correct: 'Marginal revenue',
    wrong: [
      w('Average revenue', 'Took the slope for the height divided by output.', 'AR is TR ÷ Q; the slope of TR is the change in TR for a change in Q, which is MR.', true),
      w('Price elasticity of demand', 'Took the slope for elasticity.', 'Elasticity is a ratio of percentage changes.'),
      w('Total cost', 'Mixed up revenue with cost.', 'The curve is of revenue, not cost.'),
    ],
    hint: 'A slope is a change divided by a change.',
    working: 'MR = dTR/dQ, the slope of TR.',
    explanation: 'Marginal revenue is the rate of change of total revenue, so it is the slope of TR; where MR is zero, the slope is zero and TR is at its highest.',
  },
  {
    marker: 'dding up marginal revenues',
    stems: ['What do you get by adding up marginal revenues up to a given output?', 'Adding up marginal revenues of all units up to n units gives:'],
    correct: 'Total revenue at that output',
    wrong: [
      w('Average revenue at that output', 'Took the sum as an average.', 'Dividing the sum by output would give AR; the sum itself is TR.', true),
      w('Marginal revenue of the last unit', 'Took the sum as the last term.', 'The last term alone is that unit’s MR.'),
      w('Profit at that output', 'Ignored cost.', 'Profit needs cost to be deducted.'),
    ],
    hint: 'Each unit’s MR is what it adds to TR.',
    working: 'TR = ΣMR, since each MR is an addition to TR.',
    explanation: 'Total revenue at any output is the sum of the marginal revenues up to that output.',
  },
  {
    marker: 'horizontal AR curve',
    stems: ['A firm has a horizontal AR curve. What can be said of its MR curve?', 'Which statement fits a firm with a horizontal AR curve?'],
    correct: 'MR coincides with AR, and the firm is a price taker',
    wrong: [
      w('MR lies below AR, and falls twice as fast', 'Applied the falling AR rule to a level AR.', 'MR falls below AR only when price must be cut to sell more.', true),
      w('MR lies above AR throughout', 'Reversed the order.', 'At a constant price the next unit adds exactly its price.'),
      w('MR is zero at every output', 'Took constant price to mean no extra revenue.', 'Each unit adds its price to TR.'),
    ],
    hint: 'If price is constant, what does one more unit add?',
    working: 'With a constant price, each extra unit adds exactly the price to TR, so MR = AR.',
    explanation: 'Perfectly elastic demand makes AR and MR coincide as one horizontal line, and TR a straight line from the origin.',
  },
  {
    marker: 'downward sloping AR',
    stems: ['Why does MR lie below AR for a firm with a downward sloping AR?', 'For a firm with a downward sloping AR, MR is below price. Why?'],
    correct: 'To sell one more unit, price must be cut on all units, so earlier units lose revenue',
    wrong: [
      w('The extra unit costs more to produce', 'Brought cost into a revenue idea.', 'MR depends on the demand side only.', true),
      w('The firm pays tax on the extra unit', 'Brought tax into a revenue idea.', 'No tax is involved in MR.'),
      w('Consumers pay less for the last unit alone', 'Missed the single price.', 'All units sell at the same new price, so the loss is on earlier units too.'),
    ],
    hint: 'Compare the old and new revenue on the units already being sold.',
    working: 'MR = new price − loss on earlier units from the price cut.',
    explanation: 'The cut in price applies to all units sold, so MR is the new price less the loss on earlier units.',
  },
];

export const revenueTermsTemplate = bankTemplate('revenue-terms', 'c4', 'easy', TERMS);

// ---------------------------------------------------------------- c5: the sign of MR

const MR_POSITIVE = 'MR is positive, so selling more raises total revenue';
const MR_ZERO = 'MR is zero, so total revenue is at its maximum';
const MR_NEGATIVE = 'MR is negative, so selling more lowers total revenue';
const MR_EQUALS_AR = 'MR equals AR, so each unit adds its full price to total revenue';

const signOf = (e: number) => (e > 1 ? MR_POSITIVE : e === 1 ? MR_ZERO : MR_NEGATIVE);

export const mrSignTemplate: Template<McqQuestion> = {
  ...mcqMeta('mr-sign-from-elasticity', 'c5', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const e = rng.pick([0.4, 0.5, 0.8, 1, 1.25, 1.5, 2, 3]);
    const f = firm(rng);
    const ar = rng.step(50, 400, 10);
    const correct = signOf(e);
    return textMcq(rng, {
      prompt: rich(`${f} sells at an average revenue of ${formatRupees(ar)}. At this point the price elasticity of demand is ${e.toFixed(2)}. What follows?`),
      conventions: [MR_RULE, IGNORE_SIGN],
      hints: ['Compare e with 1, and look at the sign of e − 1.'],
      working: [{ title: 'Sign of e − 1', text: `e − 1 = ${(e - 1).toFixed(2).replace('-', '−')}, so ${correct}.` }],
      explanation: 'Where e is above 1, MR is positive; at e = 1, MR is zero and total revenue is highest; where e is below 1, MR is negative.',
      correct,
      errors: [
        err(e < 1 ? MR_POSITIVE : MR_NEGATIVE, 'Read the rule the wrong way round.', 'MR takes the sign of e − 1: positive above 1 and negative below 1.', e === 1 ? undefined : true),
        err(e === 1 ? MR_EQUALS_AR : MR_ZERO, e === 1 ? 'Treated AR and MR as equal at any elasticity.' : 'Took any elasticity as unit elasticity.', e === 1 ? 'MR equals AR only when demand is perfectly elastic; with e = 1, MR is zero.' : 'MR is zero only at e = 1.', e === 1 ? true : undefined),
        err(MR_EQUALS_AR, 'Treated AR and MR as equal at any elasticity.', 'MR equals AR only when demand is perfectly elastic, not at this finite elasticity.'),
        err(e < 1 ? MR_NEGATIVE : e === 1 ? MR_POSITIVE : MR_ZERO, 'Picked the wrong side of 1.', 'Only the sign of e − 1 decides this.'),
        err(e === 1 ? MR_NEGATIVE : MR_POSITIVE, 'Picked the wrong side of 1.', 'Only the sign of e − 1 decides this.'),
      ],
    });
  }),
  verify(q) {
    const m = /elasticity of demand is (\d+\.\d+)/.exec(q.prompt.text);
    return m !== null && answerText(q) === signOf(Number(m[1]));
  },
};

// ---------------------------------------------------------------- c5: position on a straight-line demand curve

const UPPER = 'Elasticity is above 1, MR is positive, and selling more raises total revenue';
const MIDDLE = 'Elasticity is 1, MR is zero, and total revenue is at its maximum';
const LOWER = 'Elasticity is below 1, MR is negative, and selling more lowers total revenue';
const MIXED = 'Elasticity is above 1, MR is negative, and selling more lowers total revenue';

export const straightLineTemplate: Template<McqQuestion> = {
  ...mcqMeta('straight-line-position', 'c5', 'complex'),
  generate: withRetries((rng): McqBody | null => {
    const b = rng.pick([1, 2, 4, 5]);
    const mid = rng.step(20, 60, 5);
    const a = 2 * b * mid;
    const side = rng.pick(['upper', 'middle', 'lower'] as const);
    const q = side === 'middle' ? mid : side === 'upper' ? mid - rng.step(5, 15, 5) : mid + rng.step(5, 15, 5);
    const correct = side === 'upper' ? UPPER : side === 'middle' ? MIDDLE : LOWER;
    const f = firm(rng);
    return textMcq(rng, {
      prompt: rich(`${f} faces a straight-line demand curve: the price would be ${formatRupees(a)} at zero sales and falls by ${formatRupees(b)} for each extra unit sold. It now sells ${q} units. What is true at this point?`),
      conventions: [IGNORE_SIGN],
      hints: ['Find the middle of the curve: the sales at which the price would reach zero, halved.'],
      working: [
        { title: 'Middle of the curve', text: `Price reaches zero at ${formatRupees(a)} ÷ ${formatRupees(b)} = ${2 * mid} units, so the midpoint is at ${mid} units.` },
        { title: 'Position', text: `${q} units is ${side === 'upper' ? 'to the left of' : side === 'middle' ? 'exactly at' : 'to the right of'} the midpoint.` },
      ],
      explanation: 'On a straight-line demand curve, elasticity is 1 and MR is zero at the middle point. The upper part has elasticity above 1 and positive MR; the lower part has elasticity below 1 and negative MR.',
      correct,
      errors: [
        err(side === 'lower' ? UPPER : LOWER, 'Mixed up the two parts of the curve.', 'The upper part, at low sales and high prices, is the elastic part; the lower part is inelastic.', side === 'middle' ? undefined : true),
        err(side === 'middle' ? UPPER : MIDDLE, side === 'middle' ? 'Missed that this is the exact middle.' : 'Took this point as the middle of the curve.', 'The middle is where sales are half of those at which price reaches zero.', side === 'middle' ? true : undefined),
        err(MIXED, 'Matched elasticity above 1 with negative MR.', 'MR takes the sign of e − 1, so elasticity above 1 goes with positive MR.'),
      ],
    });
  }),
  verify(q) {
    const [a, b] = rupeesIn(q.prompt.text);
    const m = /sells (\d+) units/.exec(q.prompt.text);
    if (a === undefined || b === undefined || !m) return false;
    const mid = a / (2 * b);
    const sold = Number(m[1]);
    const correct = sold < mid ? UPPER : sold === mid ? MIDDLE : LOWER;
    return answerText(q) === correct;
  },
};

// ---------------------------------------------------------------- c6: behavioural principles

const PRINCIPLES: BankItem[] = [
  {
    marker: 'not produce at all',
    stems: ['When should a firm not produce at all?', 'A firm should not produce at all when:'],
    correct: 'Its total revenue does not cover its total variable cost',
    wrong: [
      w('Its total revenue does not cover its total cost', 'Used total cost as the test.', 'Fixed cost has to be paid anyway, so a firm covering variable cost does better by producing.', true),
      w('It is earning only normal profit', 'Took zero economic profit as a reason to stop.', 'Normal profit means all costs are covered.'),
      w('Its marginal revenue is falling', 'Took falling MR as a reason to stop.', 'MR falls for any firm with a downward sloping AR; the firm still gains while MR exceeds MC.'),
    ],
    hint: 'Which cost can be avoided by stopping?',
    working: 'Stopping saves variable cost only, so the test is whether revenue covers variable cost.',
    explanation: 'A firm should shut down if revenue does not cover total variable cost, that is, if price is below AVC.',
  },
  {
    marker: 'level of output maximises profit',
    stems: ['Which level of output maximises profit?', 'By the behavioural principles, which level of output maximises profit?'],
    correct: 'The output at which marginal revenue equals marginal cost',
    wrong: [
      w('The output at which total revenue is highest', 'Maximised revenue instead of profit.', 'At the highest TR, MR is zero, but MC is positive, so the last units lose money.', true),
      w('The output at which average cost is lowest', 'Minimised cost instead of maximising profit.', 'Lowest average cost need not give the largest profit.'),
      w('The output at which average revenue equals marginal cost', 'Used AR in place of MR.', 'The extra unit adds MR to revenue, not AR, when price has to fall.'),
    ],
    hint: 'Compare what one more unit adds to revenue and to cost.',
    working: 'While MR exceeds MC an extra unit adds to profit; beyond MR = MC it subtracts from profit.',
    explanation: 'Profit is greatest where MR = MC.',
  },
  {
    marker: 'shut-down price',
    stems: ['What is the shut-down price?', 'The shut-down price of a competitive firm equals:'],
    correct: 'Minimum average variable cost',
    wrong: [
      w('Minimum average total cost', 'Used average total cost as the test.', 'Minimum ATC is the break-even price; below it, the firm can still gain by covering variable cost.', true),
      w('Average fixed cost', 'Took fixed cost as the test.', 'Fixed cost is sunk and irrelevant to the decision.'),
      w('Marginal revenue at zero output', 'Took a revenue figure as the test.', 'The test compares price with AVC.'),
    ],
    hint: 'Below this price, not even variable cost is met.',
    working: 'At a price below minimum AVC, the firm loses more by producing than the fixed cost it loses by stopping.',
    explanation: 'Minimum AVC is the price at which the firm ceases production in the short run.',
  },
  {
    marker: 'equals minimum average total cost',
    stems: ['What does a firm earn when price equals minimum average total cost?'],
    correct: 'Normal profit, that is, zero economic profit',
    wrong: [
      w('Supernormal profit', 'Took covering all costs as earning a surplus.', 'At this price, revenue just covers all costs including a normal return.', true),
      w('A loss equal to its fixed cost', 'Applied the shut-down result.', 'That loss arises when the firm stops producing.'),
      w('A loss equal to part of its fixed cost', 'Described a price between minimum AVC and minimum ATC.', 'Here, price covers fixed cost in full.'),
    ],
    hint: 'Does revenue cover both fixed and variable cost?',
    working: 'P = minimum ATC means revenue exactly covers total cost.',
    explanation: 'At P = minimum ATC, the firm covers fixed and variable cost and earns normal profit.',
  },
  {
    marker: 'fixed cost irrelevant',
    stems: ['Why is fixed cost irrelevant to the decision to shut down?', 'Which reason makes fixed cost irrelevant when deciding to shut down?'],
    correct: 'It is already incurred and has to be borne whether or not the firm produces',
    wrong: [
      w('It is always smaller than variable cost', 'Rested the reason on size.', 'Fixed cost can be large; it is irrelevant because it cannot be avoided by stopping.', true),
      w('It is recovered in full once the firm shuts down', 'Thought that stopping recovers fixed cost.', 'A firm that shuts down loses its fixed cost.'),
      w('It is paid by the buyers and not by the firm', 'Passed the cost on to buyers.', 'The firm bears it.'),
    ],
    hint: 'Does stopping avoid this cost?',
    working: 'Fixed cost does not change with the decision, so it cannot affect it.',
    explanation: 'A sunk fixed cost is the same either way, so only variable cost matters to shutting down.',
  },
  {
    marker: 'shutting down mean',
    stems: ['What does shutting down mean for a firm in the short run?', 'Does shutting down mean going out of business?'],
    correct: 'Production stops for now; the firm need not go out of business',
    wrong: [
      w('The firm leaves the industry for good', 'Took shutting down as closing for good.', 'Shutting down is temporary and does not necessarily mean going out of business.', true),
      w('The firm stops paying its fixed cost', 'Thought stopping avoids fixed cost.', 'Fixed cost is still borne while production is stopped.'),
      w('The firm cuts its price to clear its stock', 'Took shutting down as a sale.', 'Shutting down means no production at all.'),
    ],
    hint: 'Is the decision for now or for ever?',
    working: 'The firm ceases production in the short run, and shutting down is temporary.',
    explanation: 'A firm that shuts down still bears its fixed cost and may produce again when price recovers.',
  },
];

export const principleTemplate = bankTemplate('behavioural-principle', 'c6', 'easy', PRINCIPLES, [], 2);

const STOP = 'Shut down, as price does not cover AVC; the loss equals fixed cost';
const LOSS = 'Keep producing, covering variable cost and part of fixed cost, at a loss';
const NORMAL = 'Keep producing, covering all costs, at normal profit';
const SUPER = 'Keep producing, covering all costs, at supernormal profit';

const decide = (p: number, avc: number, atc: number) => (p < avc ? STOP : p < atc ? LOSS : p === atc ? NORMAL : SUPER);

export const shutdownDecisionTemplate: Template<McqQuestion> = {
  ...mcqMeta('shutdown-decision', 'c6', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const avc = rng.step(40, 200, 5);
    const atc = avc + rng.step(15, 60, 5);
    const branch = rng.pick(['stop', 'loss', 'normal', 'super'] as const);
    const p = branch === 'stop' ? avc - rng.step(5, 30, 5) : branch === 'loss' ? avc + rng.step(5, atc - avc - 5, 5) : branch === 'normal' ? atc : atc + rng.step(5, 40, 5);
    const f = firm(rng);
    const correct = decide(p, avc, atc);
    const key = branch === 'stop' ? LOSS : branch === 'loss' ? STOP : branch === 'normal' ? SUPER : NORMAL;
    const label = (t: string) => (t === STOP ? 'shut down' : t === LOSS ? 'a loss' : t === NORMAL ? 'normal profit' : 'supernormal profit');
    const needs = (t: string) => (t === STOP ? 'Shutting down needs a price below minimum AVC.' : t === LOSS ? 'A loss while producing needs a price between minimum AVC and minimum ATC.' : t === NORMAL ? 'Normal profit needs a price exactly equal to minimum ATC.' : 'Supernormal profit needs a price above minimum ATC.');
    const others = [STOP, LOSS, NORMAL, SUPER].filter((t) => t !== correct && t !== key);
    return textMcq(rng, {
      prompt: rich(`${f} is a competitive firm. Its minimum average variable cost is ${formatRupees(avc)} and its minimum average total cost is ${formatRupees(atc)}. The market price is ${formatRupees(p)}. What should the firm do in the short run, and with what result?`),
      conventions: ['Costs are the short-run costs of the firm; normal profit is included in average total cost.'],
      hints: ['Compare price first with minimum AVC, then with minimum ATC.'],
      working: [
        { title: 'Against AVC', text: `Price ${formatRupees(p)} is ${p < avc ? 'below' : 'above'} minimum AVC ${formatRupees(avc)}.` },
        { title: 'Against ATC', text: `Price ${formatRupees(p)} is ${p < atc ? 'below' : p === atc ? 'equal to' : 'above'} minimum ATC ${formatRupees(atc)}.` },
      ],
      explanation: 'Below minimum AVC, stop. Between minimum AVC and minimum ATC, produce and cover part of fixed cost. At minimum ATC, earn normal profit. Above it, earn supernormal profit.',
      correct,
      errors: [
        err(key, branch === 'stop' ? 'Kept producing below AVC.' : branch === 'loss' ? 'Compared price with ATC instead of AVC.' : branch === 'normal' ? 'Took covering all costs as a surplus.' : 'Took any price above ATC as normal profit.', branch === 'stop' ? 'A firm that cannot cover variable cost loses more by producing than by stopping.' : branch === 'loss' ? 'Price above AVC pays part of fixed cost, so producing beats stopping.' : branch === 'normal' ? 'At minimum ATC, revenue just covers all costs, so profit is normal, not supernormal.' : 'Normal profit arises only at minimum ATC; above it, the firm earns a surplus.', true),
        ...others.map((t) => err(t, `Took the result as ${label(t)}.`, needs(t))),
      ],
    });
  }),
  verify(q) {
    const [avc, atc, p] = rupeesIn(q.prompt.text);
    if (avc === undefined || atc === undefined || p === undefined) return false;
    return answerText(q) === decide(p, avc, atc);
  },
};

// ---------------------------------------------------------------- c7: the language of equilibrium

const EQUILIBRIUM: BankItem[] = [
  {
    marker: 'market clearing price',
    stems: ['What is the market clearing price?', 'The market clearing price is the price at which:'],
    correct: 'Quantity demanded equals quantity supplied, with no unsold stock and no unmet demand',
    wrong: [
      w('Sellers earn the highest possible profit', 'Looked at the sellers alone.', 'The price is set by demand and supply together, not by what suits sellers.', true),
      w('The government has fixed the price by order', 'Took a clearing price as a fixed price.', 'A clearing price comes from the market.'),
      w('Buyers pay the lowest price any seller offers', 'Looked at the buyers alone.', 'Sellers would then offer less than buyers want.'),
    ],
    hint: 'What must be true of the two quantities?',
    working: 'At the market clearing price, what all firms wish to sell equals what all buyers wish to buy.',
    explanation: 'Equilibrium price and market clearing price are the same thing.',
  },
  {
    marker: 'stable',
    stems: ['When is an equilibrium said to be stable?', 'An equilibrium is stable when:'],
    correct: 'Any disturbance corrects itself, so the market returns to equilibrium',
    wrong: [
      w('The price never changes for any reason', 'Took stable to mean unchanging.', 'Prices do move; a stable equilibrium is one the market returns to after a disturbance.', true),
      w('The government holds the price at that level', 'Brought in government.', 'The adjustment comes from the market itself.'),
      w('The demand and supply curves can never shift', 'Took stable to mean fixed curves.', 'Curves do shift, and equilibrium then moves to a new point.'),
    ],
    hint: 'What happens after the market is disturbed?',
    working: 'A surplus lowers price and a shortage raises it, so the market finds its way back.',
    explanation: 'Stable equilibrium is restored through the working of the market, other things being equal.',
  },
  {
    marker: 'free market',
    stems: ['What is a free market?', 'Which statement best describes a free market?'],
    correct: 'One in which demand and supply take their own course, with no outside intervention',
    wrong: [
      w('One in which goods are given away at no price', 'Mixed a free market with free goods.', 'Free refers to freedom from intervention, not to a zero price.', true),
      w('One in which the government fixes every price', 'Described the opposite.', 'Fixing prices is intervention.'),
      w('One with only a single seller', 'Described a monopoly.', 'The number of sellers is a separate matter.'),
    ],
    hint: 'Free from what?',
    working: 'In a free market, demand and supply act with no intervention by the government or any other entity.',
    explanation: 'A free market leaves price to demand and supply.',
  },
  {
    marker: 'rent, wages, interest and profit',
    stems: ['Which statement is right about rent, wages, interest and profit?'],
    correct: 'They express the value of the services of land, labour, capital and organisation',
    wrong: [
      w('They are the prices of finished goods', 'Took factor prices as product prices.', 'These are prices of the services of factors of production.', true),
      w('They are taxes collected by the government', 'Took factor incomes as taxes.', 'These are payments for the services of factors.'),
      w('They arise only in the very short period', 'Tied them to one time period.', 'Factor prices are not limited to any one period.'),
    ],
    hint: 'Who earns each of these?',
    working: 'Rent, wages, interest and profit are the prices of the services of land, labour, capital and organisation.',
    explanation: 'Prices express the value of goods and of the services of factors of production alike.',
  },
  {
    marker: 'procurement prices',
    stems: ['Why does a government fix procurement prices of foodgrains?'],
    correct: 'To protect the interests of both producers and consumers',
    wrong: [
      w('To protect exporters alone', 'Narrowed the aim to one group.', 'The aim covers both producers and consumers.', true),
      w('To add to its tax collection', 'Took a price as a tax.', 'A procurement price is what is paid for the grain.'),
      w('To stop demand and supply from existing', 'Took intervention as ending the market.', 'Demand and supply still exist; government steps in fully or partly.'),
    ],
    hint: 'Who gains from a known price for grain?',
    working: 'Governments sometimes determine a price fully or partly; procurement prices protect both producers and consumers.',
    explanation: 'Price is generally set by demand and supply, but government sometimes intervenes.',
  },
  {
    marker: 'above equilibrium',
    stems: ['At a market price above equilibrium, what follows?', 'What happens when price stands above equilibrium?'],
    correct: 'A surplus appears, and competing sellers lower the price',
    wrong: [
      w('A shortage appears, and buyers bid the price up', 'Reversed surplus and shortage.', 'Above equilibrium, more is supplied than demanded, so there is a surplus.', true),
      w('A surplus appears, and the price rises further', 'Got the pressure on price backwards.', 'Unsold stock makes sellers cut prices.'),
      w('Nothing changes, as the market has cleared', 'Took any price as clearing the market.', 'The market clears only at equilibrium.'),
    ],
    hint: 'Compare quantity supplied and quantity demanded.',
    working: 'Above equilibrium, quantity supplied exceeds quantity demanded, so sellers cut prices until the gap closes.',
    explanation: 'Surplus lowers price; quantity demanded rises and quantity supplied falls until equilibrium returns.',
  },
];

export const equilibriumTermsTemplate = bankTemplate('equilibrium-terms', 'c7', 'easy', EQUILIBRIUM);

// ---------------------------------------------------------------- c8: effects of shifts

const UP_UP = 'Equilibrium price rises and quantity rises';
const UP_DOWN = 'Equilibrium price rises and quantity falls';
const DOWN_UP = 'Equilibrium price falls and quantity rises';
const DOWN_DOWN = 'Equilibrium price falls and quantity falls';

/** True when two outcomes differ on both price and quantity. */
const bothDiffer = (a: string, b: string) => a.includes('price rises') !== b.includes('price rises') && a.includes('quantity rises') !== b.includes('quantity rises');

function shift(marker: string, stems: string[], correct: string, keyText: string, keyMistake: string, keyWhy: string, hint: string, working: string): BankItem {
  const rest = [UP_UP, UP_DOWN, DOWN_UP, DOWN_DOWN].filter((t) => t !== correct && t !== keyText);
  return {
    marker,
    stems,
    correct,
    wrong: [w(keyText, keyMistake, keyWhy, true), ...rest.map((t) => w(t, bothDiffer(t, correct) ? 'Got both directions wrong.' : 'Got the direction of one effect wrong.', 'Decide which curve shifts and which way, then read off price and quantity.'))],
    hint,
    working,
    explanation: working,
  };
}

const SINGLE: BankItem[] = [
  shift(
    'buyers’ incomes rise',
    ['The good is a normal good, and buyers’ incomes rise while supply is unchanged. What happens?'],
    UP_UP,
    UP_DOWN,
    'Thought a higher price must cut the quantity bought.',
    'The demand curve has shifted right, so the price rise moves along the supply curve and quantity rises too.',
    'Income shifts demand, not supply.',
    'Demand shifts right. Price rises, and the quantity supplied rises along the supply curve.',
  ),
  shift(
    'buyers’ incomes fall',
    ['The good is a normal good, and buyers’ incomes fall while supply is unchanged. What happens?'],
    DOWN_DOWN,
    DOWN_UP,
    'Thought a lower price must raise the quantity bought.',
    'Demand itself has shifted left, so the new equilibrium quantity is smaller.',
    'Income shifts demand, not supply.',
    'Demand shifts left. Price falls, and the quantity falls.',
  ),
  shift(
    'improved technology',
    ['Producers adopt improved technology, cutting unit costs, while demand is unchanged. What happens?'],
    DOWN_UP,
    UP_UP,
    'Treated the change as an increase in demand.',
    'Improved technology raises supply; a rightward shift of supply lowers price.',
    'Technology shifts supply.',
    'Supply shifts right. Price falls, and the quantity rises.',
  ),
  shift(
    'heavy unseasonal rain',
    ['A heavy unseasonal rain destroys much of a crop while demand is unchanged. What happens to that crop’s market?'],
    UP_DOWN,
    UP_UP,
    'Thought a higher price must raise the quantity sold.',
    'Supply has shifted left, so the quantity bought and sold falls, even though price rises.',
    'The rain changes how much can be sold at each price.',
    'Supply shifts left. Price rises, and the quantity falls.',
  ),
  shift(
    'price of a complement falls',
    ['The price of a complement falls while the supply of this good is unchanged. What happens in the market for this good?'],
    UP_UP,
    DOWN_DOWN,
    'Took the fall in the complement’s price as bad for this good.',
    'A cheaper complement raises demand for this good.',
    'Think of cheaper printers and the demand for ink.',
    'Demand shifts right. Price rises, and the quantity rises.',
  ),
  shift(
    'expect the price to rise next year',
    ['Buyers of scooters expect the price to rise next year, and supply is unchanged this year. What happens in this year’s market?'],
    UP_UP,
    UP_DOWN,
    'Thought a higher price must cut the quantity bought.',
    'Buyers bring purchases forward, so demand shifts right and quantity rises too.',
    'What do buyers do now, if the price will be higher later?',
    'Demand shifts right. Price rises, and the quantity rises.',
  ),
];

export const singleShiftTemplate = bankTemplate('single-shift', 'c8', 'easy', SINGLE, [CETERIS], 2);

const QTY_UP_P_UNSURE = 'Quantity rises; the change in price cannot be told';
const QTY_DOWN_P_UNSURE = 'Quantity falls; the change in price cannot be told';
const P_UP_Q_UNSURE = 'Price rises; the change in quantity cannot be told';
const P_DOWN_Q_UNSURE = 'Price falls; the change in quantity cannot be told';
const P_SAME_Q_UP = 'Price is unchanged and quantity rises';
const P_SAME_Q_DOWN = 'Price is unchanged and quantity falls';

const both = (marker: string, stem: string, correct: string, key: Wrong, others: Wrong[], working: string): BankItem => ({
  marker,
  stems: [stem],
  correct,
  wrong: [key, ...others],
  hint: 'Shift each curve in turn, and note which effect is certain.',
  working,
  explanation: working,
});

const SAME: BankItem[] = [
  both(
    'both increase, sizes not stated',
    'Demand and supply both increase, sizes not stated. What can be said for certain?',
    QTY_UP_P_UNSURE,
    w(P_SAME_Q_UP, 'Assumed the two shifts are equal.', 'Price is unchanged only if the shifts happen to be equal, and the sizes are not stated.', true),
    [w(UP_UP, 'Assumed demand shifts by more.', 'Price rises only if demand shifts by more, and the sizes are not stated.'), w(DOWN_UP, 'Assumed supply shifts by more.', 'Price falls only if supply shifts by more, and the sizes are not stated.')],
    'Both shifts raise quantity, so that is certain. They pull price in opposite directions, so its change is uncertain.',
  ),
  both(
    'both decrease, sizes not stated',
    'Demand and supply both decrease, sizes not stated. What can be said for certain?',
    QTY_DOWN_P_UNSURE,
    w(P_SAME_Q_DOWN, 'Assumed the two shifts are equal.', 'Price is unchanged only if the shifts happen to be equal, and the sizes are not stated.', true),
    [w(DOWN_DOWN, 'Assumed demand falls by more.', 'Price falls only if demand falls by more, and the sizes are not stated.'), w(UP_DOWN, 'Assumed supply falls by more.', 'Price rises only if supply falls by more, and the sizes are not stated.')],
    'Both shifts cut quantity, so that is certain. They pull price in opposite directions, so its change is uncertain.',
  ),
  both(
    'increase by equal amounts',
    'Demand and supply increase by equal amounts. What happens?',
    P_SAME_Q_UP,
    w(UP_UP, 'Forgot that the supply increase pushes price down.', 'Equal shifts cancel out on price.', true),
    [w(DOWN_UP, 'Forgot that the demand increase pushes price up.', 'Equal shifts cancel out on price.'), w(P_SAME_Q_DOWN, 'Got the quantity direction wrong.', 'Both increases raise quantity.')],
    'Equal increases leave price where it was and raise quantity.',
  ),
  both(
    'increases by more than supply increases',
    'Demand increases by more than supply increases. What happens?',
    UP_UP,
    w(DOWN_UP, 'Reversed which shift is larger.', 'The larger demand shift dominates, so price rises.', true),
    [w(P_SAME_Q_UP, 'Treated the shifts as equal.', 'They are not equal, so price moves.'), w(UP_DOWN, 'Got the quantity direction wrong.', 'Both increases raise quantity.')],
    'The larger demand shift pulls price up; both shifts raise quantity.',
  ),
  both(
    'increases by more than demand increases',
    'Supply increases by more than demand increases. What happens?',
    DOWN_UP,
    w(UP_UP, 'Reversed which shift is larger.', 'The larger supply shift dominates, so price falls.', true),
    [w(P_SAME_Q_UP, 'Treated the shifts as equal.', 'They are not equal, so price moves.'), w(DOWN_DOWN, 'Got the quantity direction wrong.', 'Both increases raise quantity.')],
    'The larger supply shift pulls price down; both shifts raise quantity.',
  ),
  both(
    'falls by more than supply falls',
    'Demand falls by more than supply falls. What happens?',
    DOWN_DOWN,
    w(UP_DOWN, 'Reversed which shift is larger.', 'The larger fall in demand dominates, so price falls.', true),
    [w(P_SAME_Q_DOWN, 'Treated the shifts as equal.', 'They are not equal, so price moves.'), w(DOWN_UP, 'Got the quantity direction wrong.', 'Both decreases cut quantity.')],
    'The larger fall in demand pulls price down; both shifts cut quantity.',
  ),
  both(
    'falls by more than demand falls',
    'Supply falls by more than demand falls. What happens?',
    UP_DOWN,
    w(DOWN_DOWN, 'Reversed which shift is larger.', 'The larger fall in supply dominates, so price rises.', true),
    [w(P_SAME_Q_DOWN, 'Treated the shifts as equal.', 'They are not equal, so price moves.'), w(UP_UP, 'Got the quantity direction wrong.', 'Both decreases cut quantity.')],
    'The larger fall in supply pulls price up; both shifts cut quantity.',
  ),
];

export const sameDirectionTemplate = bankTemplate('shifts-same-direction', 'c8', 'medium', SAME, [CETERIS]);

const OPPOSITE: BankItem[] = [
  both(
    'demand increases and supply decreases, sizes not stated',
    'In a market, demand increases and supply decreases, sizes not stated. What can be said for certain?',
    P_UP_Q_UNSURE,
    w(UP_UP, 'Assumed the demand shift is the larger.', 'Quantity rises only if the increase in demand is the larger shift, and the sizes are not stated.', true),
    [w(UP_DOWN, 'Assumed the supply shift is the larger.', 'Quantity falls only if the decrease in supply is the larger shift, and the sizes are not stated.'), w(QTY_UP_P_UNSURE, 'Swapped what is certain and what is uncertain.', 'Both shifts push price up, so price is the certain one.')],
    'Both shifts push price up, so that is certain. They pull quantity opposite ways, so its change is uncertain.',
  ),
  both(
    'demand decreases and supply increases, sizes not stated',
    'In a market, demand decreases and supply increases, sizes not stated. What can be said for certain?',
    P_DOWN_Q_UNSURE,
    w(DOWN_UP, 'Assumed the supply shift is the larger.', 'Quantity rises only if the increase in supply is the larger shift, and the sizes are not stated.', true),
    [w(DOWN_DOWN, 'Assumed the demand shift is the larger.', 'Quantity falls only if the decrease in demand is the larger shift, and the sizes are not stated.'), w(QTY_DOWN_P_UNSURE, 'Swapped what is certain and what is uncertain.', 'Both shifts push price down, so price is the certain one.')],
    'Both shifts push price down, so that is certain. They pull quantity opposite ways, so its change is uncertain.',
  ),
  both(
    'larger than the decrease in supply',
    'The increase in demand is larger than the decrease in supply. What happens?',
    UP_UP,
    w(UP_DOWN, 'Reversed which shift is larger.', 'The larger shift decides quantity; here it is demand, so quantity rises.', true),
    [w(DOWN_UP, 'Got the price direction wrong.', 'Both shifts push price up.'), w(DOWN_DOWN, 'Got both directions wrong.', 'Both shifts push price up, and the larger shift raises quantity.')],
    'Both shifts raise price, and the larger increase in demand raises quantity.',
  ),
  both(
    'larger than the increase in demand',
    'The decrease in supply is larger than the increase in demand. What happens?',
    UP_DOWN,
    w(UP_UP, 'Reversed which shift is larger.', 'The larger shift decides quantity; here it is supply, so quantity falls.', true),
    [w(DOWN_DOWN, 'Got the price direction wrong.', 'Both shifts push price up.'), w(DOWN_UP, 'Got both directions wrong.', 'Both shifts push price up, and the larger shift cuts quantity.')],
    'Both shifts raise price, and the larger decrease in supply cuts quantity.',
  ),
  both(
    'costlier input',
    'Buyers’ incomes rise for a normal good, while a costlier input cuts its supply, sizes not stated. What can be said for certain?',
    P_UP_Q_UNSURE,
    w(UP_UP, 'Looked only at the increase in demand.', 'The fall in supply pulls quantity the other way, and the sizes are not stated.', true),
    [w(UP_DOWN, 'Looked only at the fall in supply.', 'The increase in demand pulls quantity the other way, and the sizes are not stated.'), w(QTY_UP_P_UNSURE, 'Treated the shifts as being in the same direction.', 'Demand rises and supply falls, so these are opposite shifts.')],
    'Demand increases and supply decreases: price rises, and the quantity change is uncertain.',
  ),
  both(
    'cheaper complement',
    'A cheaper complement raises demand for a good, while better technology raises its supply, sizes not stated. What can be said for certain?',
    QTY_UP_P_UNSURE,
    w(P_UP_Q_UNSURE, 'Treated the shifts as being in opposite directions.', 'Both demand and supply rise, so quantity is certain and price is not.', true),
    [w(UP_UP, 'Looked only at the increase in demand.', 'The supply increase pulls price down, and the sizes are not stated.'), w(DOWN_UP, 'Looked only at the increase in supply.', 'The demand increase pulls price up, and the sizes are not stated.')],
    'Demand and supply both increase: quantity rises, and the price change is uncertain.',
  ),
];

export const oppositeShiftsTemplate = bankTemplate('shifts-combined', 'c8', 'complex', OPPOSITE, [CETERIS]);
