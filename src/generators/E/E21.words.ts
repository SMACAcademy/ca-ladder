/**
 * E21 word-option templates: quotations and foreign currency transactions, exchange rate regimes,
 * nominal, real and effective rates, the forex market, who demands and supplies foreign exchange, the
 * events that move a rate, devaluation against depreciation, and the effects of a rate change on the
 * domestic economy. Each template is a bank of items verified from the marker its prompt carries.
 */
import { CETERIS, bankTemplate, w, type BankItem } from './E21.shared';

// ---------------------------------------------------------------- c1: the exchange rate and its quotes

const EXCHANGE_TERMS: BankItem[] = [
  {
    marker: 'an exchange rate',
    stems: ['What is an exchange rate?', 'Which statement best describes an exchange rate?'],
    correct: 'The rate at which the currency of one country exchanges for the currency of another',
    wrong: [
      w('The rate of interest a central bank charges on loans to commercial banks', 'Mixed up the exchange rate with a policy interest rate.', 'That is a price of borrowing; an exchange rate is the price of one currency in another.', true),
      w('The ratio of a country’s export prices to its import prices', 'Mixed up the exchange rate with the terms of trade.', 'That ratio compares prices of goods, not the price of a currency.'),
      w('The share of a country’s exports in its national income', 'Took a trade ratio as the exchange rate.', 'That measures openness to trade, not the price of a currency.'),
    ],
    hint: 'It is a price. What is being priced?',
    working: 'An exchange rate is the price of one currency in terms of another.',
    explanation: 'An exchange rate tells how much of one currency exchanges for a unit of another.',
  },
  {
    marker: 'a direct quote',
    stems: ['Which of these describes a direct quote?', 'What does a direct quote show?'],
    correct: 'The number of units of local currency exchangeable for one unit of foreign currency',
    wrong: [
      w('The number of units of foreign currency exchangeable for one unit of local currency', 'Described an indirect quote.', 'Foreign currency per one unit of local currency is the indirect quote.', true),
      w('The rate between two foreign currencies worked out through a third currency', 'Described a cross rate.', 'A rate derived from two other pairs is a cross rate.'),
      w('The rate fixed today for delivery of a currency on a future date', 'Described a forward rate.', 'A rate for future delivery is a forward rate, whichever way it is quoted.'),
    ],
    hint: 'In a direct quote, the foreign currency is the one counted as a single unit.',
    working: 'A direct quote, also called a European quotation, has the foreign currency as base and the local currency as counter: local currency per one unit of foreign currency.',
    explanation: 'A direct quote is local currency per one unit of foreign currency, such as rupees per dollar in India.',
  },
  {
    marker: 'an indirect quote',
    stems: ['Which of these describes an indirect quote?', 'What does an indirect quote show?'],
    correct: 'The number of units of foreign currency exchangeable for one unit of local currency',
    wrong: [
      w('The number of units of local currency exchangeable for one unit of foreign currency', 'Described a direct quote.', 'Local currency per one unit of foreign currency is the direct quote.', true),
      w('The rate between two foreign currencies worked out through a third currency', 'Described a cross rate.', 'A rate derived from two other pairs is a cross rate.'),
      w('The rate at which a central bank officially fixes the par value', 'Described a par value.', 'A par value is set by policy; an indirect quote is one way of stating any rate.'),
    ],
    hint: 'In an indirect quote, the local currency is the one counted as a single unit.',
    working: 'An indirect quote, also called an American quotation, has the local currency as base and the foreign currency as counter: foreign currency per one unit of local currency.',
    explanation: 'An indirect quote is foreign currency per one unit of local currency, such as dollars per rupee in India.',
  },
  {
    marker: 'base currency',
    stems: ['In a direct quotation, which is the base currency?', 'For a direct quotation, name the base currency and the counter currency.'],
    correct: 'The foreign currency is the base and the domestic currency is the counter',
    wrong: [
      w('The domestic currency is the base and the foreign currency is the counter', 'Gave the indirect quotation.', 'That arrangement belongs to an indirect quotation.', true),
      w('The dollar is always the base, whatever the two currencies are', 'Took the dollar as the base of every quote.', 'Base and counter depend on the form of the quote, not on the dollar.'),
      w('Both currencies count as base currencies', 'Thought a quote needs no counter currency.', 'A quote always prices one base unit in a counter currency.'),
    ],
    hint: 'The base currency is the one quoted as a single unit.',
    working: 'In ₹ per $ 1 the dollar is the single unit, so it is the base; the rupee counts how much it is worth, so it is the counter.',
    explanation: 'In a direct quotation the foreign currency is the base; in an indirect one the domestic currency is the base.',
  },
  {
    marker: 'cross rate',
    stems: ['What is a cross rate?', 'Which of these is a cross rate?'],
    correct: 'A rate between two currencies derived from each one’s rate against a third currency',
    wrong: [
      w('A rate quoted for delivery on a future date', 'Described a forward rate.', 'A future delivery rate is a forward rate.', true),
      w('The difference between a bank’s buying and selling rates', 'Described a spread.', 'That gap is the spread, not a rate between two currencies.'),
      w('A rate that has been corrected for prices in two countries', 'Described a real exchange rate.', 'A rate adjusted for prices is a real exchange rate.'),
    ],
    hint: 'Three currencies are involved.',
    working: 'Given X against Y and X against Z, the rate between Y and Z can be worked out. That derived rate is the cross rate.',
    explanation: 'A cross rate is worked out from two other pairs that share one currency.',
  },
  {
    marker: 'NOT a foreign currency transaction',
    stems: ['Which of these is NOT a foreign currency transaction for an Indian firm?'],
    correct: 'Buying machinery from a Pune supplier, priced and paid in rupees',
    wrong: [
      w('Buying machinery from a German supplier, with the price set in euros', 'Missed that the price is in a foreign currency.', 'Buying goods priced in a foreign currency is a foreign currency transaction.', true),
      w('Taking a loan from a bank abroad, repayable in dollars', 'Missed that the loan is payable in a foreign currency.', 'Borrowing an amount payable in a foreign currency is a foreign currency transaction.'),
      w('Entering a forward contract to sell dollars next quarter', 'Missed that an unperformed forward contract counts.', 'Becoming a party to an unperformed forward exchange contract is a foreign currency transaction.'),
    ],
    hint: 'Look for the deal that is priced and settled entirely in rupees.',
    working: 'A foreign currency transaction is denominated in, or requires settlement in, a foreign currency. A rupee purchase from a Pune supplier is neither.',
    explanation: 'Sales and purchases, loans, forward contracts and other assets or liabilities in a foreign currency all count.',
  },
];

export const exchangeTermsTemplate = bankTemplate('exchange-terms', 'c1', 'easy', EXCHANGE_TERMS);

// ---------------------------------------------------------------- c2: regimes

