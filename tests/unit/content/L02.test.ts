import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { runHarness, visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L02';
import { readParties, readTimeline } from '@/generators/L/L02.communication';
import { readDate } from '@/generators/L/L02.shared';
import { mark } from '@/play/marking';
import { loadDenylist } from '../../../scripts/audit-originality';

/** The local originality denylist (env ORIGINALITY_DENYLIST or .audit/denylist.txt); empty when neither exists. */
const DENYLIST = loadDenylist();

const IDS: [string, Question['kind'], Question['difficulty'], string][] = [
  ['L02.mcq-agreement-or-contract', 'mcq', 'easy', 'c1'],
  ['L02.tf-agreement-contract', 'tf', 'easy', 'c1'],
  ['L02.long-agreement-vs-contract', 'long', 'medium', 'c1'],
  ['L02.mcq-essential-missing', 'mcq', 'medium', 'c2'],
  ['L02.tf-essentials', 'tf', 'easy', 'c2'],
  ['L02.long-essentials', 'long', 'medium', 'c2'],
  ['L02.mcq-validity-type', 'mcq', 'medium', 'c3'],
  ['L02.mcq-contract-type', 'mcq', 'easy', 'c3'],
  ['L02.tf-contract-types', 'tf', 'medium', 'c3'],
  ['L02.mcq-offer-or-invitation', 'mcq', 'easy', 'c4'],
  ['L02.set-offer-or-not', 'set', 'medium', 'c4'],
  ['L02.tf-offer-invitation', 'tf', 'easy', 'c4'],
  ['L02.mcq-kind-of-offer', 'mcq', 'medium', 'c5'],
  ['L02.tf-kinds-of-offer', 'tf', 'medium', 'c5'],
  ['L02.mcq-communication-complete', 'mcq', 'easy', 'c6'],
  ['L02.set-postal-timeline', 'set', 'medium', 'c6'],
  ['L02.mcq-revocation-of-offer', 'mcq', 'complex', 'c6'],
  ['L02.mcq-revocation-of-acceptance', 'mcq', 'complex', 'c6'],
  ['L02.mcq-revocation-mode', 'mcq', 'medium', 'c6'],
  ['L02.tf-communication', 'tf', 'complex', 'c6'],
  ['L02.long-case-revocation', 'long', 'complex', 'c6'],
  ['L02.mcq-acceptance-valid', 'mcq', 'medium', 'c7'],
  ['L02.tf-acceptance', 'tf', 'medium', 'c7'],
  ['L02.set-case-acceptance', 'set', 'complex', 'c7'],
  ['L02.long-case-acceptance', 'long', 'complex', 'c7'],
];

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}

function build<Q extends Question>(id: string, seed: number): Q {
  return buildQuestion(byId(id), seed).question as Q;
}

const answerOf = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

/** The same question with its answer changed in a way that still looks well formed. */
function tampered(q: Question): Question {
  switch (q.kind) {
    case 'tf':
      return { ...q, answer: !q.answer, errors: [] };
    case 'mcq':
      return { ...q, answer: q.options.find((o) => o.id !== q.answer)?.id ?? q.answer };
    case 'set':
      return { ...q, items: q.items.map((item, i) => (i === 0 ? (tampered(item) as typeof item) : item)) };
    case 'long':
      return { ...q, steps: [...q.steps].reverse() };
    default:
      return q;
  }
}

/** The date of the event in a timeline row that matches `re`, as printed. */
function dateFor(q: Question, re: RegExp): number {
  return readDate(q.prompt.tables?.[0]?.rows.find((r) => re.test(r[1] ?? ''))?.[0]);
}

