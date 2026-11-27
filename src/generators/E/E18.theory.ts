/**
 * E18 word-option templates: who creates money, where an item enters M1 to M4, how the determinants
 * move money supply, what each policy instrument does to liquidity and credit and why, cryptocurrency
 * and CBDC terms, the monetary policy framework, the MPC and inflation targeting, and transmission.
 * Bank templates are verified from the marker each prompt carries; the custom ones (instrument
 * classes, policy packages, the inflation-target test, transmission order) recompute their answer
 * from the printed options or table.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import { fact, factEntry } from '@/content/facts';
import type { Template } from '../api';
import {
  FRAMES,
  answerText,
  bankTemplate,
  err,
  mcqMeta,
  person,
  textMcq,
  withRetries,
  type BankItem,
  type McqBody,
  type Wrong,
} from './E18.shared';

const w = (text: string, mistake: string, why: string, key?: true): Wrong => (key ? { text, mistake, why, key } : { text, mistake, why });

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** '2016-08-05' becomes '5 August 2016'. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

// ---------------------------------------------------------------- c1: who creates which money

const ISSUERS: BankItem[] = [
  {
    marker: 'one-rupee notes',
    stems: ['Who issues coins and one-rupee notes in India?', 'Coins and one-rupee notes in India are the liability of which body?'],
    correct: 'The Government of India',
    wrong: [
      w('The Reserve Bank of India', 'Assumed the RBI issues every note and coin.', 'The RBI issues bank notes; coins and one-rupee notes are issued by the Government of India and put into circulation through the RBI.', true),
      w('Commercial banks', 'Took banks as issuers of currency.', 'Banks create deposit money by lending; they do not issue currency.'),
      w('The Monetary Policy Committee', 'Gave the body that sets the policy rate.', 'The MPC decides the policy repo rate; it issues no money.'),
    ],
    hint: 'Coins are minted on behalf of the Government.',
    working: 'Coins and one-rupee notes are the Government of India’s currency liability; other notes are the RBI’s.',
    explanation: 'The Government of India issues coins and one-rupee notes; the RBI issues all other bank notes and distributes both.',
  },
  {
    marker: '₹ 10, ₹ 100 and ₹ 500',
    stems: ['Who issues currency notes such as ₹ 10, ₹ 100 and ₹ 500 in India?', 'Bank notes of ₹ 10, ₹ 100 and ₹ 500 are issued by which body?'],
    correct: 'The Reserve Bank of India',
    wrong: [
      w('The Government of India', 'Mixed up bank notes with coins and one-rupee notes.', 'Only coins and one-rupee notes are issued by the Government; bank notes are issued by the RBI.', true),
      w('Commercial banks', 'Took banks as issuers of currency.', 'Banks create deposit money; they do not issue notes.'),
      w('The State governments', 'Took State governments as issuers of money.', 'No State government issues currency in India.'),
    ],
    hint: 'Think of whose promise is printed on a bank note.',
    working: 'Bank notes are issued by the RBI and are its liability.',
    explanation: 'The RBI has the sole right to issue bank notes; the Government issues coins and one-rupee notes.',
  },
  {
    marker: 'demand deposit money',
    stems: ['Which institutions create demand deposit money, and how?', 'How is demand deposit money created?'],
    correct: 'Commercial banks, by lending: each loan is credited to a deposit account',
    wrong: [
      w('The RBI, by printing more notes', 'Took deposit money to be created by the central bank.', 'The RBI creates high-powered money; banks build deposit money on top of it by lending.', true),
      w('The Government, by minting coins', 'Took coins as the source of deposits.', 'Coins are currency; deposits are created when banks lend.'),
      w('Post offices, by selling savings certificates', 'Took savings certificates as deposit money.', 'Savings certificates are not part of any measure of money.'),
    ],
    hint: 'A bank that grants a loan usually credits the borrower’s account.',
    working: 'When a bank lends, it credits the borrower’s account, creating a new deposit.',
    explanation: 'Commercial banks create deposit money when they lend, within the limit set by their reserves and the public’s demand for currency.',
  },
  {
    marker: 'source of high-powered money',
    stems: ['Which of these is the source of high-powered money?', 'What is the source of high-powered money in an economy like India’s?'],
    correct: 'The RBI (with the Government’s coins): the currency it issues and the reserves banks hold with it',
    wrong: [
      w('Commercial banks, through the loans they make', 'Took bank lending as a source of high-powered money.', 'Bank lending creates deposit money on the base of high-powered money; it does not create the base.', true),
      w('The public, by depositing currency in banks', 'Thought depositing cash creates high-powered money.', 'A deposit only moves currency from the public to bank reserves; high-powered money is unchanged.'),
      w('Post office savings deposits', 'Took a part of broad money as the base.', 'Post office deposits are part of M2 and M4, not of high-powered money.'),
    ],
    hint: 'High-powered money is the money only the monetary authority can create.',
    working: 'High-powered money = currency with the public + bank reserves, both created by the RBI (and the Government’s coins).',
    explanation: 'High-powered money is created by the RBI (with the Government’s coins); banks multiply it into deposit money.',
  },
  {
    marker: 'buys US dollars from banks',
    stems: ['When the RBI buys US dollars from banks, what happens to reserve money?', 'The RBI buys US dollars from banks in the foreign exchange market. What happens to reserve money?'],
    correct: 'It rises, because the RBI pays for the dollars by crediting rupees to the banks',
    wrong: [
      w('It falls, because rupees are given up for dollars', 'Got the direction backwards.', 'The RBI pays out rupees it creates, so banks’ reserves rise.', true),
      w('It is unchanged, because only the RBI’s assets change form', 'Missed the rupees paid out.', 'Net foreign exchange assets of the RBI are a source of reserve money; buying them pays out rupees.'),
      w('It rises only when the dollars are spent inside India', 'Tied the effect to what happens to the dollars.', 'Reserve money rises as soon as the RBI credits rupees to the selling banks.'),
    ],
    hint: 'How does the RBI pay for what it buys?',
    working: 'Assets bought by the RBI are paid for in rupees, which add to bank reserves and so to reserve money.',
    explanation: 'Net foreign exchange assets are a source of reserve money: buying dollars pays out rupees, so reserve money rises.',
  },
];

export const issuerTemplate = bankTemplate('who-creates-money', 'c1', 'easy', ISSUERS);

// ---------------------------------------------------------------- c2: where an item first enters

const NONE = 'None of M1 to M4';
const measures = (correct: string, key: string, keyMistake: string, keyWhy: string, whys: Record<string, string>): Wrong[] =>
  ['M1', 'M2', 'M3', 'M4', NONE]
    .filter((m) => m !== correct)
    .map((m) => (m === key ? w(m, keyMistake, keyWhy, true) : w(m, `Placed it in ${m === NONE ? 'no measure' : m}.`, whys[m] ?? 'See the definitions of M1 to M4.')));

const DEF = {
  M1: 'M1 = currency with the public + demand deposits with banks + ‘other’ deposits with the RBI.',
  M2: 'M2 = M1 + savings deposits with post office savings banks.',
  M3: 'M3 = M1 + time deposits with banks.',
  M4: 'M4 = M3 + all deposits with post office savings organisations (excluding National Savings Certificates).',
  [NONE]: 'Every item in the question is part of at least one measure.',
};

/** Where each measure stands, for the items that ask which measure is most liquid, least liquid or broad money. */
const RANK_WHY: Record<string, string> = {
  M1: 'M1, narrow money, is the most liquid measure.',
  M2: 'M2 adds post office savings deposits to M1: less liquid than M1, more liquid than M4, and not the measure called broad money.',
  M3: 'M3, broad money, adds bank time deposits to M1; it lies between M1 and M4 in liquidity.',
  M4: 'M4, the widest measure, is the least liquid.',
  [NONE]: 'One of M1 to M4 fits: liquidity falls from M1 to M4, and M3 is called broad money.',
};
const ranked = (correct: string, key: string, keyMistake: string, keyWhy: string): Wrong[] =>
  ['M1', 'M2', 'M3', 'M4', NONE]
    .filter((m) => m !== correct)
    .map((m) => (m === key ? w(m, keyMistake, keyWhy, true) : w(m, m === NONE ? 'Thought no measure fits.' : `Chose ${m}.`, RANK_WHY[m] ?? '')));

