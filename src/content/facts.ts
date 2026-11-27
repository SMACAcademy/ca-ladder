/**
 * Dated facts: statutory and policy figures that change over time (limits, rates). Content reads
 * them only through `fact(id, on)`, never as literals, so a change in the law is one new entry here.
 * Each entry holds from its `from` date (inclusive) until the next entry's.
 *
 * The first topic that needs another fact adds it here, with a test.
 */
export const FACTS = {
  partnershipMaxPartners: {
    label: 'Association or partnership formed for gain, not registered as a company or formed under another law: most persons allowed (Companies Act, 2013, Section 464, with the number prescribed by rule)',
    unit: 'persons',
    entries: [{ from: '2014-04-01', value: 50 }],
  },
  smallCompanyPaidUpMaxCrore: {
    label: 'Small company: paid-up share capital not exceeding',
    unit: '₹ crore',
    entries: [
      { from: '2014-04-01', value: 2 },
      { from: '2022-09-15', value: 4 },
      { from: '2025-12-01', value: 10 },
    ],
  },
  smallCompanyTurnoverMaxCrore: {
    label: 'Small company: turnover not exceeding',
    unit: '₹ crore',
    entries: [
      { from: '2014-04-01', value: 20 },
      { from: '2022-09-15', value: 40 },
      { from: '2025-12-01', value: 100 },
    ],
  },
  mpcMembers: {
    label: 'Monetary Policy Committee of the RBI: number of members',
    unit: 'members',
    entries: [{ from: '2016-06-27', value: 6 }],
  },
  mpcGovernmentAppointees: {
    label: 'Monetary Policy Committee of the RBI: members appointed by the Central Government',
    unit: 'members',
    entries: [{ from: '2016-06-27', value: 3 }],
  },
  inflationTargetCpiPct: {
    label: 'Inflation target (consumer price index, combined) set by the Central Government in consultation with the RBI for five years at a time: first notified from 5 August 2016, renotified for 1 April 2021 to 31 March 2026 and for 1 April 2026 to 31 March 2031',
    unit: '%',
    entries: [
      { from: '2016-08-05', value: 4 },
      { from: '2021-04-01', value: 4 },
      { from: '2026-04-01', value: 4 },
    ],
  },
  inflationUpperTolerancePct: {
    label: 'Inflation target: upper tolerance level; notified with the target for each five-year period',
    unit: '%',
    entries: [
      { from: '2016-08-05', value: 6 },
      { from: '2021-04-01', value: 6 },
      { from: '2026-04-01', value: 6 },
    ],
  },
  inflationLowerTolerancePct: {
    label: 'Inflation target: lower tolerance level; notified with the target for each five-year period',
    unit: '%',
    entries: [
      { from: '2016-08-05', value: 2 },
      { from: '2021-04-01', value: 2 },
      { from: '2026-04-01', value: 2 },
    ],
  },
  tableFCallsInArrearsMaxPct: {
    label: 'Table F (Companies Act, 2013): interest on calls in arrears, a year, not exceeding',
    unit: '%',
    entries: [{ from: '2014-04-01', value: 10 }],
  },
  tableFCallsInAdvanceMaxPct: {
    label: 'Table F (Companies Act, 2013): interest on calls in advance, a year, not exceeding',
    unit: '%',
    entries: [{ from: '2014-04-01', value: 12 }],
  },
  llpResidentMinDays: {
    label: 'Limited Liability Partnership Act, 2008, Section 7(1), Explanation: stay in India during the financial year that makes a person resident in India, not less than',
    unit: 'days',
    entries: [{ from: '2022-04-01', value: 120 }],
  },
  smallLlpContributionMaxLakh: {
    label: 'Small limited liability partnership, Section 2(1)(ta): contribution not exceeding (no higher amount prescribed so far)',
    unit: '₹ lakh',
    entries: [{ from: '2022-04-01', value: 25 }],
  },
  smallLlpTurnoverMaxLakh: {
    label: 'Small limited liability partnership, Section 2(1)(ta): turnover not exceeding (no higher amount prescribed so far)',
    unit: '₹ lakh',
    entries: [{ from: '2022-04-01', value: 40 }],
  },
  chequeValidityMonths: {
    label: 'Cheque: period of validity from its date set by the RBI for cheques dated on or after 1 April 2012 (Section 138 of the Negotiable Instruments Act, 1881 takes six months or the period of validity, whichever is earlier)',
    unit: 'months',
    entries: [{ from: '2012-04-01', value: 3 }],
  },
  fdiListedStakeMinPct: {
    label: 'Foreign Exchange Management (Non-debt Instruments) Rules, 2019: share of the post-issue paid-up equity capital, on a fully diluted basis, of a listed Indian company at or above which an investment by a person resident outside India is foreign direct investment; below it the investment is foreign portfolio investment',
    unit: '%',
    entries: [{ from: '2019-10-17', value: 10 }],
  },
  indiaServicesGvaSharePct: {
    label: 'India: services (tertiary sector) as a share of gross value added at current prices, 2025-26. 56.4 is the First Advance Estimate on base 2011-12, as reported in the Economic Survey 2025-26 (29 January 2026). 54.3 is the Provisional Estimate on the new base 2022-23 (MoSPI, 5 June 2026), 1,70,84,704 of 3,14,86,840 crore, which replaces it',
    unit: '%',
    entries: [
      { from: '2026-01-29', value: 56.4 },
      { from: '2026-06-05', value: 54.3 },
    ],
  },
  indiaAgricultureWorkforcePct: {
    label: 'India: share of workers aged 15 and above in agriculture, January to December 2025, Periodic Labour Force Survey Annual Report 2025 (released March 2026)',
    unit: '%',
    entries: [{ from: '2026-03-27', value: 43 }],
  },
  indiaInnovationRank: {
    label: 'India: rank in the Global Innovation Index; each entry takes effect on the day that year’s index was published',
    unit: 'rank',
    entries: [
      { from: '2015-09-17', value: 81 },
      { from: '2022-09-29', value: 40 },
      { from: '2025-09-16', value: 38 },
      { from: '2026-09-29', value: 38 },
    ],
  },
  indiaDoingBusinessRank: {
    label: 'India: rank in the World Bank Doing Business report, by the day each report was published; the 2020 report was the last, and the series was discontinued on 16 September 2021',
    unit: 'rank',
    entries: [
      { from: '2018-10-31', value: 77 },
      { from: '2019-10-24', value: 63 },
    ],
  },
  drrAdequacyPct: {
    label: 'Companies (Share Capital and Debentures) Rules, 2014, rule 18(7)(b): Debenture Redemption Reserve for an unlisted company other than an AIFI, banking company, NBFC or housing finance company, as a share of the value of debentures outstanding (rule as substituted on 16 August 2019)',
    unit: '%',
    entries: [{ from: '2019-08-16', value: 10 }],
  },
  drrInvestmentPct: {
    label: 'Companies (Share Capital and Debentures) Rules, 2014, rule 18(7)(b): sum to be invested or deposited by 30 April, as a share of debentures maturing during the year ending on the next 31 March (rule as substituted on 16 August 2019; since the amendment of 5 June 2020 it covers a listed company on a public issue and an unlisted company other than an AIFI, banking company, NBFC or housing finance company)',
    unit: '%',
    entries: [{ from: '2019-08-16', value: 15 }],
  },
  mspCostMultiple: {
    label: 'Minimum Support Price: least multiple of the all-India weighted average cost of production, applied from the kharif season of 2018-19',
    unit: 'times',
    entries: [{ from: '2018-07-04', value: 1.5 }],
  },
} satisfies Record<string, { label: string; unit: string; entries: { from: string; value: number }[] }>;

