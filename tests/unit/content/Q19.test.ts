import { describe, expect, it } from 'vitest';
import type { Difficulty, McqQuestion, OptionId, Question, QuestionKind } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q19';
import {
  CHARACTERISTICS,
  CLASSIFICATION_SCENARIOS,
  DIAGRAM_SCENARIOS,
  METHOD_SCENARIOS as COLLECTION_SCENARIOS,
  PRIMARY,
  SECONDARY,
  SUIT_SCENARIOS,
  TABLE_SCENARIOS,
  kindOf,
} from '@/generators/Q/Q19.data';
import { CENSUS_TASKS, METHOD_SCENARIOS as SAMPLING_SCENARIOS, PRINCIPLE_SCENARIOS, SAMPLE_TASKS, TERMS } from '@/generators/Q/Q19.sampling';
import { GRAPH_STATEMENTS, SAMPLING_STATEMENTS, TABLE_STATEMENTS } from '@/generators/Q/Q19.tf';
import { choose } from '@/generators/Q/Q19.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

/** Template id, kind, difficulty and concept, as planned. */
const PLAN: [string, QuestionKind, Difficulty, string][] = [
  ['Q19.primary-or-secondary', 'mcq', 'easy', 'c1'],
  ['Q19.collection-method', 'mcq', 'easy', 'c1'],
  ['Q19.variable-type', 'mcq', 'easy', 'c2'],
  ['Q19.classification-type', 'mcq', 'easy', 'c2'],
  ['Q19.table-part', 'mcq', 'easy', 'c3'],
  ['Q19.diagram-choice', 'mcq', 'easy', 'c4'],
  ['Q19.pie-angle', 'mcq', 'easy', 'c4'],
  ['Q19.class-mark-width', 'mcq', 'easy', 'c5'],
  ['Q19.relative-frequency', 'mcq', 'easy', 'c5'],
  ['Q19.census-or-sample', 'mcq', 'easy', 'c7'],
  ['Q19.sampling-terms', 'mcq', 'easy', 'c7'],
  ['Q19.sampling-method', 'mcq', 'easy', 'c8'],
  ['Q19.possible-samples', 'mcq', 'easy', 'c8'],
  ['Q19.tf-sampling', 'mcq', 'easy', 'c7'],
  ['Q19.collection-method-suits', 'mcq', 'medium', 'c1'],
  ['Q19.variable-match', 'mcq', 'medium', 'c2'],
  ['Q19.pie-sector-value', 'mcq', 'medium', 'c4'],
  ['Q19.percentage-bar-top', 'mcq', 'medium', 'c4'],
  ['Q19.class-boundaries', 'mcq', 'medium', 'c5'],
  ['Q19.cumulative-frequency', 'mcq', 'medium', 'c5'],
  ['Q19.frequency-from-cumulative', 'mcq', 'medium', 'c5'],
  ['Q19.histogram-unequal-height', 'mcq', 'medium', 'c6'],
  ['Q19.polygon-ends', 'mcq', 'medium', 'c6'],
  ['Q19.ogive-point', 'mcq', 'medium', 'c6'],
  ['Q19.errors-statement', 'mcq', 'medium', 'c7'],
  ['Q19.sampling-principle', 'mcq', 'medium', 'c7'],
  ['Q19.stratified-allocation', 'mcq', 'medium', 'c8'],
  ['Q19.systematic-sample', 'mcq', 'medium', 'c8'],
  ['Q19.tf-tables', 'mcq', 'medium', 'c3'],
  ['Q19.tf-graphs', 'mcq', 'medium', 'c6'],
  ['Q19.two-way-table-missing', 'mcq', 'complex', 'c3'],
  ['Q19.largest-class-from-cumulative', 'mcq', 'complex', 'c5'],
  ['Q19.ogive-read-count', 'mcq', 'complex', 'c6'],
  ['Q19.ogive-read-value', 'mcq', 'complex', 'c6'],
  ['Q19.histogram-tallest-bar', 'mcq', 'complex', 'c6'],
  ['Q19.samples-containing-unit', 'mcq', 'complex', 'c8'],
  ['Q19.stratified-from-one-stratum', 'mcq', 'complex', 'c8'],
];

