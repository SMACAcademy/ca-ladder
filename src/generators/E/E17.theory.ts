/**
 * E17 word templates: money and its functions, what drives the demand for it, Keynes's motives, the
 * bond-price logic of speculative demand and the liquidity trap, the inventory approach, Friedman,
 * Tobin, and how the theories differ. Each is drawn from a bank of items; a wrong option is a named
 * slip, and no wrong option states a true answer to its stem.
 */
import type { McqQuestion } from '@/content/types';
import type { Template } from '../api';
import { bankTemplate, type BankItem, type Wrong } from './E17.shared';

const w = (text: string, mistake: string, why: string, key?: true): Wrong => (key ? { text, mistake, why, key } : { text, mistake, why });

// ---------------------------------------------------------------- c1: functions of money

const MEDIUM = 'Medium of exchange';
const UNIT = 'Unit of account';
const STORE = 'Store of value';
const DEFERRED = 'Standard of deferred payment';

/** The three functions other than `correct`, with the named one as the key mistake. */
function functionSlips(correct: string, key: string): Wrong[] {
  const notes: Record<string, [string, string]> = {
    [MEDIUM]: ['Took it for the medium of exchange.', 'The medium of exchange is money passing from hand to hand to settle a purchase now.'],
    [UNIT]: ['Took it for the unit of account.', 'The unit of account is money used as the common measure in which prices are stated.'],
    [STORE]: ['Took it for the store of value.', 'A store of value carries purchasing power forward to spend later.'],
    [DEFERRED]: ['Took it for the standard of deferred payment.', 'That function is money used to fix a sum to be paid at a future date.'],
  };
  return [MEDIUM, UNIT, STORE, DEFERRED]
    .filter((f) => f !== correct)
    .map((f) => {
      const [mistake, why] = notes[f] as [string, string];
      return w(f, mistake, why, f === key ? true : undefined);
    });
}

const FUNCTION_STEM = 'Which function of money does this show?';

const FUNCTIONS: BankItem[] = [
  {
    marker: 'pays a plumber ₹ 800 in cash',
    stems: [`A tenant pays a plumber ₹ 800 in cash for a repair. ${FUNCTION_STEM}`],
    correct: MEDIUM,
    wrong: functionSlips(MEDIUM, STORE),
    hint: 'Is money being used right now to settle a purchase?',
    working: 'Money passes from buyer to seller and settles the deal at once, so no direct swap of goods is needed.',
    explanation: 'Money used to settle a purchase is the medium of exchange: it removes the need to find someone who wants exactly what you have.',
  },
  {
    marker: 'price list shows rice, soap and oil',
    stems: [`A grocer’s price list shows rice, soap and oil all in rupees, so they can be compared at a glance. ${FUNCTION_STEM}`],
    correct: UNIT,
    wrong: functionSlips(UNIT, MEDIUM),
    hint: 'Nothing is being bought yet. What is money doing on the list?',
    working: 'The list only measures the worth of goods in one common unit.',
    explanation: 'Stating every price in one unit is the unit of account function: money is the common measure of value.',
  },
  {
    marker: 'sets aside ₹ 2,000 of cash each month',
    stems: [`A teacher sets aside ₹ 2,000 of cash each month to spend on a family trip next year. ${FUNCTION_STEM}`],
    correct: STORE,
    wrong: functionSlips(STORE, DEFERRED),
    hint: 'Is purchasing power being carried from now to later?',
    working: 'The cash holds purchasing power until the time it is spent.',
    explanation: 'Keeping money to spend later uses it as a store of value.',
  },
  {
    marker: 'sells wheat at harvest and spends the proceeds',
    stems: [`A farmer sells wheat at harvest and spends the proceeds little by little over the next ten months. Between the sale and the spending, which function of money is at work?`],
    correct: STORE,
    wrong: functionSlips(STORE, MEDIUM),
    hint: 'Look at the months between the sale and the spending.',
    working: 'In those months the money only holds purchasing power, as a temporary abode for it.',
    explanation: 'Money splits a sale from a later purchase in time; in between it is a store of value.',
  },
  {
    marker: 'agrees to repay a loan of ₹ 50,000',
    stems: [`A shop owner agrees to repay a loan of ₹ 50,000 in rupees after two years. ${FUNCTION_STEM}`],
    correct: DEFERRED,
    wrong: functionSlips(DEFERRED, STORE),
    hint: 'A sum is being fixed now for payment at a future date.',
    working: 'The agreement fixes a future payment in money.',
    explanation: 'Fixing future payments in money uses it as a standard of deferred payment.',
  },
  {
    marker: 'lease fixes the rent at ₹ 12,000 a month',
    stems: [`A three-year lease fixes the rent at ₹ 12,000 a month for all the months to come. ${FUNCTION_STEM}`],
    correct: DEFERRED,
    wrong: functionSlips(DEFERRED, UNIT),
    hint: 'When will these sums be paid?',
    working: 'The lease settles today what will be paid at future dates.',
    explanation: 'A contract for future payments stated in money relies on money as a standard of deferred payment.',
  },
];

export const moneyFunctionTemplate = bankTemplate('money-function', 'c1', 'easy', FUNCTIONS);

// ---------------------------------------------------------------- c1: qualities of money

const QUALITY_NOTES: Record<string, [string, string]> = {
  'Generally acceptable': ['Chose general acceptability.', 'General acceptability means everyone will take it in payment.'],
  Durable: ['Chose durability.', 'Durability means it lasts through long use.'],
  Portable: ['Chose portability.', 'Portability means it is easy to carry.'],
  Divisible: ['Chose divisibility.', 'Divisibility means it splits into small usable parts without losing value.'],
  Uniform: ['Chose uniformity.', 'Uniformity means every unit of a value is the same as every other.'],
  'Difficult to counterfeit': ['Chose difficulty of counterfeiting.', 'That quality means it cannot be easily reproduced by people.'],
  'Relatively scarce': ['Chose scarcity.', 'Scarcity means there is not an unlimited amount of it.'],
};

function qualitySlips(key: string, others: [string, string]): Wrong[] {
  return [key, ...others].map((q) => {
    const [mistake, why] = QUALITY_NOTES[q] as [string, string];
    return w(q, mistake, why, q === key ? true : undefined);
  });
}

const QUALITY_STEM = 'Which quality of good money is this?';