const REGIME_TERMS: BankItem[] = [
  {
    marker: 'exchange rate regime',
    stems: ['What is an exchange rate regime?', 'The term exchange rate regime means:'],
    correct: 'The system by which a country manages its currency with respect to foreign currencies',
    wrong: [
      w('The list of currencies a country’s banks are allowed to hold', 'Took a regime as a list of currencies.', 'A regime is the method of setting the value of the currency, not a list.', true),
      w('The rate at which a country’s exports exchange for its imports', 'Described the terms of trade.', 'That compares goods; a regime is about how a currency’s value is determined.'),
      w('The market in which banks trade currencies', 'Described the foreign exchange market.', 'The market is where currencies trade; the regime is the system that governs their value.'),
    ],
    hint: 'Think of the method, not the market.',
    working: 'A regime is the method by which the value of the domestic currency in terms of foreign currencies is determined.',
    explanation: 'Floating and fixed regimes are the two extremes, with managed systems between them.',
  },
  {
    marker: 'free-floating system',
    stems: ['In a free-floating system, who sets the value of a currency?', 'What sets the exchange rate under a free-floating system?'],
    correct: 'Demand and supply in the market, with no participation by the government or central bank',
    wrong: [
      w('The central bank, by buying and selling currency from time to time', 'Described a managed float.', 'Participation by the central bank makes a float a managed one.', true),
      w('The government, by decree', 'Described a fixed rate.', 'A rate set by government policy is a fixed rate.'),
      w('An international body, country by country', 'Assumed an outside body sets rates.', 'A free float is left to market forces alone.'),
    ],
    hint: 'The word free tells you who stays out.',
    working: 'Under a free float the government and central bank do not take part in the market, and demand and supply decide the rate.',
    explanation: 'A free float is self-regulating: the rate is left to the market.',
  },
  {
    marker: 'managed float',
    stems: ['What is a managed float?', 'Which description fits a managed float?'],
    correct: 'A floating rate in which the central bank buys or sells currency to influence its value',
    wrong: [
      w('A rate fixed by decree, and never changed', 'Described a hard peg.', 'A rate that is fixed and unchanging is a hard peg, not a float.', true),
      w('A rate left entirely to private market forces', 'Described a free float.', 'A free float has no official participation at all.'),
      w('A rate changed only by a formal official reduction in par value', 'Described devaluation under a fixed rate.', 'A par value belongs to a fixed rate system, not to a float.'),
    ],
    hint: 'The rate still floats, but someone is steering.',
    working: 'The rate stays free to move, but the government or central bank takes part in the market to influence it.',
    explanation: 'A managed float usually aims to prevent sudden large swings in the value of the currency.',
  },
  {
    marker: 'pegged',
    stems: ['What is a pegged exchange rate?', 'Which of these describes a pegged exchange rate?'],
    correct: 'A rate that a government announces in terms of another currency, a basket of currencies or gold',
    wrong: [
      w('A rate that changes every moment with demand and supply', 'Described a floating rate.', 'A floating rate is set by the market; a pegged rate is announced by the government.', true),
      w('A rate that applies only to deals for future delivery', 'Described a forward rate.', 'A forward rate is about delivery date, not about who sets the value.'),
      w('A rate that adjusts the nominal rate for prices in two countries', 'Described a real exchange rate.', 'That adjustment gives a real rate, not a pegged one.'),
    ],
    hint: 'A peg is another name for a fixed rate.',
    working: 'A pegged, or fixed, rate is one whose value the government announces against another currency, a basket or another measure of value such as gold.',
    explanation: 'Under a peg the government declares what the currency will be worth.',
  },
  {
    marker: 'hard peg',
    stems: ['What is a hard peg?', 'Which of these describes a hard peg?'],
    correct: 'The central bank sets a fixed and unchanging value for the exchange rate',
    wrong: [
      w('The exchange rate is generally determined by the market', 'Described a soft peg.', 'Market determination in general belongs to a soft peg.', true),
      w('The rate is free of all official influence', 'Described a free float.', 'A free float is the opposite end from a hard peg.'),
      w('The value moves with the country’s price level each month', 'Took a peg as an inflation adjustment.', 'A hard peg holds one value; it does not move with prices.'),
    ],
    hint: 'Hard means it does not give.',
    working: 'A hard peg holds one fixed and unchanging value. A soft peg leaves the rate generally to the market.',
    explanation: 'Hard peg: fixed and unchanging. Soft peg: generally market determined.',
  },
  {
    marker: 'soft peg',
    stems: ['What is a soft peg?', 'Which of these describes a soft peg?'],
    correct: 'The exchange rate is generally determined by the market',
    wrong: [
      w('The central bank sets a fixed and unchanging value', 'Described a hard peg.', 'A fixed and unchanging value is a hard peg.', true),
      w('The rate is declared once and can never be altered', 'Took any peg as permanent.', 'That again describes a hard peg.'),
      w('The rate applies only to payments for imports', 'Took a peg as a rule for imports.', 'A peg is about the value of the currency, for all dealings.'),
    ],
    hint: 'Soft means it gives way to the market.',
    working: 'Under a soft peg policy the market generally determines the rate. Under a hard peg the central bank fixes it.',
    explanation: 'Soft peg: generally market determined. Hard peg: fixed and unchanging.',
  },
];

export const regimeTermsTemplate = bankTemplate('regime-terms', 'c2', 'easy', REGIME_TERMS, [], 2);

const REGIME_MERITS: BankItem[] = [
  {
    marker: 'greatest advantage of a floating',
    stems: ['What is the greatest advantage of a floating rate?', 'Which of these is the greatest advantage of a floating exchange rate?'],
    correct: 'It lets the central bank or government pursue its own independent monetary policy',
    wrong: [
      w('It removes exchange rate risk from trade and investment', 'Gave a merit of a fixed rate.', 'Removing exchange rate risk is what a fixed rate does; a float keeps the risk.', true),
      w('It imposes discipline on the central bank', 'Gave another merit of a fixed rate.', 'Discipline comes from having to hold a fixed rate.'),
      w('It removes speculation on currency movements', 'Gave a third merit of a fixed rate.', 'Speculation falls when all believe that rates will not change, not under a float.'),
    ],
    hint: 'Which job does a floating rate leave free for the central bank?',
    working: 'With no rate to defend, a central bank can direct monetary policy at home.',
    explanation: 'A floating rate gives policy flexibility; the cost is less stability.',
  },
  {
    marker: 'greatest disadvantage of a flexible',
    stems: ['What is the greatest disadvantage of a flexible exchange rate?', 'Which of these is the greatest disadvantage of a flexible rate regime?'],
    correct: 'Volatile rates create uncertainty and add a risk premium to cross-border trade',
    wrong: [
      w('The central bank must hold very large foreign exchange reserves', 'Gave a burden of a fixed rate.', 'A float carries no duty to intervene, so large reserves are not needed.', true),
      w('The country cannot run its own monetary policy', 'Reversed the main merit.', 'Independent monetary policy is the greatest advantage of a float.'),
      w('The rate cannot be used as a policy tool', 'Reversed another merit.', 'Under a float the rate can be used to affect the competitiveness of tradable goods.'),
    ],
    hint: 'Think about a contract signed today and paid next year.',
    working: 'Contracts must allow for rate changes as well as other risks, which raises the cost of doing business abroad.',
    explanation: 'Unpredictability is the main difficulty of a floating rate.',
  },
  {
    marker: 'merit of a fixed',
    stems: ['Which of these is a merit of a fixed exchange rate?', 'An open economy would count which of these as a merit of a fixed rate?'],
    correct: 'It avoids currency fluctuations, so trade and investment carry less exchange rate risk',
    wrong: [
      w('It leaves the central bank free of any duty to intervene', 'Gave a merit of a float.', 'Under a fixed rate the central bank must stand ready to intervene.', true),
      w('It lets a country run a fully independent monetary policy', 'Gave the main merit of a float.', 'Monetary policy is tied down by the need to hold the rate.'),
      w('It lets the rate absorb shifts in world demand', 'Gave the buffer role of a float.', 'A rising or falling rate is what absorbs such shifts, and a fixed rate does not move.'),
    ],
    hint: 'Ask what a trader gains if the rate does not move.',
    working: 'With no fluctuation, profits are not hit by rate changes, so trade and investment are less risky.',
    explanation: 'A fixed rate brings stability and credibility but lacks flexibility.',
  },
  {
    marker: 'burden of a fixed',
    stems: ['What is the main burden of a fixed exchange rate on a central bank?', 'Name the burden of a fixed rate on a country’s central bank.'],
    correct: 'It must stand ready to intervene and hold adequate foreign exchange reserves',
    wrong: [
      w('It must let the currency swing freely with demand and supply', 'Described a float.', 'A fixed rate is held against such swings.', true),
      w('It must stop all trade in foreign currencies', 'Took a fixed rate as a ban.', 'Trade in currencies goes on at the fixed rate.'),
      w('It must change the par value every month', 'Confused a fixed rate with constant revaluation.', 'A par value stays until an official decision changes it.'),
    ],
    hint: 'What does a central bank need to buy its own currency when the rate is under pressure?',
    working: 'To keep the rate, the central bank buys or sells in the market, so it needs reserves ready.',
    explanation: 'The cost of stability is a duty to intervene and the reserves that go with it.',
  },
  {
    marker: 'lower inflation',
    stems: ['Why is a fixed exchange rate said to lead to lower inflation?', 'Through which channel can a fixed rate bring lower inflation?'],
    correct: 'It imposes discipline on the central bank',
    wrong: [
      w('It makes imports dearer every year', 'Reversed the price effect.', 'Dearer imports would add to prices, not lower them.', true),
      w('It removes all taxes on foreign trade', 'Linked the rate to taxes.', 'The regime does not change tax on trade.'),
      w('It raises the supply of money without limit', 'Reversed the effect on money.', 'Limitless money growth would raise prices, and a rate could not be held.'),
    ],
    hint: 'What must a central bank avoid doing if it wants to hold a rate?',
    working: 'Holding a rate limits how freely monetary policy can run, and that restraint keeps inflation lower.',
    explanation: 'The peg ties the hands of the central bank, which also adds to the credibility of monetary policy.',
  },
  {
    marker: 'one-line comparison',
    stems: ['Which is the fair one-line comparison of the two regimes?'],
    correct: 'A fixed rate gives more stability but lacks flexibility; a floating rate gives flexibility but less stability',
    wrong: [
      w('A fixed rate gives flexibility but less stability; a floating rate gives more stability but lacks flexibility', 'Swapped the two regimes.', 'Stability belongs to a fixed rate, and flexibility to a floating one.', true),
      w('Both regimes give the same stability and flexibility', 'Saw no trade-off.', 'The regimes sit at opposite ends of a trade-off.'),
      w('A fixed rate gives neither stability nor flexibility', 'Denied the merit of a fixed rate.', 'A fixed rate does bring currency stability.'),
    ],
    hint: 'What does each regime give up?',
    working: 'A fixed rate brings currency and monetary stability and credibility but no flexibility. A float gives flexibility but less stability.',
    explanation: 'The choice between regimes is a trade-off between stability and flexibility.',
  },
];