describe('L02 offer and acceptance generators', () => {
  it('has every planned template with its kind, difficulty, concept and topic', () => {
    expect(templates.length).toBeGreaterThanOrEqual(20);
    expect(templates.map((t) => t.id).sort()).toEqual(IDS.map((x) => x[0]).sort());
    for (const [id, kind, difficulty, concept] of IDS) {
      const t = byId(id);
      expect([t.kind, t.difficulty, t.conceptId, t.topicId], id).toEqual([kind, difficulty, concept, 'L02']);
    }
    expect(new Set(templates.map((t) => t.id)).size).toBe(templates.length);
  });

  it('all L02 templates pass the harness over 300 seeds', () => {
    const result = runHarness(templates, { seeds: 300, maxRejectRate: 0.25, denylist: DENYLIST });
    expect(result.issues.slice(0, 10)).toEqual([]);
  }, 120_000);

  it('every verify rejects a question whose answer has been tampered with', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 12; seed++) {
        const q = buildQuestion(t, seed).question;
        expect(t.verify(q), `${t.id} seed ${seed}`).toBe(true);
        expect(t.verify(tampered(q)), `${t.id} seed ${seed}`).toBe(false);
      }
    }
  });

  it('scenarios vary across seeds', () => {
    for (const t of templates) {
      const prompts = new Set<string>();
      for (let seed = 1; seed <= 40; seed++) {
        const q = buildQuestion(t, seed).question;
        // A set varies in its parts, so its parts count towards its text.
        prompts.add([q.prompt.text, ...(q.kind === 'set' ? q.items.map((i) => i.prompt.text) : [])].join('\n'));
      }
      expect(prompts.size, t.id).toBeGreaterThanOrEqual(12);
    }
  });

  it('true/false templates give both verdicts, on 35% to 65% of 300 seeds', () => {
    for (const t of templates.filter((x) => x.kind === 'tf')) {
      let trues = 0;
      for (let seed = 1; seed <= 300; seed++) {
        const q = buildQuestion(t, seed).question as TfQuestion;
        if (q.answer) trues++;
        expect(q.reason.length, t.id).toBeGreaterThan(10);
        expect(q.errors.every((e) => e.value !== q.answer), t.id).toBe(true);
      }
      expect(trues / 300, t.id).toBeGreaterThanOrEqual(0.35);
      expect(trues / 300, t.id).toBeLessThanOrEqual(0.65);
    }
  });

  it('mcq templates show four distinct options with one key mistake, and mark the key mistake wrong', () => {
    for (const t of templates.filter((x) => x.kind === 'mcq')) {
      for (const seed of [3, 11, 19, 27]) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        expect(new Set(q.options.map((o) => o.text)).size, t.id).toBe(4);
        const key = q.errors.filter((e) => e.key === true);
        expect(key, t.id).toHaveLength(1);
        const r = mark(q, { kind: 'mcq', option: key[0]?.value ?? 'a' });
        expect(r.correct, t.id).toBe(false);
        expect(r.feedback?.mistake, t.id).toBe(key[0]?.mistake);
        expect(mark(q, { kind: 'mcq', option: q.answer }).correct, t.id).toBe(true);
      }
    }
  });

  it('long answers follow provision, then facts, then conclusion, with marks adding up', () => {
    for (const id of ['L02.long-case-revocation', 'L02.long-case-acceptance']) {
      for (let seed = 1; seed <= 30; seed++) {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(7);
        expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
        expect(q.steps.reduce((s, x) => s + x.marks, 0)).toBe(7);
        expect(q.prompt.text, id).toMatch(/What would be your answer if/);
      }
    }
  });

  it('completion dates, seeds 1 to 30, worked by hand from the printed table', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<McqQuestion>('L02.mcq-communication-complete', seed);
      const offerIn = dateFor(q, /letter of offer reaches/);
      const accOut = dateFor(q, /posts a letter of acceptance/);
      const accIn = dateFor(q, /letter of acceptance reaches/);
      const want = /communication of the offer complete/.test(q.prompt.text) ? offerIn : /the proposer\?$/.test(q.prompt.text) ? accOut : accIn;
      expect(readDate(answerOf(q)), `seed ${seed}`).toBe(want);
    }
  });

  it('revocation of the offer, seeds 1 to 40: a contract exactly when the acceptance was posted before the revocation arrived', () => {
    let both = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L02.mcq-revocation-of-offer', seed);
      const posted = dateFor(q, /posts a letter of acceptance/);
      const revocationIn = dateFor(q, /letter of revocation reaches/);
      const contract = posted < revocationIn;
      if (contract) both++;
      expect(answerOf(q).startsWith(contract ? 'There is a contract' : 'There is no contract'), `seed ${seed}`).toBe(true);
      // The revocation is always posted before the acceptance, so the key slip (judging by posting dates) is tempting.
      expect(dateFor(q, /posts a letter revoking/)).toBeLessThan(posted);
    }
    expect(both).toBeGreaterThan(5);
    expect(both).toBeLessThan(35);
  });

  it('revocation of the acceptance, seeds 1 to 40: revoked exactly when the call came before the letter arrived', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<McqQuestion>('L02.mcq-revocation-of-acceptance', seed);
      const call = dateFor(q, /telephones/);
      const arrived = dateFor(q, /letter of acceptance reaches/);
      expect(answerOf(q).startsWith(call < arrived ? 'There is no contract' : 'There is a contract'), `seed ${seed}`).toBe(true);
      expect(call).toBeGreaterThan(dateFor(q, /posts a letter of acceptance/));
    }
  });

  it('the postal timeline set agrees with the completion rules on every part', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const q = build<SetQuestion>('L02.set-postal-timeline', seed);
      const tl = readTimeline(q.prompt.tables?.[0]);
      const who = readParties(q.prompt.tables?.[0]);
      expect(tl).not.toBeNull();
      expect(who).not.toBeNull();
      const [a, b, c, d, e] = q.items as McqQuestion[];
      expect(readDate(answerOf(a as McqQuestion))).toBe(tl?.d2);
      expect(readDate(answerOf(b as McqQuestion))).toBe(tl?.d3);
      expect(readDate(answerOf(c as McqQuestion))).toBe(tl?.d4);
      expect(answerOf(d as McqQuestion)).toMatch(new RegExp(`^Until ${who?.a} posted the acceptance`));
      expect(answerOf(e as McqQuestion)).toMatch(new RegExp(`^Until the acceptance reached ${who?.p}`));
      expect(q.marks).toBe(5);
    }
  });

  it('the case answer on revocation, seeds 1 to 30: verdicts follow the printed dates', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const q = build<LongQuestion>('L02.long-case-revocation', seed);
      const contract = dateFor(q, /posts a letter of acceptance/) < dateFor(q, /letter of revocation reaches/);
      const call = readDate(/telephoned \S+ on (\d{1,2} \S+ \d{4})/.exec(q.prompt.text)?.[1]);
      const revoked = call < dateFor(q, /letter of acceptance reaches/);
      expect(q.steps[2]?.text.startsWith(contract ? 'Conclusion: There is a binding contract' : 'Conclusion: There is no contract'), `seed ${seed}`).toBe(true);
      expect(q.steps[4]?.text.includes(revoked ? 'no contract' : 'contract stands'), `seed ${seed}`).toBe(true);
    }
  });

  it('the case set gives three parts worth six marks, with a true and a false variation over the seeds', () => {
    const verdicts = new Set<boolean>();
    for (let seed = 1; seed <= 40; seed++) {
      const q = build<SetQuestion>('L02.set-case-acceptance', seed);
      expect(q.items.map((i) => i.kind)).toEqual(['mcq', 'mcq', 'tf']);
      expect(q.marks).toBe(6);
      verdicts.add((q.items[2] as TfQuestion).answer);
    }
    expect([...verdicts].sort()).toEqual([false, true]);
  });

  it('every concept is exercised by templates of at least two kinds', () => {
    for (const c of ['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7']) {
      expect(new Set(templates.filter((t) => t.conceptId === c).map((t) => t.kind)).size, c).toBeGreaterThanOrEqual(2);
    }
  });

  it('no learner-facing text names a source, a case report or a repealed rule', () => {
    for (const t of templates) {
      for (let seed = 1; seed <= 10; seed++) {
        for (const s of visibleStrings(buildQuestion(t, seed).question)) {
          expect(s, t.id).not.toMatch(/study material|textbook|publisher|\bedition\b|the book\b| v\. | vs\.? [A-Z]|\bAIR\b|\bSCC\b/i);
        }
      }
    }
  });
});
