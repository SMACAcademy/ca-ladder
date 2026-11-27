/**
 * Examiner's probe for E02. It recomputes the figure questions from the printed prompt on seeds beyond
 * the report, and drives every bank entry, so that each scene, term, statement and case is reached.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/E/E02';
import { CAPITALIST_FEATURES, MARKET_ANSWERS, PRICE_TERMS, PRICE_TF, SYSTEM_FEATURES } from '@/generators/E/E02.market';
import { PPC_EVENTS, PPC_TERMS } from '@/generators/E/E02.ppc';
import { BASIC_PROBLEMS, PROBLEM_CASES, SCARCITY_STATEMENTS, SCARCITY_TERMS, SCARCITY_TF } from '@/generators/E/E02.problem';
import { MERIT_ITEMS, MIXED_STATEMENTS, MIXED_TF, SECTOR_ITEMS, SOCIALIST_FEATURES, SOCIALIST_STATEMENTS, SYSTEM_CASES } from '@/generators/E/E02.systems';
import { pack } from '@/content/E/E02.pack';

const FROM = 1000;
const TO = 1600;
const seeds = Array.from({ length: TO - FROM }, (_, i) => FROM + i);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const mcq = (id: string, seed: number) => buildQuestion(byId(id), seed).question as McqQuestion;
const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answer = (q: McqQuestion) => textOf(q, q.answer);
const num = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));
const figure = (s: string) => num(s.split(' ')[s.startsWith('₹') ? 1 : 0]);

describe('E02 examiner probe', () => {
  it('opportunity-cost: every wrong option is exactly its named slip, from the printed table', () => {
    for (const seed of seeds) {
      const q = mcq('E02.opportunity-cost', seed);
      const [, from, to] = /from ([A-E]) to ([A-E])\?$/.exec(q.prompt.text) ?? [];
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const rate = (i: number) => (num(rows[i]?.[2]) - num(rows[i + 1]?.[2])) / (num(rows[i + 1]?.[1]) - num(rows[i]?.[1]));
      const at = rows.findIndex((r) => r[0] === from);
      expect(rows[at + 1]?.[0]).toBe(to);
      expect(figure(answer(q))).toBe(rate(at));
      expect(num(rows[4]?.[2])).toBe(0);
      expect(num(rows[0]?.[1])).toBe(0);
      for (const e of q.errors) {
        const v = figure(textOf(q, e.value as string));
        const step = /step from ([A-E]) to/.exec(e.mistake)?.[1];
        if (step !== undefined) expect(v, `seed ${seed}`).toBe(rate(rows.findIndex((r) => r[0] === step)));
        else expect(v, `seed ${seed}`).toBe(num(rows[at]?.[2]) - num(rows[at + 1]?.[2]));
      }
    }
  });

  it('least-cost-technique: every wrong option is exactly its named slip, from the printed figures', () => {
    const won = new Set<string>();
    for (const seed of seeds) {
      const q = mcq('E02.least-cost-technique', seed);
      const [wage, rate] = [...q.prompt.text.matchAll(/₹ ([\d,]+)/g)].map((m) => num(m[1])) as [number, number];
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const [a, b] = rows.map((r) => [num(r[1]), num(r[2])]) as [[number, number], [number, number]];
      const cost = (t: [number, number]) => t[0] * wage + t[1] * rate;
      const best = cost(a) < cost(b) ? a : b;
      won.add(best === a ? 'labour' : 'capital');
      // The labelled techniques really are what they are called.
      expect(a[0]).toBeGreaterThan(b[0]);
      expect(a[1]).toBeLessThan(b[1]);
      expect(num(answer(q))).toBe(cost(best));
      for (const e of q.errors) {
        const v = num(textOf(q, e.value as string));
        if (e.mistake.startsWith('Gave the cost')) expect(v).toBe(Math.max(cost(a), cost(b)));
        else if (e.mistake.startsWith('Costed only the labour')) expect(v).toBe(best[0] * wage);
        else if (e.mistake.startsWith('Costed only the machine')) expect(v).toBe(best[1] * rate);
        else if (e.mistake.startsWith('Applied the wage')) expect(v).toBe(best[0] * rate + best[1] * wage);
        else throw new Error(`unknown slip ${e.mistake}`);
      }
    }
    expect(won.size).toBe(2);
  });

  it('every entry of every bank is reached', () => {
    const shown = new Set<string>();
    for (const t of templates) {
      for (const seed of seeds) {
        const q: Question = buildQuestion(t, seed).question;
        shown.add(q.prompt.text.split('\n\n')[0] as string);
        const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1];
        if (quoted !== undefined) shown.add(quoted);
        if (q.kind === 'mcq') for (const o of q.options) shown.add(o.text);
      }
    }
    const expected = [
      ...[BASIC_PROBLEMS, PPC_EVENTS, CAPITALIST_FEATURES, MARKET_ANSWERS, SOCIALIST_FEATURES].flat().flatMap((c) => c.scenes),
      ...[SCARCITY_STATEMENTS, SCARCITY_TF, PRICE_TF, SOCIALIST_STATEMENTS, MIXED_STATEMENTS, MIXED_TF].flat().map((s) => s.text),
      ...[SYSTEM_FEATURES, SECTOR_ITEMS, MERIT_ITEMS].flat().map((s) => s.text),
      ...[SCARCITY_TERMS, PPC_TERMS, PRICE_TERMS].flat().flatMap((t) => [t.term, t.definition]),
      ...[PROBLEM_CASES, SYSTEM_CASES].flat().flatMap((c) => [c.correct, ...c.wrong.map((w) => w.value)]),
    ];
    for (const text of expected) expect(shown.has(text), text).toBe(true);
    // Each case prompt is reached too (the prompt can hold quotation marks, so it is matched whole).
    for (const c of [...PROBLEM_CASES, ...SYSTEM_CASES]) expect(shown.has(c.prompt), c.prompt).toBe(true);
  }, 60_000);

  it('feature questions never offer a near-fit, and the term banks keep scarcity and the central problem apart', () => {
    const barred: [string, readonly { name: string; scenes: string[]; alsoFits?: string[] }[]][] = [
      ['E02.capitalist-feature-at-work', CAPITALIST_FEATURES],
      ['E02.socialist-feature-at-work', SOCIALIST_FEATURES],
    ];
    for (const [id, list] of barred) {
      for (const seed of seeds) {
        const q = mcq(id, seed);
        const owner = list.find((c) => c.scenes.includes(q.prompt.text.split('\n\n')[0] as string));
        for (const o of q.options) expect(owner?.alsoFits ?? []).not.toContain(o.text);
      }
    }
    expect(SCARCITY_TERMS.map((t) => t.term)).not.toContain('Central economic problem');
    for (const c of CAPITALIST_FEATURES.find((x) => x.name === 'Freedom of enterprise')?.scenes ?? []) expect(c).not.toMatch(/authority|approve|government/i);
  });

  it('a sector slip holds whichever sector is asked', () => {
    for (const s of SECTOR_ITEMS) expect(s.mistake, s.text).not.toMatch(/for a (public|private|joint)|for a wholly/);
  });

  it('feedback has no stray stop or colon after a question mark', () => {
    for (const t of templates) {
      for (const seed of seeds.slice(0, 100)) {
        const q: Question = buildQuestion(t, seed).question;
        const errs = q.kind === 'mcq' || q.kind === 'tf' ? q.errors.map((e) => e.why) : [];
        for (const s of [q.explanation, ...q.working.map((w) => w.text), ...errs]) expect(s, t.id).not.toMatch(/\?[.:] /);
      }
    }
  });

  it('true/false answers follow the bank on every seed', () => {
    for (const [id, bank] of [
      ['E02.tf-scarcity', SCARCITY_TF],
      ['E02.tf-price-mechanism', PRICE_TF],
      ['E02.tf-mixed-economy', MIXED_TF],
    ] as const) {
      for (const seed of seeds) {
        const q = buildQuestion(byId(id), seed).question as TfQuestion;
        const s = bank.find((x) => q.prompt.text.includes(`“${x.text}”`));
        expect(s?.truth, id).toBe(q.answer);
      }
    }
  });

  it('hand-written questions: every wrong option is named and the explanation talks about the question asked', () => {
    for (const q of pack.handwritten as McqQuestion[]) {
      expect(q.errors.map((e) => e.value).sort(), q.id).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer));
      expect(q.errors.filter((e) => e.key === true), q.id).toHaveLength(1);
    }
    const q2 = (pack.handwritten as McqQuestion[]).find((q) => q.id === 'hw:E02:02');
    expect(q2?.explanation).toMatch(/name given to a product/);
  });
});