const QUALITIES: BankItem[] = [
  {
    marker: 'coins of small value let a buyer pay exactly ₹ 7',
    stems: [`Notes and coins of small value let a buyer pay exactly ₹ 7 for a pencil. ${QUALITY_STEM}`],
    correct: 'Divisible',
    wrong: qualitySlips('Portable', ['Uniform', 'Durable']),
    hint: 'What does the small coin allow?',
    working: 'Money comes in small usable parts, so an exact small sum can be paid.',
    explanation: 'Money should divide into small parts without losing value.',
  },
  {
    marker: 'stays usable after years of handling',
    stems: [`A rupee coin stays usable after years of handling. ${QUALITY_STEM}`],
    correct: 'Durable',
    wrong: qualitySlips('Uniform', ['Portable', 'Divisible']),
    hint: 'What is being described: the coin’s worth, or how long it lasts?',
    working: 'The coin lasts through long use.',
    explanation: 'Money should be durable, so it does not wear out quickly in use.',
  },
  {
    marker: 'All ₹ 100 notes are alike',
    stems: [`All ₹ 100 notes are alike, so nobody asks to inspect one note in preference to another. ${QUALITY_STEM}`],
    correct: 'Uniform',
    wrong: qualitySlips('Generally acceptable', ['Durable', 'Relatively scarce']),
    hint: 'What do the notes have in common with one another?',
    working: 'Every unit of the same value is the same as any other.',
    explanation: 'Money should be uniform: one unit is exactly as good as another of the same value.',
  },
  {
    marker: 'printing methods make fakes very hard to produce',
    stems: [`Special paper and printing methods make fakes very hard to produce. ${QUALITY_STEM}`],
    correct: 'Difficult to counterfeit',
    wrong: qualitySlips('Durable', ['Uniform', 'Portable']),
    hint: 'What are the special methods protecting against?',
    working: 'If people could reproduce it easily, it would stop being money.',
    explanation: 'Money should not be easily reproducible by people, or its value collapses.',
  },
  {
    marker: 'A traveller carries a month’s spending in a small wallet',
    stems: [`A traveller carries a month’s spending in a small wallet. ${QUALITY_STEM}`],
    correct: 'Portable',
    wrong: qualitySlips('Divisible', ['Durable', 'Relatively scarce']),
    hint: 'Think about moving it from place to place.',
    working: 'Large value can be moved easily.',
    explanation: 'Money should be easy to transport.',
  },
  {
    marker: 'its paper is worth almost nothing',
    stems: ['A ₹ 500 note buys goods even though its paper is worth almost nothing, because everyone in the country accepts that it has value. What kind of money is this?'],
    correct: 'Fiat money',
    wrong: [
      w('Commodity money', 'Took it for money that is itself a valuable good.', 'Commodity money, such as gold or barley, has worth as a material; this note does not.', true),
      w('Barter money', 'Treated the note as part of barter.', 'Barter is a direct swap of goods, with no money at all.'),
      w('Credit money', 'Took it for a bank deposit.', 'Credit money is bank deposits; this is a note whose value rests on general acceptance.'),
    ],
    hint: 'What stands behind the note’s value?',
    working: 'The note is materially worthless and is not linked to any metal; its value rests on general acceptance.',
    explanation: 'Fiat money has no worth of its own. It has value because a whole country accepts it.',
  },
];

export const moneyQualityTemplate = bankTemplate('money-quality', 'c1', 'easy', QUALITIES);

// ---------------------------------------------------------------- c2: what moves the demand for money

const FACTORS: BankItem[] = [
  {
    marker: 'Incomes in a town rise',
    stems: ['Incomes in a town rise and people spend more. Other things equal, what happens to the demand for money?'],
    correct: 'It rises, because more spending needs more money in hand',
    wrong: [
      w('It falls, because richer people put everything in bonds', 'Took higher income as a reason to hold less money.', 'Higher income means more spending to finance, so more money is held.', true),
      w('It stays the same, because income does not affect money holding', 'Thought only interest matters.', 'Income is a main determinant of the demand for money.'),
      w('It falls, because each rupee buys less', 'Mixed up a rise in income with a rise in prices.', 'Income has risen here, not prices, and neither reason lowers money demand.'),
    ],
    hint: 'What do people do with more income?',
    working: 'More income means more spending, and more spending needs more money to finance it.',
    explanation: 'The demand for money rises with income, because higher income brings higher expenditure.',
  },
  {
    marker: 'general level of prices doubles',
    stems: ['The general level of prices doubles, with real income unchanged. What happens to the nominal money people want to hold?'],
    correct: 'It rises in proportion to the price level',
    wrong: [
      w('It falls, because money has lost value', 'Thought people run from money when prices rise.', 'The same goods now cost more, so more nominal money is needed for them.', true),
      w('It stays the same, because real income is unchanged', 'Mixed up nominal and real money.', 'Real balances can stay the same only if nominal money rises with prices.'),
      w('It rises to more than double, because of the interest rate', 'Brought in the interest rate.', 'The quantity held is directly proportional to the price level.'),
    ],
    hint: 'What does the same shopping basket now cost?',
    working: 'The same goods cost twice as much, so twice the nominal money is needed for them.',
    explanation: 'The nominal quantity people wish to hold is directly proportional to the prevailing price level.',
  },
  {
    marker: 'interest paid on bonds and deposits rises',
    stems: ['The interest paid on bonds and deposits rises. What happens to the quantity of money demanded?'],
    correct: 'It falls, because holding cash now gives up more interest',
    wrong: [
      w('It rises, because higher interest means more money income', 'Read a higher interest rate as a reason to hold more cash.', 'Interest is the cost of holding money; dearer money is held less.', true),
      w('It stays the same, because interest affects only bonds', 'Ignored the opportunity cost.', 'Interest given up is the cost of holding money.'),
      w('It rises, because dearer bonds drive people to cash', 'Moved bond prices the same way as interest.', 'Bond prices fall when interest rises, and the link here is the interest given up.'),
    ],
    hint: 'What does a person give up by holding cash?',
    working: 'The interest on other assets is the opportunity cost of holding money. A higher cost means less is held.',
    explanation: 'Higher interest raises the opportunity cost of holding cash, so the quantity of money demanded falls.',
  },
  {
    marker: 'Internet banking and payment apps spread',
    stems: ['Internet banking and payment apps spread across the country. What happens to the need to hold liquid money?'],
    correct: 'It falls, because funds can be moved and paid at short notice',
    wrong: [
      w('It rises, because people make more payments', 'Counted more payments without counting the easier access.', 'These innovations let people pay without keeping as much money ready.', true),
      w('It stays the same, because innovation does not matter', 'Left financial innovation out of the factors.', 'The degree of financial innovation is one of the factors.'),
      w('It rises, because banks pay no interest on such accounts', 'Gave an unrelated reason.', 'The point is the ease of paying, and it reduces the money held.'),
    ],
    hint: 'If money can be reached in seconds, how much needs to be kept ready?',
    working: 'Easy access to funds means less money needs to be kept liquid.',
    explanation: 'Innovations such as internet banking, payment apps and ATMs reduce the need to hold liquid money.',
  },
  {
    marker: 'interest paid on savings falls sharply',
    stems: ['The interest paid on savings falls sharply. What happens to the quantity of money demanded?'],
    correct: 'It rises, because holding cash now gives up less interest',
    wrong: [
      w('It falls, because people earn less and hold less', 'Treated the interest rate as income.', 'A lower rate makes money cheaper to hold, so more is held.', true),
      w('It stays the same, because savings are not money', 'Ignored the opportunity cost.', 'Interest given up is the cost of holding money, whatever the asset.'),
      w('It falls, because the price level rises', 'Gave a reason that does not follow.', 'The link runs through the interest given up.'),
    ],
    hint: 'Is cash now a dearer or a cheaper thing to hold?',
    working: 'A lower interest rate lowers the opportunity cost of holding money.',
    explanation: 'Lower interest means less is given up by holding cash, so people hold more of it.',
  },
];

export const demandFactorTemplate = bankTemplate('demand-factor', 'c2', 'easy', FACTORS);

// ---------------------------------------------------------------- c2: nature of the demand for money

