/**
 * Examiner probe for E20. The bound-rate template is recomputed from the printed question alone, for seeds
 * 1000 to 1400 and with every branch forced to appear, and each wrong option is matched to its named slip.
 * The word banks are walked through every item, and the whole topic is held to its open rulings: no question
 * turns on the month the WTO began, no changing figure appears, no trading bloc stands beside a free-trade
 * area, no General Council stands beside its own two other names, and no yes/no wrong option reaches the
 * right conclusion.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion, Question, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { pack } from '@/content/E/E20.pack';
import { templates } from '@/generators/E/E20';
import { AGREEMENT_CASES, AGREEMENT_SCENES, AGREEMENT_TERMS } from '@/generators/E/E20.agreements';
import { CONCERN_CASES, DOHA_STATEMENTS, GATT_STATEMENTS, GATT_WTO, ROUND_CASES, ROUND_TF, WTO_VIEWS } from '@/generators/E/E20.history';
import { INTEGRATION_CASES, RTA_SCENES, RTA_TERMS, RTA_TF } from '@/generators/E/E20.rtas';
import { BODY_SCENES, BODY_TERMS, DSB, GENERAL, PRINCIPLE_TERMS, TPRB, TREATMENT_CASES, TREATMENT_SCENES } from '@/generators/E/E20.wto';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const MANY = Array.from({ length: 1500 }, (_, i) => 1000 + i);

const build = (id: string, seed: number): Question => {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question;
};
const mcq = (name: string, seed: number) => build(`E20.${name}`, seed) as McqQuestion;
const answer = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const textOf = (q: McqQuestion, id: unknown) => q.options.find((o) => o.id === id)?.text ?? '';

/** Everything a learner reads in a question. */
function printed(q: Question): string {
  const parts = [q.prompt.text, ...q.hints, q.explanation, ...q.working.map((w) => w.text)];
  if (q.kind === 'mcq') parts.push(...q.options.map((o) => o.text), ...q.errors.flatMap((e) => [e.mistake, e.why]));
  if (q.kind === 'tf') {
    const tf = q as TfQuestion;
    parts.push(tf.reason, ...tf.errors.flatMap((e) => [e.mistake, e.why]));
  }
  return parts.join('\n');
}

describe('E20 examiner probe: bound-rate-ceiling', () => {
  it('every question is recomputed from its print, in every branch', () => {
    const seen = new Set<string>();
    for (const seed of MANY) {
      const q = mcq('bound-rate-ceiling', seed);
      const m = /bound its tariff on .+ at (\d+)% and now charges (\d+)%\. It wishes to charge (\d+)%/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const [bound, applied, proposed] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      expect(applied).toBeLessThan(bound);
      expect(proposed).toBeGreaterThan(applied);
      const within = proposed <= bound;
      const lead = within ? 'Yes:' : 'No:';
      expect(answer(q).startsWith(lead)).toBe(true);
      // No wrong option reaches the right conclusion.
      for (const e of q.errors) expect(textOf(q, e.value).startsWith(lead)).toBe(false);
      expect(q.options).toHaveLength(4);
      seen.add(within ? (proposed === bound ? 'at the ceiling' : 'below the ceiling') : 'above the ceiling');
      // A learner who thinks the bound rate must be charged would say yes to the bound rate itself.
      if (proposed === bound) expect(q.options.some((o) => o.text.includes('only rate it may charge'))).toBe(false);
      for (const e of q.errors) {
        const t = textOf(q, e.value);
        if (e.mistake === 'Took the applied rate for the ceiling.') expect(t).toContain(`${applied}%`);
        if (e.mistake === 'Thought the bound rate is the rate that must be charged.') expect(t).toContain(`exactly ${bound}%`);
        if (e.mistake === 'Thought that a rate equal to the ceiling breaks it.') expect(t).toContain(`${bound}%`);
        if (e.mistake === 'Read the bound rate as a lower limit.') expect(t).toContain(`${bound}%`);
        if (e.mistake === 'Looked at the present rate and not the proposed one.') expect(t).toContain(`${applied}%`);
      }
    }
    expect([...seen].sort()).toEqual(['above the ceiling', 'at the ceiling', 'below the ceiling']);
  });
});

