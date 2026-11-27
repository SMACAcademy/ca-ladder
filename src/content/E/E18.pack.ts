/**
 * E18 Money supply and monetary policy: the topic pack (concepts, lesson, cards, hand-written
 * questions, ladder and glossary). Paper 4 conventions: money supply measures as defined by the RBI;
 * the money multiplier is m = (1 + c) ÷ (c + r); policy instruments are taught as mechanisms, and no
 * current policy rate or reserve ratio is stated. The MPC and inflation-target figures are read from
 * the facts module and printed with their dates.
 */
import { fact, factEntry } from '../facts';
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'E18';
const HW = 'hw';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const longDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
};

/** MPC figures in force today, and the inflation target for the period that began on 1 April 2026. */
const MPC_ON = '2026-10-24';
const mpc = factEntry('mpcMembers', MPC_ON);
const MPC = { members: mpc.value, appointees: fact('mpcGovernmentAppointees', MPC_ON), from: longDate(mpc.from) };
const TARGET_ON = '2026-04-01';
const tgt = factEntry('inflationTargetCpiPct', TARGET_ON);
const TARGET = {
  target: tgt.value,
  upper: fact('inflationUpperTolerancePct', TARGET_ON),
  lower: fact('inflationLowerTolerancePct', TARGET_ON),
  from: longDate(tgt.from),
  first: longDate(factEntry('inflationTargetCpiPct', '2016-08-05').from),
};
const TARGET_TEXT = `${TARGET.target}% CPI inflation with a tolerance band of ${TARGET.lower}% to ${TARGET.upper}%`;
const TARGET_PERIOD = 'for the five years from 1 April 2026 to 31 March 2031';

/** ₹ crore with Indian grouping. */
function cr(n: number): string {
  const digits = String(Math.round(n));
  const head = digits.length > 3 ? `${digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',')},` : '';
  return `₹ ${head}${digits.slice(-3)} crore`;
}
function rs(n: number): string {
  return cr(n).replace(' crore', '');
}

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Sources of money supply',
    oneLiner: 'The RBI issues notes and holds bank reserves, the Government issues coins and one-rupee notes, and banks create deposits by lending.',
    links: ['c2', 'c4'],
  },
  {
    id: 'c2',
    title: 'Measures M1 to M4',
    oneLiner: 'M1 is currency, demand deposits and ‘other’ deposits with the RBI; M2 adds post office savings, M3 adds bank time deposits, M4 adds all post office deposits.',
    links: ['c1', 'c4'],
  },
  {
    id: 'c3',
    title: 'Determinants of money supply',
    oneLiner: 'Money supply depends on high-powered money and on the multiplier, which falls when the public holds more cash or banks keep more reserves.',
    links: ['c4', 'c7'],
  },
  {
    id: 'c4',
    title: 'High-powered money and the multiplier',
    oneLiner: 'H = currency with the public + bank reserves, and M = H × (1 + c) ÷ (c + r); 1 ÷ r holds only when no currency leaks out.',
    links: ['c1', 'c3'],
  },
  {
    id: 'c5',
    title: 'Cryptocurrency and CBDC',
    oneLiner: 'A cryptocurrency is a private digital asset with no issuer behind it; a CBDC such as the e-rupee is legal tender issued by the central bank.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c6',
    title: 'The monetary policy framework',
    oneLiner: 'Price stability with growth in mind: the Government sets the target, the MPC sets the policy repo rate, the RBI steers the call rate.',
    links: ['c7', 'c8'],
  },
  {
    id: 'c7',
    title: 'Policy instruments as mechanisms',
    oneLiner: 'Repo, SDF, MSF, CRR, SLR and OMO work by changing banks’ cost of funds or the funds they have free to lend.',
    links: ['c3', 'c6', 'c9'],
  },
  {
    id: 'c8',
    title: 'The MPC and inflation targeting',
    oneLiner: 'The MPC, chaired by the Governor, sets the policy repo rate to keep CPI inflation within the band set by the Government.',
    links: ['c6', 'c9'],
  },
  {
    id: 'c9',
    title: 'Monetary transmission',
    oneLiner: 'A policy rate change passes to the call rate, market rates, bank rates, spending and, in time, inflation.',
    links: ['c7', 'c8'],
  },
];

// ---------------------------------------------------------------- lesson