export const regimeMeritsTemplate = bankTemplate('regime-merits', 'c2', 'medium', REGIME_MERITS);

const INTERVENTION: BankItem[] = [
  {
    marker: 'climbing so fast',
    stems: ['A currency under a managed float is climbing so fast that the country’s exporters are losing orders. What would its central bank do?'],
    correct: 'Sell its own currency in the market to bring the rate down',
    wrong: [
      w('Buy its own currency in the market', 'Picked the action that pushes the rate further up.', 'Buying adds to demand for the currency and lifts its price.', true),
      w('Announce that it welcomes further increases', 'Reversed the signal.', 'A warning that further rises are unacceptable helps; a welcome does not.'),
      w('Do nothing, since a dearer currency raises exports', 'Got the effect on exports backwards.', 'A dearer currency makes exports dearer for foreigners and reduces net exports.'),
    ],
    hint: 'More supply of a currency lowers its price.',
    working: 'Selling the currency raises its supply, and an announcement can change what the market expects.',
    explanation: 'Sales, backed by an announcement, can persuade the market the rate will not rise further.',
  },
  {
    marker: 'falling fast',
    stems: ['A country under a managed float sees its currency falling fast against the dollar and wants to slow the fall. What would its central bank do?'],
    correct: 'Sell dollars from its reserves and buy its own currency',
    wrong: [
      w('Buy dollars with its own currency', 'Picked the action that weakens the currency further.', 'Buying dollars raises demand for dollars and pushes the home currency down.', true),
      w('Declare a revaluation of the par value', 'Used a tool of a fixed rate.', 'A float has no par value to revalue.'),
      w('Print more of its own currency to sell abroad', 'Added to the supply of the falling currency.', 'More supply of the currency pushes it down further.'),
    ],
    hint: 'To lift a currency, its demand must rise or its supply fall.',
    working: 'Selling dollars adds to the supply of dollars and buying the home currency adds to its demand, so the home currency firms up.',
    explanation: 'This is why reserves matter to a country that intervenes.',
  },
  {
    marker: 'stops rising',
    stems: ['A central bank says a further rise in its currency is unacceptable and then sells a modest amount of it. The rate stops rising. Which statement best explains why?'],
    correct: 'Dealers come to believe the rate will not rise, so demand for the currency falls and its supply rises',
    wrong: [
      w('The modest sale alone was large enough to set the rate', 'Credited the sale alone.', 'Intervention alone usually has only a small impact; the change in expectations does the work.', true),
      w('The announcement legally fixed the rate', 'Took an announcement as a legal peg.', 'The rate still floats under a managed float.'),
      w('Dealers were barred from buying the currency', 'Assumed a ban.', 'No ban is involved; dealers change what they do by choice.'),
    ],
    hint: 'What changes in the minds of market players?',
    working: 'If dealers expect no further rise, they want less of the currency and offer more of it, which holds the rate down.',
    explanation: 'A change in expectations can do what a small intervention cannot.',
  },
  {
    marker: 'typical purpose',
    stems: ['What is the typical purpose of intervention by a country on a floating rate?'],
    correct: 'To prevent sudden large swings in the value of the currency',
    wrong: [
      w('To hold the currency at one permanent value', 'Described a hard peg.', 'A permanent value is a hard peg; a float is still free to move.', true),
      w('To raise government revenue', 'Linked intervention to revenue.', 'Intervention is aimed at the rate, not at revenue.'),
      w('To stop foreign trade for a period', 'Took intervention as a ban on trade.', 'Trade continues; only the rate is being steered.'),
    ],
    hint: 'A float is meant to stay a float.',
    working: 'Countries on a float step in from time to time, chiefly against sudden large swings.',
    explanation: 'The effect of such intervention is likely to be small, though it can sometimes work.',
  },
  {
    marker: 'buffer',
    stems: ['World demand for a country’s goods jumps sharply. In what sense does a free-floating rate act as a buffer?'],
    correct: 'The currency rises and makes the goods dearer abroad, so part of the jump is absorbed by the rate',
    wrong: [
      w('The currency falls and makes the goods cheaper abroad, so demand jumps further', 'Moved the currency the wrong way.', 'More demand for the goods means more demand for the currency, so it rises.', true),
      w('The central bank buys the extra goods', 'Brought in the central bank.', 'Under a free float the central bank stays out.'),
      w('The rate stays where it was, so nothing changes', 'Described a fixed rate.', 'It is the movement of a floating rate that absorbs the shift.'),
    ],
    hint: 'Foreigners need the currency to buy the goods.',
    working: 'Higher demand for the goods raises demand for the currency. Its rise makes the goods dearer for foreigners and damps the swing.',
    explanation: 'A floating rate helps to insulate an economy from international events.',
  },
];

export const interventionTemplate = bankTemplate('intervention-case', 'c2', 'complex', INTERVENTION, [CETERIS], 2);

// ---------------------------------------------------------------- c3: nominal, real and effective rates

