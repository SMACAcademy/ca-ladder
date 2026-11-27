/**
 * Examiner probe for L15. Every verdict is re-derived from the printed question alone by a rule table
 * written here from the Act and the current chapter, independent of the generators' banks and verify
 * routes, for seeds 1000 to 1400 of every template. Each table also fails if one of its branches never
 * appears, so every statement, scenario and case is forced.
 */
import { describe, expect, it } from 'vitest';
import { factEntry } from '@/content/facts';
import { pack } from '@/content/L/L15.pack';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L15';

const SEEDS = Array.from({ length: 401 }, (_, i) => 1000 + i);
const ACT = 'Answer under the Indian Partnership Act, 1932.';

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';

function formOk(q: Question, id: string) {
  expect(q.conventions, id).toContain(ACT);
  for (const s of visibleStrings(q)) {
    expect(s, id).not.toMatch(/\bs\.\s?\d|\bsec\.\s?\d|study material|the book\b|textbook|chapter \d|page \d/i);
    expect(s, id).not.toMatch(/\b(he|she|him|his|her|hers)\b/i);
    expect(s, id).not.toMatch(/surest sign|share in the family property|hindu undivided family business\.$/);
  }
}

/** The one key of `table` found in `text`. */
function hit(text: string, table: Record<string, unknown>): string {
  const hits = Object.keys(table).filter((k) => text.includes(k));
  if (hits.length !== 1) throw new Error(`${hits.length} rule hits for: ${text}`);
  return hits[0] as string;
}

const TF: Record<string, Record<string, boolean>> = {
  'L15.tf-definition': {
    'from an oral agreement': true, 'every trade, occupation and profession': true, 'collectively': true, 'implied from the conduct': true, 'whole control': true, 'both an agent': true,
    'sign a written partnership deed': false, 'at least three persons': false, 'all three take part': false, 'a minor': false, 'as a firm, may itself': false, 'whole of the profits': false,
  },
  'L15.tf-contract-not-status': {
    'but not from their status': true, 'sell': true, 'The death of': true, 'Burmese Buddhist': true,
    'are partners in it': false, 'Co-owners of a house': false, 'every adult member': false, 'applies equally to a Hindu': false,
  },
  'L15.tf-firm-and-company': {
    'is not a legal person separate': true, 'merely by being a shareholder': true, 'A group of more than': true, 'ceiling of 100': true, 'must be distributed': true, 'not an agent of the other members': true,
    'limited to the capital': false, 'until it is registered': false, 'belongs to the firm as a legal person': false, 'perpetual succession': false, 'interest in the property of the club': false, 'charitable institution': false,
  },
  'L15.tf-tests-of-partnership': {
    'depends on the real relation': true, 'evidence of partnership': true, 'true test of partnership': true, 'bear losses in the ratio': true, 'kept no record': true,
    'must be a partner': false, 'settles the question': false, 'expressly agreed to share the losses': false,
  },
  'L15.tf-duration': {
    'silent on both': true, 'one particular adventure': true, 'giving written notice': true, 'continue after the period ends': true, 'business in general': true,
    'for five years': false, 'only with the consent': false, 'single undertaking': false, 'does in a separate business': false, 'same thing as a limited': false,
  },
  'L15.tf-types-of-partner': {
    'though taking no part': true, 'has no rights against': true, 'takes no share of the profits but': true, 'public notice on retiring': true, 'only by a person who acted': true,
    'being unknown to outsiders': false, 'by estoppel only': false, 'cannot proceed against': false, 'free of liability': false, 'on joining': false, 'meant to deceive': false,
  },
};

const MCQ: Record<string, Record<string, RegExp>> = {
  'L15.mcq-missing-element': {
    'All the profit is to go': /^An agreement to share the profits/, 'by birth': /^An agreement between the persons$/, 'free medical camp': /^A business$/, 'separate shop': /^The business being carried on/,
  },
  'L15.mcq-partnership-deed': {
    'on an oral agreement': /^No deed is needed/, 'comprises immovable property': /stamped and registered under the Registration Act/, 'in a signed document': /Stamp Act, 1899/, 'are drafting the deed': /add or delete any term/,
  },
  'L15.mcq-co-owner-or-partner': {
    'inherit a godown': /^No: persons who share the returns/, 'inherit a flour mill': /^Yes/, 'an adult coparcener': /^No: the relation arises from status/, 'not a member of the family': /^Yes: the relation here arises/,
  },
  'L15.mcq-form-of-business': {
    'only on registration': /^A company$/, 'fully paid shares': /^A company$/, 'agree to carry on a business together': /^A partnership firm$/, 'by birth into a family': /^A Hindu undivided/, 'plot of land': /^Co-ownership/, 'provide recreation': /^A club$/, 'charitable society': /^An association/,
  },
  'L15.mcq-share-of-profits': {
    'lends ': /^No: a lender/, 'the manager of': /^No: an employee/, 'child of a deceased': /^No: an annuity/, 'with its goodwill': /^No: a previous owner/, 'buy and sell for all of them': /^Yes/,
  },
  'L15.mcq-is-it-a-partnership': {
    'Partnership Agreement': /^No: despite the label/, 'Loan Agreement': /^Yes: despite the label/, 'one lot of': /^Yes: a partnership may be formed/, 'personal use': /^No: they share a cost/, 'cookery guide': /^No: there is a share/, 'borne by': /^Yes: they share the profits/,
  },
  'L15.mcq-type-of-partnership': {
    'nothing about how long': /^A partnership at will$/, 'for five years from': /^A partnership for a fixed period$/, 'repainting a school': /^A particular partnership$/, 'trade fair': /^A particular partnership$/, 'six months’ written notice': /^A partnership with an agreed way/,
  },
  'L15.mcq-extent-and-expiry': {
    'extent of the business': /^A general partnership$/, 'period ended last month': /^A partnership at will$/, 'has now been completed': /^It is dissolved by the completion/,
  },
  'L15.mcq-partner-type': {
    'runs the business every day': /^An active/, 'is not known to its customers': /^A sleeping/, 'letterhead': /^A nominal/, 'bear no share of any loss': /^A partner in profits/, 'privately agrees': /^A sub-partner/, 'I am a partner there': /^A partner by estoppel/, 'is admitted into': /^An incoming/, 'leaves ': /^An outgoing/,
  },
  'L15.mcq-partner-liability': {
    'unknown to its customers': /^Yes/, 'as a nominal partner': /^Yes/, 'in profits only': /^Yes/, 'private arrangement': /^No/, 'I am a partner there': /^Yes/, 'stays silent': /^Yes/, 'without public notice': /^Yes/, 'preceding March': /^No/,
  },
};

