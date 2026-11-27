import { describe, expect, it } from 'vitest';
import { FACTS, fact, factEntry, type FactId } from '@/content/facts';

describe('fact', () => {
  it('gives the most persons allowed in a partnership, prescribed from 1 April 2014', () => {
    expect(factEntry('partnershipMaxPartners', '2026-10-30')).toEqual({ from: '2014-04-01', value: 50 });
    expect(() => fact('partnershipMaxPartners', '2014-03-31')).toThrow(/before/);
  });

  it('gives the value in force on a date', () => {
    expect(fact('smallCompanyPaidUpMaxCrore', '2026-01-10')).toBe(10);
    expect(fact('smallCompanyPaidUpMaxCrore', '2025-11-30')).toBe(4);
    expect(fact('smallCompanyPaidUpMaxCrore', '2025-12-01')).toBe(10);
    expect(fact('smallCompanyPaidUpMaxCrore', '2014-04-01')).toBe(2);
    expect(fact('smallCompanyTurnoverMaxCrore', '2026-01-10')).toBe(100);
    expect(fact('smallCompanyTurnoverMaxCrore', '2022-09-14')).toBe(20);
    expect(fact('smallCompanyTurnoverMaxCrore', '2022-09-15')).toBe(40);
  });

  it('gives the Monetary Policy Committee and inflation-target figures with their dates', () => {
    expect(factEntry('mpcMembers', '2026-10-24')).toEqual({ from: '2016-06-27', value: 6 });
    expect(factEntry('mpcGovernmentAppointees', '2026-10-24')).toEqual({ from: '2016-06-27', value: 3 });
    expect(() => fact('mpcMembers', '2016-06-26')).toThrow(/before/);
    expect(factEntry('inflationTargetCpiPct', '2021-03-31')).toEqual({ from: '2016-08-05', value: 4 });
    expect(factEntry('inflationTargetCpiPct', '2021-04-01')).toEqual({ from: '2021-04-01', value: 4 });
    expect(factEntry('inflationTargetCpiPct', '2026-03-31')).toEqual({ from: '2021-04-01', value: 4 });
    // Renotified on 25 March 2026 for 1 April 2026 to 31 March 2031, target and band unchanged.
    expect(factEntry('inflationTargetCpiPct', '2026-10-24')).toEqual({ from: '2026-04-01', value: 4 });
    expect(factEntry('inflationUpperTolerancePct', '2026-10-24')).toEqual({ from: '2026-04-01', value: 6 });
    expect(factEntry('inflationLowerTolerancePct', '2026-10-24')).toEqual({ from: '2026-04-01', value: 2 });
    expect(fact('inflationUpperTolerancePct', '2021-04-01')).toBe(6);
    expect(fact('inflationLowerTolerancePct', '2021-04-01')).toBe(2);
    expect(() => fact('inflationTargetCpiPct', '2016-08-04')).toThrow(/before/);
  });

  it('gives the Table F interest ceilings on calls in arrears and in advance', () => {
    expect(fact('tableFCallsInArrearsMaxPct', '2026-04-01')).toBe(10);
    expect(fact('tableFCallsInAdvanceMaxPct', '2026-04-01')).toBe(12);
    expect(factEntry('tableFCallsInArrearsMaxPct', '2025-07-01')).toEqual({ from: '2014-04-01', value: 10 });
    expect(() => fact('tableFCallsInAdvanceMaxPct', '2014-03-31')).toThrow(/before/);
  });

  it('gives the LLP figures with their dates', () => {
    expect(factEntry('llpResidentMinDays', '2027-01-03')).toEqual({ from: '2022-04-01', value: 120 });
    expect(factEntry('smallLlpContributionMaxLakh', '2027-01-03')).toEqual({ from: '2022-04-01', value: 25 });
    expect(factEntry('smallLlpTurnoverMaxLakh', '2027-01-03')).toEqual({ from: '2022-04-01', value: 40 });
    expect(() => fact('smallLlpTurnoverMaxLakh', '2022-03-31')).toThrow(/before/);
  });

  it('gives the debenture redemption figures of rule 18(7) with their date', () => {
    expect(factEntry('drrAdequacyPct', '2026-11-02')).toEqual({ from: '2019-08-16', value: 10 });
    expect(factEntry('drrInvestmentPct', '2026-11-02')).toEqual({ from: '2019-08-16', value: 15 });
    expect(() => fact('drrAdequacyPct', '2019-08-15')).toThrow(/before/);
    expect(() => fact('drrInvestmentPct', '2019-08-15')).toThrow(/before/);
  });

  it('names the date the value took effect', () => {
    expect(factEntry('smallCompanyTurnoverMaxCrore', '2026-10-24')).toEqual({ from: '2025-12-01', value: 100 });
  });

  it('throws for an unknown id, a date before the first entry or a date not written YYYY-MM-DD', () => {
    expect(() => fact('noSuchFact' as FactId, '2026-01-10')).toThrow(/noSuchFact/);
    for (const inherited of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(() => fact(inherited as FactId, '2026-01-10')).toThrow(`Unknown fact '${inherited}'`);
    }
    expect(() => fact('smallCompanyPaidUpMaxCrore', '2014-03-31')).toThrow(/before/);
    expect(() => fact('smallCompanyPaidUpMaxCrore', '10/01/2026')).toThrow(/YYYY-MM-DD/);
    expect(() => fact('smallCompanyPaidUpMaxCrore', '2026-13-01')).toThrow(/YYYY-MM-DD/);
  });

  it('keeps every fact labelled, with entries in ascending date order', () => {
    for (const [id, f] of Object.entries(FACTS)) {
      expect(f.label.length, id).toBeGreaterThan(0);
      expect(f.unit.length, id).toBeGreaterThan(0);
      expect(f.entries.length, id).toBeGreaterThan(0);
      for (const e of f.entries) expect(e.from, id).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      const dates = f.entries.map((e) => e.from);
      expect(dates, id).toEqual([...dates].sort());
      expect(new Set(dates).size, id).toBe(dates.length);
    }
  });
});