const NATURE: BankItem[] = [
  {
    marker: 'wanted for what it can buy',
    stems: ['Money is wanted for what it can buy. What is this kind of demand called?'],
    correct: 'Derived demand',
    wrong: [
      w('Direct demand', 'Treated money as wanted in the way food is.', 'Goods satisfy wants directly; money is demanded for its purchasing power.', true),
      w('Joint demand', 'Took it for goods demanded together.', 'Joint demand is for goods used together; that is not the idea here.'),
      w('Consumption demand', 'Treated money as something used up.', 'Money is not consumed; it is wanted for what it buys.'),
    ],
    hint: 'Does the note itself satisfy the want?',
    working: 'People want command over goods and services; money is wanted because of that.',
    explanation: 'The demand for money is derived demand: it is demanded for its purchasing power.',
  },
  {
    marker: 'people want real balances',
    stems: ['Economists say people want real balances, not rupee notes as such. What are real balances?'],
    correct: 'The rupees held, divided by the price level',
    wrong: [
      w('The rupees held, with no allowance for prices', 'Took real balances to be the rupee amount held.', 'Real balances measure what the money can buy, so prices must be allowed for.', true),
      w('The output of the nation at constant prices', 'Mixed up real money and real income.', 'Real income is output; real balances are a stock of money.'),
      w('Money held in gold or silver', 'Took “real” to mean a metal.', 'The word refers to purchasing power over goods, not to material.'),
    ],
    hint: 'What matters to the holder: the rupees, or what they can buy?',
    working: 'Divide the nominal money by the price level to see its command over goods.',
    explanation: 'People want command over real goods and services, so it is nominal money adjusted for prices that matters.',
  },
  {
    marker: 'opportunity cost of holding money',
    stems: ['What is the opportunity cost of holding money?'],
    correct: 'The interest that could be earned on other assets',
    wrong: [
      w('The price of the goods money buys', 'Confused the cost of holding money with the cost of goods.', 'Holding money gives up interest, not goods.', true),
      w('The cost of printing the note', 'Took it as a cost to the issuer.', 'The holder’s cost is what the money could have earned.'),
      w('The fee paid for every purchase', 'Treated it as a payment fee.', 'The cost is the return given up on other assets.'),
    ],
    hint: 'What could the same rupee have earned elsewhere?',
    working: 'Money earns little or nothing, while other assets yield interest. That interest is given up.',
    explanation: 'The cost of holding money is the interest forgone on assets such as bonds or deposits.',
  },
  {
    marker: 'how much of a given stock of wealth to keep as money',
    stems: ['A person decides how much of a given stock of wealth to keep as money rather than as bonds. What is this decision about?'],
    correct: 'The demand for money',
    wrong: [
      w('The supply of money', 'Took the holder’s choice for the supply.', 'The supply of money is the stock available; here the holder is choosing how much to hold.', true),
      w('The level of national income', 'Took a choice about wealth for a flow of income.', 'The wealth is given; only its form is being chosen.'),
      w('The rate of saving', 'Mixed up how much to save with the form of holding.', 'The stock of wealth is given, and the choice is about what form to hold it in.'),
    ],
    hint: 'Is the size of the wealth changing, or only its form?',
    working: 'The stock of wealth is given. The choice is between holding it as money or as other assets.',
    explanation: 'The demand for money is a decision about the form of holding a given stock of wealth.',
  },
  {
    marker: 'turn an asset into cash quickly',
    stems: ['A holder can turn an asset into cash quickly, losing almost nothing on its price. Which term describes this?'],
    correct: 'Liquidity',
    wrong: [
      w('Durability', 'Took a quality of money for a quality of the asset’s sale.', 'Durability is about lasting through use.', true),
      w('Solvency', 'Took a term about debts.', 'Solvency concerns the ability to meet debts.'),
      w('Scarcity', 'Took a quality of money.', 'Scarcity is about limited quantity.'),
    ],
    hint: 'How fast and how fully can it turn into cash?',
    working: 'The ease of turning an asset into cash near full value is its liquidity.',
    explanation: 'An asset is liquid when it can become cash fast and at about its full worth.',
  },
  {
    marker: 'adds up currency and transferable deposits only',
    stems: ['A statistician adds up currency and transferable deposits only, leaving term deposits out. Which measure of money is this?'],
    correct: 'Narrow money',
    wrong: [
      w('Broad money', 'Took it for the wider measure.', 'Broad money also counts other deposits and some securities.', true),
      w('Fiat money', 'Named a kind of money, not a measure.', 'Fiat money says why a note has value, not what is being counted.'),
      w('Real balances', 'Named money adjusted for prices.', 'Real balances allow for the price level; this is a plain rupee count.'),
    ],
    hint: 'Only the means of payment are being counted.',
    working: 'Currency and transferable deposits together are narrow money; broad money counts more.',
    explanation: 'Narrow money is currency plus transferable deposits. Every country includes it in broad money.',
  },
  {
    marker: 'would not be counted in broad money',
    stems: ['Which of these would not be counted in broad money?'],
    correct: 'Shares of stock',
    wrong: [
      w('Commercial paper', 'Took a tradable security for a share.', 'Securities other than shares, such as commercial paper, can count.', true),
      w('Term deposits', 'Left out a deposit held for a fixed period.', 'Deposits that cannot be transferred can still count as broad money.'),
      w('Savings deposits', 'Thought only transferable deposits count.', 'Savings deposits give a store of value and liquidity, so they can count.'),
    ],
    hint: 'Broad money covers deposits and some securities, with one kind of security left out.',
    working: 'Currency, transferable deposits, other deposits and securities other than shares can count.',
    explanation: 'Broad money takes in everything giving a store of value and liquidity, but shares stay outside it.',
  },
];

export const demandNatureTemplate = bankTemplate('demand-nature', 'c2', 'medium', NATURE);

// ---------------------------------------------------------------- c3 and c4: the classical ideas

const FISHER_IDEAS: BankItem[] = [
  {
    marker: 'what does the product PT stand for',
    stems: ['In the equation of exchange, what does the product PT stand for?'],
    correct: 'The demand for money, being the total value of transactions',
    wrong: [
      w('The supply of money', 'Swapped the two sides.', 'MV is the money flow; PT is what that flow pays for.', true),
      w('The number of transactions in the year', 'Took T alone.', 'T is the number; multiplying by P gives their value.'),
      w('The average price level', 'Took P alone.', 'P is the price level; multiplying by T gives the value of transactions.'),
    ],
    hint: 'Multiply a price by a number of deals. What do you get?',
    working: 'The average price times the number of transactions is the value of transactions, which is what money is demanded for.',
    explanation: 'PT is the value of all transactions, and this is the demand for money in the Fisher version.',
  },
  {
    marker: 'take T as fixed in the short run',
    stems: ['Why does the Fisher version take T as fixed in the short run?'],
    correct: 'Full employment is assumed, so the volume of transactions cannot rise',
    wrong: [
      w('People hold a fixed share of income as cash', 'Brought in the Cambridge k.', 'That is the Cambridge idea; T is fixed because of full employment.', true),
      w('The central bank sets the number of transactions', 'Gave T a policy cause.', 'No authority sets T; it follows from national income at full employment.'),
      w('Prices are held fixed by law', 'Mixed up T and P.', 'P is what moves in this theory; T is what stays.'),
    ],
    hint: 'What stops output rising in the short run?',
    working: 'T depends on national income, and with full employment that cannot rise in the short run.',
    explanation: 'T is a function of national income, and full employment fixes it in the short run.',
  },
  {
    marker: 'what took the place of T',
    stems: ['In later versions of MV = PT, what took the place of T?'],
    correct: 'Real output, Y',
    wrong: [
      w('Nominal income, PY', 'Took a money value in place of a volume.', 'T is a volume, so a real quantity replaces it; P is already in the equation.', true),
      w('The rate of interest', 'Brought in a Keynesian variable.', 'The rate of interest is not part of this replacement.'),
      w('Credit money, M′', 'Mixed this up with the expansion for bank deposits.', 'M′ was added to the left side; T sits on the right.'),
    ],
    hint: 'T counts physical dealings. What is its nearest measure for the whole economy?',
    working: 'Later writers measured the volume of activity by real output.',
    explanation: 'Later writers replaced the number of transactions by real output, Y.',
  },
  {
    marker: 'what does V measure',
    stems: ['In the equation of exchange, what does V measure?'],
    correct: 'The average number of times a unit of money is spent in the period',
    wrong: [
      w('The number of transactions in the period', 'Took V for T.', 'T counts the transactions; V counts how often each rupee is used.', true),
      w('The speed at which prices rise', 'Read velocity as inflation.', 'V is about the use of money, not the movement of prices.'),
      w('The amount of money in circulation', 'Took V for M.', 'M is the stock; V is how often that stock is used.'),
    ],
    hint: 'Follow one rupee through a year.',
    working: 'V is the number of times, on average, that one rupee is used in purchases.',
    explanation: 'V tells how many times, on average, a rupee is spent in the period.',
  },
];