describe('E20 examiner probe: the banks', () => {
  it('every term is reached both ways', () => {
    const banks: [string, { term: string; definition: string }[]][] = [
      ['rta-form-by-name', RTA_TERMS],
      ['wto-body-by-name', BODY_TERMS],
      ['wto-principle-by-name', PRINCIPLE_TERMS],
      ['wto-agreement-by-name', AGREEMENT_TERMS],
    ];
    for (const [name, terms] of banks) {
      const seen = new Set<string>();
      for (const seed of MANY) {
        const q = mcq(name, seed);
        const t = terms.find((x) => x.term === answer(q) || x.definition === answer(q));
        expect(t, q.prompt.text).toBeDefined();
        seen.add(`${t?.term}|${answer(q) === t?.term ? 'term' : 'definition'}`);
      }
      expect(seen.size, name).toBe(terms.length * 2);
    }
  });

  it('every scene is reached', () => {
    const banks: [string, { scenes: string[] }[]][] = [
      ['rta-form-from-scene', RTA_SCENES],
      ['wto-body-from-scene', BODY_SCENES],
      ['mfn-or-national-treatment', TREATMENT_SCENES],
      ['wto-agreement-from-scene', AGREEMENT_SCENES],
    ];
    for (const [name, cats] of banks) {
      const want = cats.flatMap((c) => c.scenes);
      const seen = new Set(MANY.map((s) => mcq(name, s).prompt.text.split('\n\n')[0]));
      for (const scene of want) expect(seen.has(scene), scene).toBe(true);
    }
  });

  it('every fixed item, statement and side item is reached', () => {
    const fixed: [string, { prompt: string }[]][] = [
      ['integration-reasoning', INTEGRATION_CASES],
      ['uruguay-reasoning', ROUND_CASES],
      ['non-discrimination-reasoning', TREATMENT_CASES],
      ['agreement-reasoning', AGREEMENT_CASES],
      ['concerns-reasoning', CONCERN_CASES],
    ];
    for (const [name, items] of fixed) {
      const seen = new Set(SEEDS.map((s) => mcq(name, s).prompt.text));
      for (const i of items) expect(seen.has(i.prompt), i.prompt).toBe(true);
    }
    const banks: [string, { text: string }[]][] = [
      ['gatt-statements', GATT_STATEMENTS],
      ['doha-and-g20-statements', DOHA_STATEMENTS],
      ['gatt-or-wto', GATT_WTO],
      ['concern-or-strength', WTO_VIEWS],
    ];
    for (const [name, items] of banks) {
      const seen = new Set(MANY.flatMap((s) => mcq(name, s).options.map((o) => o.text)));
      for (const i of items) expect(seen.has(i.text), i.text).toBe(true);
    }
    for (const [id, items] of [['E20.tf-regional-agreements', RTA_TF], ['E20.tf-uruguay-round', ROUND_TF]] as const) {
      const prompts = MANY.map((s) => build(id, s).prompt.text);
      for (const i of items) expect(prompts.some((p) => p.includes(i.text)), i.text).toBe(true);
    }
  });
});

describe('E20 examiner probe: rulings across the topic', () => {
  const questions = templates.flatMap((t) => SEEDS.map((s) => build(t.id, s)));
  const all = [...questions, ...pack.handwritten];

  it('every MCQ has four distinct options, one answer and a key among them', () => {
    for (const q of all) {
      if (q.kind !== 'mcq') continue;
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      const key = q.errors.filter((e) => e.key === true);
      expect(key).toHaveLength(1);
      expect(q.errors.map((e) => e.value)).toContain(key[0]?.value);
      expect(q.errors.map((e) => e.value)).not.toContain(q.answer);
      expect(q.errors).toHaveLength(3);
    }
  });

  it('in a yes/no question, no wrong option reaches the right conclusion', () => {
    for (const q of all) {
      if (q.kind !== 'mcq') continue;
      const a = answer(q);
      const lead = /^(Yes|No):/.exec(a)?.[1];
      if (!lead) continue;
      for (const e of q.errors) expect(textOf(q, e.value).startsWith(`${lead}:`), q.prompt.text).toBe(false);
    }
  });

  it('nothing printed turns on the month the WTO began, or on a changing figure', () => {
    const lessonText = pack.lesson.map((b) => ('md' in b ? b.md : '')).join('\n');
    const cardText = pack.cards.map((c) => [c.front, c.back, c.example, c.usualMistake].join('\n')).join('\n');
    const texts = [lessonText, cardText, ...all.map(printed)];
    for (const text of texts) {
      expect(text).not.toMatch(/(January|July),? 1995|1995, ?(January|July)|1 (January|July) 1995/);
      expect(text).not.toMatch(/\b16[4-7]\b|\b95%|\b339\b|\b117\b members/);
    }
  });

  it('the WTO is always dated after the signing in the ordering question', () => {
    const item = ROUND_CASES.find((c) => c.prompt.startsWith('Put these events'));
    expect(item?.correct).toBe('2, 4, 1, 3');
  });

  it('a trading bloc is never an option, and the General Council never stands beside its other two names', () => {
    for (const q of questions) {
      if (q.kind !== 'mcq') continue;
      const texts = q.options.map((o) => o.text);
      expect(texts.some((t) => /^Trading bloc/.test(t))).toBe(false);
      if (answer(q) === DSB || answer(q) === TPRB) expect(texts).not.toContain(GENERAL);
    }
    expect(BODY_TERMS.map((t) => t.term)).not.toContain(DSB);
    expect(BODY_TERMS.map((t) => t.term)).not.toContain(TPRB);
  });

  it('no dated report figure or trade remedy ranking is asked', () => {
    for (const q of all) expect(printed(q)).not.toMatch(/most frequent trade remedy|USD \d|11\.6%/);
  });

  it('no gendered pronoun or source name', () => {
    for (const q of all) expect(printed(q)).not.toMatch(/\b(he|she|his|her|him|ICAI|study material|the book)\b/i);
  });
});
