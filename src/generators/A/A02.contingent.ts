/**
 * A02 templates for deferred revenue expenditure (c3, current treatment under AS 26: written off when
 * incurred unless a standard allows an asset) and for provisions, contingent liabilities and
 * contingent assets (c4, AS 29). Verify re-derives each answer from the prompt with its own rules.
 */
import type { McqQuestion, NumericQuestion, TfQuestion } from '@/content/types';
import { rich, table } from '@/content/rich';
import type { Template } from '../api';
import {
  AS29,
  WHOLE_RUPEES,
  answerText,
  meta,
  byRules,
  err,
  firm,
  near,
  numericBody,
  pickMcq,
  readAmount,
  rupees,
  rupeesIn,
  tf,
  tfTemplate,
  yearEnd,
  type McqBody,
  type NumericBody,
  type Wrong,
} from './A02.shared';

// ---------------------------------------------------------------- tf: deferred revenue expenditure (c3)

const dreItems = [
  tf(
    true,
    (n) => `Expenditure by ${n} on a heavy advertising campaign to launch a product is charged to the Profit and Loss Account of the year in which it is incurred, even if its benefit is expected to last several years.`,
    'Under AS 26, spending on advertising and promotion is recognised as an expense when it is incurred; it does not create an asset the business controls.',
    'Thought a long-lasting benefit allows the cost to be carried forward.',
    'An expected benefit is not enough: the current standards write such spending off in the year it is incurred.',
  ),
  tf(
    false,
    (n) => `Expenditure by ${n} on an advertising campaign expected to benefit three years should be shown as an asset and written off over those three years.`,
    'Under AS 26, advertising and promotional spending is recognised as an expense when incurred, so the whole amount is charged to profit in that year.',
    'Spread the campaign cost over the years it is expected to benefit.',
    'The current standards do not allow such spending to be carried forward as an asset.',
  ),
  tf(
    false,
    (n) => `The preliminary expenses ${n} incurred in setting up the business may be carried in the Balance Sheet and written off over five years.`,
    'AS 26 requires start-up costs, which include preliminary expenses of setting up the business, to be expensed when incurred.',
    'Thought preliminary expenses can still be carried in the Balance Sheet.',
    'Start-up costs do not create an asset, so the current standards charge them to profit at once.',
  ),
  tf(
    false,
    (n) => `${n} may add the cost of training its staff to run a new machine to the cost of the machine.`,
    'Staff training costs are not part of the cost of an asset; they are recognised as an expense when incurred.',
    'Treated training as a cost of bringing the machine into use.',
    'The machine is ready for use without the training; the training benefits the staff, not the asset.',
  ),
  tf(
    true,
    (n) => `Research costs ${n} incurs in searching for a new product formula are expensed when incurred.`,
    'AS 26 requires research costs to be expensed, because no asset can yet be shown to arise from them.',
    'Treated research like development that meets the recognition conditions.',
    'At the research stage the business cannot show that a future benefit will arise.',
  ),
  tf(
    true,
    (n) => `Development costs of ${n} that meet every recognition condition in AS 26 are recognised as an intangible asset instead of being written off at once.`,
    'AS 26 allows development costs to be recognised as an intangible asset when all its recognition conditions are met; this is the kind of exception the standards themselves allow.',
    'Thought every spending with a future benefit must be written off at once.',
    'Writing off is the general rule, but a standard can allow an asset, as AS 26 does for qualifying development costs.',
  ),
  tf(
    false,
    (n) => `Under the current Accounting Standards, any revenue expenditure of ${n} whose benefit lasts more than one year must be carried forward as deferred revenue expenditure.`,
    'The current standards generally require such spending to be written off in the year it is incurred, unless a standard specifically allows an asset.',
    'Applied a carry-forward treatment that the current standards do not allow.',
    'A benefit lasting beyond the year does not, on its own, allow the cost to be carried forward.',
  ),
];