export const fisherIdeasTemplate = bankTemplate('fisher-ideas', 'c3', 'medium', FISHER_IDEAS);

const CAMBRIDGE_IDEAS: BankItem[] = [
  {
    marker: 'adds to utility in two ways',
    stems: ['The Cambridge economists said money adds to utility in two ways. Which pair is it?'],
    correct: 'It lets a sale and a purchase fall at different times, and it is a hedge against uncertainty',
    wrong: [
      w('It earns interest, and it lets holders gain on bonds', 'Gave reasons for holding bonds, not money.', 'Money earns little; its utility is in timing and in safety.', true),
      w('It is backed by gold, and it is easy to carry', 'Gave qualities of money, not its uses here.', 'The two ways are about splitting deals in time and meeting uncertainty.'),
      w('It raises real income, and it lowers prices', 'Gave effects on the economy.', 'The approach is about why a person gains by holding money.'),
    ],
    hint: 'Think about time and about the unknown.',
    working: 'Money separates sale from purchase, and it protects the holder against uncertainty.',
    explanation: 'Holding money splits a sale from a later purchase and guards against uncertainty, so the approach covers transactions and precaution.',
  },
  {
    marker: 'temporary abode of purchasing power',
    stems: ['Why is money called a temporary abode of purchasing power in the Cambridge approach?'],
    correct: 'Sales and purchases do not happen together, so money holds buying power in between',
    wrong: [
      w('Money must be swapped for bonds as soon as it is received', 'Treated money as waiting only for bonds.', 'It holds buying power between a sale and a purchase of goods.', true),
      w('Money loses all its value after a short time', 'Read temporary as a loss of value.', 'The stay is temporary; the value is not lost.'),
      w('Money can be held only until the next pay date', 'Read temporary as a legal limit.', 'No limit applies; the gap between sale and purchase sets the time.'),
    ],
    hint: 'What happens between selling something and buying something else?',
    working: 'In the gap between a sale and a later purchase, buying power rests in money.',
    explanation: 'Because sale and purchase are not simultaneous, money is the resting place of purchasing power between them.',
  },
  {
    marker: 'What does the Cambridge k reflect',
    stems: ['What does the Cambridge k reflect?'],
    correct: 'The structure of the economy and its monetary habits',
    wrong: [
      w('The rate of interest on bonds', 'Brought in the Keynesian variable.', 'k is a share of income, set by structure and habit.', true),
      w('The speed at which prices rise', 'Took k for inflation.', 'k is the share of income held as money, not a rate of price change.'),
      w('The number of transactions in a year', 'Took k for T.', 'T is Fisher’s count of transactions; k is a share of income.'),
    ],
    hint: 'What would make people in one country keep more cash than in another?',
    working: 'k depends on how often people are paid and spend, and on their habits of holding money.',
    explanation: 'The Cambridge k is a parameter shaped by the economy’s structure and people’s monetary habits.',
  },
  {
    marker: 'Fisher and Cambridge versions chiefly see money',
    stems: ['How do the Fisher and Cambridge versions chiefly see money, and what follows?'],
    correct: 'As a means of exchange, so theirs is a transactions demand for money',
    wrong: [
      w('As an asset held for gain, so theirs is a speculative demand', 'Applied the Keynesian speculative motive.', 'Speculation on bond prices is not their subject.', true),
      w('As a safe part of a portfolio, so theirs is a demand shaped by risk', 'Applied Tobin’s portfolio approach.', 'Risk and diversifying came later, with Tobin.'),
      w('As an inventory kept for payments, so theirs is a demand set by a broker’s fee', 'Applied the inventory approach.', 'The broker’s fee came later, with Baumol and Tobin.'),
    ],
    hint: 'Both tie money to the buying and selling of goods.',
    working: 'Both versions treat money chiefly as a means of transactions.',
    explanation: 'Both versions are chiefly concerned with money as a means of exchange, so they are models of transactions demand.',
  },
];

export const cambridgeIdeasTemplate = bankTemplate('cambridge-ideas', 'c4', 'medium', CAMBRIDGE_IDEAS);

// ---------------------------------------------------------------- c5: Keynes's motives

const TRANSACTIONS = 'Transactions motive';
const PRECAUTIONARY = 'Precautionary motive';
const SPECULATIVE = 'Speculative motive';
const SAVINGS = 'Savings motive';

function motiveSlips(correct: string, key: string): Wrong[] {
  const notes: Record<string, [string, string]> = {
    [TRANSACTIONS]: ['Took it for the transactions motive.', 'The transactions motive covers planned spending in the gap between receipts and payments.'],
    [PRECAUTIONARY]: ['Took it for the precautionary motive.', 'The precautionary motive covers expenses nobody can foresee.'],
    [SPECULATIVE]: ['Took it for the speculative motive.', 'The speculative motive is about gaining from future changes in interest rates and bond prices.'],
    [SAVINGS]: ['Named a motive Keynes does not list.', 'Keynes gives three motives: transactions, precautionary and speculative.'],
  };
  return [TRANSACTIONS, PRECAUTIONARY, SPECULATIVE, SAVINGS]
    .filter((m) => m !== correct)
    .map((m) => {
      const [mistake, why] = notes[m] as [string, string];
      return w(m, mistake, why, m === key ? true : undefined);
    });
}

const MOTIVE_STEM = 'Under Keynes’s theory, which motive is this?';

const MOTIVES: BankItem[] = [
  {
    marker: 'is paid on the first of the month',
    stems: [`An office worker is paid on the first of the month and keeps cash for rent, food and bus fares until the next payday. ${MOTIVE_STEM}`],
    correct: TRANSACTIONS,
    wrong: motiveSlips(TRANSACTIONS, PRECAUTIONARY),
    hint: 'Are these expenses planned?',
    working: 'Receipts and spending do not fall on the same days, and this cash bridges the gap.',
    explanation: 'This is the income side of the transactions motive: bridging the gap between receipt of income and planned spending.',
  },
  {
    marker: 'keeps cash to pay suppliers before customers settle',
    stems: [`A wholesaler keeps cash to pay suppliers before customers settle their bills. ${MOTIVE_STEM}`],
    correct: TRANSACTIONS,
    wrong: motiveSlips(TRANSACTIONS, SPECULATIVE),
    hint: 'This is a regular gap in the course of business.',
    working: 'The firm’s receipts and payments are not synchronised, and the cash bridges the gap.',
    explanation: 'This is the business side of the transactions motive.',
  },
  {
    marker: 'keeps ₹ 20,000 aside in case of a sudden hospital bill',
    stems: [`A retired couple keeps ₹ 20,000 aside in case of a sudden hospital bill. ${MOTIVE_STEM}`],
    correct: PRECAUTIONARY,
    wrong: motiveSlips(PRECAUTIONARY, TRANSACTIONS),
    hint: 'Is this expense known in advance?',
    working: 'The money is held against an unforeseen need.',
    explanation: 'Cash kept for unforeseen and unpredictable needs is held under the precautionary motive.',
  },
  {
    marker: 'keeps spare cash in case a machine breaks down',
    stems: [`A workshop keeps spare cash in case a machine breaks down without warning. ${MOTIVE_STEM}`],
    correct: PRECAUTIONARY,
    wrong: motiveSlips(PRECAUTIONARY, TRANSACTIONS),
    hint: 'Firms too can face the unexpected.',
    working: 'The money is held for an unanticipated expense.',
    explanation: 'Businesses as well as individuals hold precautionary balances.',
  },
  {
    marker: 'holds cash now, expecting bond prices to fall',
    stems: [`An investor holds cash now, expecting bond prices to fall so that bonds can be bought cheaper later. ${MOTIVE_STEM}`],
    correct: SPECULATIVE,
    wrong: motiveSlips(SPECULATIVE, PRECAUTIONARY),
    hint: 'The cash is waiting for a change in the market.',
    working: 'The money is held to gain from a future change in bond prices.',
    explanation: 'Holding cash to exploit expected changes in interest rates and bond prices is the speculative motive.',
  },
  {
    marker: 'precautionary balances respond',
    stems: ['In Keynes’s view, how do precautionary balances respond to income and to the rate of interest?'],
    correct: 'They move with income and barely respond to the rate of interest',
    wrong: [
      w('They barely respond to income and move strongly with the rate of interest', 'Treated them as speculative balances.', 'The rate of interest is what drives speculative balances.', true),
      w('They respond strongly to both', 'Added a link to the rate of interest.', 'Like transactions balances, they are not very sensitive to the rate.'),
      w('They respond to neither', 'Treated them as a fixed sum.', 'The amount set aside depends on the size of income.'),
    ],
    hint: 'Keynes treats them much like transactions balances.',
    working: 'Precautionary balances, like transactions balances, depend on income and are little affected by interest.',
    explanation: 'A larger income means more set aside for the unforeseen, while the rate of interest makes little difference.',
  },
];