const MEASURES: BankItem[] = [
  {
    marker: 'time deposits with banks',
    stems: ['In which measure of money supply do time deposits with banks first appear?'],
    correct: 'M3',
    wrong: measures('M3', 'M2', 'Mixed up M2 and M3.', 'M2 adds post office savings deposits to M1; bank time deposits are added in M3.', DEF),
    hint: 'Time deposits are less liquid than demand deposits.',
    working: DEF.M3,
    explanation: 'Time deposits with banks are added to M1 to give broad money, M3.',
  },
  {
    marker: 'savings deposits with post office savings banks',
    stems: ['In which measure of money supply do savings deposits with post office savings banks first appear?'],
    correct: 'M2',
    wrong: measures('M2', 'M4', 'Placed every post office deposit in M4.', 'Post office savings deposits already enter at M2; M4 adds the rest of the post office deposits.', DEF),
    hint: 'One measure adds only the post office savings deposits to M1.',
    working: DEF.M2,
    explanation: 'Savings deposits with post office savings banks are added to M1 to give M2.',
  },
  {
    marker: 'demand deposits with banks',
    stems: ['In which measure of money supply do demand deposits with banks first appear?'],
    correct: 'M1',
    wrong: measures('M1', 'M3', 'Took all bank deposits as broad money only.', 'Demand deposits are withdrawable on demand, so they are part of narrow money, M1.', DEF),
    hint: 'Demand deposits can be used for payment by cheque at once.',
    working: DEF.M1,
    explanation: 'Demand deposits are as good as cash for payments, so they are in M1 and therefore in every wider measure.',
  },
  {
    marker: '‘other’ deposits with the RBI',
    stems: ['In which measure of money supply do ‘other’ deposits with the RBI first appear?'],
    correct: 'M1',
    wrong: measures('M1', NONE, 'Thought deposits with the RBI are not money.', '‘Other’ deposits with the RBI (held by bodies other than banks and the Government) are part of M1.', DEF),
    hint: 'They are held by bodies other than banks and the Government, and are payable on demand.',
    working: DEF.M1,
    explanation: '‘Other’ deposits with the RBI are part of M1, along with currency with the public and demand deposits.',
  },
  {
    marker: 'post office deposits other than savings deposits',
    stems: ['In which measure of money supply do post office deposits other than savings deposits first appear?'],
    correct: 'M4',
    wrong: measures('M4', 'M2', 'Put every post office deposit in M2.', 'M2 adds only post office savings deposits; the other post office deposits come in at M4.', DEF),
    hint: 'The widest measure adds all post office deposits.',
    working: DEF.M4,
    explanation: 'Post office deposits other than savings deposits enter only at M4, the widest and least liquid measure.',
  },
  {
    marker: 'National Savings Certificates held by the public',
    stems: ['In which measure of money supply do National Savings Certificates held by the public first appear?'],
    correct: NONE,
    wrong: [
      w('M4', 'Counted savings certificates with post office deposits.', 'M4 includes post office deposits but excludes National Savings Certificates.', true),
      w('M2', 'Counted savings certificates with post office savings deposits.', 'M2 adds only post office savings deposits, not certificates.'),
      w('M3', 'Counted savings certificates with time deposits.', 'M3 adds bank time deposits only.'),
    ],
    hint: 'Look at what the widest measure excludes.',
    working: DEF.M4,
    explanation: 'National Savings Certificates are excluded from every measure; M4 counts post office deposits only.',
  },
  {
    marker: 'most liquid',
    stems: ['Which measure of money supply is the most liquid?'],
    correct: 'M1',
    wrong: ranked('M1', 'M4', 'Reversed the order of liquidity.', 'Liquidity falls from M1 to M4 as less liquid items are added.'),
    hint: 'Liquidity falls as each wider measure adds less liquid deposits.',
    working: 'M1 holds only currency and deposits payable on demand.',
    explanation: 'M1, narrow money, is the most liquid measure; M4 is the least liquid.',
  },
  {
    marker: 'least liquid',
    stems: ['Which measure of money supply is the least liquid?'],
    correct: 'M4',
    wrong: ranked('M4', 'M1', 'Reversed the order of liquidity.', 'M1 is the most liquid; liquidity falls as each wider measure adds less liquid items.'),
    hint: 'The widest measure includes the least liquid deposits.',
    working: DEF.M4,
    explanation: 'M4 adds every post office deposit, so it is the least liquid measure.',
  },
  {
    marker: 'called broad money',
    stems: ['Which measure of money supply is called broad money?'],
    correct: 'M3',
    wrong: ranked('M3', 'M1', 'Mixed up broad money with narrow money.', 'M1 is narrow money; M3, which adds bank time deposits, is broad money.'),
    hint: 'Narrow money is M1; broad money adds bank time deposits.',
    working: DEF.M3,
    explanation: 'M3, which adds time deposits with banks to M1, is called broad money.',
  },
];

export const measureTemplate = bankTemplate('measure-first-includes', 'c2', 'easy', MEASURES, ['Measures are as defined by the RBI.'], 2);

// ---------------------------------------------------------------- c7: what a rise or fall in an instrument does

interface Move {
  marker: string;
  correct: string;
  /** The same effect told with another instrument's mechanism. */
  wrongReason: [string, string];
  noEffect: string;
}

const TIGHT = 'Liquidity tightens and credit contracts';
const EASE = 'Liquidity eases and credit expands';

const MOVES: [Move, Move][] = [
  [
    {
      marker: 'raises the repo rate',
      correct: `${TIGHT}, because borrowing from the RBI costs banks more and they raise their lending rates`,
      wrongReason: [`${TIGHT}, because banks must keep more of their deposits as cash with the RBI`, 'That is how a rise in the cash reserve ratio works, not the repo rate.'],
      noEffect: 'Nothing changes, because the repo rate is only the rate the RBI pays on its own deposits',
    },
    {
      marker: 'lowers the repo rate',
      correct: `${EASE}, because borrowing from the RBI costs banks less and they lower their lending rates`,
      wrongReason: [`${EASE}, because banks may keep less of their deposits in approved securities`, 'That is how a cut in the statutory liquidity ratio works, not the repo rate.'],
      noEffect: 'Nothing changes, because banks do not borrow from the RBI at the repo rate',
    },
  ],
  [
    {
      marker: 'raises the standing deposit facility rate',
      correct: `${TIGHT}, because banks earn more by parking surplus funds with the RBI instead of lending them`,
      wrongReason: [`${TIGHT}, because borrowing overnight from the RBI becomes dearer for banks`, 'That describes the repo or MSF rate; the standing deposit facility rate is what the RBI pays banks on the surplus funds they place with it.'],
      noEffect: 'Nothing changes, because the standing deposit facility is open only to the Government',
    },
    {
      marker: 'lowers the standing deposit facility rate',
      correct: `${EASE}, because parking surplus funds with the RBI earns banks less, so they lend more`,
      wrongReason: [`${EASE}, because banks may now borrow from the RBI more cheaply`, 'That describes a repo rate cut; the standing deposit facility rate is what the RBI pays banks on the surplus funds they place with it.'],
      noEffect: 'Nothing changes, because banks never place funds with the RBI',
    },
  ],
  [
    {
      marker: 'raises the cash reserve ratio',
      correct: `${TIGHT}, because banks must keep more of their deposits as cash with the RBI and have less to lend`,
      wrongReason: [`${TIGHT}, because banks must buy more government securities`, 'That describes a rise in the statutory liquidity ratio; the cash reserve ratio is a cash balance with the RBI.'],
      noEffect: 'Nothing changes, because reserves kept with the RBI still count as bank lending',
    },
    {
      marker: 'lowers the cash reserve ratio',
      correct: `${EASE}, because banks may keep less of their deposits as cash with the RBI and can lend the rest`,
      wrongReason: [`${EASE}, because the RBI pays banks a higher rate on their surplus funds`, 'A higher rate on surplus funds would make banks lend less, and it is not what the cash reserve ratio is.'],
      noEffect: 'Nothing changes, because banks earn interest on cash kept with the RBI anyway',
    },
  ],
  [
    {
      marker: 'raises the statutory liquidity ratio',
      correct: `${TIGHT}, because banks must hold more of their deposits in cash, gold and approved securities, leaving less to lend`,
      wrongReason: [`${TIGHT}, because banks must keep more cash with the RBI itself`, 'That describes the cash reserve ratio; under the statutory liquidity ratio banks hold the liquid assets themselves.'],
      noEffect: 'Nothing changes, because approved securities can be counted as loans to the public',
    },
    {
      marker: 'lowers the statutory liquidity ratio',
      correct: `${EASE}, because banks may hold less of their deposits in cash, gold and approved securities, freeing funds to lend`,
      wrongReason: [`${EASE}, because banks may keep less cash with the RBI`, 'That describes a cut in the cash reserve ratio; the statutory liquidity ratio covers assets banks hold themselves.'],
      noEffect: 'Nothing changes, because the statutory liquidity ratio applies only to the RBI',
    },
  ],
  [
    {
      marker: 'raises the marginal standing facility rate',
      correct: `${TIGHT}, because emergency overnight borrowing from the RBI becomes dearer for banks`,
      wrongReason: [`${TIGHT}, because banks earn more by lending their surplus to the RBI`, 'That describes the rate at which the RBI absorbs funds; the MSF is a window for banks to borrow.'],
      noEffect: 'Nothing changes, because the MSF is used only by the Government',
    },
    {
      marker: 'lowers the marginal standing facility rate',
      correct: `${EASE}, because emergency overnight borrowing from the RBI becomes cheaper for banks`,
      wrongReason: [`${EASE}, because banks may now hold fewer approved securities`, 'That describes a cut in the statutory liquidity ratio, not the MSF rate.'],
      noEffect: 'Nothing changes, because no bank may borrow from the RBI overnight',
    },
  ],
  [
    {
      marker: 'sells government securities in the open market',
      correct: `${TIGHT}, because buyers pay the RBI for the securities, draining rupees from the banking system`,
      wrongReason: [`${TIGHT}, because the sale raises the cash reserve ratio`, 'An open market sale changes no reserve ratio; it takes rupees out of the system as buyers pay for the securities.'],
      noEffect: 'Nothing changes, because securities and cash are both money',
    },
    {
      marker: 'buys government securities in the open market',
      correct: `${EASE}, because the RBI pays rupees for the securities, adding to banks’ reserves`,
      wrongReason: [`${EASE}, because the purchase lowers the repo rate`, 'An open market purchase changes no policy rate; it adds rupees to the system as the RBI pays for the securities.'],
      noEffect: 'Nothing changes, because the RBI only swaps one asset for another',
    },
  ],
];