const judgeDre = byRules<boolean>([
  [/heavy advertising campaign .* charged to the Profit and Loss Account of the year/, true],
  [/should be shown as an asset and written off over those three years/, false],
  [/preliminary expenses .* may be carried in the Balance Sheet/, false],
  [/training its staff .* to the cost of the machine/, false],
  [/Research costs .* are expensed when incurred/, true],
  [/Development costs .* recognised as an intangible asset/, true],
  [/must be carried forward as deferred revenue expenditure/, false],
]);

export const tfDeferredRevenueTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-deferred-revenue',
  conceptId: 'c3',
  difficulty: 'easy',
  items: dreItems,
  conventions: ['Apply the current Accounting Standards.'],
  hints: ['Under the current standards, spending is written off when incurred unless a standard allows an asset.', 'AS 26 allows an asset for development costs that meet its conditions, not for advertising, start-up or research costs.'],
  judge: judgeDre,
});

// ---------------------------------------------------------------- mcq: asset or expense (c3)

const ASSET_OK = [
  { text: 'Development cost of a new product that meets every AS 26 condition for recognition as an intangible asset', why: 'AS 26 allows development costs to be recognised as an intangible asset when all its recognition conditions are met.' },
  { text: 'Price paid to another firm for a patent on a packaging process', why: 'A bought patent is an intangible asset the business controls and expects to benefit from.' },
] as const;

const EXPENSE: Wrong[] = [
  { text: 'Cost of a large advertising campaign to launch a new product', mistake: 'Thought spending with a benefit lasting several years can be carried forward.', why: 'AS 26 requires advertising and promotional spending to be expensed when incurred.', key: true },
  { text: 'Research costs of searching for a new product formula', mistake: 'Treated research like development.', why: 'AS 26 requires research costs to be expensed; no asset can yet be shown to arise.', key: true },
  { text: 'Preliminary expenses of setting up the business', mistake: 'Thought preliminary expenses can be carried in the Balance Sheet.', why: 'AS 26 requires start-up costs, including preliminary expenses, to be expensed when incurred.', key: true },
  { text: 'Cost of training staff to use a new machine', mistake: 'Treated training as part of the cost of the machine.', why: 'Training costs are expensed when incurred; they are not part of the cost of an asset.' },
  { text: 'Cost of moving the office to new premises', mistake: 'Thought relocation costs create a lasting asset.', why: 'AS 26 requires the costs of relocating or reorganising a business to be expensed when incurred.' },
];

export const mcqAssetOrExpenseTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-asset-or-expense', 'c3', 'complex', 'mcq', 2),
  generate(rng): McqBody {
    const name = firm(rng);
    const right = rng.pick(ASSET_OK);
    const { options, answer, errors } = pickMcq(rng, right.text, EXPENSE);
    return {
      prompt: rich(`${name} incurred each of the following during the year, and expects each to benefit later years too. Under the current Accounting Standards, which one may be recognised as an asset instead of being charged to profit when incurred?`),
      conventions: ['Apply the current Accounting Standards.'],
      hints: ['The general rule is to write such spending off when incurred.', 'Look for the one a standard specifically allows as an asset.'],
      working: [{ title: 'The exception', text: `${right.text}. ${right.why}` }],
      explanation: `${right.why} The other items are written off in the year they are incurred, however long their benefit is expected to last.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const assetLike = (t: string) => /meets every AS 26 condition|for a patent/.test(t);
    return q.options.length === 4 && q.options.every((o) => assetLike(o.text) === (o.id === q.answer));
  },
};

// ---------------------------------------------------------------- mcq: treatment of one item (c4)

type Outcome = 'provision' | 'contingent-liability' | 'nothing' | 'contingent-asset' | 'recognise-asset';

const CLAIMS = [
  'a customer has sued it for losses caused by a faulty batch of goods',
  'the tax authority has raised a demand that it is disputing in an appeal',
  'a former employee has filed a claim for wrongful dismissal',
  'a neighbouring farm has sued it for crop damage said to be caused by its factory',
] as const;

const ADVICE: Record<'provision' | 'contingent-liability' | 'nothing', string> = {
  provision: 'Its lawyers advise that it will probably lose the case.',
  'contingent-liability': 'Its lawyers advise that it may lose, but a loss is not probable.',
  nothing: 'Its lawyers advise that the chance of losing is remote.',
};

const OWN_CLAIMS = [
  'it has sued a supplier for damages for late delivery of raw material',
  'it has filed a claim against a transporter for goods damaged in transit',
] as const;

const provisionText = (y: number) => `Recognise a provision for the best estimate of ${rupees(y)}`;
const fullText = (x: number) => `Recognise a provision for the full ${rupees(x)} claimed`;
const CL_TEXT = 'Disclose it as a contingent liability in the notes; recognise nothing';
const NOTHING_TEXT = 'Neither recognise nor disclose it';
const recogniseAssetText = (x: number) => `Recognise ${rupees(x)} as an asset and as income for the year`;
const CA_TEXT = 'Do not recognise it in the financial statements; it is a contingent asset';
const NOTE_TEXT = 'Disclose it as a contingent asset in the notes to the financial statements';
const CL_FOR_ASSET = 'Disclose it as a contingent liability in the notes';

export const mcqContingencyTreatmentTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-contingency-treatment', 'c4', 'medium', 'mcq', 1),
  generate(rng): McqBody | null {
    const name = firm(rng);
    const y = rng.int(2022, 2025);
    const outcome = rng.pick<Outcome>(['provision', 'contingent-liability', 'nothing', 'provision', 'contingent-liability', 'nothing', 'contingent-asset', 'recognise-asset']);
    const claimed = rng.step(200000, 2000000, 10000);
    const estimate = Math.round((claimed * rng.int(50, 85)) / 100 / 5000) * 5000;
    if (estimate <= 0 || estimate >= claimed) return null;
    let text: string;
    let correct: string;
    let pool: Wrong[];
    if (outcome === 'contingent-asset' || outcome === 'recognise-asset') {
      const claim = rng.pick(OWN_CLAIMS);
      text =
        outcome === 'contingent-asset'
          ? `At ${yearEnd(y)}, ${name} reports that ${claim}, asking for ${rupees(claimed)}. Its lawyers think it will probably win, but the case is still pending. How should ${name} treat the claim in its financial statements for that year?`
          : `At ${yearEnd(y)}, ${name} reports that ${claim}, asking for ${rupees(claimed)}. The court has decided finally in its favour, no appeal is possible and the other party has agreed to pay the full amount. How should ${name} treat the claim in its financial statements for that year?`;
      if (outcome === 'contingent-asset') {
        correct = CA_TEXT;
        pool = [
          { text: recogniseAssetText(claimed), mistake: 'Recognised income that may never be received.', why: 'A contingent asset is not recognised; it becomes an asset only when the inflow is virtually certain.', key: true },
          { text: NOTE_TEXT, mistake: 'Disclosed a contingent asset in the financial statements.', why: 'Under AS 29 a contingent asset is not disclosed in the financial statements; it is usually mentioned in the report of the approving authority when an inflow is probable.' },
          { text: CL_FOR_ASSET, mistake: 'Confused a contingent asset with a contingent liability.', why: 'The firm expects to receive money, not to pay it, so this is not a liability of any kind.' },
        ];
      } else {
        correct = recogniseAssetText(claimed);
        pool = [
          { text: CA_TEXT, mistake: 'Kept treating the claim as contingent after the receipt became virtually certain.', why: 'Once the inflow is virtually certain, the asset is no longer contingent and is recognised.', key: true },
          { text: NOTE_TEXT, mistake: 'Only disclosed an asset that should be recognised.', why: 'A receipt that is virtually certain is recognised as an asset and income, not merely mentioned.' },
          { text: CL_FOR_ASSET, mistake: 'Confused an amount receivable with a liability.', why: 'The firm is to receive money, so there is no liability to disclose.' },
        ];
      }
    } else {
      const claim = rng.pick(CLAIMS);
      text = `At ${yearEnd(y)}, ${name} reports that ${claim}, for ${rupees(claimed)}. ${ADVICE[outcome]} If the case is lost, the likely settlement is ${rupees(estimate)}. How should ${name} treat the claim in its financial statements for that year?`;
      const provisionWrong: Wrong = { text: provisionText(estimate), mistake: 'Recognised a provision for an outflow that is not probable.', why: 'A provision needs a probable outflow; when it is only possible, the obligation is disclosed, and when remote, nothing is shown.' };
      const fullWrong: Wrong = { text: fullText(claimed), mistake: 'Provided for the amount claimed.', why: 'A provision, where one is needed, is the best estimate of the amount payable, not the amount the other party claims.' };
      if (outcome === 'provision') {
        correct = provisionText(estimate);
        pool = [
          { ...fullWrong, key: true },
          { text: CL_TEXT, mistake: 'Treated a probable outflow as only possible.', why: 'When the outflow is probable and can be estimated reliably, AS 29 requires a provision, not just a note.' },
          { text: NOTHING_TEXT, mistake: 'Left out a probable obligation.', why: 'A probable outflow that can be estimated reliably must be provided for.' },
        ];
      } else if (outcome === 'contingent-liability') {
        correct = CL_TEXT;
        pool = [
          { ...provisionWrong, key: true },
          { text: NOTHING_TEXT, mistake: 'Ignored a possible obligation.', why: 'An obligation that is possible but not remote must be disclosed as a contingent liability.' },
          fullWrong,
        ];
      } else {
        correct = NOTHING_TEXT;
        pool = [
          { text: CL_TEXT, mistake: 'Disclosed an obligation whose chance of outflow is remote.', why: 'AS 29 does not require a contingent liability to be disclosed when the possibility of an outflow is remote.', key: true },
          provisionWrong,
          fullWrong,
        ];
      }
    }
    const { options, answer, errors } = pickMcq(rng, correct, pool);
    return {
      prompt: rich(text),
      conventions: [AS29],
      hints: ['Who expects to pay or to receive, and how likely is it: probable, possible or remote?', 'A provision is the best estimate of what will be paid; a contingent asset is not recognised until the receipt is virtually certain.'],
      working: [{ title: 'Apply AS 29', text: `${correct}.` }],
      explanation: EXPLAIN[outcome],
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    const t = q.prompt.text;
    const [claimed, estimate] = rupeesIn(t);
    if (claimed === undefined) return false;
    const want = /will probably lose/.test(t)
      ? estimate !== undefined && provisionText(estimate)
      : /may lose, but a loss is not probable/.test(t)
        ? CL_TEXT
        : /chance of losing is remote/.test(t)
          ? NOTHING_TEXT
          : /will probably win/.test(t)
            ? CA_TEXT
            : /decided finally in its favour/.test(t)
              ? recogniseAssetText(claimed)
              : false;
    return want !== false && answerText(q) === want;
  },
};

const EXPLAIN: Record<Outcome, string> = {
  provision: 'There is a present obligation, the outflow is probable and the amount can be estimated reliably, so a provision is recognised at the best estimate of the amount payable.',
  'contingent-liability': 'The outflow is possible but not probable, so nothing is recognised; the claim is disclosed as a contingent liability.',
  nothing: 'The possibility of an outflow is remote, so the claim is neither recognised nor disclosed.',
  'contingent-asset': 'The inflow is probable but not virtually certain, so it is a contingent asset: it is not recognised and not disclosed in the financial statements.',
  'recognise-asset': 'The inflow is now virtually certain, so the asset is no longer contingent: the asset and the related income are recognised.',
};

// ---------------------------------------------------------------- tf: contingencies (c4)

const contingentItems = [
  tf(
    true,
    () => 'Under AS 29, a provision is recognised only when there is a present obligation arising from a past event, an outflow of resources to settle it is probable, and the amount can be estimated reliably.',
    'These are the three conditions AS 29 sets for recognising a provision; if any one fails, no provision is recognised.',
    'Thought a provision can be made for any possible loss.',
    'All three conditions must hold together before a provision is recognised.',
  ),
  tf(
    false,
    (n) => `${n} should recognise a provision for a lawsuit that its lawyers think it may lose, but probably will not.`,
    'When an outflow is possible but not probable, no provision is recognised; the claim is disclosed as a contingent liability.',
    'Provided for an outflow that is only possible.',
    'A provision needs a probable outflow.',
  ),
  tf(
    true,
    (n) => `Bills receivable that ${n} discounted with its bank, and that are not yet due at the year end, are a contingent liability.`,
    'If a customer does not pay a discounted bill on the due date, the firm must pay the bank, so there is a possible obligation that depends on a future event.',
    'Thought discounting a bill ends every obligation on it.',
    'The firm stays liable to the bank until the customer pays the bill.',
  ),
  tf(
    true,
    (n) => `A guarantee ${n} gave for the bank loan of another business, which is paying its instalments on time, is disclosed as a contingent liability.`,
    'The firm will have to pay only if the borrower defaults, which is possible but not probable, so the guarantee is disclosed, not provided for.',
    'Treated the guarantee as an actual liability.',
    'A payment under the guarantee depends on a future default that is not probable.',
  ),
  tf(
    false,
    (n) => `${n} should show its claim against a supplier, which it expects to win, as an asset in its Balance Sheet.`,
    'A claim the firm expects to win is a contingent asset; it is not recognised until the receipt is virtually certain.',
    'Recognised income that may never be received.',
    'Recognising a contingent asset could show income that is never realised.',
  ),
  tf(
    false,
    (n) => `Under AS 29, contingent assets of ${n} must be disclosed in the notes to its financial statements.`,
    'Under AS 29 a contingent asset is not disclosed in the financial statements; it is usually mentioned in the report of the approving authority when an inflow is probable.',
    'Treated contingent assets like contingent liabilities.',
    'AS 29 treats the two differently: contingent liabilities are disclosed, contingent assets are not.',
  ),
  tf(
    true,
    (n) => `Once the receipt of a claim by ${n} becomes virtually certain, the asset and the related income are recognised.`,
    'When the inflow is virtually certain the asset is no longer contingent, so its recognition is appropriate.',
    'Thought a claim can never be recognised until the cash arrives.',
    'Virtual certainty, not receipt of cash, is the point at which the asset is recognised.',
  ),
  tf(
    false,
    (n) => `Even when the possibility of an outflow is remote, ${n} must disclose the claim as a contingent liability.`,
    'AS 29 does not require disclosure of a contingent liability when the possibility of an outflow is remote.',
    'Disclosed every claim, however unlikely.',
    'A remote possibility is neither recognised nor disclosed.',
  ),
];

const judgeContingent = byRules<boolean>([
  [/provision is recognised only when there is a present obligation/, true],
  [/recognise a provision for a lawsuit that its lawyers think it may lose, but probably will not/, false],
  [/Bills receivable .* discounted .* are a contingent liability/, true],
  [/guarantee .* is disclosed as a contingent liability/, true],
  [/claim against a supplier, which it expects to win, as an asset/, false],
  [/contingent assets .* must be disclosed in the notes/, false],
  [/becomes virtually certain, the asset and the related income are recognised/, true],
  [/remote, .* must disclose the claim as a contingent liability/, false],
]);

export const tfContingentTemplate: Template<TfQuestion> = tfTemplate({
  id: 'A02.tf-contingent',
  conceptId: 'c4',
  difficulty: 'medium',
  items: contingentItems,
  conventions: [AS29],
  hints: ['Probable outflow: provision. Possible: disclose. Remote: nothing.', 'A contingent asset is not recognised or disclosed in the financial statements until the receipt is virtually certain.'],
  judge: judgeContingent,
});

// ---------------------------------------------------------------- claims tables (c4)

type View = 'Probable' | 'Possible' | 'Remote';

const CLAIM_NAMES = [
  'Customer claim for faulty goods',
  'Disputed tax demand',
  'Former employee’s claim',
  'Neighbour’s claim for crop damage',
  'Supplier’s claim for cancelled order',
] as const;

const OWN_CLAIM = 'Claim by the firm against a transporter';

interface ClaimRow {
  name: string;
  view: View;
  claimed: number;
  estimate: number;
}

/** Four claims against the firm (each view at least once) in random order. */
function claimRows(rng: Parameters<Template['generate']>[0]): ClaimRow[] {
  const names = rng.shuffle(CLAIM_NAMES).slice(0, 4);
  const views: View[] = rng.shuffle(['Probable', 'Possible', 'Remote', rng.pick<View>(['Probable', 'Possible'])]);
  return names.map((name, k) => {
    const claimed = rng.step(100000, 1500000, 10000);
    const estimate = Math.round((claimed * rng.int(50, 90)) / 100 / 5000) * 5000;
    return { name, view: views[k] ?? 'Possible', claimed, estimate };
  });
}

const total = (rows: ClaimRow[], v: View, f: (r: ClaimRow) => number) => rows.filter((r) => r.view === v).reduce((s, r) => s + f(r), 0);

export const numProvisionsTotalTemplate: Template<NumericQuestion> = {
  ...meta('A02.num-provisions-total', 'c4', 'complex', 'numeric', 2),
  generate(rng): NumericBody | null {
    const name = firm(rng);
    const y = rng.int(2022, 2025);
    const rows = claimRows(rng);
    const own = rng.step(50000, 400000, 10000);
    const est = (r: ClaimRow) => r.estimate;
    const probable = total(rows, 'Probable', est);
    const possible = total(rows, 'Possible', est);
    const remote = total(rows, 'Remote', est);
    const claimedProbable = total(rows, 'Probable', (r) => r.claimed);
    if (probable - own <= 0) return null;
    return numericBody({
      prompt: rich(`At ${yearEnd(y)}, ${name} lists the following claims, with its lawyers’ view of the chance that each will succeed. What total amount of provisions should it recognise in its Balance Sheet?`, [
        table(
          ['Claim', 'Amount claimed', 'Best estimate if the claim succeeds', 'Chance the claim succeeds'],
          [
            ...rows.map((r) => [r.name, rupees(r.claimed), rupees(r.estimate), r.view]),
            [OWN_CLAIM, rupees(own), rupees(own), 'Probable'],
          ],
        ),
      ]),
      conventions: [AS29, 'Each provision is measured at the best estimate of the amount payable.', WHOLE_RUPEES],
      hints: ['Only claims against the firm whose success is probable are provided for.', 'Use the best estimate, not the amount claimed; a claim by the firm is never netted off.'],
      working: [
        { title: 'Probable claims against the firm', text: `${rows.filter((r) => r.view === 'Probable').map((r) => `${r.name} ${rupees(r.estimate)}`).join(' + ')} = ${rupees(probable)}.` },
        { title: 'Left out', text: 'Possible claims are disclosed as contingent liabilities, remote ones are ignored, and the firm’s own claim is a contingent asset that is not recognised.' },
      ],
      explanation: `Provisions are recognised only for probable outflows, at the best estimate: ${rupees(probable)}.`,
      answer: probable,
      errors: [
        err(probable + possible, 'Provided for claims that are only possible.', 'A possible outflow is disclosed as a contingent liability, not provided for.', true),
        err(claimedProbable, 'Used the amounts claimed.', 'A provision is measured at the best estimate of the amount payable, not at the amount claimed.'),
        err(probable - own, 'Netted the firm’s own claim against the provisions.', 'A contingent asset is not recognised, so it cannot reduce the provisions.'),
        err(probable + possible + remote, 'Provided for every claim against the firm.', 'Possible claims are only disclosed, and remote ones are neither recognised nor disclosed.'),
      ],
    });
  },
  verify(q) {
    let sum = 0;
    for (const row of q.prompt.tables?.[0]?.rows ?? []) {
      const [name, , estimate, view] = row;
      if (/against a transporter/.test(name ?? '')) continue; // the firm's own claim
      if (view === 'Probable') sum += readAmount(estimate);
    }
    return near(q.answer, sum);
  },
};

export const mcqContingentDisclosureTemplate: Template<McqQuestion> = {
  ...meta('A02.mcq-contingent-liability-total', 'c4', 'complex', 'mcq', 2, 2),
  generate(rng): McqBody | null {
    const name = firm(rng);
    const y = rng.int(2022, 2025);
    const rows = claimRows(rng);
    const own = rng.step(50000, 400000, 10000);
    const amt = (r: ClaimRow) => r.claimed;
    const probable = total(rows, 'Probable', amt);
    const possible = total(rows, 'Possible', amt);
    const remote = total(rows, 'Remote', amt);
    const netOfOwn = possible - own;
    const values = [possible, possible + remote, possible + probable, possible + own, possible + probable + remote, ...(netOfOwn > 0 ? [netOfOwn] : [])];
    if (new Set(values).size !== values.length) return null;
    const { options, answer, errors } = pickMcq(rng, rupees(possible), [
      { text: rupees(possible + remote), mistake: 'Disclosed the remote claims as well.', why: 'AS 29 does not require disclosure when the possibility of an outflow is remote.', key: true },
      { text: rupees(possible + probable), mistake: 'Included the probable claims.', why: 'Probable claims are recognised as provisions, so they are not contingent liabilities.' },
      { text: rupees(possible + own), mistake: 'Added the firm’s own claim.', why: 'A claim by the firm is a contingent asset, not a liability.' },
      { text: rupees(possible + probable + remote), mistake: 'Treated every claim against the firm as contingent.', why: 'Probable claims are provided for and remote ones are ignored; only possible ones are disclosed.' },
      ...(netOfOwn > 0
        ? [{ text: rupees(netOfOwn), mistake: 'Set the firm’s own claim off against the possible claims.', why: 'A contingent asset is never netted against a contingent liability; each is judged on its own.' }]
        : []),
    ]);
    return {
      prompt: rich(`At ${yearEnd(y)}, ${name} lists the following claims, with its lawyers’ view of the chance that each will succeed. What total amount should it disclose as contingent liabilities in the notes to its financial statements?`, [
        table(
          ['Claim', 'Estimated financial effect', 'Chance the claim succeeds'],
          [...rows.map((r) => [r.name, rupees(r.claimed), r.view]), [OWN_CLAIM, rupees(own), 'Probable']],
        ),
      ]),
      conventions: [AS29, 'A contingent liability is disclosed at the estimate of its financial effect shown in the table.'],
      hints: ['Sort each claim against the firm into probable, possible or remote.', 'Probable claims are provided for; only the possible ones are disclosed.'],
      working: [
        { title: 'Possible claims against the firm', text: `${rows.filter((r) => r.view === 'Possible').map((r) => `${r.name} ${rupees(r.claimed)}`).join(' + ')} = ${rupees(possible)}.` },
        { title: 'Left out', text: 'Probable claims are recognised as provisions, remote ones are ignored, and the firm’s own claim is a contingent asset.' },
      ],
      explanation: `Only claims against the firm whose outflow is possible but not probable are contingent liabilities: ${rupees(possible)}.`,
      options,
      answer,
      errors,
    };
  },
  verify(q) {
    let sum = 0;
    for (const [name, amount, view] of q.prompt.tables?.[0]?.rows ?? []) {
      if (!/against a transporter/.test(name ?? '') && view === 'Possible') sum += readAmount(amount);
    }
    return near(readAmount(answerText(q)), sum);
  },
};

export const contingentTemplates: Template[] = [
  tfDeferredRevenueTemplate,
  mcqAssetOrExpenseTemplate,
  mcqContingencyTreatmentTemplate,
  tfContingentTemplate,
  numProvisionsTotalTemplate,
  mcqContingentDisclosureTemplate,
] as Template[];