const REAL_TERMS: BankItem[] = [
  {
    marker: 'nominal exchange rate',
    stems: ['What is the nominal exchange rate?', 'Which of these is the nominal exchange rate?'],
    correct: 'The rate at which a person can trade the currency of one country for that of another',
    wrong: [
      w('The rate at which goods and services of one country trade for those of another', 'Described the real exchange rate.', 'Goods for goods is the real rate; currency for currency is the nominal rate.', true),
      w('The average of a currency’s value against many currencies, with weights', 'Described the effective rate.', 'A weighted average against many currencies is the nominal effective rate.'),
      w('The rate fixed for delivery on a future date', 'Described a forward rate.', 'A forward rate is a nominal rate for a future date; the term nominal covers more than that.'),
    ],
    hint: 'Nominal means in terms of money.',
    working: 'The nominal rate compares monies: currency for currency.',
    explanation: 'A country has many nominal rates, one against each foreign currency.',
  },
  {
    marker: 'real exchange rate',
    stems: ['What does the real exchange rate describe?', 'Which of these does a real exchange rate tell you?'],
    correct: 'The rate at which goods and services of one country trade for those of another',
    wrong: [
      w('The rate at which one currency trades for another', 'Described the nominal exchange rate.', 'Currency for currency is the nominal rate.', true),
      w('The rate after deducting bank charges', 'Took real to mean net of charges.', 'Real here means adjusted for prices, not net of costs.'),
      w('The rate on the date of delivery of a contract', 'Took real to mean actual delivery.', 'A delivery date has nothing to do with the real rate.'),
    ],
    hint: 'Real means in terms of goods.',
    working: 'The real rate compares what the currencies can buy: goods for goods.',
    explanation: 'It adjusts the nominal rate for the price levels of the two countries.',
  },
  {
    marker: 'trade flows',
    stems: ['Which rate decides trade flows?', 'Which rate is the key to trade flows and net exports?'],
    correct: 'The real exchange rate',
    wrong: [
      w('The nominal exchange rate alone', 'Ignored prices in the two countries.', 'A buyer cares what the money can buy, so prices count as well.', true),
      w('The forward rate', 'Picked a rate for future delivery.', 'A forward rate concerns the date of delivery, not relative prices.'),
      w('The cross rate', 'Picked a derived rate.', 'A cross rate is a nominal rate worked out through a third currency.'),
    ],
    hint: 'A buyer of a currency cares about what can be bought with it.',
    working: 'The real rate tells how many goods exchange for goods, so it drives net exports.',
    explanation: 'Nominal rates give the domestic price of foreign goods; real rates decide trade flows.',
  },
  {
    marker: 'exchange rate index',
    stems: ['Why do economists use an exchange rate index?', 'What is the point of an exchange rate index?'],
    correct: 'It turns a currency’s many exchange rates into a single measure of its international value',
    wrong: [
      w('It adjusts one nominal rate for the prices of one good', 'Described a real rate for one good.', 'That is a real rate for one good, not an average over many currencies.', true),
      w('It lists the rates in order of size', 'Took an index as a list.', 'An index averages the rates into one number.'),
      w('It fixes the par value of the currency', 'Took an index as a tool of a peg.', 'An index measures value; it does not set it.'),
    ],
    hint: 'A currency can buy many foreign currencies.',
    working: 'One country has many nominal rates. An index averages them into one measure.',
    explanation: 'An index is the single number that summarises the many rates.',
  },
  {
    marker: 'NEER',
    stems: ['What does the nominal effective exchange rate (NEER) measure?'],
    correct: 'The value of a domestic currency against a weighted average of various foreign currencies',
    wrong: [
      w('The value of a domestic currency against one foreign currency, adjusted for prices', 'Described a real exchange rate.', 'Effective means against many currencies, and nominal means with no price adjustment.', true),
      w('The value of a foreign currency in a forward contract', 'Described a forward rate.', 'A forward rate is one currency pair at a future date.'),
      w('The average of a bank’s buying and selling rates', 'Took it as a mid-rate.', 'It averages many currencies, not two quotes of a bank.'),
    ],
    hint: 'Effective means weighted across many currencies.',
    working: 'NEER is a weighted average of the currency’s value against various foreign currencies.',
    explanation: 'Dividing NEER by a price deflator or index of costs gives REER.',
  },
  {
    marker: 'REER',
    stems: ['What does a rise in the real effective exchange rate (REER) mean for a country?', 'A country’s REER rises. What does this indicate?'],
    correct: 'Exports become dearer and imports cheaper, which indicates a loss of trade competitiveness',
    wrong: [
      w('Exports become cheaper and imports dearer, which indicates a gain in trade competitiveness', 'Read a rise in the index as a gain.', 'A rise makes the country’s goods dearer in relation to the rest of the world.', true),
      w('Exports and imports both become cheaper', 'Moved both prices the same way.', 'Exports and imports move in opposite directions here.'),
      w('Nothing changes, because the rate is only an index', 'Dismissed the index.', 'REER measures competitiveness, so a rise matters.'),
    ],
    hint: 'A rise means the currency, after prices, is stronger.',
    working: 'REER is NEER ÷ a price deflator or index of costs. A rise means dearer exports and cheaper imports.',
    explanation: 'An increase in REER indicates a loss in trade competitiveness.',
  },
];

export const realTermsTemplate = bankTemplate('real-terms', 'c3', 'easy', REAL_TERMS);

// ---------------------------------------------------------------- c4: the forex market

const FOREX_TERMS: BankItem[] = [
  {
    marker: 'foreign exchange market',
    stems: ['Which of these best describes the foreign exchange market?', 'What kind of market is the foreign exchange market?'],
    correct: 'An over-the-counter, electronically linked network that brings buyers and sellers together',
    wrong: [
      w('A single physical trading floor in one financial capital', 'Took it as a physical place.', 'Being over the counter, it is not a physical place.', true),
      w('A market run by the central bank, in which all deals are at one official rate', 'Took it as an official market.', 'Banks, brokers and others trade with one another; rates are not one official figure.'),
      w('A market only for governments', 'Limited it to governments.', 'Banks, firms, funds, travellers and others all deal in it.'),
    ],
    hint: 'Think of a network, not a building.',
    working: 'It is the wide collection of markets and institutions that handle currency exchange, linked electronically, with very narrow spreads.',
    explanation: 'It is an over-the-counter network, not a place.',
  },
  {
    marker: 'arbitrage',
    stems: ['What is arbitrage?', 'In a currency market, arbitrage means:'],
    correct: 'Making risk-less profit by exploiting price differences of an asset at different dealing places',
    wrong: [
      w('Taking a position in the hope of a future rate change, with the risk of a loss', 'Described speculation.', 'Speculation bears risk; arbitrage locks in a price gap with none.', true),
      w('Insuring against a loss from an unfavourable rate change', 'Described hedging.', 'Hedging is cover against risk, not a profit from a price gap.'),
      w('Fixing a rate today for delivery on a future date', 'Described a forward contract.', 'A forward contract sets a future delivery; arbitrage trades at two places now.'),
    ],
    hint: 'Same asset, two prices.',
    working: 'An arbitrageur buys where the price is lower and sells where it is higher.',
    explanation: 'Because of arbitrage, all markets tend to have the same rate for a currency at any moment.',
  },
  {
    marker: 'stay almost equal',
    stems: ['Dollar quotes in Mumbai, London and Singapore stay almost equal from moment to moment. What keeps them together?'],
    correct: 'Arbitrage removes price differences between dealing places',
    wrong: [
      w('Speculation fixes one world rate', 'Named speculation.', 'Speculation is a view on future rates; it does not equalise rates between places.', true),
      w('Hedging removes all price differences', 'Named hedging.', 'Hedging covers a risk; it does not close a price gap.'),
      w('A world central bank sets one rate', 'Assumed a world central bank.', 'No such body sets rates.'),
    ],
    hint: 'Buying where it is cheap and selling where it is dear closes a gap.',
    working: 'Buying in the cheaper place pushes its rate up, and selling in the dearer place pushes its rate down, until the gap is gone.',
    explanation: 'Arbitrage brings rates at different places together.',
  },
  {
    marker: 'market makers',
    stems: ['Who are called market makers in the forex market?', 'Which players are known as market makers?'],
    correct: 'Commercial banks and brokerage houses that quote their own prices',
    wrong: [
      w('Tourists and importers who trade at quotations offered by others', 'Described passive players.', 'Those who cannot set their own quotations are passive players.', true),
      w('Governments that decree the rate', 'Described a fixed rate policy.', 'Market makers are active private players, not rule-setters.'),
      w('Exporters that hold their earnings abroad', 'Took an exporter as a market maker.', 'An exporter deals at offered quotations, and is a passive player.'),
    ],
    hint: 'A market maker comes out with its own prices.',
    working: 'Active players actively influence price formation by quoting their own prices.',
    explanation: 'Active players set quotations; passive players trade at them.',
  },
  {
    marker: 'vehicle currency',
    stems: ['What is a vehicle currency?', 'What does the term vehicle currency mean?'],
    correct: 'A currency used in most deals even when it is the national currency of neither party',
    wrong: [
      w('The national currency of the exporter in any deal', 'Tied the term to the exporter.', 'The point is that it need not belong to either party.', true),
      w('A currency used only by a group of countries with a shared central bank', 'Described a currency union.', 'A vehicle currency is used worldwide by outsiders.'),
      w('A currency that is officially pegged to gold', 'Linked the term to a peg.', 'The term is about use in deals, not about a peg.'),
    ],
    hint: 'It carries deals between other currencies.',
    working: 'Most deals pass through the US dollar, even when neither party is American, so the dollar is called a vehicle currency.',
    explanation: 'The dollar’s critical role in forex markets earns it this name.',
  },
  {
    marker: 'spot exchange rate',
    stems: ['What is a spot exchange rate?', 'What is the meaning of a spot exchange rate?'],
    correct: 'A rate for current deals, where delivery is immediate and settlement generally takes two days',
    wrong: [
      w('A rate agreed today for delivery on a stated future date', 'Described a forward rate.', 'A rate that specifies a future date is a forward rate.', true),
      w('A rate fixed by the government', 'Took spot to mean official.', 'Spot refers to timing of delivery, not to who sets the rate.'),
      w('The rate between two currencies through a third', 'Described a cross rate.', 'A cross rate is defined by how it is worked out, not by timing.'),
    ],
    hint: 'Spot means now.',
    working: 'Current transactions are carried out in the spot market, with immediate delivery, and settlement by and large takes two days.',
    explanation: 'Spot is for now; forward and futures are for later.',
  },
  {
    marker: 'sell euros for dollars',
    stems: ['A party agrees to sell euros for dollars on a future date at a rate fixed in advance. How is this position described?'],
    correct: 'Sold euros forward and bought dollars forward',
    wrong: [
      w('Bought euros forward and sold dollars forward', 'Reversed the two legs.', 'The party gives up euros and receives dollars, so euros are sold.', true),
      w('Sold euros spot and bought dollars spot', 'Ignored the future date.', 'A deal for a future date is forward, not spot.'),
      w('Sold both currencies forward', 'Treated both legs alike.', 'Every currency deal sells one currency and buys the other.'),
    ],
    hint: 'What will the party hand over on the future date?',
    working: 'The party will hand over euros and receive dollars, both at a rate agreed now.',
    explanation: 'Each forward deal has one currency sold forward and one bought forward.',
  },
];