const INSTRUMENT_MOVES: BankItem[] = MOVES.flatMap(([a, b]) =>
  [
    [a, b],
    [b, a],
  ].map(([m, opposite]) => {
    const mv = m as Move;
    const op = opposite as Move;
    return {
      marker: mv.marker,
      stems: [`The RBI ${mv.marker}. What is the effect, and why?`, `Suppose the RBI ${mv.marker}. Which statement gives the effect and the reason?`],
      correct: mv.correct,
      wrong: [
        w(op.correct, 'Got the direction backwards.', `That is what happens when the RBI ${op.marker}.`, true),
        w(mv.wrongReason[0], 'Gave the right direction with the wrong mechanism.', mv.wrongReason[1]),
        w(mv.noEffect, 'Thought the move has no effect on money supply.', 'Every policy instrument works by changing banks’ cost of funds or the funds they have free to lend.'),
      ],
      hint: 'Ask what the move does to banks’ cost of funds or to the funds they have free to lend.',
      working: mv.correct.replace(/^(Liquidity \w+ and credit \w+), because /, '$1: '),
      explanation: `${mv.correct}. Money supply ${mv.correct.startsWith(TIGHT) ? 'grows more slowly or falls' : 'grows faster'} as a result.`,
    } satisfies BankItem;
  }),
);

export const instrumentMoveTemplate = bankTemplate('instrument-effect', 'c7', 'easy', INSTRUMENT_MOVES, [], 2);

// ---------------------------------------------------------------- c7 and c5: terms and their meanings

interface Term {
  term: string;
  definition: string;
  confused: string;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Two items per term: name the term from its meaning, or the meaning from its name. */
function termBank(terms: Term[], where: string): BankItem[] {
  return terms.flatMap((t) => {
    const others = terms.filter((o) => o.term !== t.term);
    const askName: BankItem = {
      marker: t.definition,
      stems: [`Which ${where} term matches this description? “${t.definition}”`, `“${t.definition}” Which ${where} term is described?`],
      correct: t.term,
      wrong: others.map((o) =>
        w(o.term, o.term === t.confused ? `Mixed up “${t.term}” with “${o.term}”.` : `Picked “${o.term}”, which means something else.`, `${o.term}: ${lowerFirst(o.definition)}`, o.term === t.confused ? true : undefined),
      ),
      hint: 'Picture who acts, what changes hands and in which direction.',
      working: `${t.term}: ${lowerFirst(t.definition)}`,
      explanation: `${t.term} means ${lowerFirst(t.definition)}`,
    };
    const askMeaning: BankItem = {
      marker: `“${t.term}”`,
      stems: [`What does the ${where} term “${t.term}” mean?`, `Which description fits the ${where} term “${t.term}”?`],
      correct: t.definition,
      wrong: others.map((o) =>
        w(o.definition, o.term === t.confused ? `Mixed up “${t.term}” with “${o.term}”.` : `Gave the meaning of “${o.term}”.`, `That describes ${lowerFirst(o.term)}.`, o.term === t.confused ? true : undefined),
      ),
      hint: 'Picture who acts, what changes hands and in which direction.',
      working: `${t.term}: ${lowerFirst(t.definition)}`,
      explanation: `${t.term} means ${lowerFirst(t.definition)}`,
    };
    return [askName, askMeaning];
  });
}

export const INSTRUMENT_TERMS: Term[] = [
  { term: 'Repo rate', definition: 'The rate at which the RBI lends to banks for short periods against government securities.', confused: 'Reverse repo rate' },
  { term: 'Reverse repo rate', definition: 'The rate at which the RBI absorbs surplus funds from banks for short periods, giving government securities in return.', confused: 'Repo rate' },
  { term: 'Cash reserve ratio', definition: 'The share of a bank’s net demand and time liabilities that it must keep as a cash balance with the RBI.', confused: 'Statutory liquidity ratio' },
  { term: 'Statutory liquidity ratio', definition: 'The share of a bank’s net demand and time liabilities that it must itself hold in cash, gold or approved securities.', confused: 'Cash reserve ratio' },
  { term: 'Marginal standing facility', definition: 'An overnight window through which banks may borrow from the RBI at a rate above the repo rate, even by using securities held for their statutory liquidity ratio.', confused: 'Liquidity adjustment facility' },
  { term: 'Open market operations', definition: 'Outright purchases and sales of government securities by the RBI to add liquidity to, or take it out of, the banking system.', confused: 'Repo rate' },
  { term: 'Liquidity adjustment facility', definition: 'The RBI’s framework of repo and reverse repo operations for managing the banking system’s day-to-day liquidity.', confused: 'Marginal standing facility' },
];

// v3: the standing deposit facility is no longer one of the terms, so it is never offered against
// the reverse repo rate, which the current material describes as the rate paid on banks' surplus funds.
export const instrumentTermTemplate = bankTemplate('instrument-meaning', 'c7', 'easy', termBank(INSTRUMENT_TERMS, 'monetary policy'), [], 3);

export const NEW_AGGREGATES: Term[] = [
  { term: 'Reserve money', definition: 'Currency in circulation + bankers’ deposits with the RBI + other deposits with the RBI.', confused: 'NM1' },
  { term: 'NM1', definition: 'Currency with the public + demand deposits with the banking system + other deposits with the RBI.', confused: 'Reserve money' },
  { term: 'NM2', definition: 'NM1 + short-term time deposits of residents, with a contractual maturity of up to and including one year.', confused: 'NM3' },
  { term: 'NM3', definition: 'NM2 + long-term time deposits of residents + call and term funding from financial institutions.', confused: 'NM2' },
  { term: 'L1', definition: 'NM3 + all deposits with the post office savings banks, excluding National Savings Certificates.', confused: 'L2' },
  { term: 'L2', definition: 'L1 + term deposits with term-lending and refinancing institutions + term borrowing by them + certificates of deposit they issue.', confused: 'L1' },
];

export const newAggregateTemplate = bankTemplate('new-monetary-aggregates', 'c2', 'medium', termBank(NEW_AGGREGATES, 'monetary aggregate'));

export const DIGITAL_TERMS: Term[] = [
  { term: 'Cryptocurrency', definition: 'A privately created digital asset secured by cryptography and recorded on a distributed ledger, with no central bank or government behind it.', confused: 'Central bank digital currency' },
  { term: 'Central bank digital currency', definition: 'Legal tender issued by a central bank in digital form, a direct liability of that central bank.', confused: 'Cryptocurrency' },
  { term: 'Blockchain', definition: 'A chain of time-stamped blocks of transaction records, each linked to the one before, so that past entries are very hard to alter.', confused: 'Distributed ledger technology' },
  { term: 'Distributed ledger technology', definition: 'A shared database copied across many participants, kept in step without a single keeper of the record.', confused: 'Blockchain' },
  { term: 'Stablecoin', definition: 'A crypto token whose value is tied to an asset such as a national currency, to keep its price steady.', confused: 'Central bank digital currency' },
  { term: 'Wholesale CBDC', definition: 'Digital central bank money for settling transactions between banks and other financial institutions.', confused: 'Retail CBDC' },
  { term: 'Retail CBDC', definition: 'Digital central bank money for everyday payments by individuals and businesses.', confused: 'Wholesale CBDC' },
];

export const digitalTermTemplate = bankTemplate('crypto-cbdc-terms', 'c5', 'easy', termBank(DIGITAL_TERMS, 'digital money'));

// ---------------------------------------------------------------- c6: quantitative or qualitative instrument

export const QUANTITATIVE = ['Cash reserve ratio', 'Statutory liquidity ratio', 'Repo rate', 'Open market operations', 'Marginal standing facility rate', 'Bank rate'];
export const QUALITATIVE = ['Margin requirements on loans against goods', 'Moral suasion', 'Credit rationing', 'Direct action against a bank', 'Selective credit controls'];

export const instrumentClassTemplate: Template<McqQuestion> = {
  ...mcqMeta('quantitative-or-qualitative', 'c6', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const askQual = rng.bool();
    const [pool, other] = askQual ? [QUALITATIVE, QUANTITATIVE] : [QUANTITATIVE, QUALITATIVE];
    const correct = rng.pick(pool);
    const wrongs = rng.shuffle(other).slice(0, 3);
    const keyAt = rng.int(0, 2);
    const errors: CommonError<string>[] = wrongs.map((x, i) =>
      err(
        x,
        askQual ? `Took “${x}”, a quantitative instrument, as qualitative.` : `Took “${x}”, a qualitative instrument, as quantitative.`,
        askQual ? `${x} acts on the total volume and cost of credit in the whole economy, so it is quantitative (general).` : `${x} directs credit to or away from particular uses or borrowers, so it is qualitative (selective).`,
        i === keyAt ? true : undefined,
      ),
    );
    const kind = askQual ? 'qualitative (selective)' : 'quantitative (general)';
    const frame = rng.pick(FRAMES)(person(rng));
    const stem = rng.pick([`Which of these is a ${kind} instrument of monetary policy?`, `Pick the ${kind} instrument of monetary policy.`]);
    return textMcq(rng, {
      prompt: rich(frame === '' ? stem : `${frame} ${stem}`),
      conventions: [],
      hints: ['Quantitative instruments change the total amount or cost of credit; qualitative ones steer credit between uses.'],
      working: [{ title: 'Classify', text: `${correct} is a ${kind} instrument.` }],
      explanation: askQual
        ? `${correct} steers credit to or away from particular uses, so it is qualitative; the others act on the volume and cost of all credit.`
        : `${correct} acts on the volume and cost of credit across the whole economy, so it is quantitative; the others steer credit between uses.`,
      correct,
      errors,
    });
  }),
  verify(q) {
    const askQual = /qualitative \(selective\)/.test(q.prompt.text);
    const [pool, other] = askQual ? [QUALITATIVE, QUANTITATIVE] : [QUANTITATIVE, QUALITATIVE];
    return pool.includes(answerText(q)) && q.options.every((o) => o.id === q.answer || other.includes(o.text));
  },
};