export const keynesMotiveTemplate = bankTemplate('keynes-motive', 'c5', 'easy', MOTIVES);

// ---------------------------------------------------------------- c6: speculative demand

const SPECULATION: BankItem[] = [
  {
    marker: 'current rate of interest is well above the critical rate',
    stems: ['A wealth-holder finds that the current rate of interest is well above the critical rate. What does Keynes say this person does?'],
    correct: 'Holds only bonds, expecting the rate to fall and bond prices to rise',
    wrong: [
      w('Holds only cash, expecting the rate to rise and bond prices to fall', 'Reversed the rule.', 'A high rate is expected to fall, which means a capital gain on bonds.', true),
      w('Holds only cash, expecting the rate to fall and bond prices to rise', 'Got the expectation right but drew the wrong action.', 'A rise in bond prices is a capital gain, so bonds are the asset to hold.'),
      w('Holds equal amounts of cash and bonds', 'Used a mix, which comes from later theories.', 'Keynes’s typical individual holds all of one or all of the other.'),
    ],
    hint: 'If the rate is above normal, which way is it expected to move?',
    working: 'High rate → expected fall → expected rise in bond prices → high interest plus capital gain on bonds.',
    explanation: 'With the rate above the critical rate, bonds offer both a high return and an expected capital gain, so the portfolio is wholly bonds.',
  },
  {
    marker: 'current rate of interest is well below the critical rate',
    stems: ['A wealth-holder finds that the current rate of interest is well below the critical rate. What does Keynes say this person does?'],
    correct: 'Holds only cash, expecting the rate to rise and bond prices to fall',
    wrong: [
      w('Holds only bonds, expecting the rate to fall and bond prices to rise', 'Reversed the rule.', 'A low rate is expected to rise, which means a capital loss on bonds.', true),
      w('Holds only bonds, expecting the rate to rise and bond prices to fall', 'Got the expectation right but drew the wrong action.', 'A fall in bond prices is a capital loss, so bonds are the asset to avoid.'),
      w('Holds equal amounts of cash and bonds', 'Used a mix, which comes from later theories.', 'Keynes’s typical individual holds all of one or all of the other.'),
    ],
    hint: 'If the rate is below normal, which way is it expected to move?',
    working: 'Low rate → expected rise → expected fall in bond prices → capital loss on bonds, and little interest given up.',
    explanation: 'With the rate below the critical rate, cash avoids an expected capital loss and gives up little interest, so the portfolio is wholly cash.',
  },
  {
    marker: 'current rate of interest exactly equals the critical rate',
    stems: ['A wealth-holder finds that the current rate of interest exactly equals the critical rate. What does Keynes say about this person?'],
    correct: 'The person is indifferent between cash and bonds',
    wrong: [
      w('The person must hold only bonds', 'Applied the rule for a high rate.', 'Bonds alone are held only when the current rate is above the critical rate.', true),
      w('The person must hold only cash', 'Applied the rule for a low rate.', 'Cash alone is held only when the current rate is below the critical rate.'),
      w('The person must sell all assets and buy goods', 'Went outside the choice of cash and bonds.', 'The theory compares only cash and bonds.'),
    ],
    hint: 'If the current rate is the normal rate, is any change expected?',
    working: 'At the critical rate no gain or loss makes one asset better than the other.',
    explanation: 'At the critical rate, the wealth-holder is indifferent between cash and bonds.',
  },
  {
    marker: 'market rate of interest goes up',
    stems: ['The market rate of interest goes up. What happens to the market value of existing bonds?'],
    correct: 'It falls, because bond values and market rates move inversely',
    wrong: [
      w('It rises, because bonds now pay more', 'Thought existing bonds share in the higher rate.', 'Existing bonds pay what they always paid, so they are worth less than new ones.', true),
      w('It stays the same, because the interest payment is fixed', 'Looked at the payment, not the price.', 'The payment is fixed, so the market price must adjust.'),
      w('It rises, because people expect a capital loss', 'Gave a reason that points the other way.', 'An expected loss would push the price down, not up.'),
    ],
    hint: 'Would you pay the old price for a bond that pays less than a new one?',
    working: 'Market value and the market rate of interest move in opposite directions.',
    explanation: 'A rise in the market rate lowers the market value of bonds, and a fall raises it.',
  },
  {
    marker: 'expected return on bonds in Keynes’s analysis',
    stems: ['What makes up the expected return on bonds in Keynes’s analysis?'],
    correct: 'The interest payment and the expected rate of capital gain',
    wrong: [
      w('The interest payment alone', 'Left out the expected change in the bond’s price.', 'Expected changes in bond prices drive the speculative motive.', true),
      w('The expected capital gain alone', 'Left out the interest.', 'The interest payment is the first part of the return.'),
      w('The dividend and the bonus', 'Used terms that belong to shares.', 'Bonds yield interest and a possible capital gain.'),
    ],
    hint: 'A bond can pay you in two ways.',
    working: 'Keynes takes the expected return on money as zero, and the return on bonds as interest plus expected capital gain.',
    explanation: 'Bonds offer an interest payment and an expected rate of capital gain; money offers an expected return of zero.',
  },
  {
    marker: 'moving from one wealth-holder to the aggregate',
    stems: ['What happens to the shape of the speculative demand curve on moving from one wealth-holder to the aggregate?'],
    correct: 'The break disappears, and the curve slopes downward continuously',
    wrong: [
      w('The break stays, and the aggregate jumps at one rate', 'Treated the whole economy as one person.', 'Adding up across holders removes the break.', true),
      w('The curve slopes upward', 'Reversed the relation.', 'Speculative demand and the rate of interest are inversely related.'),
      w('The curve becomes a vertical line', 'Treated speculative demand as unaffected by interest.', 'Aggregate speculative demand changes with the rate of interest.'),
    ],
    hint: 'One person’s demand jumps. What happens when many are added up?',
    working: 'One holder switches all at once at one critical rate; the aggregate does not.',
    explanation: 'The aggregate speculative demand curve has no break and slopes downward, showing the inverse relation with the rate of interest.',
  },
];

export const speculativeLogicTemplate = bankTemplate('speculative-logic', 'c6', 'medium', SPECULATION);