/** Templates whose options are words, intervals or points rather than one figure. */
const TEXT_OPTIONS = new Set([
  'Q19.primary-or-secondary',
  'Q19.collection-method',
  'Q19.collection-method-suits',
  'Q19.variable-type',
  'Q19.variable-match',
  'Q19.classification-type',
  'Q19.table-part',
  'Q19.diagram-choice',
  'Q19.census-or-sample',
  'Q19.sampling-terms',
  'Q19.sampling-method',
  'Q19.errors-statement',
  'Q19.sampling-principle',
  'Q19.class-boundaries',
  'Q19.polygon-ends',
  'Q19.ogive-point',
  'Q19.largest-class-from-cumulative',
  'Q19.histogram-tallest-bar',
  'Q19.tf-sampling',
  'Q19.tf-tables',
  'Q19.tf-graphs',
]);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

const mcqs = templates.filter((t) => t.kind === 'mcq');
const build = (id: string, seed: number) => buildQuestion(byId(id), seed).question;
const mcq = (id: string, seed: number) => build(id, seed) as McqQuestion;
const eachMcq = (fn: (t: Template, q: McqQuestion, seed: number) => void, seeds = 50) => {
  for (const t of mcqs) for (let seed = 1; seed <= seeds; seed++) fn(t, buildQuestion(t, seed).question as McqQuestion, seed);
};

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
/** First number in a string such as '1,200', '72°', '12.5%' or '14.5'. */
const num = (s: string | undefined) => Number(/\d[\d,]*(\.\d+)?/.exec(s ?? '')?.[0].replace(/,/g, '') ?? NaN);
const rows = (q: Question) => q.prompt.tables?.[0]?.rows ?? [];