// ---------------------------------------------------------------- c3: what moves money supply

const DETERMINANTS: BankItem[] = [
  {
    marker: 'start holding more cash compared with their bank deposits',
    stems: ['People start holding more cash compared with their bank deposits, all else unchanged. What happens to money supply?'],
    correct: 'It falls, because a higher currency–deposit ratio lowers the money multiplier',
    wrong: [
      w('It rises, because more currency in the public’s hands is more money', 'Saw only the extra currency.', 'Cash held back is not redeposited and lent, so the multiplier falls and money supply falls overall.', true),
      w('It is unchanged, because currency and deposits are both money', 'Thought switching from deposits to cash is neutral.', 'Cash leaves the banks’ reserves, so banks must cut lending; the multiplier falls.'),
      w('It falls, because high-powered money falls', 'Gave the wrong reason.', 'High-powered money is unchanged: the cash moves from bank reserves to the public. The multiplier falls.'),
    ],
    hint: 'Currency held by the public is a leak from the banks’ lending chain.',
    working: 'm = (1 + c) ÷ (c + r) falls when c rises, because r < 1.',
    explanation: 'A higher currency–deposit ratio drains reserves from banks, lowers the multiplier and so lowers money supply for the same high-powered money.',
  },
  {
    marker: 'decide to keep more excess reserves',
    stems: ['Banks grow cautious and decide to keep more excess reserves, all else unchanged. What happens to money supply?'],
    correct: 'It falls, because a higher reserve–deposit ratio lowers the money multiplier',
    wrong: [
      w('It is unchanged, because only required reserves affect the multiplier', 'Left excess reserves out of the multiplier.', 'Any reserve not lent stops the chain of lending, required or not.', true),
      w('It rises, because banks have more reserves to lend from', 'Took reserves kept back as reserves lent.', 'Excess reserves are reserves banks choose not to lend.'),
      w('It falls, because high-powered money falls', 'Gave the wrong reason.', 'High-powered money is unchanged; the reserve ratio rises and the multiplier falls.'),
    ],
    hint: 'r in the multiplier counts every rupee of reserves banks keep back.',
    working: 'm = (1 + c) ÷ (c + r) falls when r rises.',
    explanation: 'Excess reserves raise the reserve–deposit ratio, lower the multiplier and so lower money supply.',
  },
  {
    marker: 'buys government securities from banks in the open market',
    stems: ['The RBI buys government securities from banks in the open market, all else unchanged. What happens to money supply?'],
    correct: 'It rises, because high-powered money rises and is multiplied',
    wrong: [
      w('It is unchanged, because the RBI only swaps securities for cash', 'Missed the new reserves created.', 'The RBI pays with newly created reserves, so high-powered money rises.', true),
      w('It falls, because banks hold fewer securities', 'Treated government securities as money.', 'Securities are not money; the reserves banks receive are high-powered money.'),
      w('It rises, because the money multiplier rises', 'Gave the wrong reason.', 'The multiplier depends on c and r, which do not change; high-powered money rises.'),
    ],
    hint: 'Ask what the RBI pays with.',
    working: 'M = m × H: H rises, m is unchanged, so M rises.',
    explanation: 'An open market purchase adds to high-powered money, which the multiplier turns into a larger rise in money supply.',
  },
  {
    marker: 'raises the cash reserve ratio, all else unchanged',
    stems: ['The RBI raises the cash reserve ratio, all else unchanged. What happens to money supply?'],
    correct: 'It falls, because a higher reserve ratio lowers the money multiplier',
    wrong: [
      w('It rises, because banks hold more reserves with the RBI', 'Took more reserves as more money.', 'Reserves locked up with the RBI cannot be lent, so deposit creation shrinks.', true),
      w('It is unchanged, because reserves are part of high-powered money anyway', 'Looked only at high-powered money.', 'H is unchanged but the multiplier falls, so M falls.'),
      w('It falls, because high-powered money falls', 'Gave the wrong reason.', 'Raising the cash reserve ratio does not change H; it lowers the multiplier.'),
    ],
    hint: 'Which part of M = m × H does the cash reserve ratio change?',
    working: 'm = (1 + c) ÷ (c + r) falls when r rises; H is unchanged.',
    explanation: 'A higher cash reserve ratio raises r, lowers the multiplier and so lowers money supply.',
  },
  {
    marker: 'digital payments spread and people keep less cash',
    stems: ['As digital payments spread and people keep less cash and more in bank accounts, what happens to money supply, all else unchanged?'],
    correct: 'It rises, because a lower currency–deposit ratio raises the money multiplier',
    wrong: [
      w('It falls, because the public holds less currency, and currency is money', 'Saw only the fall in currency.', 'Cash put into banks becomes reserves that support several times as many deposits.', true),
      w('It is unchanged, because cash and deposits are both money', 'Thought switching from cash to deposits is neutral.', 'Cash deposited adds to bank reserves, so banks can lend more.'),
      w('It rises, because high-powered money rises', 'Gave the wrong reason.', 'H is unchanged: cash moves from the public to bank reserves. The multiplier rises.'),
    ],
    hint: 'Currency held by the public is a leak; a smaller leak means a bigger multiplier.',
    working: 'm = (1 + c) ÷ (c + r) rises when c falls.',
    explanation: 'A lower currency–deposit ratio leaves more reserves with banks, raises the multiplier and so raises money supply.',
  },
  {
    marker: 'RBI’s net credit to the Government rises',
    stems: ['The RBI’s net credit to the Government rises, all else unchanged. What happens to money supply?'],
    correct: 'It rises, because RBI credit to the Government adds to high-powered money',
    wrong: [
      w('It is unchanged, because the Government simply spends what it borrows', 'Missed that the RBI creates the money it lends.', 'Money lent by the RBI is new reserve money; when the Government spends it, it reaches the public and banks.', true),
      w('It falls, because the Government owes more', 'Treated government debt as a drain on money.', 'Lending by the RBI to the Government is a source of reserve money.'),
      w('It rises, because the money multiplier rises', 'Gave the wrong reason.', 'The multiplier is unchanged; the base, high-powered money, rises.'),
    ],
    hint: 'Net RBI credit to the Government is one of the sources of reserve money.',
    working: 'H rises with RBI credit to the Government; m is unchanged; so M rises.',
    explanation: 'Net RBI credit to the Government is a source of reserve money, so money supply rises by a multiple of it.',
  },
];

export const determinantTemplate = bankTemplate('determinant-effect', 'c3', 'medium', DETERMINANTS);

// ---------------------------------------------------------------- c7: an expansionary or contractionary package

/** Each measure, whether it eases, and the instrument it moves (so a set never names both moves of one instrument). */
export const ACTIONS: { text: string; easy: boolean; inst: string }[] = [
  { text: 'cut the repo rate', easy: true, inst: 'repo' },
  { text: 'lower the cash reserve ratio', easy: true, inst: 'crr' },
  { text: 'buy government securities in the open market', easy: true, inst: 'omo' },
  { text: 'lower the statutory liquidity ratio', easy: true, inst: 'slr' },
  { text: 'lower the standing deposit facility rate', easy: true, inst: 'sdf' },
  { text: 'raise the repo rate', easy: false, inst: 'repo' },
  { text: 'raise the cash reserve ratio', easy: false, inst: 'crr' },
  { text: 'sell government securities in the open market', easy: false, inst: 'omo' },
  { text: 'raise the statutory liquidity ratio', easy: false, inst: 'slr' },
  { text: 'raise the standing deposit facility rate', easy: false, inst: 'sdf' },
];

/** The actions named in an option, split on '; '. */
const actionsIn = (s: string) => s.split('; ').map((t) => ACTIONS.find((a) => a.text === t));

