/**
 * A23 theory templates: true/false with reason, multiple choice and long answers on the purpose of
 * redeemable preference shares, Section 55, fresh issues, Capital Redemption Reserve, premium on
 * redemption and partly paid shares. True/false verdicts are re-decided from the prompt by independent
 * rule lists; figure questions recompute the answer from the printed details.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import {
  MIXED,
  PROCEEDS,
  PROFITS_OK,
  S133,
  answerText,
  atWords,
  details,
  err,
  factsTable,
  freshCapital,
  grouped,
  item,
  longTemplate,
  mcqBody,
  meta,
  nominalOf,
  payableOf,
  pickCompany,
  pickFresh,
  pickPref,
  prefRows,
  prefWords,
  readPref,
  rupees,
  tfTemplate,
  type TfItem,
} from './A23.shared';

const mcqMeta = (id: string, conceptId: string, difficulty: McqQuestion['difficulty']) => meta(id, conceptId, 'mcq', difficulty, 1);

// ---------------------------------------------------------------- tf: purpose (c1)

const purposeItems: ((co: string) => TfItem)[] = [
  (co) => item(`Redemption means that ${co} repays its preference shareholders at an agreed time and at an agreed amount.`, true, 'Redemption is the repayment of an obligation at prearranged amounts and timings, here on the terms on which the shares were issued.', 'Thought redemption means buying shares in the market at any price.', 'Redemption follows the terms fixed when the shares were issued.'),
  (co) => item(`Investors who hesitate to buy unlisted shares of ${co} may be more willing to invest if the shares are redeemable.`, true, 'Shares that cannot be sold easily are less attractive, and a promise of repayment by the company answers that worry.', 'Thought redeemability makes no difference to investors.', 'A known exit makes shares that are hard to sell easier to place.'),
  (co) => item(`By redeeming preference shares, ${co} can adjust its financial structure, for example by replacing them with other securities.`, true, 'Redemption lets a company remove preference shares and put other securities in their place when that suits its growth.', 'Thought the capital structure stays fixed once shares are issued.', 'Redeemable shares are designed to leave the structure at an agreed time.'),
  (co) => item(`${co} must pay its preference dividend even in a year of loss, in the same way as interest on debentures.`, false, 'No preference dividend is payable if there is a loss or no profit, whereas interest on debentures is payable even in a loss.', 'Treated preference dividend like interest.', 'Dividend depends on profits; interest does not.'),
  (co) => item(`Preference dividend declared by ${co} is a charge against its profits, like interest on debentures.`, false, 'Preference dividend is an appropriation of profits, while interest on debentures is a charge against profits.', 'Confused an appropriation with a charge.', 'A charge is deducted in arriving at profit; an appropriation shares out the profit.'),
  (co) => item(`${co} may issue preference shares that are never to be redeemed.`, false, 'Under the Companies Act, 2013, a company cannot issue irredeemable preference shares.', 'Thought irredeemable preference shares are still allowed.', 'Every preference share issued must be redeemed within the period the Act allows.'),
];

export const tfPurposeTemplate = tfTemplate({
  id: 'A23.tf-purpose',
  conceptId: 'c1',
  difficulty: 'easy',
  items: purposeItems,
  hints: ['Think about what the investor and the company each want from the shares.', 'Is the payment linked to profits?'],
  judge: [
    [/repays its preference shareholders at an agreed time/, true],
    [/more willing to invest/, true],
    [/adjust its financial structure/, true],
    [/even in a year of loss/, false],
    [/is a charge against its profits/, false],
    [/never to be redeemed/, false],
  ],
});

// ---------------------------------------------------------------- tf: Section 55 (c2)

const sectionItems: ((co: string) => TfItem)[] = [
  (co) => item(`${co}, a company limited by shares, may issue redeemable preference shares only if its Articles authorise it.`, true, 'Section 55 lets a company limited by shares issue such shares if so authorised by its Articles.', 'Thought no authority is needed.', 'The power to issue them must be in the Articles.'),
  (co) => item(`${co} may redeem only preference shares that are fully paid.`, true, 'Section 55 bars the redemption of shares unless they are fully paid.', 'Thought partly paid shares can be redeemed.', 'Uncalled and unpaid capital is part of the cover for outsiders, so it must come in first.'),
  (co) => item(`Under Section 55, ${co} must normally redeem its preference shares within 20 years of issue.`, true, 'Preference shares are redeemable within a period normally not exceeding 20 years from the date of issue; only infrastructure projects may go longer.', 'Thought there is no limit on the period.', 'The Act fixes the normal period.'),
  (co) => item(`${co} may redeem preference shares out of the proceeds of an issue of debentures.`, false, 'Redemption may be made only out of divisible profits or the proceeds of a fresh issue of shares; debenture money does not count.', 'Treated any new money as acceptable.', 'Debentures are a liability, so they do not replace share capital.'),
  (co) => item(`${co} may redeem preference shares out of its Capital Reserve.`, false, 'Redemption may be made only out of divisible profits or the proceeds of a fresh issue of shares, and capital reserve is not divisible profit.', 'Treated every reserve as available.', 'Only profits otherwise available for dividend qualify.'),
  (co) => item(`When ${co} redeems preference shares out of profits, Section 55 requires no transfer to any reserve.`, false, 'A sum equal to the nominal amount redeemed out of profits must go to Capital Redemption Reserve.', 'Forgot the reserve.', 'Without the reserve, the profits could still be paid out and outsiders’ cover would fall.'),
];

export const tfSection55Template = tfTemplate({
  id: 'A23.tf-section-55',
  conceptId: 'c2',
  difficulty: 'easy',
  items: sectionItems,
  hints: ['Recall the two permitted sources of redemption.', 'Recall what must be true of the shares themselves.'],
  judge: [
    [/only if its Articles authorise/, true],
    [/only preference shares that are fully paid/, true],
    [/within 20 years of issue/, true],
    [/proceeds of an issue of debentures/, false],
    [/out of its Capital Reserve/, false],
    [/requires no transfer to any reserve/, false],
  ],
});

// ---------------------------------------------------------------- tf: fresh issue (c3)

const freshItems: ((co: string) => TfItem)[] = [
  (co) => item(`The premium ${co} receives on a fresh issue of shares reduces the amount to be transferred to Capital Redemption Reserve.`, false, 'Proceeds of a fresh issue exclude securities premium, so only the amount credited to share capital reduces the transfer.', 'Counted the premium as proceeds.', 'If the premium counted, less capital would be replaced than is redeemed.'),
  (co) => item(`The fresh issue that ${co} makes to fund a redemption may be of preference shares as well as equity shares.`, true, 'A company can issue new equity or preference shares and use the proceeds for the redemption.', 'Thought only equity shares qualify.', 'The Act speaks of a fresh issue of shares, of either class.'),
  (co) => item(`Bonus shares issued by ${co} count as proceeds of a fresh issue when working out the transfer to Capital Redemption Reserve.`, false, 'A bonus issue brings in no cash, so the capital it adds is not proceeds of a fresh issue.', 'Treated any rise in share capital as proceeds.', 'Proceeds come from an issue made for money.'),
  (co) => item(`If ${co} redeems preference shares wholly out of the proceeds of a fresh issue of shares of the same nominal value, no transfer to Capital Redemption Reserve is needed.`, true, 'The new share capital replaces the capital redeemed, so no gap is left for the reserve to fill.', 'Thought the reserve is needed on every redemption.', 'The reserve is needed only for the part not replaced by proceeds.'),
  (co) => item(`Redeeming preference shares by issuing fresh equity shares to outsiders leaves the shareholding pattern of ${co} unchanged.`, false, 'An issue to outsiders changes the shareholding; a rights issue in proportion to holdings can reduce that effect.', 'Overlooked the effect on existing holders.', 'New holders take a share of the company.'),
  (co) => item(`${co} may prefer a fresh issue of equity shares when its profits available for dividend are not enough for the redemption.`, true, 'Insufficient divisible profits, weak liquidity and a lasting need for the capital are all reasons for a fresh issue of equity shares.', 'Thought a fresh issue never depends on profits.', 'A fresh issue is the permitted alternative when profits fall short.'),
];

export const tfFreshIssueTemplate = tfTemplate({
  id: 'A23.tf-fresh-issue',
  conceptId: 'c3',
  difficulty: 'medium',
  items: freshItems,
  hints: ['Ask whether the item adds to share capital for money.', 'Remember how securities premium is treated.'],
  judge: [
    [/premium .* receives on a fresh issue/, false],
    [/preference shares as well as equity shares/, true],
    [/Bonus shares issued/, false],
    [/wholly out of the proceeds of a fresh issue/, true],
    [/shareholding pattern/, false],
    [/not enough for the redemption/, true],
  ],
});

// ---------------------------------------------------------------- tf: CRR (c4)

const crrItems: ((co: string) => TfItem)[] = [
  (co) => item(`${co} may use its Capital Redemption Reserve to write off accumulated trading losses.`, false, 'Capital Redemption Reserve may be used only to issue fully paid bonus shares.', 'Treated the reserve as free.', 'The Act treats it almost like paid-up capital.'),
  (co) => item(`${co} may use its Capital Redemption Reserve to issue fully paid bonus shares.`, true, 'Issuing fully paid bonus shares is the one use allowed, and it turns the retained profit into share capital.', 'Thought the reserve can never be used.', 'That one use keeps the amount inside share capital.'),
  (co) => item(`${co} may create its Capital Redemption Reserve by debiting Capital Reserve.`, false, 'The reserve must come out of divisible profits, and capital reserve is not divisible.', 'Treated every reserve as available.', 'Only profits otherwise available for dividend can be used.'),
  (co) => item(`${co} may create its Capital Redemption Reserve by debiting General Reserve.`, true, 'General Reserve is a free reserve available for dividend, so it counts as divisible profit.', 'Thought only the Profit and Loss Account can be used.', 'Free reserves are divisible profits too.'),
  (co) => item(`The amount ${co} transfers to Capital Redemption Reserve includes the premium payable on redemption.`, false, 'The transfer is based on nominal value; the premium is a separate charge on profits.', 'Added the premium to the transfer.', 'Only the capital leaving the company needs replacing.'),
  (co) => item(`The rules on reduction of share capital apply to the Capital Redemption Reserve of ${co} as if it were paid-up share capital.`, true, 'Section 55 applies those rules to the reserve as if it were paid-up share capital, apart from the bonus use.', 'Thought it behaves like any other reserve.', 'That treatment is what stops the amount being paid out.'),
];

export const tfCrrTemplate = tfTemplate({
  id: 'A23.tf-crr',
  conceptId: 'c4',
  difficulty: 'medium',
  items: crrItems,
  hints: ['Where may the reserve come from?', 'What is the only thing it may be used for?'],
  judge: [
    [/write off accumulated trading losses/, false],
    [/to issue fully paid bonus shares/, true],
    [/by debiting Capital Reserve/, false],
    [/by debiting General Reserve/, true],
    [/includes the premium payable/, false],
    [/as if it were paid-up share capital/, true],
  ],
});

// ---------------------------------------------------------------- tf: partly paid (c8)

const partItems: ((co: string) => TfItem)[] = [
  (co) => item(`If ${co} decides to redeem partly called-up preference shares, the final call must be made and received first.`, true, 'Only fully paid shares can be redeemed, so the final call comes first.', 'Thought the unpaid part can simply be deducted from the repayment.', 'Section 55 requires the shares to be fully paid before redemption.'),
  (co) => item(`The balance on preference shares forfeited by ${co} can be transferred to Capital Redemption Reserve.`, false, 'The balance is not a divisible profit; when the shares will not be re-issued it goes to Capital Reserve.', 'Treated the forfeiture balance as a free profit.', 'It is a capital profit and cannot be used for the reserve.'),
  (co) => item(`When ${co} forfeits some preference shares before redemption, the number of shares redeemed falls by the number forfeited.`, true, 'Forfeited shares are cancelled, so they are not redeemed.', 'Thought forfeited shares are still redeemed.', 'Once cancelled, they carry no right to repayment.'),
  (co) => item(`The balance on preference shares forfeited by ${co}, not to be re-issued, is transferred to General Reserve.`, false, 'It is transferred to Capital Reserve, because it is a capital profit.', 'Treated it as a revenue profit.', 'It arises from a dealing in share capital.'),
  (co) => item(`${co} has both fully paid and partly paid preference shares, and it redeems only the fully paid ones.`, true, 'Partly paid shares cannot be redeemed, so only the fully paid ones are, and the others stay as they are.', 'Thought both classes must be redeemed together.', 'Only fully paid shares meet the condition.'),
  (co) => item(`When a holder of ${co} has not paid a call, the shares can still be redeemed by paying the holder the amount already paid in.`, false, 'Shares must be fully paid before redemption, so the arrears must be received or the shares forfeited.', 'Thought arrears can be netted off on redemption.', 'Section 55 allows no redemption of shares that are not fully paid.'),
];

export const tfPartlyPaidTemplate = tfTemplate({
  id: 'A23.tf-partly-paid',
  conceptId: 'c8',
  difficulty: 'medium',
  items: partItems,
  conventions: [MIXED],
  hints: ['Is the share fully paid at redemption?', 'What kind of gain is a forfeiture balance?'],
  judge: [
    [/final call must be made and received first/, true],
    [/transferred to Capital Redemption Reserve/, false],
    [/number of shares redeemed falls/, true],
    [/transferred to General Reserve/, false],
    [/redeems only the fully paid ones/, true],
    [/by paying the holder the amount already paid in/, false],
  ],
});

// ---------------------------------------------------------------- mcq: source of CRR (c4)

const DIVISIBLE = ['General Reserve', 'Profit and Loss Account (credit balance)', 'Dividend Equalisation Reserve'] as const;

export const mcqCrrSourceTemplate: Template<McqQuestion> = {
  ...mcqMeta('A23.mcq-crr-source', 'c4', 'easy'),
  generate(rng) {
    const company = pickCompany(rng);
    const correct = rng.pick(DIVISIBLE);
    return mcqBody(rng, {
      prompt: rich(`Which of these balances of ${company} can be debited to create Capital Redemption Reserve?`),
      conventions: ['Only divisible profits may be used.'],
      hints: ['Ask whether the balance could otherwise have been paid as dividend.'],
      working: [{ title: 'Test each balance', text: `${correct} is available for dividend, so it counts as divisible profit.` }],
      explanation: `${correct} is a divisible profit. The other balances are capital in nature or are owed to someone.`,
      correct,
      errors: [
        err('Securities Premium Account', 'Used securities premium.', 'Its uses are fixed by Section 52, and this is not one of them.', true),
        err('Capital Reserve', 'Used capital reserve.', 'A capital reserve is not available for dividend.'),
        err('Revaluation Reserve', 'Used a revaluation reserve.', 'A revaluation gain is unrealised and is not divisible.'),
        err('Share Forfeiture Account', 'Used the forfeiture balance.', 'It is a capital item, not divisible profit.'),
        err('Unclaimed Dividend Account', 'Used unclaimed dividend.', 'That is a liability to shareholders, not a profit.'),
      ],
    });
  },
  verify(q) {
    return (DIVISIBLE as readonly string[]).includes(answerText(q)) && q.options.filter((o) => (DIVISIBLE as readonly string[]).includes(o.text)).length === 1;
  },
};

// ---------------------------------------------------------------- mcq: permitted source (c3)

const SOURCES = ['Proceeds of a fresh issue of equity shares', 'Proceeds of a fresh issue of preference shares'] as const;

export const mcqPermittedSourceTemplate: Template<McqQuestion> = {
  ...mcqMeta('A23.mcq-permitted-source', 'c3', 'easy'),
  generate(rng) {
    const company = pickCompany(rng);
    const correct = rng.pick(SOURCES);
    return mcqBody(rng, {
      prompt: rich(`${company} needs a source for redeeming its preference shares. Which of these does Section 55 permit?`),
      conventions: [],
      hints: ['Section 55 names divisible profits and one other source.'],
      working: [{ title: 'Apply Section 55', text: 'Redemption is out of divisible profits or the proceeds of a fresh issue of shares.' }],
      explanation: `${correct} replaces the capital redeemed with new capital. Borrowed money and non-divisible reserves do not.`,
      correct,
      errors: [
        err('Proceeds of an issue of debentures', 'Used debenture money.', 'Debentures are borrowings, so they do not replace share capital.', true),
        err('A term loan from a bank', 'Used a bank loan.', 'A loan is a liability, not a fresh issue of shares.'),
        err('Public deposits', 'Used public deposits.', 'Deposits are a liability, not a fresh issue of shares.'),
        err('Revaluation Reserve', 'Used a revaluation reserve.', 'It is neither divisible profit nor the proceeds of an issue.'),
      ],
    });
  },
  verify(q) {
    return (SOURCES as readonly string[]).includes(answerText(q)) && q.options.filter((o) => (SOURCES as readonly string[]).includes(o.text)).length === 1;
  },
};

// ---------------------------------------------------------------- mcq: CRR figure (c5)

export const mcqCrrFigureTemplate: Template<McqQuestion> = {
  ...mcqMeta('A23.mcq-crr-figure', 'c5', 'medium'),
  generate(rng) {
    const company = pickCompany(rng);
    const p = pickPref(rng);
    const f = pickFresh(rng, p, rng.int(2, 6));
    const nominal = nominalOf(p);
    const proceeds = freshCapital(f);
    const received = f.n * f.premium;
    const answer = nominal - proceeds;
    const values = [nominal - proceeds - received, payableOf(p) - proceeds, nominal, answer];
    if (new Set(values).size < 4 || values.some((v) => v <= 0)) return null;
    const pool: CommonError<string>[] = [
      err(rupees(nominal - proceeds - received), 'Counted the securities premium received as proceeds.', 'Only the amount credited to share capital is proceeds.', true),
      err(rupees(payableOf(p) - proceeds), 'Started from the amount payable, premium included.', 'The reserve is worked from nominal value.'),
      err(rupees(nominal), 'Ignored the fresh issue.', 'The proceeds reduce the transfer.'),
    ];
    return mcqBody(rng, {
      prompt: rich(`${company} redeems its ${prefWords(p)}, ${atWords(p)}, and issues equity shares for the purpose. What amount goes to Capital Redemption Reserve?`, [
        factsTable([...prefRows(p), ['Equity shares issued', grouped(f.n)], ['Face value per equity share', rupees(f.face)], ['Premium per equity share', rupees(f.premium)]]),
      ]),
      conventions: [S133, PROCEEDS, PROFITS_OK],
      hints: ['Transfer = nominal value less proceeds.', 'Proceeds are at face value.'],
      working: [
        { title: 'Proceeds', text: `${grouped(f.n)} × ${rupees(f.face)} = ${rupees(proceeds)}` },
        { title: 'Transfer', text: `${rupees(nominal)} - ${rupees(proceeds)} = ${rupees(answer)}` },
      ],
      explanation: `The transfer is ${rupees(nominal)} less ${rupees(proceeds)} of proceeds, which is ${rupees(answer)}.`,
      correct: rupees(answer),
      errors: pool,
    });
  },
  verify(q) {
    const f = details(q);
    const { nominal } = readPref(f);
    return answerText(q) === rupees(nominal - f('Equity shares issued') * f('Face value per equity'));
  },
};

// ---------------------------------------------------------------- mcq: securities premium (c6)

const PROVIDE = 'Providing for the premium payable on redemption of its preference shares';
const NOT_52 = 'Paying a dividend to equity shareholders';

export const mcqPremiumUseTemplate: Template<McqQuestion> = {
  ...mcqMeta('A23.mcq-premium-use', 'c6', 'medium'),
  generate(rng) {
    const company = pickCompany(rng);
    const classed = rng.bool();
    const shared: CommonError<string>[] = [
      err('Issuing fully paid bonus equity shares to its members', 'Thought bonus shares cannot come from securities premium.', 'Section 52 allows this use.'),
      err('Writing off the expenses of an issue of its equity shares', 'Thought issue expenses cannot be written off.', 'Section 52 allows this use.'),
      err('Buying its own shares', 'Thought a purchase of own shares is barred.', 'Section 52 allows this use.'),
    ];
    const first = shared[0] as CommonError<string>;
    return mcqBody(rng, {
      prompt: rich(
        classed
          ? `${company} is in the prescribed class whose financial statements comply with the Accounting Standards under Section 133, and its preference shares were issued after the Companies Act, 2013 came into force. For which of these may it not use its Securities Premium Account?`
          : `For which of these may ${company} not use its Securities Premium Account, whatever its class of company?`,
      ),
      conventions: classed ? [] : ['Section 52 lists the permitted uses of securities premium.'],
      hints: ['Recall the uses listed in Section 52.', ...(classed ? ['Which use listed here is closed to this class of company?'] : [])],
      working: [{ title: 'Apply Section 52', text: classed ? 'This class of company cannot use securities premium to provide for premium on redemption or to write off preliminary expenses.' : 'Paying a dividend is not among the uses in Section 52.' }],
      explanation: classed ? 'This class of company must provide the premium on redemption out of profits.' : 'Securities premium is not a free reserve, so it cannot pay a dividend.',
      correct: classed ? PROVIDE : NOT_52,
      errors: [{ ...first, key: true }, ...shared.slice(1)],
    });
  },
  verify(q) {
    return answerText(q) === (q.prompt.text.includes('prescribed class') ? PROVIDE : NOT_52) && q.options.filter((o) => o.text === PROVIDE || o.text === NOT_52).length === 1;
  },
};

// ---------------------------------------------------------------- long

export const longPurposeTemplate = longTemplate({
  id: 'A23.long-purpose',
  conceptId: 'c1',
  difficulty: 'easy',
  prompts: [
    (co) => `The board of ${co} is considering an issue of redeemable preference shares. Explain four reasons a company may issue them.`,
    (co) => `Why might ${co} choose to issue redeemable preference shares? Give four reasons.`,
  ],
  steps: [
    'Raising finance: redeemable preference shares are a proper way of raising money when the primary market is dull.',
    'Attracting investors: where shares are not traded on a stock exchange, investors may accept them because the company will repay them.',
    'Surplus funds: the shares can be redeemed when capital is in surplus and cannot be used profitably in the business.',
    'No fixed burden in a loss: no dividend need be paid if there is a loss or no profit, whereas interest on debentures is payable even then.',
  ],
  checks: [/^Raising finance: .*dull/, /^Attracting investors: .*stock exchange/, /^Surplus funds: .*surplus/, /^No fixed burden in a loss: .*interest on debentures/],
  hints: ['Think about the market, the investor, surplus cash and years of loss.'],
  working: 'Name each reason, then say in a line how it helps.',
  explanation: 'Redeemable preference shares raise money in a dull market, reassure investors in unlisted companies, can be repaid from surplus funds, and carry no dividend in a year of loss.',
});

export const longSection55Template = longTemplate({
  id: 'A23.long-section-55',
  conceptId: 'c2',
  difficulty: 'medium',
  prompts: [
    (co) => `The directors of ${co} plan to redeem its preference shares. Explain the conditions of Section 55 of the Companies Act, 2013 they must follow.`,
    (co) => `Explain the main provisions of Section 55 of the Companies Act, 2013 that govern a redemption by ${co}.`,
  ],
  steps: [
    'Authority and period: a company limited by shares may issue such shares if its Articles authorise it, redeemable within a period normally not exceeding 20 years from issue, or longer only for infrastructure projects.',
    'Source of redemption: shares may be redeemed only out of divisible profits or the proceeds of a fresh issue of shares made for the purpose.',
    'Fully paid: no share may be redeemed unless it is fully paid.',
    'Premium: any premium payable is provided before redemption, out of profits for a company in the prescribed class under Section 133, and out of profits or securities premium for other companies.',
    'Capital Redemption Reserve: a sum equal to the nominal amount redeemed out of profits is transferred from divisible profits to this reserve, which may be used only to issue fully paid bonus shares.',
  ],
  checks: [/^Authority and period: .*Articles.*20 years/, /^Source of redemption: .*fresh issue/, /^Fully paid: /, /^Premium: .*Section 133.*securities premium/, /^Capital Redemption Reserve: .*bonus shares/],
  hints: ['Cover authority, source, payment status, premium and the reserve.'],
  working: 'Take each condition in turn and state what it requires.',
  explanation: 'Section 55 protects outsiders by requiring that the capital redeemed is replaced, either by new share capital or by profits locked in a reserve.',
});

export const theoryTemplates: Template[] = [
  tfPurposeTemplate,
  tfSection55Template,
  tfFreshIssueTemplate,
  tfCrrTemplate,
  tfPartlyPaidTemplate,
  mcqCrrSourceTemplate,
  mcqPermittedSourceTemplate,
  mcqCrrFigureTemplate,
  mcqPremiumUseTemplate,
  longPurposeTemplate,
  longSection55Template,
];
