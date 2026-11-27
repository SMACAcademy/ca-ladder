/**
 * Examiner probe for E23, for seeds 1000 to 1400. The numeric items are recomputed from the printed
 * prompt with plain arithmetic, and each wrong option is matched to its named slip. The recognition
 * banks are forced through every item, so a bank entry that never appears fails. The dated figures
 * are checked against the source numbers recorded here, and the overtaken figures must not return.
 */
import { describe, expect, it } from 'vitest';
import { fact, factEntry } from '@/content/facts';
import { pack } from '@/content/E/E23.pack';
import type { McqQuestion, Question } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/E/E23';
import { COLONIAL_CASES, COLONIAL_STATEMENTS, CONTROL_CASES, CONTROL_STATEMENTS, EARLY_TF, PLANNING_STATEMENTS } from '@/generators/E/E23.history';
import { CRISIS_CASES, EARLY_REFORM_CASES, REFORM_AREAS, REFORM_KINDS, REFORM_TERMS } from '@/generators/E/E23.reform';
import { FIGURES, FIGURES_ON, plainAsk } from '@/generators/E/E23.shared';
import { NITI_STATEMENTS, RECORD_CASES, SCHEME_TERMS, SECTOR_CASES, SECTOR_TF } from '@/generators/E/E23.today';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const byId = (id: string) => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(id);
  return t;
};
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question;
const mcq = (id: string, seed: number) => build(id, seed) as McqQuestion;
const textOf = (q: McqQuestion, value: string) => q.options.find((o) => o.id === value)?.text ?? '';
const rupeeValue = (s: string) => Number(s.replace(/[^\d]/g, ''));
const stems = (id: string) => new Set(SEEDS.map((s) => build(id, s).prompt.text));
const words = (q: Question) => JSON.stringify(q);

describe('E23 probe: dated figures against their sources', () => {
  it('services 54.3% is the new-series share, and 56.4% the old-series one', () => {
    expect(Math.round((1_70_84_704 / 3_14_86_840) * 1000) / 10).toBe(54.3);
    expect(Math.round((1_82_39_719 / 3_23_47_873) * 1000) / 10).toBe(56.4);
    expect(factEntry('indiaServicesGvaSharePct', FIGURES_ON)).toEqual({ from: '2026-06-05', value: 54.3 });
  });

  it('the innovation rank is that of the latest index, and its year is printed', () => {
    expect(factEntry('indiaInnovationRank', FIGURES_ON)).toEqual({ from: '2026-09-29', value: 38 });
    expect(FIGURES.innovationYear).toBe('2026');
    expect(fact('indiaAgricultureWorkforcePct', FIGURES_ON)).toBe(43);
  });
});

describe('E23 probe: numeric items from the printed prompt', () => {
  it('MSP: the answer and each slip come from the printed multiple and cost', () => {
    const seen = SEEDS.map((s) => mcq('E23.sector-reasoning', s)).filter((q) => q.prompt.text.includes('Minimum Support Price'));
    expect(seen.length).toBeGreaterThan(0);
    for (const q of seen) {
      const m = /no less than ([\d.]+) times.*₹ ([\d,]+) a quintal/.exec(q.prompt.text);
      expect(m).not.toBeNull();
      const multiple = Number(m?.[1]);
      const cost = rupeeValue(m?.[2] ?? '');
      expect(q.prompt.text).toContain('at exactly that multiple');
      expect(rupeeValue(textOf(q, q.answer))).toBe(cost * multiple);
      for (const e of q.errors) {
        const v = rupeeValue(textOf(q, e.value));
        if (e.mistake.startsWith('Stopped')) expect(v).toBe(cost);
        else if (e.mistake.startsWith('Added')) expect(v).toBe(cost + cost * multiple);
        else if (e.mistake.startsWith('Divided')) expect(v).toBe(cost / multiple);
        else throw new Error(e.mistake);
      }
    }
  });

  it('Doing Business: the change and each slip come from the two printed ranks', () => {
    const seen = SEEDS.map((s) => mcq('E23.sector-reasoning', s)).filter((q) => q.prompt.text.includes('Doing Business'));
    expect(seen.length).toBeGreaterThan(0);
    for (const q of seen) {
      const m = /ranked (\d+) in the Doing Business report of 2019 and (\d+) in the report/.exec(q.prompt.text);
      const before = Number(m?.[1]);
      const after = Number(m?.[2]);
      const places = (v: string) => Number(/(\d+) places/.exec(textOf(q, v))?.[1]);
      expect(textOf(q, q.answer)).toBe(`A rise of ${before - after} places`);
      for (const e of q.errors) {
        if (e.mistake.startsWith('Added')) expect(places(e.value)).toBe(before + after);
        else if (e.mistake.startsWith('Took the new rank')) expect(places(e.value)).toBe(after);
        else expect(textOf(q, e.value)).toBe(`A fall of ${before - after} places`);
      }
    }
  });

  it('the figures in the sector and innovation prompts carry their dates', () => {
    const texts = [...stems('E23.sector-reasoning')].join('\n');
    expect(texts).toContain(`${FIGURES.servicesShare}%`);
    expect(texts).toContain(FIGURES.servicesAsOf);
    expect(texts).toContain(`index of ${FIGURES.innovationYear} (published ${FIGURES.innovationAsOf})`);
  });
});