export const policyPackageTemplate: Template<McqQuestion> = {
  ...mcqMeta('policy-package', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const expand = rng.bool();
    const right = ACTIONS.filter((a) => a.easy === expand);
    const wrong = ACTIONS.filter((a) => a.easy !== expand);
    const pick3 = (xs: typeof ACTIONS) => rng.shuffle(xs).slice(0, 3);
    const join = (xs: typeof ACTIONS) => xs.map((a) => a.text).join('; ');
    const correct = pick3(right);
    const opposite = pick3(wrong);
    const mixed = (n: number) => {
      const goods = rng.shuffle(right).slice(0, 3 - n);
      const bads = rng.shuffle(wrong.filter((a) => !goods.some((g) => g.inst === a.inst))).slice(0, n);
      return rng.shuffle([...goods, ...bads]);
    };
    const one = mixed(1);
    const two = mixed(2);
    const firstBad = (xs: typeof ACTIONS) => xs.find((a) => a.easy !== expand)?.text ?? '';
    const frame = rng.pick(FRAMES)(person(rng));
    const goal = expand
      ? rng.pick(['revive bank credit during a slowdown', 'add liquidity and support growth while inflation is low', 'make loans cheaper and more plentiful'])
      : rng.pick(['bring down inflation that is above target', 'drain surplus liquidity from the banking system', 'slow down fast-growing bank credit']);
    return textMcq(rng, {
      prompt: rich(`${frame === '' ? '' : `${frame} `}The RBI wants to ${goal}. Which set of measures all push in that direction?`),
      conventions: [],
      hints: [expand ? 'An expansionary measure lowers banks’ cost of funds or frees funds for lending.' : 'A contractionary measure raises banks’ cost of funds or locks up funds they could lend.'],
      working: [{ title: 'Check each measure', text: `${join(correct)}: each one ${expand ? 'adds to liquidity or makes credit cheaper' : 'takes liquidity out or makes credit dearer'}.` }],
      explanation: `To ${goal}, the RBI ${expand ? 'eases' : 'tightens'}: ${join(correct)}.`,
      correct: join(correct),
      errors: [
        err(join(opposite), `Chose ${expand ? 'a contractionary' : 'an expansionary'} package.`, `Every measure in it pushes the other way: it ${expand ? 'takes liquidity out or makes credit dearer' : 'adds liquidity or makes credit cheaper'}.`, true),
        err(join(one), 'Missed one measure that pushes the wrong way.', `To ${firstBad(one)} works against the goal.`),
        err(join(two), 'Missed two measures that push the wrong way.', `To ${firstBad(two)} works against the goal, and so does one other measure in the set.`),
      ],
    });
  }),
  verify(q) {
    const expand = /revive|support growth|cheaper and more plentiful/.test(q.prompt.text);
    const fits = (s: string) => actionsIn(s).every((a) => a !== undefined && a.easy === expand);
    return fits(answerText(q)) && q.options.filter((o) => o.id !== q.answer).every((o) => !fits(o.text) && actionsIn(o.text).every((a) => a !== undefined));
  },
};

// ---------------------------------------------------------------- c8: the MPC

/** The date the MPC provisions of the amended RBI Act took effect, and the figures in force today. */
const MPC_ON = '2026-10-24';
const mpcEntry = factEntry('mpcMembers', MPC_ON);
export const MPC = { members: mpcEntry.value, appointees: fact('mpcGovernmentAppointees', MPC_ON), from: mpcEntry.from };

const MPC_ITEMS: BankItem[] = [
  {
    marker: 'Who chairs the Monetary Policy Committee',
    stems: ['Who chairs the Monetary Policy Committee of the RBI?'],
    correct: 'The Governor of the RBI',
    wrong: [
      w('The Union Finance Minister', 'Thought the Government sits on the committee.', 'The MPC has no Government official; the Government appoints its external members and sets the inflation target.', true),
      w('A member appointed by the Central Government', 'Thought an external member chairs it.', 'The Governor is the ex officio chairperson.'),
      w('The Deputy Governor in charge of monetary policy', 'Gave another ex officio member.', 'That Deputy Governor is a member; the Governor chairs.'),
    ],
    hint: 'The committee sits inside the RBI.',
    working: 'The Governor of the RBI is the ex officio chairperson of the MPC.',
    explanation: 'The Governor of the RBI chairs the MPC.',
  },
  {
    marker: 'votes are tied',
    stems: ['How is a decision of the Monetary Policy Committee settled when the votes are tied?'],
    correct: 'The Governor has a second, casting vote',
    wrong: [
      w('The Central Government decides', 'Thought the Government settles ties.', 'The Act gives the Governor a second or casting vote, keeping the decision within the committee.', true),
      w('The decision waits for the next meeting', 'Thought a tie means no decision.', 'A tie is settled at once by the Governor’s casting vote.'),
      w('The policy repo rate stays where it is automatically', 'Thought a tie keeps the status quo.', 'The Governor’s casting vote decides, whichever way it goes.'),
    ],
    hint: 'Each member has one vote; one member has an extra power.',
    working: 'Decisions are by majority of those present and voting; in a tie the Governor has a second or casting vote.',
    explanation: 'Each member has one vote, and in a tie the Governor’s second or casting vote decides.',
  },
  {
    marker: 'What does the Monetary Policy Committee decide',
    stems: ['What does the Monetary Policy Committee decide?'],
    correct: 'The policy repo rate needed to achieve the inflation target',
    wrong: [
      w('The inflation target itself', 'Thought the MPC sets its own target.', 'The target is set by the Central Government in consultation with the RBI; the MPC chooses the rate to meet it.', true),
      w('The Government’s fiscal deficit', 'Mixed up monetary and fiscal policy.', 'The fiscal deficit is decided by the Government through the Budget.'),
      w('The cash reserve ratio and statutory liquidity ratio of each bank', 'Thought the MPC sets every instrument.', 'The MPC’s statutory task is the policy repo rate; the RBI uses its other instruments to support it.'),
    ],
    hint: 'The MPC sets one rate.',
    working: 'The MPC determines the policy repo rate required to achieve the inflation target.',
    explanation: 'The MPC fixes the policy repo rate needed to reach the inflation target set by the Government.',
  },
  {
    marker: 'description fits the make-up of the Monetary Policy Committee',
    stems: [`Under the RBI Act, 1934, as amended with effect from ${longDate(MPC.from)}, which description fits the make-up of the Monetary Policy Committee?`],
    correct: `${MPC.members} members: the Governor, the Deputy Governor in charge of monetary policy, one RBI officer nominated by its Central Board, and ${MPC.appointees} members appointed by the Central Government`,
    wrong: [
      w(`${MPC.members} members, all appointed by the Central Government`, 'Thought the Government appoints the whole committee.', `Only ${MPC.appointees} external members are appointed by the Central Government; the rest are RBI members by office.`, true),
      w(`${MPC.members} members, all officers of the RBI`, 'Left out the external members.', `${MPC.appointees} members are experts appointed by the Central Government.`),
      w(`${MPC.members} members, with the Union Finance Minister as chairperson`, 'Put a Government minister on the committee.', 'The Governor of the RBI chairs; no minister is a member.'),
    ],
    hint: 'Half the members come from the RBI by office.',
    working: `The MPC has ${MPC.members} members: three from the RBI by office and ${MPC.appointees} appointed by the Central Government.`,
    explanation: `The MPC has ${MPC.members} members: the Governor (chair), the Deputy Governor in charge of monetary policy, one officer nominated by the RBI’s Central Board, and ${MPC.appointees} members appointed by the Central Government.`,
  },
];

export const mpcTemplate = bankTemplate('mpc-make-up', 'c8', 'medium', MPC_ITEMS);

// ---------------------------------------------------------------- c9: the next link in transmission

export const CHAIN = [
  'The MPC changes the policy repo rate',
  'The overnight call money rate, the RBI’s operating target, moves with it',
  'Other money market rates and government bond yields adjust',
  'Banks change their deposit and lending rates',
  'Households and firms change their borrowing, spending and investment',
  'Aggregate demand changes, and with it output and, in time, inflation',
];

const CHAIN_ITEMS: BankItem[] = CHAIN.slice(0, 5).map((step, k) => {
  const next = CHAIN[k + 1] as string;
  const skip = CHAIN[k + 2];
  const back = CHAIN[k - 1];
  const wrong: Wrong[] = [];
  if (skip) wrong.push(w(skip, 'Skipped a link in the chain.', `That comes after “${lowerFirst(next)}”.`, true));
  if (back) wrong.push(w(back, 'Went back a step.', 'That link comes before the one in the question.', skip ? undefined : true));
  for (const [i, s] of CHAIN.entries()) {
    if (i !== k && i !== k + 1 && i !== k + 2 && i !== k - 1) wrong.push(w(s, i < k ? 'Picked an earlier link.' : 'Jumped ahead several links.', `The chain runs: ${CHAIN.map(lowerFirst).join('; ')}.`));
  }
  return {
    marker: step,
    stems: [`In the transmission of monetary policy, what comes straight after this link? “${step}.”`, `Monetary policy works through a chain. What is the next link after: “${step}”?`],
    correct: next,
    wrong,
    hint: 'A policy rate change reaches the overnight market first, then other rates, then banks, then spending, then prices.',
    working: CHAIN.join(' → '),
    explanation: `After “${lowerFirst(step)}” comes “${lowerFirst(next)}”. The chain runs from the policy rate to market rates, bank rates, spending and finally prices.`,
  } satisfies BankItem;
});