const TRAP: BankItem[] = [
  {
    marker: 'adds to the money supply during a liquidity trap',
    stems: ['A central bank adds to the money supply during a liquidity trap. What is the result?'],
    correct: 'Interest and income hardly change, because the public hoards the extra money',
    wrong: [
      w('The rate of interest falls and investment rises strongly', 'Applied the normal effect of easier money.', 'In the trap people hold any amount of money supplied, so the normal effect fails.', true),
      w('The rate of interest rises and income falls', 'Moved the rate the wrong way.', 'In the trap the rate does not respond at all.'),
      w('Prices rise in proportion to money, as in the quantity theory', 'Applied the quantity theory here.', 'The extra money is held idle, so it is not spent.'),
    ],
    hint: 'What will people do with extra money in this situation?',
    working: 'People are ready to hold whatever is supplied at the given rate, so the extra money stays idle.',
    explanation: 'In a liquidity trap, more money does not move the rate of interest or income: monetary policy loses its power.',
  },
  {
    marker: 'shape of the speculative demand curve in a liquidity trap',
    stems: ['What is the shape of the speculative demand curve in a liquidity trap?'],
    correct: 'Perfectly elastic, parallel to the X axis',
    wrong: [
      w('Perfectly inelastic, parallel to the Y axis', 'Mixed up the two extremes.', 'Any quantity of money is held at the given rate, so the curve is flat.', true),
      w('Upward sloping', 'Reversed the usual slope.', 'Speculative demand is never upward sloping in the theory.'),
      w('A rectangular hyperbola', 'Used a shape from another topic.', 'The curve is a flat line in the trap.'),
    ],
    hint: 'At the given rate, how much money will people hold?',
    working: 'People will hold any amount at the given rate, so quantity is unlimited at that one rate.',
    explanation: 'Any amount of money is held at that one rate, so demand is perfectly elastic and the curve is flat, parallel to the X axis.',
  },
  {
    marker: 'near-zero short-term rate of interest',
    stems: ['With a near-zero short-term rate of interest, why do people choose money over bonds?'],
    correct: 'Money earns about the same and can also be used in transactions',
    wrong: [
      w('Bonds then pay more, but they are hard to buy', 'Thought bonds gain at a zero rate.', 'At a zero rate bonds offer no more than money, and money is usable in payments.', true),
      w('Money then earns a high rate of interest', 'Gave money a return it does not have.', 'Money earns about nothing; the point is that bonds do no better.'),
      w('The government bans new bonds', 'Gave a legal reason.', 'The reason is the comparison of returns and usefulness.'),
    ],
    hint: 'Compare the two assets: what can one do that the other cannot?',
    working: 'The opportunity cost of holding money is about zero, and money can be spent directly.',
    explanation: 'With no return to give up, nobody prefers bonds to money, which has the added use in transactions.',
  },
  {
    marker: 'wishes to hold bonds and to hold money',
    stems: ['In a liquidity trap, how do the public’s wishes to hold bonds and to hold money change?'],
    correct: 'Bond demand falls towards zero and money demand rises towards infinity',
    wrong: [
      w('Bond demand rises towards infinity and money demand falls towards zero', 'Reversed the two.', 'People fear a capital loss on bonds, so they want money.', true),
      w('Both fall towards zero', 'Thought people want neither.', 'The wealth must be held in some form, and in the trap that is money.'),
      w('Both stay as they were', 'Treated the trap as a normal state.', 'The trap is an extreme position in the choice of assets.'),
    ],
    hint: 'People expect the rate to rise. How do they feel about bonds?',
    working: 'An expected rise in the rate means a fall in bond prices and a capital loss, so people avoid bonds.',
    explanation: 'In the trap people avoid bonds because of the capital loss they expect, and hold money instead.',
  },
  {
    marker: 'what a liquidity trap means for monetary policy',
    stems: ['Which of these states what a liquidity trap means for monetary policy?'],
    correct: 'It is ineffective, as it cannot move the rate of interest',
    wrong: [
      w('It is at its most powerful, as any added money is fully spent', 'Reversed the conclusion.', 'The added money is hoarded, not spent.', true),
      w('It works only through the rate of interest rising', 'Gave the policy a route that does not exist here.', 'The rate does not respond in the trap.'),
      w('It is no longer needed, as output is at its peak', 'Treated the trap as a sign of a healthy economy.', 'The trap arises when the economy needs a stimulus but policy cannot give it.'),
    ],
    hint: 'Could an open market purchase change anything here?',
    working: 'Open market operations affect neither the rate of interest nor income in the trap.',
    explanation: 'A liquidity trap is another name for ineffective monetary policy: the authority cannot stimulate the economy through money.',
  },
];

export const liquidityTrapTemplate = bankTemplate('liquidity-trap', 'c6', 'complex', TRAP);

// ---------------------------------------------------------------- c7: inventory approach

const INVENTORY: BankItem[] = [
  {
    marker: 'money viewed in the inventory approach',
    stems: ['How is money viewed in the inventory approach to transactions balances?'],
    correct: 'As a stock kept for payments, like a shop’s inventory of goods',
    wrong: [
      w('As a risky asset held for capital gains', 'Mixed this up with speculative demand.', 'The inventory approach deals with transactions balances, not speculation.', true),
      w('As a measure of the wealth of the nation', 'Took it as a measure of wealth.', 'The approach is about how much cash to keep for payments.'),
      w('As a function of the price level only', 'Ignored the interest and fee.', 'The fee and the rate of interest both matter in this approach.'),
    ],
    hint: 'Think of how a shop decides how much stock to keep.',
    working: 'Cash, like stock in a shop, costs something to hold and something to reorder.',
    explanation: 'Baumol and Tobin treat real cash balances as an inventory held for transactions.',
  },
  {
    marker: 'two media of storing value in the inventory models',
    stems: ['What are the two media of storing value in the inventory models?'],
    correct: 'Money and an interest-bearing financial asset',
    wrong: [
      w('Money and gold', 'Replaced the interest-bearing asset with a metal.', 'The models set money against an asset paying interest.', true),
      w('Bonds and shares', 'Left out money.', 'Money is one of the two media.'),
      w('Current income and permanent income', 'Took income for a store of value.', 'Income is a flow; the models concern assets.'),
    ],
    hint: 'One asset pays no interest; the other does.',
    working: 'People choose between money and an interest-bearing alternative, with a fixed cost of moving between the two.',
    explanation: 'The models assume money and an interest-bearing alternative, with a fixed transfer cost between them.',
  },
  {
    marker: 'broker’s fee for moving funds rises',
    stems: ['The broker’s fee for moving funds rises. What happens under the inventory approach?'],
    correct: 'Transactions demand for money rises, and average bond holding falls',
    wrong: [
      w('Transactions demand for money falls, and average bond holding rises', 'Reversed the effect.', 'A dearer transfer means fewer transfers and more cash held.', true),
      w('Neither changes, as the fee is too small to matter', 'Ignored the fee.', 'The fee is a part of the cost being minimised.'),
      w('Both rise, as wealth rises with the fee', 'Treated a cost as a gain.', 'The fee is a cost; it does not add to wealth.'),
    ],
    hint: 'With dearer trips to the broker, would you make more trips or fewer?',
    working: 'A higher fee means fewer transfers, so each is larger and more cash is held on average.',
    explanation: 'A dearer transfer makes it more costly to switch funds into bonds, so people hold more money and fewer bonds.',
  },
  {
    marker: 'optimal average money holding',
    stems: ['According to the Baumol and Tobin approach, how does the optimal average money holding depend on the nominal rate of interest?'],
    correct: 'It is a negative function of the rate of interest',
    wrong: [
      w('It is a positive function of the rate of interest', 'Reversed the relation.', 'The rate is the cost of holding cash, so it lowers the holding.', true),
      w('It does not depend on the rate of interest', 'Applied Keynes’s view of transaction balances.', 'This approach shows that transactions demand does depend on the rate.'),
      w('It depends only on the price level', 'Left out income, the fee and the rate.', 'The holding depends on all of them.'),
    ],
    hint: 'r sits on the bottom of the square root rule.',
    working: 'In C = √(2bY ÷ r), a higher r gives a smaller C.',
    explanation: 'The optimal holding rises with income, the price level and transaction costs, and falls with the nominal rate of interest.',
  },
];