/** The worked example: H = ₹ 50,000 crore, c = 0.25, r = 0.10. */
const EX = { h: 50000, c: 0.25, r: 0.1 };
const exDeposits = EX.h / (EX.c + EX.r);
const exCash = EX.c * exDeposits;
const exReserves = EX.r * exDeposits;
const exMoney = exCash + exDeposits;

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:E18:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c4',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'In an imaginary economy the public holds currency equal to 0.30 of its bank deposits, and banks hold reserves equal to 0.10 of deposits. What is the money multiplier?' },
    conventions: ['The money multiplier m = (1 + c) ÷ (c + r).', 'The ratios are illustrative figures for the question, not the RBI’s current ones.'],
    hints: ['c = 0.30 and r = 0.10.'],
    working: [{ title: 'Money multiplier', text: '(1 + 0.30) ÷ (0.30 + 0.10) = 1.30 ÷ 0.40 = 3.25' }],
    explanation: 'Each rupee of high-powered money supports 3.25 rupees of money once the public’s currency and the banks’ reserves are both allowed for.',
    options: [
      { id: 'a', text: '10.00' },
      { id: 'b', text: '3.25' },
      { id: 'c', text: '2.50' },
      { id: 'd', text: '13.00' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Used 1 ÷ r, the simple deposit multiplier.', why: 'The public holds currency, which leaks out of the banks, so m = (1 + c) ÷ (c + r).', key: true },
      { value: 'c', mistake: 'Left the 1 + c out of the top.', why: 'Money supply counts currency as well as deposits, so the top is 1 + c.' },
      { value: 'd', mistake: 'Left the currency ratio out of the bottom.', why: 'Currency held by the public is part of high-powered money, so c belongs in the bottom too.' },
    ],
  },
  {
    id: 'lesson:E18:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c7',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The RBI sells government securities in the open market. What happens, and why?' },
    conventions: [],
    hints: ['Ask who pays whom for the securities.'],
    working: [{ title: 'Mechanism', text: 'Buyers pay the RBI, so rupees leave bank reserves and the banking system has less to lend.' }],
    explanation: 'An open market sale drains liquidity: buyers pay the RBI, bank reserves fall, and credit and money supply contract.',
    options: [
      { id: 'a', text: 'Liquidity eases, because the RBI pays rupees to the buyers' },
      { id: 'b', text: 'Nothing changes, because securities and cash are both money' },
      { id: 'c', text: 'Liquidity tightens, because the sale raises the cash reserve ratio' },
      { id: 'd', text: 'Liquidity tightens, because buyers pay the RBI and bank reserves fall' },
    ],
    answer: 'd',
    errors: [
      { value: 'a', mistake: 'Got the direction backwards.', why: 'In a sale the RBI receives rupees; it pays rupees only when it buys.', key: true },
      { value: 'b', mistake: 'Treated securities as money.', why: 'Government securities are not money; the rupees paid for them leave the banking system.' },
      { value: 'c', mistake: 'Gave the right direction with the wrong mechanism.', why: 'An open market operation changes no reserve ratio; it changes the reserves themselves.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**Where a rupee of money comes from**',
      `Kavya deposits ${rs(10000)} in cash at a bank in Sangli. The bank keeps a tenth as reserves and lends the remaining ${rs(9000)} to a shopkeeper, who pays a supplier. The supplier deposits it at another bank, which keeps a tenth and lends the rest, and so on. If every rupee came back to a bank, Kavya’s deposit would end up supporting ${rs(100000)} of deposits: ten times as much.`,
      '',
      'It never goes that far. At every round the people who are paid keep some of the money as cash in hand, and cash in a wallet is not lent again. The more cash the public holds, the sooner the chain stops.',
      '',
      'So the money in an economy depends on two things: the base of money the RBI creates (high-powered money), and how many times banks and the public multiply it.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the currency the public holds shrinks the multiplier**',
      'High-powered money H is held in only two places: as currency with the public (C) or as reserves of banks (R). Every rupee of deposits needs r of reserves, and the public holds c of currency alongside it. So each rupee of deposits uses up c + r of H, and deposits = H ÷ (c + r). Money supply is currency plus deposits, (1 + c) times deposits, giving **m = (1 + c) ÷ (c + r)**.',
      'With no currency leak (c = 0) this becomes 1 ÷ r, the simple deposit multiplier. Using 1 ÷ r when the public does hold currency is the commonest slip.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'How the RBI measures money in India (each wider measure is less liquid)',
      head: ['Measure', 'Made up of', 'Name'],
      rows: [
        ['M0', 'Currency in circulation + bankers’ deposits with the RBI + ‘other’ deposits with the RBI', 'Reserve money (high-powered money)'],
        ['M1', 'Currency with the public + demand deposits with banks + ‘other’ deposits with the RBI', 'Narrow money, the most liquid'],
        ['M2', 'M1 + savings deposits with post office savings banks', '—'],
        ['M3', 'M1 + time deposits with banks', 'Broad money'],
        ['M4', 'M3 + all deposits with post office savings organisations (excluding National Savings Certificates)', 'The least liquid'],
      ],
    },
  },
  {
    type: 'steps',
    title: 'Worked example: money supply from high-powered money',
    steps: [
      { title: 'The facts', md: `In an imaginary economy, high-powered money is ${cr(EX.h)}. The public holds currency of 0.25 of its deposits (c) and banks hold reserves of 0.10 of deposits (r).` },
      { title: 'Multiplier', md: 'm = (1 + 0.25) ÷ (0.25 + 0.10) = 1.25 ÷ 0.35 = 3.5714.' },
      { title: 'Money supply', md: `M = ${cr(EX.h)} × 3.5714 = about ${cr(exMoney)}: deposits of ${cr(exDeposits)} plus currency of ${cr(exCash)}.` },
      { title: 'Check', md: `Currency ${cr(exCash)} + reserves ${cr(exReserves)} = ${cr(exCash + exReserves)}, the whole of H.` },
      { title: 'The slips', md: `1 ÷ r would give ${cr(EX.h / EX.r)}; leaving c out of the bottom would give ${cr((EX.h * (1 + EX.c)) / EX.r)}; stopping at H ÷ (c + r) gives deposits only, ${cr(exDeposits)}.` },
    ],
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'table',
    table: {
      caption: 'Policy instruments as mechanisms (a rise; a cut works the other way)',
      head: ['Instrument', 'What it is', 'A rise does this, because'],
      rows: [
        ['Repo rate', 'Rate at which the RBI lends to banks short term against government securities', 'Tightens: borrowing from the RBI costs more, so lending rates rise'],
        ['Standing deposit facility (SDF) rate', 'Rate the RBI pays on surplus funds banks place with it overnight, with no securities given in return; the floor of the corridor since April 2022', 'Tightens: parking funds with the RBI pays more than lending'],
        ['Reverse repo', 'The RBI absorbs surplus funds from banks against government securities; since April 2022 fixed-rate reverse repo is used only at the RBI’s discretion', 'Absorbs liquidity for the period of the operation'],
        ['Marginal standing facility', 'Overnight borrowing window above the repo rate, even against SLR securities', 'Tightens: emergency funds cost more'],
        ['Cash reserve ratio', 'Share of net demand and time liabilities kept as cash with the RBI', 'Tightens: more of each deposit is locked up with the RBI'],
        ['Statutory liquidity ratio', 'Share of net demand and time liabilities held by the bank in cash, gold or approved securities', 'Tightens: more funds are tied up in liquid assets'],
        ['Open market operations', 'Outright purchase or sale of government securities by the RBI', 'A sale tightens: buyers pay the RBI; a purchase eases'],
      ],
    },
  },
  {
    type: 'why',
    md: [
      '**Why every instrument works through banks**',
      'Banks create most of the money supply by lending. An instrument either changes what banks pay or earn on funds (the repo, SDF and MSF rates) or how much of their funds they may lend at all (the CRR, the SLR and open market operations). Dearer or scarcer funds mean less lending, so credit and money supply grow more slowly; cheaper or freer funds mean the opposite.',
    ].join('\n'),
  },
  {
    type: 'text',
    md: [
      '**The framework, the MPC and transmission**',
      `• **Objective**: price stability while keeping in mind the objective of growth (flexible inflation targeting). The Central Government, in consultation with the RBI, sets the inflation target once every five years; ${TARGET_PERIOD} it is ${TARGET_TEXT}, notified with effect from ${TARGET.from} and unchanged since the first target took effect on ${TARGET.first}. The target is missed if average inflation is outside the band for three consecutive quarters, and the RBI must then report to the Government the reasons, the remedies and the time needed.`,
      `• **The MPC**: under the RBI Act, 1934, as amended with effect from ${MPC.from}, the Monetary Policy Committee has ${MPC.members} members: the Governor (chair), the Deputy Governor in charge of monetary policy, one RBI officer nominated by the Central Board, and ${MPC.appointees} members appointed by the Central Government. It decides the policy repo rate; in a tie the Governor has a casting vote.`,
      '• **Operations**: the RBI keeps the weighted average call rate, its operating target, close to the policy repo rate, inside a corridor with the MSF rate as ceiling and the standing deposit facility (SDF) rate, paid on surplus funds banks place with it, as floor.',
      '• **Transmission**: policy repo rate → call money rate → other market rates and bond yields → bank deposit and lending rates → borrowing, spending and investment → aggregate demand, output and, in time, inflation. It also works through credit availability, the exchange rate, asset prices and expectations, with lags.',
      '• **Digital money**: a cryptocurrency is a private digital asset on a distributed ledger with no issuer behind it and is not legal tender in India; a central bank digital currency, such as the RBI’s e-rupee (e₹) in wholesale and retail forms, is legal tender and a liability of the RBI.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `E18.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Who creates which money in India',
    'The RBI issues bank notes and holds banks’ reserves; the Government of India issues coins and one-rupee notes; commercial banks create deposit money by lending.',
    `A loan of ${rs(50000)} credited to a borrower’s account is new deposit money created by the bank, not by the RBI.`,
    'Thinking the RBI issues every coin, or that banks issue currency.',
  ),
  card(
    2,
    'c1',
    'Sources of reserve money',
    'Reserve money rises when the RBI acquires assets: net credit to the Government, credit to banks and the commercial sector, net foreign exchange assets; add the Government’s currency, less the RBI’s net non-monetary liabilities.',
    `If the RBI buys foreign exchange worth ${cr(5000)}, it pays out ${cr(5000)} of rupees and reserve money rises by that much.`,
    'Adding the net non-monetary liabilities instead of deducting them.',
  ),
  card(
    3,
    'c2',
    'M1, narrow money',
    'M1 = currency with the public + demand deposits with banks + ‘other’ deposits with the RBI. It is the most liquid measure.',
    `Currency ${cr(30000)} + demand deposits ${cr(25000)} + ‘other’ deposits ${cr(1000)} gives M1 of ${cr(56000)}.`,
    'Leaving out ‘other’ deposits with the RBI, or adding time deposits.',
  ),
  card(
    4,
    'c2',
    'M2, M3 and M4',
    'M2 = M1 + post office savings deposits. M3 (broad money) = M1 + time deposits with banks. M4 = M3 + all post office deposits, excluding National Savings Certificates.',
    `With M1 of ${cr(56000)}, time deposits of ${cr(90000)} and post office deposits of ${cr(8000)}: M3 is ${cr(146000)} and M4 is ${cr(154000)}.`,
    'Building M3 on M2, or counting National Savings Certificates in M4.',
  ),
  card(
    5,
    'c4',
    'High-powered money',
    'H = currency held by the public + reserves of banks (cash in hand and deposits with the RBI). It is the base the banks multiply.',
    `Currency ${cr(30000)} and bank reserves ${cr(12000)} make H of ${cr(42000)}; deposits of ${cr(150000)} are not part of H.`,
    'Taking bank reserves alone as high-powered money.',
  ),
  card(
    6,
    'c4',
    'The money multiplier',
    'm = (1 + c) ÷ (c + r), where c is currency ÷ deposits and r is reserves ÷ deposits. Money supply M = m × H.',
    `With c = 0.20 and r = 0.05, m = 1.20 ÷ 0.25 = 4.8, so ${cr(10000)} of H supports ${cr(48000)} of money.`,
    'Using 1 ÷ r = 20 when the public holds currency.',
  ),
  card(
    7,
    'c4',
    'The simple deposit multiplier',
    'When every loan is redeposited and no currency leaks out, deposits = first deposit ÷ r. It is the money multiplier with c = 0.',
    `A cash deposit of ${rs(20000)} with a reserve ratio of 10% can become deposits of ${rs(200000)} in all.`,
    'Leaving out the first deposit and giving only the new deposits created.',
  ),
  card(
    8,
    'c3',
    'What moves money supply',
    'M rises with high-powered money and with the multiplier. The multiplier falls when the public holds more cash (c up) or banks keep more reserves, required or excess (r up).',
    `With H of ${cr(10000)} and r = 0.10, a rise in c from 0.20 to 0.30 cuts M from ${cr(40000)} to ${cr(32500)}.`,
    'Thinking more cash in the public’s hands means more money supply.',
  ),
  card(
    9,
    'c5',
    'Cryptocurrency',
    'A privately created digital asset secured by cryptography on a distributed ledger, with no central bank or government behind it; its price is set by trading.',
    `A token bought for ${rs(10000)} can be worth far more or far less a week later, because no issuer promises its value.`,
    'Calling a cryptocurrency a digital rupee.',
  ),
  card(
    10,
    'c5',
    'Central bank digital currency (CBDC)',
    'Legal tender issued by the central bank in digital form and a direct liability of it. The RBI’s e-rupee comes in wholesale (between financial institutions) and retail (everyday payments) forms.',
    `${rs(500)} of e-rupee in a wallet is a claim on the RBI, just like a ${rs(500)} note.`,
    'Treating a bank deposit or a stablecoin as a CBDC.',
  ),
  card(
    11,
    'c6',
    'Monetary policy framework',
    'Objective: price stability while keeping growth in mind. The Government sets the inflation target with the RBI; the MPC sets the policy repo rate; the RBI keeps the call rate near it.',
    `A policy repo rate change is meant to move the overnight call rate first; a bank lending ${cr(1000)} overnight feels it at once.`,
    'Thinking the MPC sets its own inflation target.',
  ),
  card(
    12,
    'c7',
    'Repo, SDF, MSF and reverse repo',
    'Repo: the RBI lends to banks against securities. Standing deposit facility (SDF): banks place surplus funds with the RBI overnight, below the repo rate; the floor of the corridor. MSF: overnight emergency borrowing above the repo rate; the ceiling. Until April 2022 the reverse repo rate was the floor, and some texts still describe it so. Raising the repo, SDF or MSF rate tightens liquidity. Reverse repo: the RBI absorbs funds against securities.',
    `A bank borrowing ${cr(500)} overnight pays more under the MSF than under repo, so it uses the MSF only when it must.`,
    'Mixing up repo (RBI lends) and reverse repo (RBI borrows).',
  ),
  card(
    13,
    'c7',
    'CRR and SLR',
    'CRR: share of net demand and time liabilities kept as cash with the RBI. SLR: share held by the bank itself in cash, gold or approved securities. Raising either leaves banks less to lend.',
    `For a bank with net demand and time liabilities of ${cr(10000)}, each extra percentage point of CRR locks up ${cr(100)} more with the RBI.`,
    'Saying the SLR is kept with the RBI.',
  ),
  card(
    14,
    'c7',
    'Open market operations',
    'Outright purchases of government securities by the RBI add rupees to banks and ease liquidity; outright sales drain rupees and tighten it. The effect lasts, unlike a repo.',
    `An OMO purchase of ${cr(2000)} adds ${cr(2000)} to high-powered money, which the multiplier turns into a larger rise in money supply.`,
    'Thinking an OMO purchase reduces liquidity because banks hold fewer securities.',
  ),
  card(
    15,
    'c8',
    'The Monetary Policy Committee',
    `${MPC.members} members: the Governor (chair), the Deputy Governor in charge of monetary policy, one RBI officer nominated by the Central Board and ${MPC.appointees} members appointed by the Central Government (RBI Act, 1934, as amended with effect from ${MPC.from}). One vote each; the Governor has a casting vote in a tie.`,
    `If the votes on a rate change of 0.25 percentage point split evenly, the Governor’s casting vote decides; a firm with a ${rs(1000000)} loan linked to the repo rate feels the result.`,
    'Putting the Finance Minister on the committee or in the chair.',
  ),
  card(
    16,
    'c8',
    'Inflation target and failure',
    `Set by the Central Government with the RBI every five years: ${TARGET_PERIOD}, ${TARGET_TEXT}. Missed if average CPI inflation is outside the band for three consecutive quarters; the RBI then reports reasons, remedies and timing.`,
    `A household whose monthly basket costs ${rs(20000)} sees it rise about ${rs((20000 * TARGET.target) / 100)} a year at ${TARGET.target}% inflation.`,
    'Treating one quarter above the target, or above the band, as a failure.',
  ),
  card(
    17,
    'c9',
    'Monetary transmission',
    'Policy repo rate → call money rate → other market rates and bond yields → bank deposit and lending rates → spending and investment → aggregate demand and, in time, inflation. Channels: interest rate (saving and investment), cash flow (lower repayments leave borrowers more to spend), credit (bank lending and balance sheets), exchange rate, asset prices and wealth, and expectations.',
    `A repo rate cut that lowers the rate on a ${rs(2000000)} home loan only reaches demand when banks pass it on and households borrow more.`,
    'Expecting a rate change to move inflation at once, with no lag.',
  ),
  card(
    18,
    'c2',
    'The newer monetary and liquidity aggregates',
    'Alongside M1 to M4 (published since April 1977; before that only M1, and from 1967-68 aggregate monetary resources), the RBI publishes reserve money (currency in circulation + bankers’ and other deposits with the RBI), NM1 (currency with the public + demand deposits + other deposits with the RBI), NM2 (NM1 + residents’ time deposits up to one year), NM3 (NM2 + longer time deposits + call and term funding from financial institutions), and liquidity aggregates L1 (NM3 + post office savings deposits, excluding NSCs) and L2 (L1 + certain deposits, borrowing and certificates of deposit of financial institutions).',
    'A resident’s ₹ 1,00,000 fixed deposit for one year is in NM2; the same sum for three years comes in only at NM3.',
    'Building NM2 on M1 instead of NM1, or putting post office deposits into NM3.',
  ),
  card(
    19,
    'c1',
    'Who counts as the public',
    'Money supply is the money held by the public: households, firms, local bodies, non-bank financial institutions, non-departmental public undertakings, foreign central banks and governments, and the IMF’s rupee deposits. Money held by the government and the banking system (the RBI and banks), and deposits between banks, are left out. The measures count demand deposits on current and savings accounts.',
    '₹ 50,000 of notes in a bank’s own vault is not money supply; the same notes in a shopkeeper’s till are.',
    'Counting cash held by banks, or deposits banks keep with one another, in the money supply.',
  ),
  card(
    20,
    'c4',
    'Credit multiplier, excess reserves and other influences',
    'The credit (deposit) multiplier is 1 ÷ required reserve ratio: what banks can create when they keep no excess reserves and the public holds no extra cash. With excess reserves e, m = (1 + c) ÷ (r + e + c). Banks hold more excess reserves when interest rates are low or withdrawals are feared, which lowers m. A rise in the time-deposit to demand-deposit ratio frees reserves and raises money creation. When the RBI lends to the government under ways and means advances, government spending adds to banks’ excess reserves.',
    'r = 0.10, c = 0.5, e = 0.001: m = 1.5 ÷ 0.601 ≈ 2.50, against a credit multiplier of 10.',
    'Using 1 ÷ r as the money multiplier when the public holds currency and banks hold excess reserves.',
  ),
  card(
    21,
    'c6',
    'The framework, objectives and other tools',
    'The monetary policy framework has three parts: objectives (price stability with growth; also credit to productive sectors, a moderate interest structure and a good market for government securities), analytics (transmission) and the operating procedure (targets and instruments). Qualitative tools act on particular sectors: margin requirements, moral suasion and selective credit controls. The bank rate is also the base for the penalty on a shortfall in CRR or SLR. Under the market stabilisation scheme the government issues bills and bonds to absorb surplus liquidity.',
    'Raising the margin on loans against stocks of grain from 25% to 40% curbs hoarding without tightening credit for everyone.',
    'Calling margin requirements a quantitative tool.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: McqQuestion['difficulty'];
  text: string;
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  options: [string, string, string, string];
  answer: OptionId;
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: { text: s.text },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const RULE = 'The money multiplier m = (1 + c) ÷ (c + r), where c is the currency–deposit ratio and r the reserve–deposit ratio.';
const ILLUSTRATIVE = 'The ratios are illustrative figures for the question, not the RBI’s current ones.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'Which of these is part of M1 as the RBI measures it?',
    conventions: [],
    hints: ['M1 holds only the most liquid money.'],
    working: [['M1', 'Currency with the public + demand deposits with banks + ‘other’ deposits with the RBI.']],
    explanation: 'Demand deposits are payable on demand and used for payments, so they are part of narrow money, M1.',
    options: ['Time deposits with banks', 'Demand deposits with banks', 'Savings deposits with post office savings banks', 'National Savings Certificates'],
    answer: 'b',
    errors: {
      a: { mistake: 'Put time deposits in M1.', why: 'Time deposits are added only in M3.', key: true },
      c: { mistake: 'Put post office savings deposits in M1.', why: 'Post office savings deposits are added in M2.' },
      d: { mistake: 'Counted savings certificates as money.', why: 'National Savings Certificates are left out of every measure.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c4',
    difficulty: 'easy',
    text: 'In an imaginary economy, c = 0.20 and r = 0.05. What is the money multiplier?',
    conventions: [RULE, ILLUSTRATIVE],
    hints: ['m = (1 + c) ÷ (c + r).'],
    working: [['Money multiplier', '(1 + 0.20) ÷ (0.20 + 0.05) = 1.20 ÷ 0.25 = 4.80']],
    explanation: 'The multiplier is 1.20 ÷ 0.25 = 4.80; 1 ÷ r = 20 would ignore the currency the public holds.',
    options: ['20.00', '4.00', '4.80', '24.00'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used 1 ÷ r, the simple deposit multiplier.', why: 'With currency leaking out of the banks the multiplier is (1 + c) ÷ (c + r).', key: true },
      b: { mistake: 'Left the 1 + c out of the top.', why: 'Money supply counts currency as well as deposits.' },
      d: { mistake: 'Left the currency ratio out of the bottom.', why: 'Currency with the public is part of high-powered money, so c belongs in the bottom.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c4',
    difficulty: 'easy',
    text: `In an imaginary economy, currency held by the public is ${cr(30000)}, bank deposits are ${cr(120000)} and bank reserves are ${cr(10000)}. What is high-powered money?`,
    conventions: ['All amounts are in ₹ crore.'],
    hints: ['High-powered money is held either by the public or by banks as reserves.'],
    working: [['High-powered money', `${cr(30000)} + ${cr(10000)} = ${cr(40000)}`]],
    explanation: `H = currency with the public + bank reserves = ${cr(40000)}. Deposits are built on H by bank lending.`,
    options: [cr(40000), cr(10000), cr(150000), cr(160000)],
    answer: 'a',
    errors: {
      b: { mistake: 'Took bank reserves alone as high-powered money.', why: 'Currency with the public is part of H too.', key: true },
      c: { mistake: 'Gave money supply (currency + deposits).', why: 'That is the money built on H, not H itself.' },
      d: { mistake: 'Added deposits to high-powered money.', why: 'Deposits are created by banks; they are not part of H.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c7',
    difficulty: 'easy',
    text: 'The RBI lowers the cash reserve ratio. What follows, and why?',
    conventions: [],
    hints: ['The cash reserve ratio decides how much of each deposit sits idle with the RBI.'],
    working: [['Mechanism', 'Less of each deposit must be kept with the RBI, so banks have more to lend.']],
    explanation: 'A lower cash reserve ratio frees funds for lending, so credit and money supply expand.',
    options: [
      'Banks can lend less, so credit contracts',
      'Only the Government’s borrowing cost falls',
      'Banks must buy more government securities',
      'Banks can lend more, so credit and money supply expand',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Got the direction backwards.', why: 'A lower ratio locks up less of each deposit, leaving more to lend.', key: true },
      b: { mistake: 'Tied the cash reserve ratio to Government borrowing.', why: 'The cash reserve ratio acts on all bank lending, not on Government debt.' },
      c: { mistake: 'Mixed up the cash reserve ratio with the statutory liquidity ratio.', why: 'Holdings of government securities are governed by the statutory liquidity ratio.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: `In an imaginary economy, high-powered money is ${cr(60000)}, c = 0.20 and r = 0.10. What is the money supply?`,
    conventions: [RULE, ILLUSTRATIVE],
    hints: ['Find the multiplier, then multiply by H.'],
    working: [
      ['Multiplier', '(1 + 0.20) ÷ (0.20 + 0.10) = 4'],
      ['Money supply', `${cr(60000)} × 4 = ${cr(240000)}`],
    ],
    explanation: `The multiplier is 4, so ${cr(60000)} of high-powered money supports ${cr(240000)} of money.`,
    options: [cr(600000), cr(240000), cr(200000), cr(720000)],
    answer: 'b',
    errors: {
      a: { mistake: 'Used 1 ÷ r instead of (1 + c) ÷ (c + r).', why: 'Currency held by the public leaks out of the banks, so 1 ÷ r overstates the multiplier.', key: true },
      c: { mistake: 'Gave deposits only.', why: 'H ÷ (c + r) is deposits; money supply adds the currency held against them.' },
      d: { mistake: 'Left the currency ratio out of the bottom.', why: 'The bottom of the multiplier is c + r.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c3',
    difficulty: 'medium',
    text: 'Before a long festival season, people withdraw cash from their bank accounts and hold it. High-powered money and the banks’ reserve ratio do not change. What happens to money supply?',
    conventions: [],
    hints: ['The currency–deposit ratio rises.'],
    working: [['Multiplier', 'A higher c lowers m = (1 + c) ÷ (c + r), and H is unchanged.']],
    explanation: 'Cash withdrawn drains bank reserves; banks must cut lending, the multiplier falls and money supply falls.',
    options: [
      'It falls, because the money multiplier falls',
      'It rises, because the public holds more currency',
      'It is unchanged, because high-powered money is unchanged',
      'It falls, because the RBI withdraws currency',
    ],
    answer: 'a',
    errors: {
      b: { mistake: 'Saw only the extra currency.', why: 'The cash came out of deposits and bank reserves, so deposits shrink by more.', key: true },
      c: { mistake: 'Looked only at high-powered money.', why: 'H is unchanged, but the multiplier falls.' },
      d: { mistake: 'Gave the RBI a part it does not play here.', why: 'The public, not the RBI, withdrew the cash; H is unchanged.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c8',
    difficulty: 'medium',
    text: `${TARGET_PERIOD.charAt(0).toUpperCase()}${TARGET_PERIOD.slice(1)}, India’s inflation target is ${TARGET_TEXT} (notified with effect from ${TARGET.from}). Who sets this target?`,
    conventions: [],
    hints: ['The target is set outside the committee that chases it.'],
    working: [['Who sets it', 'Under the RBI Act, 1934, the Central Government sets the target in consultation with the RBI, once every five years.']],
    explanation: 'The Central Government sets the inflation target in consultation with the RBI; the MPC then sets the policy repo rate to meet it.',
    options: ['The Monetary Policy Committee', 'The RBI’s Central Board', 'The Central Government, in consultation with the RBI', 'Parliament, every year through the Finance Act'],
    answer: 'c',
    errors: {
      a: { mistake: 'Thought the MPC sets its own target.', why: 'The MPC chooses the policy repo rate to meet a target set by the Government.', key: true },
      b: { mistake: 'Gave the RBI’s governing board.', why: 'The target is set by the Central Government, with the RBI consulted.' },
      d: { mistake: 'Tied the target to the yearly Budget.', why: 'The target is set once every five years by the Government.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c9',
    difficulty: 'medium',
    text: 'The MPC cuts the policy repo rate. Which rate is meant to respond first and most directly?',
    conventions: [],
    hints: ['The RBI steers one overnight rate with its liquidity operations.'],
    working: [['Transmission', 'Policy repo rate → call money rate → other market rates → bank rates → spending → inflation.']],
    explanation: 'The overnight call money rate, the RBI’s operating target, moves first; bank and market rates follow, and inflation responds only with a lag.',
    options: ['The CPI inflation rate', 'Interest rates on existing fixed-rate deposits', 'The rupee’s exchange rate against the dollar', 'The overnight call money rate'],
    answer: 'd',
    errors: {
      a: { mistake: 'Expected inflation to move at once.', why: 'Inflation is the last link and responds with a long lag.', key: true },
      b: { mistake: 'Expected fixed-rate deposits to change.', why: 'Rates already fixed do not change; new bank rates adjust later in the chain.' },
      c: { mistake: 'Picked a channel that works later and less directly.', why: 'The exchange rate may respond, but the call rate is the rate the RBI steers directly.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: `In an imaginary economy, the central bank buys government securities worth ${cr(2000)} from banks in an open market operation. c = 0.25 and r = 0.15. By how much will money supply rise once the multiplier has fully worked?`,
    conventions: [RULE, ILLUSTRATIVE, 'Round the answer to the nearest whole ₹ crore.'],
    hints: ['The purchase raises high-powered money by its full value.'],
    working: [
      ['Multiplier', '(1 + 0.25) ÷ (0.25 + 0.15) = 3.125'],
      ['Rise in money supply', `${cr(2000)} × 3.125 = ${cr(6250)}`],
    ],
    explanation: `High-powered money rises by ${cr(2000)}, and the multiplier of 3.125 turns that into a rise of ${cr(6250)} in money supply.`,
    options: [cr(6250), cr(13333), cr(2000), cr(5000)],
    answer: 'a',
    errors: {
      b: { mistake: 'Used 1 ÷ r instead of (1 + c) ÷ (c + r).', why: 'Some of the new money stays with the public as currency, so the multiplier is smaller than 1 ÷ r.', key: true },
      c: { mistake: 'Took the rise in money supply to equal the operation.', why: 'Banks lend on the new reserves, so the rise is a multiple of the operation.' },
      d: { mistake: 'Gave the rise in deposits only.', why: 'Money supply also rises by the currency held against the new deposits.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c5',
    difficulty: 'medium',
    text: 'Which statement about the RBI’s e-rupee (e₹) is correct?',
    conventions: [],
    hints: ['Ask who issues it and who is liable for it.'],
    working: [['CBDC', 'The e-rupee is a central bank digital currency: legal tender issued by the RBI in digital form.']],
    explanation: 'The e-rupee is India’s CBDC: legal tender in digital form and a liability of the RBI, unlike a cryptocurrency or a bank deposit.',
    options: [
      'It is a cryptocurrency whose price is set by trading',
      'It is legal tender issued by the RBI in digital form',
      'It is a deposit held with a commercial bank',
      'It is issued by the Government of India, like coins',
    ],
    answer: 'b',
    errors: {
      a: { mistake: 'Took the e-rupee for a cryptocurrency.', why: 'A cryptocurrency has no issuer behind it; the e-rupee is issued by the RBI at face value.', key: true },
      c: { mistake: 'Took the e-rupee for bank deposit money.', why: 'A deposit is a claim on a bank; the e-rupee is a claim on the RBI.' },
      d: { mistake: 'Mixed up the e-rupee with coins.', why: 'The e-rupee is issued by the RBI, not the Government.' },
    },
  }),
  hw({
    n: 11,
    conceptId: 'c6',
    difficulty: 'complex',
    text: 'Which pairing of a rate with its role in the RBI’s liquidity framework is correct?',
    conventions: [],
    hints: ['The emergency window is the dearest place for a bank to borrow.'],
    working: [['Corridor', 'Ceiling: MSF rate. Inside: policy repo rate. Floor: the standing deposit facility rate.']],
    explanation: 'The MSF rate, a penal rate above the repo rate, is the ceiling of the corridor; the policy repo rate is the single policy rate inside it.',
    options: [
      'Repo rate: the ceiling of the corridor',
      'Reverse repo rate: the rate at which banks borrow from the RBI',
      'Bank rate: the single policy rate',
      'MSF rate: the ceiling of the corridor',
    ],
    answer: 'd',
    errors: {
      a: { mistake: 'Put the repo rate at the top of the corridor.', why: 'The MSF rate sits above the repo rate and caps the call rate.', key: true },
      b: { mistake: 'Reversed the direction of the reverse repo.', why: 'Under a reverse repo the RBI borrows from banks.' },
      c: { mistake: 'Took the bank rate as the policy rate.', why: 'The single policy rate is the policy repo rate.' },
    },
  }),
  hw({
    n: 12,
    conceptId: 'c1',
    difficulty: 'medium',
    text: `In an imaginary economy, the central bank’s net foreign exchange assets rise by ${cr(5000)} and its net non-monetary liabilities rise by ${cr(1000)}. Nothing else changes. What happens to reserve money?`,
    conventions: ['All amounts are in ₹ crore.'],
    hints: ['Foreign exchange assets are a source of reserve money; net non-monetary liabilities are deducted.'],
    working: [['Change', `${cr(5000)} − ${cr(1000)} = ${cr(4000)}`]],
    explanation: `Reserve money rises by ${cr(5000)} from the foreign exchange bought and falls by ${cr(1000)} from the non-monetary liabilities: a net rise of ${cr(4000)}.`,
    options: [`It rises by ${cr(6000)}`, `It rises by ${cr(5000)}`, `It rises by ${cr(4000)}`, `It falls by ${cr(4000)}`],
    answer: 'c',
    errors: {
      a: { mistake: 'Added the net non-monetary liabilities.', why: 'Non-monetary liabilities are not money, so a rise in them is deducted.', key: true },
      b: { mistake: 'Ignored the change in net non-monetary liabilities.', why: 'Reserve money is sources less net non-monetary liabilities.' },
      d: { mistake: 'Got the direction backwards.', why: 'Buying foreign exchange pays out rupees, which adds to reserve money.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: where a rupee of money comes from'),
  cardsLevel(T, 2, 'Cards: measures, multiplier and instruments'),
  questionLevel(T, 3, 'recognition', 'Spot the idea', 10, 0.8, {
    templateIds: ['E18.who-creates-money', 'E18.measure-first-includes', 'E18.new-monetary-aggregates', 'E18.instrument-meaning', 'E18.crypto-cbdc-terms', 'E18.quantitative-or-qualitative'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First calculations and effects', 10, 0.7, { kinds: ['mcq'], difficulty: ['easy'], handwrittenIds: hwIds(2, 3, 4) }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(5) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Measures and the multiplier', 10, 0.7, {
    templateIds: ['E18.reserve-money-sources', 'E18.m3-from-parts', 'E18.m4-from-parts', 'E18.money-supply-from-h', 'E18.multiplier-from-balances'],
    handwrittenIds: hwIds(12),
  }),
  questionLevel(T, 7, 'medium', 'Policy, the MPC and transmission', 10, 0.7, {
    templateIds: ['E18.determinant-effect', 'E18.policy-package', 'E18.mpc-make-up', 'E18.transmission-next-link', 'E18.cbdc-or-crypto'],
    handwrittenIds: hwIds(6, 7, 8, 10),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, { kinds: ['mcq'], difficulty: ['complex'], handwrittenIds: hwIds(9, 11) }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, { kinds: ['mcq'], difficulty: ['easy', 'medium', 'complex'], handwrittenIds: hwIds(5, 9) }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Money supply', definition: 'The stock of money held by the public at a point of time: currency and deposits, measured by the RBI as M1 to M4.' },
  { term: 'High-powered money', definition: 'Currency held by the public plus the reserves of banks; also called reserve money or base money (M0).' },
  { term: 'Money multiplier', definition: 'Money supply ÷ high-powered money, equal to (1 + c) ÷ (c + r).' },
  { term: 'Currency–deposit ratio', definition: 'Currency held by the public ÷ its bank deposits (c).' },
  { term: 'Reserve–deposit ratio', definition: 'Reserves held by banks, required and excess, ÷ deposits (r).' },
  { term: 'Narrow money', definition: 'M1: currency with the public, demand deposits with banks and ‘other’ deposits with the RBI.' },
  { term: 'Broad money', definition: 'M3: M1 plus time deposits with banks.' },
  { term: 'Net demand and time liabilities', definition: 'A bank’s deposits and similar liabilities, net of certain inter-bank items; the base on which the CRR and SLR are worked out.' },
  { term: 'Repo rate', definition: 'The rate at which the RBI lends to banks for short periods against government securities; the policy repo rate signals the stance.' },
  { term: 'Reverse repo rate', definition: 'The rate at which the RBI absorbs surplus funds from banks for short periods against government securities.' },
  { term: 'Standing deposit facility', definition: 'An overnight window through which banks place surplus funds with the RBI, with no securities given in return, at a rate below the repo rate; its rate is the floor of the corridor.' },
  { term: 'Marginal standing facility', definition: 'An overnight window through which banks borrow from the RBI at a rate above the repo rate; its rate is the ceiling of the corridor.' },
  { term: 'Open market operations', definition: 'Outright purchases and sales of government securities by the RBI to change liquidity.' },
  { term: 'Weighted average call rate', definition: 'The average rate on overnight inter-bank borrowing; the RBI’s operating target.' },
  { term: 'Central bank digital currency', definition: 'Legal tender issued by a central bank in digital form; in India, the e-rupee (e₹).' },
  { term: 'Monetary transmission', definition: 'The process by which a change in the policy rate passes through market and bank rates to spending, output and inflation.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'E',
    unitId: 'E-U8',
    unitTitle: 'Money Market',
    title: 'Money supply and monetary policy',
    summary:
      'Where money comes from and how the RBI steers it: sources and measures of money supply, high-powered money and the money multiplier, cryptocurrency and CBDC, the monetary policy framework and its instruments as mechanisms, the MPC and inflation targeting, and transmission.',
    order: 18,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