export const transmissionOrderTemplate = bankTemplate('transmission-next-link', 'c9', 'medium', CHAIN_ITEMS);

// ---------------------------------------------------------------- c5: CBDC against cryptocurrency

const DIGITAL_FEATURES: BankItem[] = [
  {
    marker: 'belongs to a CBDC but not to a cryptocurrency',
    stems: ['Which feature belongs to a CBDC but not to a cryptocurrency?'],
    correct: 'It is legal tender and a liability of the central bank',
    wrong: [
      w('It exists only in digital form', 'Picked a feature both share.', 'Both a CBDC and a cryptocurrency are digital; legal tender status separates them.', true),
      w('Its value is set by trading among users, with no issuer behind it', 'Gave a feature of a cryptocurrency.', 'A CBDC has the central bank behind it at face value.'),
      w('New units are created by miners who verify transactions', 'Gave a feature of some cryptocurrencies.', 'A CBDC is issued only by the central bank.'),
    ],
    hint: 'Ask who stands behind each one.',
    working: 'A CBDC is central bank money in digital form; a cryptocurrency has no issuer liable for it.',
    explanation: 'Only a CBDC is legal tender and a claim on the central bank; being digital is common to both.',
  },
  {
    marker: 'belongs to a cryptocurrency but not to a CBDC',
    stems: ['Which feature belongs to a cryptocurrency but not to a CBDC?'],
    correct: 'No central bank or government stands behind it as issuer',
    wrong: [
      w('It is held and spent in digital form', 'Picked a feature both share.', 'A CBDC is digital too.', true),
      w('It is legal tender', 'Gave a feature of a CBDC.', 'A cryptocurrency is not legal tender in India; a CBDC is.'),
      w('It is a liability of the RBI', 'Gave a feature of the e-rupee.', 'The RBI is liable for the e-rupee, not for any cryptocurrency.'),
    ],
    hint: 'Ask who, if anyone, has promised to honour it.',
    working: 'A cryptocurrency is created privately, with no issuer liable for it.',
    explanation: 'A cryptocurrency has no central bank or government behind it, which is why its price can swing so widely.',
  },
  {
    marker: 'which of these is a central bank digital currency',
    stems: ['In India, which of these is a central bank digital currency?'],
    correct: 'The e-rupee (e₹) issued by the RBI',
    wrong: [
      w('Bitcoin', 'Took a cryptocurrency as a CBDC.', 'Bitcoin is privately created and has no central bank behind it.', true),
      w('A stablecoin tied to the US dollar', 'Took a stablecoin as a CBDC.', 'A stablecoin is issued privately, even when its value is tied to a currency.'),
      w('The balance in a bank’s mobile wallet', 'Took bank deposit money as a CBDC.', 'A wallet balance is a claim on a bank or wallet firm, not on the RBI.'),
    ],
    hint: 'A CBDC is issued by the central bank itself.',
    working: 'The RBI’s digital rupee (e₹), in wholesale and retail forms, is India’s CBDC.',
    explanation: 'The e-rupee is the RBI’s CBDC: legal tender in digital form, a liability of the RBI.',
  },
  {
    marker: 'differ from money in a bank account',
    stems: ['How does a retail CBDC differ from money in a bank account?'],
    correct: 'It is a direct claim on the central bank, not on a commercial bank',
    wrong: [
      w('It is not legal tender, while bank money is', 'Reversed the legal status.', 'The CBDC is legal tender; a bank deposit is a claim on the bank.', true),
      w('It can be used only between banks', 'Mixed up retail and wholesale CBDC.', 'Retail CBDC is for everyday payments by individuals and businesses.'),
      w('Its value rises and falls with trading', 'Gave a feature of a cryptocurrency.', 'A CBDC is always worth its face value in rupees.'),
    ],
    hint: 'Ask whose liability each one is.',
    working: 'Retail CBDC is a liability of the central bank; a deposit is a liability of the bank holding it.',
    explanation: 'Retail CBDC is central bank money held directly by the public, unlike a deposit, which is a claim on a commercial bank.',
  },
];

export const digitalFeatureTemplate = bankTemplate('cbdc-or-crypto', 'c5', 'medium', DIGITAL_FEATURES);

// ---------------------------------------------------------------- c7: which instrument fits the situation

const CHOICES: BankItem[] = [
  {
    marker: 'has used up its other borrowing and is short of funds overnight',
    stems: ['A bank has used up its other borrowing and is short of funds overnight. It holds securities beyond its own needs, some kept for its statutory liquidity ratio. Which RBI window is meant for this?'],
    correct: 'The marginal standing facility, at a rate above the repo rate',
    wrong: [
      w('The reverse repo window', 'Picked the window through which the RBI absorbs funds.', 'Under reverse repo banks lend to the RBI; a bank short of funds needs to borrow.', true),
      w('An open market sale of securities by the RBI', 'Picked a tool that drains liquidity.', 'An open market sale takes funds out of banks; it does not lend to one bank overnight.'),
      w('A cut in the cash reserve ratio for that bank alone', 'Picked a system-wide ratio.', 'The cash reserve ratio applies to all banks alike and is not an overnight window.'),
    ],
    hint: 'One window lets banks borrow overnight even by dipping into their statutory liquidity securities, at a penal rate.',
    working: 'The MSF lets banks borrow overnight from the RBI at a rate above the repo rate, even against securities held for the statutory liquidity ratio.',
    explanation: 'The marginal standing facility is the emergency overnight window, priced above the repo rate so that banks use it only when needed.',
  },
  {
    marker: 'inject liquidity that lasts',
    stems: ['The RBI wants to inject liquidity that lasts, not just for a few days. Which tool fits best?'],
    correct: 'Outright purchases of government securities in open market operations',
    wrong: [
      w('Overnight repo operations', 'Picked a tool whose effect reverses.', 'A repo is reversed when it matures, so the liquidity does not last.', true),
      w('Outright sales of government securities', 'Picked a tool that drains liquidity.', 'Selling securities takes rupees out of the system.'),
      w('A rise in the statutory liquidity ratio', 'Picked a tool that locks up bank funds.', 'A higher statutory liquidity ratio leaves banks less to lend.'),
    ],
    hint: 'An outright purchase is never reversed.',
    working: 'An outright purchase adds reserves that stay in the system; a repo is reversed at maturity.',
    explanation: 'Outright open market purchases add durable liquidity, because the RBI keeps the securities and the rupees stay with banks.',
  },
  {
    marker: 'absorb them for a short period, giving government securities in return',
    stems: ['Banks have surplus funds and the RBI wants to absorb them for a short period, giving government securities in return. Which operation is this?'],
    correct: 'A reverse repo operation',
    wrong: [
      w('A repo operation', 'Got the direction of the operation backwards.', 'In a repo the RBI lends to banks; in a reverse repo it borrows from them.', true),
      w('An outright purchase of government securities', 'Picked a tool that adds liquidity.', 'A purchase pays rupees to banks, the opposite of absorbing funds.'),
      w('A cut in the cash reserve ratio', 'Picked a tool that releases funds.', 'A lower cash reserve ratio frees bank funds; it does not absorb them.'),
    ],
    hint: 'In which operation does the RBI borrow from banks?',
    working: 'In a reverse repo the RBI sells securities to banks with an agreement to buy them back, absorbing funds for the period.',
    explanation: 'A reverse repo absorbs surplus funds from banks for a short period against government securities.',
  },
  {
    marker: 'is running above the target band and credit is growing fast',
    stems: ['Inflation is running above the target band and credit is growing fast. Which single move signals a tighter policy stance to the whole economy?'],
    correct: 'Raising the policy repo rate',
    wrong: [
      w('Cutting the policy repo rate', 'Got the direction backwards.', 'A cut makes credit cheaper and adds to demand and inflation.', true),
      w('Buying government securities in the open market', 'Picked an easing move.', 'A purchase adds liquidity, the opposite of tightening.'),
      w('Lowering the cash reserve ratio', 'Picked an easing move.', 'A lower cash reserve ratio frees funds for lending.'),
    ],
    hint: 'The policy repo rate is the single rate that signals the stance.',
    working: 'A higher policy repo rate raises the cost of funds through the whole chain of rates, cooling demand and inflation.',
    explanation: 'Raising the policy repo rate signals a tighter stance and works through market and bank rates to cool demand and inflation.',
  },
  {
    marker: 'release funds for lending by every bank at once without changing the policy rate',
    stems: ['The RBI wants to release funds for lending by every bank at once without changing the policy rate. Which move fits?'],
    correct: 'Lowering the cash reserve ratio',
    wrong: [
      w('Raising the cash reserve ratio', 'Got the direction backwards.', 'A higher cash reserve ratio locks up more bank funds with the RBI.', true),
      w('Raising the standing deposit facility rate', 'Picked a move that draws funds to the RBI.', 'A higher standing deposit facility rate makes parking funds with the RBI more attractive.'),
      w('Selling government securities in the open market', 'Picked a move that drains funds.', 'A sale takes rupees out of banks.'),
    ],
    hint: 'Which ratio decides how much of every bank’s deposits sits idle with the RBI?',
    working: 'A lower cash reserve ratio frees part of every bank’s deposits held with the RBI for lending.',
    explanation: 'Lowering the cash reserve ratio releases funds across the banking system at once, without touching the policy rate.',
  },
  {
    marker: 'keep more of their deposits in safe liquid assets held by themselves',
    stems: ['The RBI wants banks to keep more of their deposits in safe liquid assets held by themselves, such as approved government securities. Which move fits?'],
    correct: 'Raising the statutory liquidity ratio',
    wrong: [
      w('Raising the cash reserve ratio', 'Mixed up the two reserve ratios.', 'The cash reserve ratio is a cash balance kept with the RBI, not assets banks hold themselves.', true),
      w('Lowering the statutory liquidity ratio', 'Got the direction backwards.', 'A lower statutory liquidity ratio lets banks hold fewer such assets.'),
      w('Cutting the repo rate', 'Picked a rate instead of a ratio.', 'The repo rate is the cost of borrowing from the RBI; it sets no asset holding.'),
    ],
    hint: 'One ratio is kept with the RBI; the other is held by the bank itself.',
    working: 'The statutory liquidity ratio is the share of net demand and time liabilities banks must hold in cash, gold or approved securities themselves.',
    explanation: 'Raising the statutory liquidity ratio makes banks hold more approved securities and other liquid assets, leaving less to lend.',
  },
];