describe('E23 probe: every bank item appears', () => {
  const fixed: [string, { prompt: string }[]][] = [
    ['E23.colonial-reasoning', COLONIAL_CASES],
    ['E23.control-era-reasoning', CONTROL_CASES],
    ['E23.early-reform-reasoning', EARLY_REFORM_CASES],
    ['E23.crisis-reasoning', CRISIS_CASES],
    ['E23.record-reasoning', RECORD_CASES],
    ['E23.sector-reasoning', SECTOR_CASES],
  ];
  it.each(fixed)('%s', (id, items) => {
    const seen = stems(id);
    for (const item of items) expect(seen.has(item.prompt), item.prompt).toBe(true);
  });

  it('statements, sides, areas and terms are all reached', () => {
    const all = (id: string) => SEEDS.map((s) => words(build(id, s))).join(' ');
    const check = (id: string, texts: string[]) => {
      const blob = all(id);
      for (const t of texts) expect(blob, t).toContain(JSON.stringify(t).slice(1, -1));
    };
    check('E23.tf-early-economy', EARLY_TF.map((s) => s.text));
    check('E23.colonial-statements', COLONIAL_STATEMENTS.map((s) => s.text));
    check('E23.planning-statements', PLANNING_STATEMENTS.map((s) => s.text));
    check('E23.green-control-statements', CONTROL_STATEMENTS.map((s) => s.text));
    check('E23.niti-statements', NITI_STATEMENTS.map((s) => s.text));
    check('E23.tf-sectors', SECTOR_TF.map((s) => s.text));
    check('E23.stabilise-or-structure', REFORM_KINDS.map((s) => s.text));
    check('E23.reform-area', REFORM_AREAS.flatMap((c) => c.scenes));
    check('E23.reform-terms', REFORM_TERMS.map((t) => t.definition));
    check('E23.scheme-aims', SCHEME_TERMS.map((t) => t.definition));
  });
});

describe('E23 probe: wording and overtaken points', () => {
  it('turns the stiff term prompt into the plain one, and no stiff prompt survives', () => {
    expect(plainAsk('Which of these describes the term of the 1991 reforms “Disinvestment”?')).toBe('Which of these describes “Disinvestment”?');
    for (const t of templates) {
      for (const seed of SEEDS.slice(0, 120)) expect(build(t.id, seed).prompt.text).not.toMatch(/describes the .* “/);
    }
  });

  it('the 1994 agreement is worded as an end to financing by money creation, not a nil fiscal deficit', () => {
    const text = JSON.stringify(pack.lesson);
    expect(text).toContain('phase out, by 1997-98');
    expect(text).not.toMatch(/deficit[^.]{0,40}\bnil\b/);
  });

  it('prints no overtaken figure in any question or in the pack', () => {
    const stale = /56\.4|First Advance|index of 2025|4 per cent to 74|\b74%|prohibited|1,333|fixed at 1\.5/;
    expect(JSON.stringify(pack)).not.toMatch(stale);
    for (const t of templates) {
      for (const seed of SEEDS) expect(words(build(t.id, seed)), t.id).not.toMatch(stale);
    }
  });
});