describe('Negotiable Instruments Act facts', () => {
  it('gives the cheque validity set by the RBI with its date', () => {
    expect(factEntry('chequeValidityMonths', '2026-10-30')).toEqual({ from: '2012-04-01', value: 3 });
    expect(() => fact('chequeValidityMonths', '2012-03-31')).toThrow(/before/);
  });
});

describe('Foreign investment facts', () => {
  it('gives the listed-company stake that divides direct from portfolio investment, with its date', () => {
    expect(factEntry('fdiListedStakeMinPct', '2026-10-30')).toEqual({ from: '2019-10-17', value: 10 });
    expect(() => fact('fdiListedStakeMinPct', '2019-10-16')).toThrow(/before/);
  });
});

describe('Indian economy facts', () => {
  it('gives the sector and workforce shares with the dates of their sources', () => {
    expect(factEntry('indiaServicesGvaSharePct', '2026-10-30')).toEqual({ from: '2026-06-05', value: 54.3 });
    expect(fact('indiaServicesGvaSharePct', '2026-06-04')).toBe(56.4);
    expect(factEntry('indiaAgricultureWorkforcePct', '2026-10-30')).toEqual({ from: '2026-03-27', value: 43 });
    expect(() => fact('indiaServicesGvaSharePct', '2026-01-28')).toThrow(/before/);
  });

  it('gives the two rankings by the date each was published', () => {
    expect(fact('indiaInnovationRank', '2015-12-31')).toBe(81);
    expect(fact('indiaInnovationRank', '2022-12-31')).toBe(40);
    expect(factEntry('indiaInnovationRank', '2026-10-30')).toEqual({ from: '2026-09-29', value: 38 });
    expect(factEntry('indiaInnovationRank', '2026-09-28')).toEqual({ from: '2025-09-16', value: 38 });
    expect(fact('indiaDoingBusinessRank', '2019-01-01')).toBe(77);
    expect(factEntry('indiaDoingBusinessRank', '2026-10-30')).toEqual({ from: '2019-10-24', value: 63 });
  });

  it('gives the Minimum Support Price multiple with its date', () => {
    expect(factEntry('mspCostMultiple', '2026-10-30')).toEqual({ from: '2018-07-04', value: 1.5 });
    expect(() => fact('mspCostMultiple', '2018-07-03')).toThrow(/before/);
  });
});