describe('L15 examiner probe', () => {
  for (const [id, table] of Object.entries(TF)) {
    it(`${id}: every verdict and every statement, seeds 1000 to 1400`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<TfQuestion>(id, seed);
        formOk(q, id);
        const statement = q.prompt.text.split('\n\n').at(-1) ?? '';
        const k = hit(statement, table);
        seen.add(k);
        expect(q.answer, `${id} ${seed}: ${statement}`).toBe(table[k]);
        expect(q.errors[0]?.value).toBe(!q.answer);
      }
      expect([...seen].sort()).toEqual(Object.keys(table).sort());
    });
  }

  for (const [id, table] of Object.entries(MCQ)) {
    it(`${id}: the right answer and every scenario, seeds 1000 to 1400`, () => {
      const seen = new Set<string>();
      for (const seed of SEEDS) {
        const q = build<McqQuestion>(id, seed);
        formOk(q, id);
        const facts = q.prompt.text.split('\n\n')[0] ?? '';
        const k = hit(facts, table);
        seen.add(k);
        expect(answerText(q), `${id} ${seed}: ${facts}`).toMatch(table[k] as RegExp);
        expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
        expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
      }
      expect([...seen].sort()).toEqual(Object.keys(table).sort());
    });
  }

  it('the case set: all three cases, both variations, at 2/2/2 of 6', () => {
    const cases = new Set<string>();
    const verdicts = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L15.set-case-is-it-a-partnership', seed);
      formOk(q, q.templateId);
      const text = q.prompt.text;
      const kind = /lends /.test(text) ? 'lender' : /inherit a godown/.test(text) ? 'co' : 'family';
      cases.add(kind);
      const [a, b, c] = q.items as [McqQuestion, McqQuestion, TfQuestion];
      expect(answerText(a).startsWith('No')).toBe(true);
      expect(answerText(b)).toMatch(kind === 'lender' ? /^Section 6, Explanation 2/ : kind === 'co' ? /^Section 6, Explanation 1/ : /^Section 5/);
      expect(c.answer).toBe(!/^.*\(c\) Even if/s.test(c.prompt.text));
      verdicts.add(`${kind}:${c.answer}`);
      expect(q.items.map((i) => i.marks)).toEqual([2, 2, 2]);
    }
    expect(cases.size).toBe(3);
    expect(verdicts.size).toBe(6);
  });

  it('the long case: all three cases, at the house 2/2/1/1/1 of 7', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L15.long-case-is-it-a-partnership', seed);
      formOk(q, q.templateId);
      const text = q.prompt.text;
      const kind = /manages a shop/.test(text) ? 'manager' : /inherit a building/.test(text) ? 'property' : 'venture';
      seen.add(kind);
      expect(q.marks).toBe(7);
      expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
      expect(q.steps[0]?.text).toMatch(kind === 'manager' ? /Explanation 2\(b\)/ : kind === 'property' ? /Explanation 1/ : /Section 8/);
    }
    expect(seen.size).toBe(3);
  });

  it('the comparison: the four notes, and each limit printed from the fact with its date', () => {
    const limit = factEntry('partnershipMaxPartners', '2026-10-30');
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L15.long-compare', seed);
      formOk(q, q.templateId);
      seen.add(q.steps[0]?.text.split(':')[0] + (q.prompt.text.match(/co-ownership|Hindu undivided|company|club/)?.[0] ?? ''));
      expect(q.steps.reduce((n, s) => n + s.marks, 0)).toBe(5);
      const last = q.steps.at(-1)?.text ?? '';
      if (last.includes('persons')) expect(last).toContain(`${limit.value} persons, the limit prescribed from 1 April 2014`);
    }
    expect(seen.size).toBe(4);
  });

  it('the pack carries every heading and outcome of the unit', () => {
    const text = JSON.stringify([pack.lesson, pack.cards, pack.glossary]);
    for (const needle of [
      'Section 4', 'Section 2(b)', 'Section 5', 'Burmese Buddhist', 'Section 6', 'Explanation 1', 'Explanation 2', 'Section 7', 'Section 8', 'Section 28', 'Section 43',
      'five elements', 'minor', 'true test', 'principal', 'Partnership deed', 'Stamp Act, 1899', 'Registration Act', 'immovable property',
      'club', 'Club', 'Association', 'association', 'Company', 'perpetual succession', 'coparcener', 'General partnership', 'fixed period', 'Incoming', 'Outgoing', 'Sleeping', 'Nominal', 'Sub-partner', 'In profits only', 'public notice', 'ceiling of 100',
    ]) expect(text, needle).toContain(needle);
    expect(text).not.toMatch(/surest sign|Secret|share in the family property/);
  });
});