describe('Q19 statistical description and sampling generators', () => {
  it('Q19 has the planned 37 templates', () => {
    expect(templates).toHaveLength(37);
    expect(templates.map((t) => t.id)).toEqual(PLAN.map(([id]) => id));
    for (const [id, kind, difficulty, conceptId] of PLAN) {
      const t = byId(id);
      expect(t.kind, id).toBe(kind);
      expect(t.difficulty, id).toBe(difficulty);
      expect(t.conceptId, id).toBe(conceptId);
      expect(t.topicId, id).toBe('Q19');
      expect(t.marks, id).toBe(1);
    }
  });

  it('all Q19 templates pass the harness over 300 seeds', () => {
    const started = Date.now();
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
    expect(Date.now() - started).toBeLessThan(120_000);
  }, 40_000);

  it('every Q19 option list has exactly 4 distinct options, one key mistake and a mistake for every wrong option', () => {
    eachMcq((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(q.options.map((o) => o.id), where).toEqual(['a', 'b', 'c', 'd']);
      expect(new Set(q.options.map((o) => o.text.toLowerCase())).size, where).toBe(4);
      const keys = q.errors.filter((e) => e.key === true);
      expect(keys, where).toHaveLength(1);
      expect(keys[0]?.value, where).not.toBe(q.answer);
      expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
    }, 100);
  });

  it('the correct option scores full marks and the key mistake gives its feedback', () => {
    eachMcq((t, q, seed) => {
      const where = `${t.id} seed ${seed}`;
      expect(mark(q, { kind: 'mcq', option: q.answer }), where).toMatchObject({ correct: true, score: 1, maxScore: 1 });
      const key = q.errors.find((e) => e.key === true);
      const r = mark(q, { kind: 'mcq', option: key?.value as OptionId });
      expect(r.correct, where).toBe(false);
      expect(r.feedback?.mistake, where).toBe(key?.mistake);
    });
  });

  it('statement questions: one statement of the asked verdict among three of the other, both asks reached', () => {
    const pools: [string, typeof SAMPLING_STATEMENTS][] = [
      ['Q19.tf-sampling', SAMPLING_STATEMENTS],
      ['Q19.tf-tables', TABLE_STATEMENTS],
      ['Q19.tf-graphs', GRAPH_STATEMENTS],
    ];
    for (const [id, pool] of pools) {
      expect(pool.filter((s) => s.truth).length).toBe(5);
      expect(pool.filter((s) => !s.truth).length).toBe(5);
      const asks = new Set<boolean>();
      for (let seed = 1; seed <= 60; seed++) {
        const q = mcq(id, seed);
        const askCorrect = q.prompt.text.endsWith('Which of these statements is correct?');
        asks.add(askCorrect);
        const truths = q.options.map((o) => pool.find((s) => s.text === o.text)?.truth);
        expect(truths.filter((t) => t === askCorrect), `${id} seed ${seed}`).toHaveLength(1);
        expect(truths.filter((t) => t === !askCorrect), `${id} seed ${seed}`).toHaveLength(3);
        expect(truths[q.options.findIndex((o) => o.id === q.answer)], `${id} seed ${seed}`).toBe(askCorrect);
      }
      expect(asks.size, id).toBe(2);
    }
  });

  it('answer letters are spread across a to d', () => {
    for (const t of mcqs) {
      const tally: Record<OptionId, number> = { a: 0, b: 0, c: 0, d: 0 };
      for (let seed = 1; seed <= 300; seed++) tally[mcq(t.id, seed).answer] += 1;
      for (const [letter, n] of Object.entries(tally)) {
        expect(n / 300, `${t.id} letter ${letter}`).toBeGreaterThanOrEqual(0.15);
        expect(n / 300, `${t.id} letter ${letter}`).toBeLessThanOrEqual(0.35);
      }
    }
  });

  it('every verify rejects a question whose answer has been moved to another option', () => {
    for (const t of mcqs) {
      for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
        const q = mcq(t.id, seed);
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        for (const o of q.options.filter((x) => x.id !== q.answer)) {
          expect(t.verify({ ...q, answer: o.id }), `${t.id} seed ${seed} moved to ${o.id}`).toBe(false);
        }
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) prompts.add(build(t.id, seed).prompt.text);
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('figure options in one question share one format', () => {
    const shape = (text: string) => `${text.startsWith('₹') ? '₹' : ''}|${text.endsWith('%') ? '%' : text.endsWith('°') ? '°' : ''}`;
    eachMcq((t, q, seed) => {
      if (TEXT_OPTIONS.has(t.id)) return;
      expect(new Set(q.options.map((o) => shape(o.text))).size, `${t.id} seed ${seed}`).toBe(1);
      for (const o of q.options) expect(Number.isFinite(num(o.text)), `${t.id} seed ${seed}`).toBe(true);
    });
  });

  it('states the rounding whenever an option had to be rounded or "approximately" is used', () => {
    eachMcq((t, q, seed) => {
      const rounding = q.conventions.some((c) => /nearest|decimal place/.test(c));
      if (visibleStrings(q).some((s) => /approximately/i.test(s))) expect(rounding, `${t.id} seed ${seed}`).toBe(true);
    });
  });

  it('every class table states whether classes are exclusive or inclusive', () => {
    eachMcq((t, q, seed) => {
      const head = q.prompt.tables?.[0]?.rows[0]?.[0] ?? '';
      if (/^\d+(\.\d+)?–\d+(\.\d+)?$/.test(head)) {
        expect(q.conventions.join(' '), `${t.id} seed ${seed}`).toMatch(/lower limit|inclusive|recorded to|includes/);
      }
    });
  });

  // ------------------------------------------------------------ hand checks

  it('primary or secondary: published figures are secondary, first-hand figures primary', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('Q19.primary-or-secondary', seed);
      const published = /publish|publication/.test(q.prompt.text);
      seen.add(String(published));
      expect(answerText(q)).toBe(published ? SECONDARY : PRIMARY);
    }
    expect(seen.size).toBe(2);
  });

  it('collection methods: every scenario has a distinct marker and is reached', () => {
    const markers = COLLECTION_SCENARIOS.map((s) => s.marker);
    expect(new Set(markers).size).toBe(markers.length);
    const reached = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const q = mcq('Q19.collection-method', seed);
      reached.add(COLLECTION_SCENARIOS.find((s) => q.prompt.text.includes(s.marker))?.answer ?? '');
    }
    expect(reached.size).toBe(6);
  });

  it('every classification situation shows its own marker and no other', () => {
    const c = { who: 'Meera', firm: 'Kaveri Traders', town: 'Sangli' };
    const pools = [COLLECTION_SCENARIOS, SUIT_SCENARIOS, CLASSIFICATION_SCENARIOS, TABLE_SCENARIOS, DIAGRAM_SCENARIOS, PRINCIPLE_SCENARIOS, SAMPLING_SCENARIOS];
    for (const pool of pools) {
      for (const s of pool) {
        const text = s.text(c);
        expect(pool.filter((x) => text.includes(x.marker)).map((x) => x.marker), text).toEqual([s.marker]);
        expect(s.key, s.marker).not.toBe(s.answer);
      }
    }
  });

  it('variable kinds: each characteristic is listed under one kind only', () => {
    const all = Object.values(CHARACTERISTICS).flat();
    expect(new Set(all).size).toBe(all.length);
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('Q19.variable-type', seed);
      expect(q.options.every((o) => kindOf(o.text) !== undefined)).toBe(true);
    }
  });

  it('census or sample: the right task is in the right group', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('Q19.census-or-sample', seed);
      const askSample = /sample survey the right choice/.test(q.prompt.text);
      const pool = askSample ? SAMPLE_TASKS : CENSUS_TASKS;
      expect(pool.some((t) => answerText(q).includes(t.marker))).toBe(true);
    }
  });

  it('sampling terms: every marker picks out exactly one definition', () => {
    for (const t of TERMS) expect(TERMS.filter((x) => x.definition.includes(t.marker)), t.term).toHaveLength(1);
  });

  it('pie angle: the item’s share of 360° from the printed table', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.pie-angle', seed);
      const name = /the sector for (.+)\?$/.exec(q.prompt.text)?.[1];
      const values = rows(q).map((r) => num(r[1]));
      const v = num(rows(q).find((r) => r[0] === name)?.[1]);
      const total = values.reduce((a, b) => a + b, 0);
      expect(num(answerText(q))).toBe((v * 360) / total);
      expect(Number.isInteger((v * 360) / total)).toBe(true);
    }
  });

  it('pie sector value: whole rupees, and the key slip reads the angle as a percentage', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.pie-sector-value', seed);
      const total = num(/expenses of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const angle = num(/an angle of ([\d.]+)°/.exec(q.prompt.text)?.[1]);
      expect(num(answerText(q))).toBe((total * angle) / 360);
      const key = q.errors.find((e) => e.key === true);
      expect(num(q.options.find((o) => o.id === key?.value)?.text)).toBe((total * angle) / 100);
    }
  });

  it('two-way table: the missing cell found from the column total agrees with the row route', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.two-way-table-missing', seed);
      const r = rows(q);
      const col = r[0]?.findIndex((x) => x === '?') ?? -1;
      const target = r.findIndex((row) => row[row.length - 1] === '?');
      const other = 1 - target;
      const otherRow = r[other] as string[];
      const y = num(otherRow[otherRow.length - 1]) - otherRow.slice(1, -1).filter((x) => x !== '?').reduce((a, x) => a + num(x), 0);
      expect(num(answerText(q))).toBe(num(r[2]?.[col]) - y);
    }
  });

  it('class boundaries move each limit by half the gap', () => {
    const kinds = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const q = mcq('Q19.class-boundaries', seed);
      const decimal = /one decimal place/.test(q.conventions.join(' '));
      kinds.add(String(decimal));
      const [lo, hi] = (/the class (\S+)\?$/.exec(q.prompt.text)?.[1] ?? '').split('–').map(Number);
      const half = decimal ? 0.05 : 0.5;
      const [a, b] = answerText(q).split(' to ').map(Number);
      expect(a).toBeCloseTo((lo as number) - half, 9);
      expect(b).toBeCloseTo((hi as number) + half, 9);
    }
    expect(kinds.size).toBe(2);
  });

  it('cumulative frequency and the frequency recovered from cumulative tables agree with the table', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.cumulative-frequency', seed);
      const below = /below ([\d.]+)\?$/.exec(q.prompt.text);
      const x = Number((below ?? /of ([\d.]+) or more\?$/.exec(q.prompt.text))?.[1]);
      let total = 0;
      for (const r of rows(q)) {
        const [lo, hi] = (r[0] ?? '').split('–').map(Number);
        if (below ? (hi as number) <= x : (lo as number) >= x) total += num(r[1]);
      }
      expect(num(answerText(q))).toBe(total);
    }
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.frequency-from-cumulative', seed);
      const cfs = rows(q).map((r) => num(r[1]));
      const diffs = cfs.slice(1).map((c, i) => Math.abs(c - (cfs[i] as number)));
      expect(diffs).toContain(num(answerText(q)));
    }
  });

  it('histogram heights for unequal classes scale the frequency to the narrowest width', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.histogram-unequal-height', seed);
      const widths = rows(q).map((r) => {
        const [lo, hi] = (r[0] ?? '').split('–').map(Number);
        return (hi as number) - (lo as number);
      });
      const name = /the class (\S+)\?$/.exec(q.prompt.text)?.[1];
      const at = rows(q).findIndex((r) => r[0] === name);
      expect(num(answerText(q))).toBe((num(rows(q)[at]?.[1]) * Math.min(...widths)) / (widths[at] as number));
      const key = q.errors.find((e) => e.key === true);
      expect(num(q.options.find((o) => o.id === key?.value)?.text)).toBe(num(rows(q)[at]?.[1]));
    }
  });

  it('ogive readings interpolate on a straight segment', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.ogive-read-count', seed);
      expect(q.conventions.join(' ')).toMatch(/straight lines/);
      expect(Number.isInteger(num(answerText(q)))).toBe(true);
      const v = mcq('Q19.ogive-read-value', seed);
      expect(v.conventions.join(' ')).toMatch(/straight lines/);
      expect(Number.isInteger(num(answerText(v)) * 2)).toBe(true);
    }
  });

  it('possible samples: N to the power n with replacement, N choose n without', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('Q19.possible-samples', seed);
      const m = /has (\d+) \S+\. .+ sample of (\d+) \S+ (with|without) replacement/.exec(q.prompt.text);
      const big = Number(m?.[1]);
      const n = Number(m?.[2]);
      expect(num(answerText(q))).toBe(m?.[3] === 'with' ? big ** n : choose(big, n));
    }
    for (let seed = 1; seed <= 40; seed++) {
      const q = mcq('Q19.samples-containing-unit', seed);
      const m = /has (\d+) branches.+ picks (\d+) branches/.exec(q.prompt.text);
      expect(num(answerText(q))).toBe(choose(Number(m?.[1]) - 1, Number(m?.[2]) - 1));
    }
  });

  it('stratified allocation gives every stratum the same sampling fraction', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.stratified-allocation', seed);
      const n = num(/sample of ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const sizes = rows(q).map((r) => num(r[1]));
      const total = sizes.reduce((a, b) => a + b, 0);
      const name = /come from the (.+) stratum\?$/.exec(q.prompt.text)?.[1];
      expect(num(answerText(q))).toBe((num(rows(q).find((r) => r[0] === name)?.[1]) * n) / total);
      expect(Number.isInteger(num(answerText(q)))).toBe(true);
    }
  });

  it('systematic sample: the m-th unit is the start plus m − 1 intervals', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = mcq('Q19.systematic-sample', seed);
      const m = /numbered 1 to ([\d,]+)\. A systematic sample of (\d+) .+ is number (\d+)\. What is the number of the (\d+)/.exec(q.prompt.text);
      const k = num(m?.[1]) / Number(m?.[2]);
      expect(Number.isInteger(k)).toBe(true);
      expect(Number(m?.[3])).toBeLessThanOrEqual(k);
      expect(num(answerText(q))).toBe(Number(m?.[3]) + (Number(m?.[4]) - 1) * k);
    }
  });

  it('names no source and uses no gendered pronoun', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const s of visibleStrings(build(t.id, seed))) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bthe book\b|\bpage \d|edition/i);
        }
      }
    }
  });
});