export const instrumentChoiceTemplate = bankTemplate('instrument-for-situation', 'c7', 'complex', CHOICES, [], 2);

// ---------------------------------------------------------------- c8: has the inflation target been missed?

/** The inflation target and band, read for the five-year period that began on 1 April 2026. */
const TARGET_ON = '2026-04-01';
/** The date the framework's first target took effect. */
const FIRST_TARGET_FROM = factEntry('inflationTargetCpiPct', '2016-08-05').from;
const targetEntry = factEntry('inflationTargetCpiPct', TARGET_ON);
export const TARGET = {
  target: targetEntry.value,
  upper: fact('inflationUpperTolerancePct', TARGET_ON),
  lower: fact('inflationLowerTolerancePct', TARGET_ON),
  from: targetEntry.from,
};

const FAILURE_RULE =
  'Under the framework, the target is missed when average CPI inflation is above the upper tolerance level for any three consecutive quarters, or below the lower tolerance level for any three consecutive quarters.';

const YES = 'Yes: the RBI must report to the Central Government the reasons, the remedial action it proposes and the time it expects to need to return to the target';
const NO = 'No: inflation was not outside the band for three consecutive quarters, so no report is due';

type Pattern = 'above3' | 'below3' | 'above2' | 'inBand' | 'aboveSplit';

/** Quarterly inflation in tenths of a per cent, so the figures print with one decimal. */
function quarters(rng: { int(a: number, b: number): number; pick<T>(xs: readonly T[]): T; shuffle<T>(xs: readonly T[]): T[] }, p: Pattern): number[] {
  const { target, upper, lower } = TARGET;
  const above = () => upper * 10 + rng.int(1, 18);
  const below = () => lower * 10 - rng.int(1, 12);
  const inside = () => rng.int(lower * 10 + 1, upper * 10 - 1);
  const aboveTarget = () => rng.int(target * 10 + 1, upper * 10 - 1);
  switch (p) {
    case 'above3': {
      const start = rng.int(0, 1);
      return [0, 1, 2, 3].map((i) => (i >= start && i < start + 3 ? above() : inside()));
    }
    case 'below3': {
      const start = rng.int(0, 1);
      return [0, 1, 2, 3].map((i) => (i >= start && i < start + 3 ? below() : inside()));
    }
    case 'above2': {
      const start = rng.int(0, 2);
      return [0, 1, 2, 3].map((i) => (i >= start && i < start + 2 ? above() : inside()));
    }
    case 'aboveSplit':
      return rng.pick([
        [above(), above(), inside(), above()],
        [above(), inside(), above(), above()],
      ]);
    case 'inBand':
      return [aboveTarget(), aboveTarget(), aboveTarget(), aboveTarget()];
  }
}

/** True when three consecutive quarters lie above `upper` or below `lower`. */
export function missed(qs: number[], upper: number, lower: number): boolean {
  for (let i = 0; i + 2 < qs.length; i++) {
    const run = qs.slice(i, i + 3);
    if (run.every((x) => x > upper) || run.every((x) => x < lower)) return true;
  }
  return false;
}

const QUARTER_NAMES = ['Quarter 1', 'Quarter 2', 'Quarter 3', 'Quarter 4'];

export const targetCheckTemplate: Template<McqQuestion> = {
  ...mcqMeta('inflation-target-check', 'c8', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const p = rng.pick<Pattern>(['above3', 'below3', 'above2', 'inBand', 'aboveSplit']);
    const qs = quarters(rng, p).map((x) => x / 10);
    const { target, upper, lower } = TARGET;
    const miss = missed(qs, upper, lower);
    const frame = rng.pick(FRAMES)(person(rng));
    const keyWrong =
      p === 'inBand'
        ? w(`Yes: inflation was above the ${target}% target in every quarter, so the RBI must report`, 'Mixed up the target with the tolerance band.', `The target is missed only when inflation is outside the ${lower}%–${upper}% band for three consecutive quarters.`, true)
        : p === 'above2' || p === 'aboveSplit'
          ? w(YES, 'Counted quarters outside the band that are not consecutive.', 'The rule needs three consecutive quarters outside the band.', true)
          : w(NO, 'Missed the run of three quarters outside the band.', `Three consecutive quarters ${p === 'below3' ? 'below the lower' : 'above the upper'} tolerance level is a failure under the framework.`, true);
    const correct = miss ? YES : NO;
    const others: Wrong[] = [
      w('Yes: the Central Government takes over setting the policy repo rate', 'Invented a penalty that does not exist.', 'On a failure the RBI explains itself in a report; the MPC keeps setting the rate.'),
      w('No: only the average for the whole year is compared with the target', 'Used a yearly average instead of quarterly averages.', 'The test is on quarterly averages, three consecutive quarters at a time.'),
      w(miss ? NO : YES, miss ? 'Missed the run of three quarters outside the band.' : 'Saw a failure where there is none.', 'Check each run of three consecutive quarters against both tolerance levels.'),
    ];
    const pool = [keyWrong, ...others].filter((x, i, all) => x.text !== correct && all.findIndex((y) => y.text === x.text) === i);
    return textMcq(rng, {
      prompt: rich(
        `${frame === '' ? '' : `${frame} `}For the five years from 1 April 2026 to 31 March 2031, the Central Government has set the inflation target at ${target}% CPI inflation, with an upper tolerance level of ${upper}% and a lower tolerance level of ${lower}% (notified with effect from ${longDate(TARGET.from)}, unchanged since the first target took effect on ${longDate(FIRST_TARGET_FROM)}). In an illustrative year, average CPI inflation in four consecutive quarters is as below. Has the target been missed, and what follows?`,
        [table(['Quarter', 'Average CPI inflation'], qs.map((x, i) => [QUARTER_NAMES[i] as string, `${x.toFixed(1)}%`]))],
      ),
      conventions: [FAILURE_RULE],
      hints: ['Compare each quarter with the band, not with the target.', 'Look for three quarters in a row on the same side outside the band.'],
      working: [
        { title: 'Band', text: `${lower}% to ${upper}%` },
        { title: 'Runs of three', text: miss ? 'Three consecutive quarters lie outside the band on the same side.' : 'No three consecutive quarters lie outside the band on the same side.' },
      ],
      explanation: miss
        ? 'Three consecutive quarters outside the band is a failure, so the RBI must report to the Central Government why, what it will do and how long it expects to take.'
        : 'There is no run of three consecutive quarters outside the band, so the target has not been missed and no report is due.',
      correct,
      errors: pool.map((x) => err(x.text, x.mistake, x.why, x.key)),
    });
  }),
  verify(q) {
    const band = /upper tolerance level of (\d+)% and a lower tolerance level of (\d+)%/.exec(q.prompt.text);
    const qs = (q.prompt.tables?.[0]?.rows ?? []).map((r) => Number((r[1] ?? '').replace('%', '')));
    if (!band || qs.length !== 4) return false;
    const miss = missed(qs, Number(band[1]), Number(band[2]));
    return answerText(q) === (miss ? YES : NO);
  },
};

// ---------------------------------------------------------------- c9: which channel of transmission

const CHANNELS = ['Interest rate channel', 'Credit channel', 'Exchange rate channel', 'Asset price channel', 'Expectations channel'] as const;
type Channel = (typeof CHANNELS)[number];