export const forexTermsTemplate = bankTemplate('forex-terms', 'c4', 'easy', FOREX_TERMS, [], 2);

// ---------------------------------------------------------------- c5: who demands and who supplies

const IN_DEMAND = 'It adds to the demand for foreign currency';
const IN_SUPPLY = 'It adds to the supply of foreign currency';
const NEITHER = 'It neither demands nor supplies foreign currency';
const FIXED_BOTH = 'It adds equally to demand and to supply';

const demandItem = (marker: string, stem: string, working: string): BankItem => ({
  marker,
  stems: [stem],
  correct: IN_DEMAND,
  wrong: [
    w(IN_SUPPLY, 'Swapped the two sides of the market.', 'Paying someone abroad needs foreign currency, so it adds to demand.', true),
    w(NEITHER, 'Missed that a payment abroad needs foreign currency.', 'The payee abroad must be paid in foreign currency.'),
    w(FIXED_BOTH, 'Counted one deal on both sides of the market.', 'The Indian side is buying foreign currency here, so the deal adds to demand.'),
  ],
  hint: 'Does money have to leave India? Then foreign currency has to be bought.',
  working,
  explanation: 'Payments and investments abroad need foreign currency, so they add to demand for it.',
});

const supplyItem = (marker: string, stem: string, working: string): BankItem => ({
  marker,
  stems: [stem],
  correct: IN_SUPPLY,
  wrong: [
    w(IN_DEMAND, 'Swapped the two sides of the market.', 'Money coming into India brings foreign currency, so it adds to supply.', true),
    w(NEITHER, 'Missed that the receipt brings foreign currency.', 'The foreign currency comes to the home market and is sold there.'),
    w(FIXED_BOTH, 'Counted one deal on both sides of the market.', 'The foreign currency is being sold in India here, so the deal adds to supply.'),
  ],
  hint: 'Does money come into India? Then foreign currency is offered for sale.',
  working,
  explanation: 'Receipts from abroad bring foreign currency, so they add to supply of it.',
});

const SIDES: BankItem[] = [
  demandItem('buys medical equipment', 'A hospital in India buys medical equipment from Japan. How does this affect the Indian foreign exchange market?', 'Paying for an import needs foreign currency.'),
  demandItem('gift to a relative', 'A family in India sends a gift to a relative studying in Canada. How does this affect the Indian foreign exchange market?', 'A unilateral transfer abroad needs foreign currency.'),
  demandItem('shares listed in New York', 'An Indian investor buys shares listed in New York. How does this affect the Indian foreign exchange market?', 'Buying financial assets abroad needs foreign currency.'),
  demandItem('factory in Vietnam', 'An Indian firm sets up its own factory in Vietnam. How does this affect the Indian foreign exchange market?', 'Acquiring real capital abroad needs foreign currency.'),
  demandItem('dividend to its foreign owners', 'An Indian company pays a dividend to its foreign owners. How does this affect the Indian foreign exchange market?', 'An investment income payment abroad needs foreign currency.'),
  supplyItem('tea to the United Kingdom', 'An Indian estate sells tea to the United Kingdom. How does this affect the Indian foreign exchange market?', 'Payment for an export brings in foreign currency.'),
  supplyItem('remits part of a salary', 'A nurse working in Dubai remits part of a salary to a family in Kerala. How does this affect the Indian foreign exchange market?', 'A unilateral transfer to the home country brings in foreign currency.'),
  supplyItem('builds a plant in Gujarat', 'A German company builds a plant in Gujarat. How does this affect the Indian foreign exchange market?', 'Foreign direct investment brings in foreign currency.'),
  supplyItem('buy Indian bonds', 'Foreign funds buy Indian bonds. How does this affect the Indian foreign exchange market?', 'Portfolio investment brings in foreign currency.'),
];

export const demandOrSupplyTemplate = bankTemplate('demand-or-supply', 'c5', 'easy', SIDES, [
  'India is the home country, and the foreign exchange market is the Indian one.',
]);

// ---------------------------------------------------------------- c6: events that move the rupee

const WEAKER = 'The demand for dollars rises and the rupee depreciates';
const WEAKER_S = 'The supply of dollars falls and the rupee depreciates';
const STRONGER_S = 'The supply of dollars rises and the rupee appreciates';
const STRONGER_D = 'The demand for dollars falls and the rupee appreciates';

const WRONG_WEAKER = w('The demand for dollars rises and the rupee appreciates', 'Read a higher rupee price of the dollar as a stronger rupee.', 'When more rupees are needed for one dollar, the rupee has lost value.', true);
const WRONG_WEAKER_S = w('The supply of dollars falls and the rupee appreciates', 'Read a higher rupee price of the dollar as a stronger rupee.', 'When more rupees are needed for one dollar, the rupee has lost value.', true);
const WRONG_STRONGER = w('The supply of dollars rises and the rupee depreciates', 'Read a lower rupee price of the dollar as a weaker rupee.', 'When fewer rupees are needed for one dollar, the rupee has gained value.', true);
const WRONG_STRONGER_D = w('The demand for dollars falls and the rupee depreciates', 'Read a lower rupee price of the dollar as a weaker rupee.', 'When fewer rupees are needed for one dollar, the rupee has gained value.', true);