export const inventoryIdeaTemplate = bankTemplate('inventory-idea', 'c7', 'medium', INVENTORY);

// ---------------------------------------------------------------- c8: Friedman

const FRIEDMAN: BankItem[] = [
  {
    marker: 'Which income determines the demand for money according to Friedman',
    stems: ['Which income determines the demand for money according to Friedman?'],
    correct: 'Permanent income, the present expected value of all future income',
    wrong: [
      w('Current income, as received this year', 'Used the Keynesian measure.', 'Friedman uses permanent income in place of current income.', true),
      w('Money income divided by the price level', 'Gave real income.', 'Friedman’s measure of wealth looks at all future income.'),
      w('Wage income alone', 'Narrowed the measure.', 'It covers all expected future income.'),
    ],
    hint: 'Think long-term, not this year.',
    working: 'Permanent income is Friedman’s measure of wealth: the present expected value of all future income.',
    explanation: 'Friedman holds that permanent income, not current income, determines the demand for money.',
  },
  {
    marker: 'returns on bonds and shares both decline',
    stems: ['The returns on bonds and shares both decline. What happens to the nominal demand for money under Friedman’s restatement?'],
    correct: 'It rises, because the opportunity cost of money has fallen',
    wrong: [
      w('It falls, because people are earning less from wealth', 'Read lower returns as lower money demand.', 'Lower returns on other assets make money cheaper to hold.', true),
      w('It stays the same, because only income matters', 'Left out relative returns.', 'Relative returns on assets are one of the two main factors.'),
      w('It falls, because the opportunity cost of money has risen', 'Read lower returns elsewhere as a higher cost of money.', 'Returns on other assets are the cost of holding money, so that cost has fallen.'),
    ],
    hint: 'What does money holding now give up?',
    working: 'Bond and share returns are the opportunity cost of money; if they fall, holding money costs less.',
    explanation: 'The nominal demand for money rises when the opportunity cost of holding it falls, and falls when that cost rises.',
  },
  {
    marker: 'positive rate of inflation',
    stems: ['What does a positive rate of inflation do to money holders in Friedman’s analysis?'],
    correct: 'It cuts what money balances can buy, so holding them costs more',
    wrong: [
      w('It adds to what money balances can buy', 'Reversed the effect on real value.', 'Rising prices lower what each rupee can buy.', true),
      w('It has no effect, as only permanent income matters', 'Left inflation out.', 'Inflation is one of the four determinants named.'),
      w('It lowers the rate of return on bonds to zero', 'Gave an effect that does not follow.', 'Inflation works through the real value of money balances.'),
    ],
    hint: 'What happens to what ₹ 100 can buy?',
    working: 'Inflation erodes the purchasing power of cash, so holding cash costs more.',
    explanation: 'Inflation eats into what money balances can buy, so holding them becomes dearer.',
  },
  {
    marker: 'price level rises in Friedman’s restatement',
    stems: ['The price level rises in Friedman’s restatement. What happens to the nominal demand for money?'],
    correct: 'It rises, because it is positively related to the price level',
    wrong: [
      w('It falls, because it is inversely related to the price level', 'Reversed the relation.', 'Higher prices call for more nominal money.', true),
      w('It stays the same, because only returns matter', 'Left out the price level.', 'The price level is one of the four determinants.'),
      w('It stays the same, because permanent income is fixed', 'Took one factor as settling the whole answer.', 'Nominal demand moves with the price level even if permanent income does not.'),
    ],
    hint: 'Same goods, higher prices.',
    working: 'If the price level rises, the demand for money rises, and vice versa.',
    explanation: 'The nominal demand for money is positively related to the price level.',
  },
  {
    marker: 'How does Friedman approach the demand for money',
    stems: ['How does Friedman approach the demand for money?'],
    correct: 'As one case of the wider theory of demand for capital assets',
    wrong: [
      w('As a purely transactions demand fixed by the velocity', 'Applied the old quantity theory.', 'The restatement treats money as one asset among others.', true),
      w('As a demand held only for speculation on bond prices', 'Treated it as the Keynesian speculative motive alone.', 'The restatement extends that idea to asset theory in general.'),
      w('As a cost to be minimised, as in stock control', 'Applied the inventory approach.', 'That is the approach of Baumol and Tobin.'),
    ],
    hint: 'To Friedman, money is like any other durable good or asset.',
    working: 'Demand for money is affected by the same factors as the demand for any other asset.',
    explanation: 'Friedman works within asset price theory: money is demanded according to permanent income and relative returns.',
  },
  {
    marker: 'five asset classes in Friedman’s restatement',
    stems: ['Which list gives the five asset classes in Friedman’s restatement?'],
    correct: 'Money, bonds, equity, physical capital and human capital',
    wrong: [
      w('Money, bonds, equity, gold and foreign currency', 'Listed only financial and metal assets.', 'Physical and human capital are on the list.', true),
      w('Cash, savings deposits, time deposits, bonds and shares', 'Listed only bank and market assets.', 'The classes go beyond financial assets.'),
      w('Land, labour, capital, enterprise and money', 'Listed the factors of production.', 'That is a list from another topic.'),
    ],
    hint: 'A person’s skills count as one of the assets.',
    working: 'The discount rate is the average return on money, bonds, equity, physical capital and human capital.',
    explanation: 'The five classes are money, bonds, equity, physical capital and human capital.',
  },
];

export const friedmanDeterminantsTemplate = bankTemplate('friedman-determinants', 'c8', 'medium', FRIEDMAN);

// ---------------------------------------------------------------- c9: Tobin