export type FactId = keyof typeof FACTS;
export type FactValue = number;

const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** True when `on` is a real calendar date written YYYY-MM-DD. */
function isDay(on: string): boolean {
  const m = DAY.exec(on);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === on;
}

/**
 * The entry of fact `id` in force on `on` ('YYYY-MM-DD'): its value and the date it took effect.
 * Throws for an unknown id, a date not written YYYY-MM-DD, or a date before the first entry.
 */
export function factEntry(id: FactId, on: string): { from: string; value: FactValue } {
  // Own keys only, so an inherited name such as 'constructor' is unknown too.
  if (!Object.hasOwn(FACTS, id)) throw new Error(`Unknown fact '${id}'`);
  const known = FACTS[id];
  if (!isDay(on)) throw new Error(`Fact '${id}': the date must be written YYYY-MM-DD, got '${on}'`);
  let found: { from: string; value: FactValue } | undefined;
  for (const entry of known.entries) if (entry.from <= on) found = entry;
  if (!found) throw new Error(`Fact '${id}' has no value before ${known.entries[0]?.from ?? 'its first entry'} (asked for ${on})`);
  return { from: found.from, value: found.value };
}

/** The value of fact `id` in force on `on` ('YYYY-MM-DD'). Throws as `factEntry` does. */
export function fact(id: FactId, on: string): FactValue {
  return factEntry(id, on).value;
}