const EVENTS: BankItem[] = [
  {
    marker: 'American phones',
    stems: ['Indians start buying far more American phones and cars. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: WEAKER,
    wrong: [WRONG_WEAKER, w(STRONGER_S, 'Put the event on the supply side.', 'Imports are paid for in dollars, so they raise demand for dollars.'), w(WEAKER_S, 'Moved the wrong curve.', 'Buying imports moves the demand curve, not the supply curve.')],
    hint: 'Imports are paid for in dollars.',
    working: 'Demand for dollars shifts right and the rate rises, so more rupees are needed for a dollar.',
    explanation: 'More imports raise demand for dollars, and the rupee depreciates.',
  },
  {
    marker: 'repay foreign loans',
    stems: ['Indian firms rush to repay foreign loans early. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: WEAKER,
    wrong: [WRONG_WEAKER, w(STRONGER_S, 'Took a repayment as an inflow.', 'A repayment is a payment abroad, so it uses dollars.'), w(WEAKER_S, 'Moved the wrong curve.', 'Repayment means buying dollars, which moves the demand curve.')],
    hint: 'The firms must buy dollars to repay.',
    working: 'Buying dollars shifts demand right, the rate rises and the rupee loses value.',
    explanation: 'Repayments abroad raise demand for dollars, and the rupee depreciates.',
  },
  {
    marker: 'send home far more',
    stems: ['Indians working abroad send home far more money than before. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: STRONGER_S,
    wrong: [WRONG_STRONGER, w(WEAKER, 'Put the event on the demand side.', 'Money sent home brings dollars in; it does not need dollars.'), w(STRONGER_D, 'Moved the wrong curve.', 'Dollars coming in move the supply curve.')],
    hint: 'Money sent home brings dollars into India.',
    working: 'Supply of dollars shifts right and the rate falls, so fewer rupees are needed for a dollar.',
    explanation: 'More dollars coming in make the rupee appreciate.',
  },
  {
    marker: 'cut their orders',
    stems: ['American buyers cut their orders for Indian goods. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: WEAKER_S,
    wrong: [WRONG_WEAKER_S, w(STRONGER_S, 'Moved supply the wrong way.', 'Fewer Indian exports bring fewer dollars, so supply falls.'), w(WEAKER, 'Moved the wrong curve.', 'Indian exports are the source of dollars, so the supply curve moves.')],
    hint: 'Indian exports are a source of dollars.',
    working: 'Fewer exports reduce the supply of dollars, the rate rises and the rupee loses value.',
    explanation: 'Fewer dollars coming in make the rupee depreciate.',
  },
  {
    marker: 'fall in Indian demand',
    stems: ['A fall in Indian demand for imported oil cuts the oil bill. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: STRONGER_D,
    wrong: [WRONG_STRONGER_D, w(WEAKER, 'Moved demand the wrong way.', 'A smaller import bill means fewer dollars are wanted.'), w(STRONGER_S, 'Moved the wrong curve.', 'The change is in dollars wanted by Indians, so the demand curve moves.')],
    hint: 'Oil is paid for in dollars.',
    working: 'Demand for dollars shifts left, the rate falls and fewer rupees are needed for a dollar.',
    explanation: 'Fewer dollars wanted make the rupee appreciate.',
  },
  {
    marker: 'flood into Indian shares',
    stems: ['Foreign investors flood into Indian shares. Under a floating rate, which side of the dollar market moves, and what happens to the rupee?'],
    correct: STRONGER_S,
    wrong: [WRONG_STRONGER, w(WEAKER, 'Put the event on the demand side.', 'Foreign investors bring dollars and sell them for rupees.'), w(STRONGER_D, 'Moved the wrong curve.', 'Dollars coming in move the supply curve.')],
    hint: 'Foreign investors must buy rupees with dollars.',
    working: 'Supply of dollars shifts right and the rate falls, so the rupee gains value.',
    explanation: 'Capital inflows raise the supply of dollars, and the rupee appreciates.',
  },
];

export const eventAndRupeeTemplate = bankTemplate('event-and-rupee', 'c6', 'medium', EVENTS, [CETERIS, 'The rate is quoted in rupees per dollar.'], 2);

// ---------------------------------------------------------------- c7: devaluation and depreciation

const DEVALUATION_TERMS: BankItem[] = [
  {
    marker: 'What is devaluation',
    stems: ['What is devaluation?', 'What is devaluation of a currency?'],
    correct: 'A deliberate official reduction in the otherwise fixed par value of a currency',
    wrong: [
      w('A fall in a currency’s value through market demand and supply', 'Described depreciation.', 'A market-driven fall under a floating rate is depreciation.', true),
      w('A deliberate official increase in the par value of a currency', 'Described revaluation.', 'An official increase is revaluation.'),
      w('A rise in a currency’s value through market demand and supply', 'Described appreciation.', 'A market-driven rise under a floating rate is appreciation.'),
    ],
    hint: 'Who decides, and which way does the value go?',
    working: 'Devaluation is a discrete official downward adjustment under a fixed or nearly fixed rate.',
    explanation: 'Devaluation is a policy act; depreciation is a market outcome.',
  },
  {
    marker: 'What is revaluation',
    stems: ['What is revaluation?', 'What is revaluation of a currency?'],
    correct: 'A discrete official increase in the otherwise fixed par value of a currency',
    wrong: [
      w('A rise in a currency’s value through market demand and supply', 'Described appreciation.', 'A market-driven rise under a floating rate is appreciation.', true),
      w('A deliberate official reduction in the par value of a currency', 'Described devaluation.', 'An official reduction is devaluation.'),
      w('A fall in a currency’s value through market demand and supply', 'Described depreciation.', 'A market-driven fall is depreciation.'),
    ],
    hint: 'It is the opposite of devaluation.',
    working: 'Revaluation is an official upward change in par value under a fixed rate.',
    explanation: 'Revaluation is a policy act; appreciation is a market outcome.',
  },
  {
    marker: 'regime is devaluation',
    stems: ['In which kind of regime is devaluation used as a tool?'],
    correct: 'A fixed or nearly fixed exchange rate regime',
    wrong: [
      w('A free-floating regime', 'Tied devaluation to a float.', 'A free float has no par value to reduce; its value falls by depreciation.', true),
      w('Any regime, with no difference at all', 'Saw no link to the regime.', 'Devaluation needs an official par value.'),
      w('Only a regime with no central bank', 'Removed the body that acts.', 'A central bank or government must set the new rate.'),
    ],
    hint: 'There must be a par value to change.',
    working: 'Devaluation reduces a par value, and only fixed or nearly fixed regimes have one.',
    explanation: 'Under a float the same fall in value would be called depreciation.',
  },
  {
    marker: 'what sets a new rate',
    stems: ['In a devaluation, what sets a new rate?'],
    correct: 'The central bank formally sets a new fixed rate against a foreign currency or basket',
    wrong: [
      w('Demand and supply in the market', 'Described depreciation.', 'A market-set fall is depreciation.', true),
      w('Commercial banks, by voting on it', 'Gave the decision to commercial banks.', 'The decision is an official one.'),
      w('Foreign governments, by treaty', 'Gave the decision to other countries.', 'The country’s own central bank or government acts.'),
    ],
    hint: 'Devaluation is an official act.',
    working: 'The central bank formally sets a new fixed rate with respect to a foreign reference currency or basket.',
    explanation: 'Devaluation is a deliberate decision, not a market result.',
  },
  {
    marker: 'pair of terms',
    stems: ['Which pair of terms belongs to movements decided by the market?'],
    correct: 'Depreciation and appreciation',
    wrong: [
      w('Devaluation and revaluation', 'Swapped the two pairs.', 'Those are official changes in a par value.', true),
      w('Devaluation and appreciation', 'Mixed the two pairs.', 'Devaluation is official, so this pair is not market-decided.'),
      w('Revaluation and depreciation', 'Mixed the two pairs.', 'Revaluation is official, so this pair is not market-decided.'),
    ],
    hint: 'One pair is about policy and the other about the market.',
    working: 'Depreciation and appreciation come from demand and supply under a float. Devaluation and revaluation are official acts.',
    explanation: 'Market: depreciation, appreciation. Policy: devaluation, revaluation.',
  },
];

export const devaluationTermsTemplate = bankTemplate('devaluation-terms', 'c7', 'easy', DEVALUATION_TERMS);

const DEVAL = 'Devaluation';
const REVAL = 'Revaluation';
const DEPR = 'Depreciation';
const APPR = 'Appreciation';

const scene = (marker: string, stem: string, correct: string, keyText: string, working: string): BankItem => {
  const all = [DEVAL, REVAL, DEPR, APPR];
  const sameWay = keyText;
  const whyOf: Record<string, string> = {
    [DEVAL]: 'Devaluation is an official cut in a fixed par value.',
    [REVAL]: 'Revaluation is an official rise in a fixed par value.',
    [DEPR]: 'Depreciation is a market-driven fall under a floating rate.',
    [APPR]: 'Appreciation is a market-driven rise under a floating rate.',
  };
  return {
    marker,
    stems: [stem],
    correct,
    wrong: all
      .filter((t) => t !== correct)
      .map((t) => w(t, t === sameWay ? 'Chose the right direction but the wrong cause.' : 'Picked the wrong direction.', whyOf[t] as string, t === sameWay ? true : undefined)),
    hint: 'Ask who moved the value, then which way it went.',
    working,
    explanation: 'Official changes in a par value are devaluation and revaluation; market movements are depreciation and appreciation.',
  };
};

const SCENES: BankItem[] = [
  scene('announces a new par value 12% lower', 'A country with a fixed rate announces a new par value 12% lower against the dollar. Which term applies?', DEVAL, DEPR, 'The change is official and downward.'),
  scene('raises its pegged rate', 'A central bank raises its pegged rate, so that its currency buys more dollars than before. Which term applies?', REVAL, APPR, 'The change is official and upward.'),
  scene('fall in export earnings', 'Under a floating rate, a fall in export earnings leaves a currency worth less against the euro. Which term applies?', DEPR, DEVAL, 'The market moved the value down.'),
  scene('surge of foreign investment', 'Under a floating rate, a surge of foreign investment leaves a currency worth more against the dollar. Which term applies?', APPR, REVAL, 'The market moved the value up.'),
  scene('heavy buying of imports', 'Under a floating rate, heavy buying of imports means more local currency is needed for each dollar. Which term applies?', DEPR, DEVAL, 'The market moved the value down.'),
  scene('formally cuts the fixed value', 'A government formally cuts the fixed value of its currency against a basket of currencies. Which term applies?', DEVAL, DEPR, 'The change is official and downward.'),
];

export const policyOrMarketTemplate = bankTemplate('policy-or-market', 'c7', 'medium', SCENES);

// ---------------------------------------------------------------- c8: effects on the domestic economy

const EFFECTS_EASY: BankItem[] = [
  {
    marker: 'relative price of its exports',
    stems: ['What does a depreciation of a country’s currency do to the relative price of its exports and imports?', 'After a currency depreciates, what happens to the relative price of its exports and imports?'],
    correct: 'Exports become relatively cheaper and imports relatively dearer',
    wrong: [
      w('Exports become relatively dearer and imports relatively cheaper', 'Gave the effect of appreciation.', 'That is what an appreciation does.', true),
      w('Exports and imports both become relatively dearer', 'Moved both prices the same way.', 'Exports and imports move in opposite directions.'),
      w('Exports and imports both become relatively cheaper', 'Moved both prices the same way.', 'Exports and imports move in opposite directions.'),
    ],
    hint: 'Foreigners get more of the depreciated currency for their money.',
    working: 'A depreciated currency buys less foreign currency, so foreign goods cost more at home and home goods cost less abroad.',
    explanation: 'Depreciation favours exports and discourages imports.',
  },
  {
    marker: 'gains from a depreciation',
    stems: ['Who gains from a depreciation of the rupee, other things equal?', 'Which of these parties gains from a depreciation of the rupee?'],
    correct: 'An Indian exporter who is paid in dollars',
    wrong: [
      w('An Indian importer who pays in dollars', 'Reversed the winner and the loser.', 'The importer must find more rupees for each dollar.', true),
      w('An Indian firm with an unhedged dollar loan', 'Missed the higher cost of repayment.', 'The firm needs more rupees to repay the same dollars.'),
      w('An Indian family paying fees for a child studying abroad', 'Missed the higher cost of payments abroad.', 'Each dollar of fees now takes more rupees.'),
    ],
    hint: 'Who converts dollars into rupees?',
    working: 'Each dollar received converts into more rupees, so the exporter gains.',
    explanation: 'Those who receive foreign currency gain; those who pay it lose.',
  },
  {
    marker: 'appreciation of the rupee',
    stems: ['Who gains from an appreciation of the rupee, other things equal?', 'Which of these parties gains from an appreciation of the rupee?'],
    correct: 'An Indian importer who pays in dollars',
    wrong: [
      w('An Indian exporter who is paid in dollars', 'Reversed the winner and the loser.', 'Each dollar received now converts into fewer rupees.', true),
      w('A foreign tourist spending dollars in India', 'Reversed the effect on the tourist.', 'Each dollar now buys fewer rupees of Indian goods.'),
      w('An Indian worker remitting dollars home', 'Reversed the effect on remittances.', 'Each dollar sent home now converts into fewer rupees.'),
    ],
    hint: 'Who needs fewer rupees for each dollar?',
    working: 'Each dollar costs fewer rupees, so the importer gains.',
    explanation: 'An appreciation helps those who pay foreign currency and hurts those who receive it.',
  },
  {
    marker: 'overall effect of depreciation on output',
    stems: ['What is the overall effect of depreciation on output, if the home economy can meet the extra demand?'],
    correct: 'It is expansionary, because spending switches towards domestic goods and exports',
    wrong: [
      w('It is contractionary, because exports fall', 'Gave the effect of appreciation.', 'Depreciation raises exports; the contraction belongs to appreciation.', true),
      w('It has no effect, as prices only change in foreign currency', 'Saw no real effect.', 'Relative prices change, and spending moves with them.'),
      w('It is contractionary, because imports rise', 'Got the effect on imports backwards.', 'Imports become dearer, so they tend to fall.'),
    ],
    hint: 'Which goods have become dearer, and where does spending go?',
    working: 'Spending switches from foreign goods to domestic goods, and exports rise, so output expands.',
    explanation: 'The switch must be in the right direction and amount, and the economy must be able to supply more.',
  },
  {
    marker: 'consumer prices in the short run',
    stems: ['What is depreciation likely to do to consumer prices in the short run?'],
    correct: 'Raise them, through dearer imported goods and higher demand for domestic goods',
    wrong: [
      w('Lower them, because imports become cheaper', 'Gave the effect of appreciation.', 'Imports become dearer after depreciation.', true),
      w('Leave them unchanged, because only exporters are affected', 'Limited the effect to exporters.', 'Imported goods and inputs reach consumers.'),
      w('Lower them, because exports are cheaper abroad', 'Mixed foreign and home prices.', 'Cheaper exports abroad do not lower prices at home.'),
    ],
    hint: 'Think of what imported goods now cost.',
    working: 'Imported goods cost more at once, demand for domestic goods rises, and dearer imported inputs push costs up.',
    explanation: 'The effect is larger if consumers buy more imported goods.',
  },
  {
    marker: 'export volumes after an appreciation',
    stems: ['What should be expected of export volumes after an appreciation, and of imports?'],
    correct: 'The quantity of exports falls and the quantity of imports rises',
    wrong: [
      w('The quantity of exports rises and the quantity of imports falls', 'Gave the effect of depreciation.', 'That is what a depreciation tends to do.', true),
      w('Both quantities rise', 'Moved both the same way.', 'Dearer exports sell less, while cheaper imports sell more.'),
      w('Both quantities fall', 'Moved both the same way.', 'Dearer exports sell less, while cheaper imports sell more.'),
    ],
    hint: 'Exports get dearer for foreigners; imports get cheaper at home.',
    working: 'Higher export prices cut the quantity of exports, and lower import prices raise the quantity of imports.',
    explanation: 'Together these reduce domestic aggregate demand.',
  },
  {
    marker: 'devalues its currency',
    stems: ['A country devalues its currency. What is the likely effect on the price of its goods abroad and on its industries?'],
    correct: 'Its goods get cheaper for foreigners, so its industries become more competitive abroad',
    wrong: [
      w('Its goods get dearer for foreigners, so its industries become less competitive abroad', 'Gave the effect of revaluation.', 'A lower value of the currency makes its goods cheaper abroad, not dearer.', true),
      w('Its goods get dearer for foreigners, but its industries become more competitive abroad', 'Split the price and the result.', 'Dearer goods would hurt competitiveness; here the goods get cheaper.'),
      w('Nothing changes, because the change is only an official one', 'Took an official change as having no effect.', 'A new par value changes what the currency buys, so relative prices change.'),
    ],
    hint: 'A devaluation lowers the value of the currency, as a depreciation does.',
    working: 'With the currency worth less, foreigners pay less of their own money for the same goods, so exports become more competitive.',
    explanation: 'A devaluation and a depreciation have the same direction of effect on export prices.',
  },
];

export const effectsBasicTemplate = bankTemplate('effects-basic', 'c8', 'easy', EFFECTS_EASY, [CETERIS], 2);

const EFFECTS_CASE: BankItem[] = [
  {
    marker: 'recessionary phase',
    stems: ['A country’s currency appreciates during a recessionary phase. What is the likely result?'],
    correct: 'A further fall in aggregate demand and higher unemployment',
    wrong: [
      w('A welcome trimming of inflationary pressure, with no cost to jobs', 'Gave the result for a boom.', 'Trimming of inflationary pressure belongs to a boom; in a recession, demand is already weak.', true),
      w('A rise in aggregate demand, since exports get dearer', 'Reversed the effect on demand.', 'Dearer exports sell less, so aggregate demand falls.'),
      w('No effect, because the phase of the cycle does not matter', 'Ignored the cycle.', 'The outcome depends on the stage of the business cycle.'),
    ],
    hint: 'What does appreciation do to demand, and how much slack is there already?',
    working: 'Appreciation cuts net exports and aggregate demand; in a recession that deepens the slump.',
    explanation: 'The effect of appreciation depends on the stage of the business cycle.',
  },
  {
    marker: 'facing a boom',
    stems: ['A country is facing a boom when its currency appreciates. What is the likely result?'],
    correct: 'Inflationary pressure is trimmed and the rate of growth softens',
    wrong: [
      w('Aggregate demand falls further and unemployment rises steeply', 'Gave the result for a recession.', 'That belongs to a recession; a boom has demand to spare.', true),
      w('Inflation rises because imports get dearer', 'Reversed the effect on import prices.', 'Appreciation makes imports cheaper.'),
      w('Growth speeds up because exports get cheaper', 'Reversed the effect on export prices.', 'Appreciation makes exports dearer for foreigners.'),
    ],
    hint: 'Lower demand in a boom cools things down.',
    working: 'Lower net exports reduce demand, and cheaper imports reduce prices, so a hot economy cools.',
    explanation: 'In a boom, appreciation works against inflation.',
  },
  {
    marker: 'inelastic demand',
    stems: ['A country’s currency appreciates. It faces relatively inelastic demand for exports and imports. What is the likely effect on the current account?'],
    correct: 'The current account may improve',
    wrong: [
      w('The current account must worsen', 'Ignored the elasticity.', 'A worse current account is the usual result only with elastic demand; with inelastic demand, volumes barely move.', true),
      w('The current account is untouched by the elasticity', 'Saw no role for elasticity.', 'The effect of appreciation depends on the elasticity of demand.'),
      w('The current account must balance exactly', 'Assumed a perfect offset.', 'Nothing brings the balance to exactly zero.'),
    ],
    hint: 'If volumes hardly change, price changes decide the values.',
    working: 'With relatively inelastic demand, export earnings hold up and import volumes barely rise, so the current account may improve.',
    explanation: 'The higher the price elasticity of demand for exports, the greater the fall in export value and the worse the current account.',
  },
  {
    marker: 'elastic demand for its exports',
    stems: ['A country’s currency appreciates. It faces highly elastic demand for its exports. What is the likely effect on export earnings and the current account?'],
    correct: 'Export earnings fall sharply, and the current account is adversely affected',
    wrong: [
      w('Export earnings rise, and the current account improves', 'Treated elastic demand as inelastic.', 'With elastic demand, a higher price cuts quantity by more than the price rise.', true),
      w('Export earnings do not change, as only prices move', 'Ignored the fall in quantity.', 'A higher price cuts the quantity sold.'),
      w('Export earnings fall, but the current account improves', 'Split the two results.', 'A fall in export value worsens the current account, other things equal.'),
    ],
    hint: 'Elastic demand means quantity reacts strongly to price.',
    working: 'The higher the elasticity, the greater the fall in quantity and in the aggregate value of exports.',
    explanation: 'High export elasticity makes appreciation harmful to the current account.',
  },
  {
    marker: 'strong fundamentals',
    stems: ['A currency appreciates because of strong fundamentals of the economy. What happens to competitiveness?'],
    correct: 'The loss of competitiveness will be insignificant',
    wrong: [
      w('The loss of competitiveness will be severe', 'Ignored the cause of the appreciation.', 'Strong fundamentals support the industry, so the loss is small.', true),
      w('Competitiveness rises by the full amount of the appreciation', 'Took appreciation as a direct gain.', 'Appreciation raises export prices; it does not raise competitiveness.'),
      w('Competitiveness is no longer a matter of prices at all', 'Dropped prices from the argument.', 'Prices still matter; the loss is only small here.'),
    ],
    hint: 'Why is the currency strong in the first place?',
    working: 'If the currency is strong because the economy is strong, the loss of competitiveness is small.',
    explanation: 'The cause of an appreciation matters as well as its size.',
  },
  {
    marker: 'unhedged',
    stems: ['A firm has large unhedged foreign currency loans when the home currency depreciates. What happens to it?'],
    correct: 'It needs more domestic currency to repay, its debt burden rises and its profits fall',
    wrong: [
      w('It needs less domestic currency to repay, so its profits rise', 'Reversed the effect on repayment.', 'That would follow an appreciation.', true),
      w('Its debt falls, because the currency has lost value', 'Measured the debt in the wrong currency.', 'The debt is fixed in foreign currency, so its domestic cost rises.'),
      w('Nothing changes, because the loan is a foreign one', 'Thought a foreign loan has no home effect.', 'The firm earns in domestic currency and repays in foreign currency.'),
    ],
    hint: 'The loan is fixed in foreign currency.',
    working: 'The same foreign amount now costs more domestic currency, which raises the burden and lowers profit.',
    explanation: 'Such firms also discourage investors, since their balance sheets suffer.',
  },
  {
    marker: 'foreign investors',
    stems: ['A country’s exchange rate becomes highly volatile and its currency keeps weakening. How would foreign investors probably behave?'],
    correct: 'They turn cautious, and both portfolio and direct investment flows are likely to shrink',
    wrong: [
      w('They rush in, because a falling currency guarantees them higher returns', 'Took a falling currency as a safe gain.', 'A weakening currency cuts the value of their holdings in their own money.', true),
      w('Only direct investment shrinks, while portfolio flows are unaffected', 'Spared portfolio flows.', 'Portfolio flows are very sensitive to currency weakness.'),
      w('Only portfolio flows shrink, while direct investment is unaffected', 'Spared direct investment.', 'Direct investment flows are likely to shrink too.'),
    ],
    hint: 'Foreign investors count their returns in their own currency.',
    working: 'Volatility and weakness hit the value of investments, so capital inflows become vulnerable.',
    explanation: 'Depreciation hits investor sentiment and changes patterns of capital flows.',
  },
  {
    marker: 'central bank cut policy rates',
    stems: ['A depreciation has pushed consumer prices up. Would the central bank cut policy rates?'],
    correct: 'No, it has no incentive to cut policy rates in such an inflationary situation',
    wrong: [
      w('Yes, it would cut them at once to bring inflation down', 'Took a rate cut as a cure for inflation.', 'Cheaper money adds to demand; it does not bring prices down.', true),
      w('Yes, it would cut them because depreciation has no effect on prices', 'Denied the effect on prices.', 'The question states that prices have risen, and dearer imports explain it.'),
      w('Yes, it would cut them, because a depreciation always calls for cheaper money', 'Took depreciation as a reason for a cut.', 'The inflation that follows a depreciation removes the incentive to cut.'),
    ],
    hint: 'Are prices rising or falling?',
    working: 'Depreciation adds to inflation through dearer imports and imported inputs, so a central bank has no incentive to cut policy rates.',
    explanation: 'Inflation from a depreciation limits the room for rate cuts.',
  },
];

export const effectsCaseTemplate = bankTemplate('effects-case', 'c8', 'complex', EFFECTS_CASE, [CETERIS], 2);