const TOBIN: BankItem[] = [
  {
    marker: 'risk averter choose among safe and risky assets',
    stems: ['In Tobin’s analysis, how does a risk averter choose among safe and risky assets?'],
    correct: 'By holding a balanced mix of the two',
    wrong: [
      w('By holding only the riskiest asset for the highest return', 'Forgot that risk has a cost to this person.', 'A risk averter accepts less return for less risk.', true),
      w('By holding only cash, for zero risk', 'Forgot that cash alone gives no return.', 'People want some return too, so they do not hold only money.'),
      w('By switching wholly between cash and bonds at one rate', 'Applied Keynes’s individual.', 'Tobin’s investor diversifies rather than going all one way.'),
    ],
    hint: 'What does diversifying achieve?',
    working: 'More risky assets mean more return and more risk; only safe ones mean no risk and no return. So people mix them.',
    explanation: 'Tobin’s investor diversifies, holding a combination of money, bonds and shares.',
  },
  {
    marker: 'rate of return on bonds rises in Tobin’s model',
    stems: ['The rate of return on bonds rises in Tobin’s model. What happens to the holding of money?'],
    correct: 'It falls, as a greater share of wealth moves into bonds',
    wrong: [
      w('It rises, as people need more cash to buy bonds', 'Treated bond buying as a reason to hold cash.', 'A better return attracts wealth away from money.', true),
      w('It stays the same, as risk is unchanged', 'Left the return out.', 'The trade-off depends on the return as well.'),
      w('It falls to zero, as all wealth moves into bonds', 'Took the result to its extreme.', 'A risk averter still keeps some money.'),
    ],
    hint: 'A higher return makes which asset more attractive?',
    working: 'With a higher return on bonds, people hold more bonds and less money.',
    explanation: 'At a higher rate of interest the demand for money is lower and people hold more bonds, and vice versa.',
  },
  {
    marker: 'liquidity preference function drawn by Tobin',
    stems: ['With the rate of interest on the vertical axis and money demand on the horizontal axis, how does the liquidity preference function drawn by Tobin slope?'],
    correct: 'Downward',
    wrong: [
      w('Upward', 'Reversed the relation.', 'A higher rate of interest goes with less money held.', true),
      w('It is vertical', 'Treated the demand as fixed.', 'The asset demand changes with the rate of interest.'),
      w('It is horizontal at every rate', 'Treated the trap as the general case.', 'Tobin’s function slopes down.'),
    ],
    hint: 'Higher rate, less money.',
    working: 'Asset demand for money rises as the rate on bonds falls.',
    explanation: 'The curve slopes downward: asset demand for money rises as the rate of interest on bonds falls.',
  },
  {
    marker: 'meant by risk aversion',
    stems: ['What is meant by risk aversion in the demand for money?'],
    correct: 'Preferring less risk to more at a given rate of return',
    wrong: [
      w('Refusing to hold any risky asset at all', 'Took aversion for a total refusal.', 'A risk averter still holds some risky assets.', true),
      w('Preferring less return to more', 'Misread the assumption.', 'Tobin assumes people prefer more wealth to less.'),
      w('Preferring more risk at a given rate of return', 'Reversed the meaning.', 'That describes the opposite attitude.'),
    ],
    hint: 'Hold the return constant and compare.',
    working: 'For the same return, the investor picks the safer asset.',
    explanation: 'Risk aversion means preferring less risk to more at a given rate of return.',
  },
  {
    marker: 'money in Tobin’s portfolio',
    stems: ['What is the place of money in Tobin’s portfolio?'],
    correct: 'A safe asset that gives no return, traded off against riskier returns',
    wrong: [
      w('A risky asset that gives the highest return', 'Swapped money and bonds.', 'Money is the safe asset and earns no interest.', true),
      w('A means of payment and nothing more', 'Treated the portfolio as a transactions question.', 'Here money is held as an asset, a store of wealth.'),
      w('A safe asset that gives the highest return', 'Thought safety comes with high return.', 'The whole trade-off is that safety costs return.'),
    ],
    hint: 'What is the trade-off about?',
    working: 'An investor gives up some of the return on bonds to reduce risk, and this is why money is held.',
    explanation: 'Money is safe but yields no interest. An investor sacrifices some return from bonds for lower risk.',
  },
];

export const tobinPortfolioTemplate = bankTemplate('tobin-portfolio', 'c9', 'medium', TOBIN);

// ---------------------------------------------------------------- c9: comparing the theories

const FISHER = 'The Fisher transactions approach';
const CAMBRIDGE = 'The Cambridge cash balance approach';
const KEYNES = 'The Keynesian liquidity preference theory';
const INVENTORY_NAME = 'The inventory approach of Baumol and Tobin';
const FRIEDMAN_NAME = 'Friedman’s restatement of the quantity theory';
const TOBIN_NAME = 'Tobin’s portfolio approach';

const NAME_NOTES: Record<string, [string, string]> = {
  [FISHER]: ['Named the Fisher approach.', 'Fisher works from MV = PT and looks at the supply of money and prices.'],
  [CAMBRIDGE]: ['Named the Cambridge approach.', 'The Cambridge approach makes money demand a share of money income, Md = kPY.'],
  [KEYNES]: ['Named the Keynesian theory.', 'Keynes builds on three motives and adds the rate of interest formally, but treats transactions balances as unaffected by it.'],
  [INVENTORY_NAME]: ['Named the inventory approach.', 'That approach is about the cost of holding and moving transactions balances.'],
  [FRIEDMAN_NAME]: ['Named Friedman’s restatement.', 'Friedman uses permanent income and relative returns within asset theory.'],
  [TOBIN_NAME]: ['Named Tobin’s portfolio approach.', 'That approach is about diversifying because of risk.'],
};

function nameSlips(key: string, others: [string, string]): Wrong[] {
  return [key, ...others].map((n) => {
    const [mistake, why] = NAME_NOTES[n] as [string, string];
    return w(n, mistake, why, n === key ? true : undefined);
  });
}

const COMPARE: BankItem[] = [
  {
    marker: 'money income is the only thing that moves the demand for money',
    stems: ['Which theory holds that money income is the only thing that moves the demand for money, through a share chosen by the public?'],
    correct: CAMBRIDGE,
    wrong: nameSlips(KEYNES, [FRIEDMAN_NAME, INVENTORY_NAME]),
    hint: 'Look for the share k.',
    working: 'Md = kPY makes demand for money a function of money income alone.',
    explanation: 'The Cambridge approach turned the quantity theory towards money demand and made it a function of money income.',
  },
  {
    marker: 'money demand rest on stated motives',
    stems: ['In which theory does money demand rest on stated motives, with the rate of interest brought in formally as an added variable?'],
    correct: KEYNES,
    wrong: nameSlips(CAMBRIDGE, [FISHER, TOBIN_NAME]),
    hint: 'Three named motives.',
    working: 'Transactions, precautionary and speculative motives, with the rate of interest acting on the third.',
    explanation: 'Keynes developed the theory on explicit motives and introduced the rate of interest as an additional explanatory variable.',
  },
  {
    marker: 'transactions demand itself depends on the rate of interest',
    stems: ['Which theory shows that transactions demand itself depends on the rate of interest?'],
    correct: INVENTORY_NAME,
    wrong: nameSlips(KEYNES, [FISHER, CAMBRIDGE]),
    hint: 'Keynes did not take this view of transaction balances.',
    working: 'The square root rule has r in it, so transactions balances fall as r rises.',
    explanation: 'Baumol and Tobin show that transactions demand depends on the rate of interest, which Keynes did not hold.',
  },
  {
    marker: 'the stock of money settles the price level',
    stems: ['Which theory takes velocity and the volume of transactions as fixed, so that the stock of money settles the price level?'],
    correct: FISHER,
    wrong: nameSlips(CAMBRIDGE, [KEYNES, FRIEDMAN_NAME]),
    hint: 'Look for the equation of exchange.',
    working: 'In MV = PT with V and T taken as fixed, the money stock settles P.',
    explanation: 'With V and T fixed in MV = PT, a change in money shows up in prices, so Fisher’s approach makes money supply the driver of prices.',
  },
  {
    marker: 'treats people as diversifying because they dislike risk',
    stems: ['Which theory treats people as diversifying because they dislike risk?'],
    correct: TOBIN_NAME,
    wrong: nameSlips(KEYNES, [INVENTORY_NAME, FISHER]),
    hint: 'Keynes’s individual holds all of one asset.',
    working: 'Risk aversion leads to a mix of money and bonds.',
    explanation: 'Tobin’s approach treats the demand for money as behaviour toward risk.',
  },
  {
    marker: 'common ground of all the theories',
    stems: ['What is the common ground of all the theories of the demand for money?'],
    correct: 'A positive relation to real income and an inverse relation to the interest rate',
    wrong: [
      w('An inverse relation to real income and a positive relation to the interest rate', 'Reversed both relations.', 'More income means more money demanded; more interest means less.', true),
      w('A positive relation to both real income and the interest rate', 'Reversed the interest relation.', 'Interest is the cost of holding money.'),
      w('No relation to either real income or the interest rate', 'Denied both links.', 'The theories differ in detail but agree on both links.'),
    ],
    hint: 'Income first, then interest.',
    working: 'The theories differ in reasoning but point the same way on both variables.',
    explanation: 'All the theories relate the demand for money positively to real income and inversely to the return on earning assets.',
  },
];

export const theoryCompareTemplate: Template<McqQuestion> = bankTemplate('theory-compare', 'c9', 'complex', COMPARE);