function channelItem(marker: string, stem: string, correct: Channel, key: Channel, keyWhy: string, explanation: string): BankItem {
  return {
    marker,
    stems: [`${stem} Which channel of monetary transmission is at work?`],
    correct,
    wrong: CHANNELS.filter((c) => c !== correct).map((c) => (c === key ? w(c, `Took it for the ${lowerFirst(c)}.`, keyWhy, true) : w(c, `Took it for the ${lowerFirst(c)}.`, `${explanation} That is the ${lowerFirst(correct)}.`))),
    hint: 'Ask what changed first for the people in the story: a borrowing cost, the supply of loans, the rupee, the value of what they own, or what they expect.',
    working: `${correct}: ${explanation}`,
    explanation: `${correct}: ${explanation}`,
  };
}

const CHANNEL_ITEMS: BankItem[] = [
  channelItem(
    'lending rate linked to the repo rate falls',
    'After a repo rate cut, a company finds that its bank’s lending rate linked to the repo rate falls, and it borrows to expand its factory.',
    'Interest rate channel',
    'Credit channel',
    'The loan was available before; what changed is its cost, which is the interest rate channel.',
    'A lower cost of borrowing leads the firm to invest more.',
  ),
  channelItem(
    'lend to small firms they had turned away',
    'After a cut in the cash reserve ratio, banks have more funds and become willing to lend to small firms they had turned away.',
    'Credit channel',
    'Interest rate channel',
    'What changed is whether loans are available, not their price, which is the credit channel.',
    'More loans become available to borrowers who were rationed out before.',
  ),
  channelItem(
    'the rupee depreciates and exports become cheaper abroad',
    'After a rate cut, returns on rupee assets fall, some foreign investors move funds out, the rupee depreciates and exports become cheaper abroad.',
    'Exchange rate channel',
    'Asset price channel',
    'The effect runs through the value of the rupee and trade, which is the exchange rate channel.',
    'A weaker rupee makes exports cheaper and imports dearer, changing demand.',
  ),
  channelItem(
    'share and property prices rise',
    'After a rate cut, share and property prices rise, households feel richer and spend more.',
    'Asset price channel',
    'Exchange rate channel',
    'The effect runs through the value of shares and property, which is the asset price channel.',
    'Higher prices of assets people own make them feel wealthier, so they spend more.',
  ),
  channelItem(
    'rates will stay low for a long time',
    'The RBI says that rates will stay low for a long time; firms bring forward investment plans and wage bargains assume steady inflation.',
    'Expectations channel',
    'Interest rate channel',
    'Nothing has yet changed in today’s rates; plans change because of what people expect, which is the expectations channel.',
    'Plans change because of what people expect policy and inflation to be.',
  ),
  channelItem(
    'the value of their collateral',
    'Lower interest rates raise firms’ cash flow and the value of their collateral, so banks see them as safer and lend them more.',
    'Credit channel',
    'Asset price channel',
    'The point of the story is that banks lend more to stronger borrowers, which is the credit (balance sheet) side of transmission.',
    'Stronger borrower balance sheets make banks willing to lend more.',
  ),
];

export const transmissionChannelTemplate = bankTemplate('transmission-channel', 'c9', 'complex', CHANNEL_ITEMS);

// ---------------------------------------------------------------- c6: who does what in the framework

const ROLES: BankItem[] = [
  {
    marker: 'sets the inflation target',
    stems: ['Under the RBI Act, 1934, who sets the inflation target?'],
    correct: 'The Central Government, in consultation with the RBI',
    wrong: [
      w('The Monetary Policy Committee', 'Thought the MPC sets its own target.', 'The MPC chooses the policy repo rate to meet a target set by the Central Government in consultation with the RBI.', true),
      w('The Governor of the RBI alone', 'Gave the RBI sole power over the target.', 'The target is set by the Central Government, with the RBI consulted.'),
      w('Parliament, every year in the Budget', 'Tied the target to the Budget.', 'The target is set once every five years, not in the yearly Budget.'),
    ],
    hint: 'The target is set for five years at a time, outside the RBI.',
    working: 'The Central Government, in consultation with the RBI, sets the inflation target in terms of the consumer price index once every five years.',
    explanation: 'The Central Government sets the inflation target in consultation with the RBI; the MPC then sets the policy rate to meet it.',
  },
  {
    marker: 'decides the policy repo rate',
    stems: ['Under the flexible inflation targeting framework, who decides the policy repo rate?'],
    correct: 'The Monetary Policy Committee',
    wrong: [
      w('The Central Government, in consultation with the RBI', 'Mixed up setting the target with setting the rate.', 'The Government sets the target; the MPC decides the rate.', true),
      w('The Central Board of the RBI', 'Gave the RBI’s governing board.', 'The rate decision rests with the MPC by law.'),
      w('Each commercial bank, for its own loans', 'Mixed up the policy rate with lending rates.', 'Banks set their own lending rates; the policy repo rate is set by the MPC.'),
    ],
    hint: 'A committee was created for this one decision.',
    working: 'The MPC determines the policy repo rate required to achieve the inflation target.',
    explanation: 'The MPC decides the policy repo rate; the RBI then steers liquidity to keep market rates close to it.',
  },
  {
    marker: 'operating target',
    stems: ['What is the operating target that the RBI steers with its day-to-day liquidity operations?'],
    correct: 'The weighted average call rate, kept close to the policy repo rate',
    wrong: [
      w('The inflation rate itself', 'Mixed up the final target with the operating target.', 'Inflation is the final goal; the RBI steers the overnight call rate, which it can influence daily.', true),
      w('The exchange rate of the rupee', 'Picked a rate the framework does not target.', 'The framework targets inflation through the call rate, not the exchange rate.'),
      w('The Government’s fiscal deficit', 'Mixed up monetary and fiscal policy.', 'The fiscal deficit is set by the Government, not steered by the RBI.'),
    ],
    hint: 'The operating target is a market rate the RBI can influence every day.',
    working: 'The weighted average call rate is the operating target; liquidity operations keep it near the policy repo rate.',
    explanation: 'The weighted average call rate is the operating target: the RBI uses liquidity operations to keep it close to the policy repo rate.',
  },
  {
    marker: 'primary objective of monetary policy',
    stems: ['Under the RBI Act, 1934, what is the primary objective of monetary policy?'],
    correct: 'Maintaining price stability while keeping in mind the objective of growth',
    wrong: [
      w('Maximising growth, whatever happens to prices', 'Put growth above price stability.', 'Price stability is the primary objective; growth is kept in mind.', true),
      w('Keeping the exchange rate of the rupee fixed', 'Picked an exchange rate goal.', 'India’s framework targets inflation, not a fixed exchange rate.'),
      w('Financing the Government’s deficit', 'Mixed up monetary and fiscal policy.', 'Monetary policy aims at price stability, not at funding the Budget.'),
    ],
    hint: 'The framework is called flexible inflation targeting.',
    working: 'The primary objective is price stability while keeping in mind the objective of growth.',
    explanation: 'Monetary policy aims mainly at price stability, flexibly, keeping growth in mind.',
  },
  {
    marker: 'single policy rate',
    stems: ['Which rate is the single policy rate that signals the stance of monetary policy?'],
    correct: 'The policy repo rate',
    wrong: [
      w('The reverse repo rate', 'Picked the rate at which the RBI absorbs funds.', 'The stance is signalled by the policy repo rate; other rates are set around it.', true),
      w('The bank rate', 'Picked a rate set in line with the policy rate.', 'The bank rate moves with the MSF rate; it does not signal the stance.'),
      w('The statutory liquidity ratio', 'Picked a ratio, not a rate.', 'The statutory liquidity ratio is a holding requirement, not a policy rate.'),
    ],
    hint: 'The MPC votes on this one rate.',
    working: 'The policy repo rate decided by the MPC signals the stance; the corridor rates are set around it.',
    explanation: 'The policy repo rate is the single policy rate; changes in it signal the stance of monetary policy.',
  },
  {
    marker: 'liquidity corridor',
    stems: ['Which statement describes the liquidity corridor around the policy rate?'],
    correct: 'The MSF rate is the ceiling, the policy repo rate sits inside, and the standing deposit facility rate, at which the RBI absorbs surplus funds, is the floor',
    wrong: [
      w('The policy repo rate is the ceiling and the MSF rate is the floor', 'Put the MSF rate below the repo rate.', 'The MSF is a penal rate above the repo rate, so it is the ceiling.', true),
      w('The cash reserve ratio is the ceiling and the statutory liquidity ratio is the floor', 'Mixed up reserve ratios with rates.', 'The corridor is made of interest rates, not reserve ratios.'),
      w('The call rate is the ceiling and the bank rate is the floor', 'Picked market rates for the corridor’s ends.', 'The call rate is meant to move inside the corridor; its ends are set by the RBI.'),
    ],
    hint: 'Banks short of funds pay the most at the emergency window; banks with surplus funds earn the least.',
    working: 'Ceiling: MSF rate. Middle: policy repo rate. Floor: the standing deposit facility rate, paid on surplus funds banks place with the RBI.',
    explanation: 'The corridor runs from the standing deposit facility rate at the floor, through the policy repo rate, to the MSF rate at the ceiling; the call rate is kept within it.',
  },
];

export const frameworkTemplate = bankTemplate('framework-roles', 'c6', 'complex', ROLES, [], 2);
