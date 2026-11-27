/**
 * Examiner probe for Q22. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), by counting outcomes or with plain arithmetic written here, for seeds
 * 1000 to 1300 of every template. Each test records which branch every seed took (what is asked,
 * which scenario, which case) and fails if a branch the template can take never appears. Where the
 * key slip has a single plain formula, the key option is recomputed too.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q22';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- exact numbers, written here

type Q = [number, number];
const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));
const q = (n: number, d = 1): Q => {
  const g = gcd(n, d) || 1;
  const s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
};
const add = (a: Q, b: Q): Q => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub = (a: Q, b: Q): Q => q(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const mul = (a: Q, b: Q): Q => q(a[0] * b[0], a[1] * b[1]);
const div = (a: Q, b: Q): Q => q(a[0] * b[1], a[1] * b[0]);
const ONE: Q = [1, 1];
const nCr = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 0; i < r; i++) out = (out * (n - i)) / (i + 1);
  return Math.round(out);
};
const pct = (s: string | undefined): Q => {
  const m = /^(\d+)(?:\.(\d+))?%?$/.exec((s ?? '').trim());
  if (!m) throw new Error(`not a number: ${s}`);
  const places = (m[2] ?? '').length;
  return q(Number(`${m[1]}${m[2] ?? ''}`), 10 ** places * ((s ?? '').endsWith('%') ? 100 : 1));
};

/** The exact value an option text stands for: '5/12', '0.35', '3:5', '−55', 'A loss of ₹ 3.00'. */
function value(text: string): Q {
  let m = /^(\d+)\/(\d+)$/.exec(text);
  if (m) return [Number(m[1]), Number(m[2])];
  m = /^(\d+):(\d+)$/.exec(text);
  if (m) return [Number(m[1]), Number(m[2])];
  if (text === 'No gain or loss') return [0, 1];
  m = /^A (gain|loss) of ₹ ([\d,]+)\.(\d{2})$/.exec(text);
  if (m) return q((m[1] === 'loss' ? -1 : 1) * Number(`${(m[2] ?? '').replace(/,/g, '')}${m[3]}`), 100);
  m = /^(−?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (m) return q((m[1] === '−' ? -1 : 1) * Number(`${m[2]}${m[3] ?? ''}`), 10 ** (m[3] ?? '').length);
  throw new Error(`cannot read option ${text}`);
}

const answerText = (x: McqQuestion) => x.options.find((o) => o.id === x.answer)?.text ?? '';
const keyText = (x: McqQuestion) => x.options.find((o) => o.id === x.errors.find((e) => e.key === true)?.value)?.text ?? '';
const rows = (x: McqQuestion): string[][] => x.prompt.tables?.[0]?.rows ?? [];

/** The answer option stands for exactly `want`, is the only option that does, and is written in lowest terms. */
function expectAnswer(x: McqQuestion, want: Q, where: string): void {
  const text = answerText(x);
  const got = value(text);
  expect(got[0] * want[1], `${where}: shows ${text}, expected ${want[0]}/${want[1]}`).toBe(want[0] * got[1]);
  if (/^\d+[/:]\d+$/.test(text)) expect(gcd(got[0], got[1]), `${where}: ${text} not in lowest terms`).toBe(1);
  const same = x.options.filter((o) => {
    const v = value(o.text);
    return v[0] * want[1] === want[0] * v[1];
  });
  expect(same.length, `${where}: options equal to the answer`).toBe(1);
}

function expectKey(x: McqQuestion, want: Q, where: string): void {
  const v = value(keyText(x));
  expect(v[0] * want[1], `${where}: key shows ${keyText(x)}, expected ${want[0]}/${want[1]}`).toBe(want[0] * v[1]);
}

/** Four distinct options, one key slip on a wrong option, a named slip on every wrong option, clean text. */
function expectWellFormed(x: McqQuestion, where: string, probability: boolean): void {
  expect(new Set(x.options.map((o) => o.text)).size, where).toBe(4);
  const keys = x.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(keys[0]?.value, where).not.toBe(x.answer);
  expect(x.errors.map((e) => e.value).sort(), where).toEqual(x.options.filter((o) => o.id !== x.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(x)) {
    expect(s, where).not.toMatch(/binomial|poisson|normal distribution|study material|\bthe book\b|\bpage \d/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|him|hers|himself|herself)\b/i);
    expect(s, where).not.toMatch(/\b1 (numbers|doctors|nurses|engineers|students|members|officers|chartered accountants)\b|branchs|\ba in error\b|\bin error (rate|loan)/);
  }
  const sentences = [x.prompt.text, x.explanation, ...x.hints, ...x.errors.flatMap((e) => [e.mistake, e.why]), ...x.working.map((w) => w.title)];
  for (const s of sentences) expect(s, `${where}: sentence starts lower case`).not.toMatch(/^[a-z][a-z]/);
  if (probability) {
    for (const o of x.options) {
      const v = value(o.text);
      expect(v[0] > 0 && v[0] < v[1], `${where}: option ${o.text} is not strictly between 0 and 1`).toBe(true);
    }
  }
}

function probe(id: string, branches: string[], check: (x: McqQuestion, where: string) => string, probability = true): void {
  const seen = new Map<string, number>();
  for (const seed of SEEDS) {
    const x = build(id, seed);
    const where = `${id} seed ${seed}`;
    expectWellFormed(x, where, probability);
    const branch = check(x, where);
    seen.set(branch, (seen.get(branch) ?? 0) + 1);
  }
  for (const b of branches) expect(seen.get(b) ?? 0, `${id}: branch "${b}" never appeared (${[...seen.keys()].join(', ')})`).toBeGreaterThan(0);
  for (const b of seen.keys()) expect(branches, `${id}: unexpected branch "${b}"`).toContain(b);
}

// ---------------------------------------------------------------- outcome lists written here

const DECK = ['hearts', 'diamonds', 'clubs', 'spades'].flatMap((suit) => Array.from({ length: 13 }, (_, i) => ({ rank: i + 1, suit })));
type C = (typeof DECK)[number];
const red = (c: C) => c.suit === 'hearts' || c.suit === 'diamonds';
const countCards = (ok: (c: C) => boolean) => DECK.filter(ok).length;
const DICE = Array.from({ length: 36 }, (_, i) => [Math.floor(i / 6) + 1, (i % 6) + 1] as [number, number]);
const fracsIn = (t: string): Q[] => [...t.matchAll(/with probability (\d+)\/(\d+)/g)].map((m) => q(Number(m[1]), Number(m[2])));

/** Probability, over every pattern of independent successes, that `event` holds. */
function patterns(ps: Q[], event: (s: boolean[]) => boolean): Q {
  let out: Q = [0, 1];
  for (let mask = 0; mask < 2 ** ps.length; mask++) {
    const s = ps.map((_, i) => ((mask >> i) & 1) === 1);
    if (!event(s)) continue;
    out = add(out, ps.reduce<Q>((acc, p, i) => mul(acc, s[i] ? p : sub(ONE, p)), ONE));
  }
  return out;
}

/** Bag contents from 'n colour, n colour and n colour balls' or 'n colour and n colour balls'. */
function bag(t: string): Map<string, number> {
  const m3 = /(\d+) (\w+), (\d+) (\w+) and (\d+) (\w+) balls/.exec(t);
  if (m3) return new Map([[m3[2] as string, Number(m3[1])], [m3[4] as string, Number(m3[3])], [m3[6] as string, Number(m3[5])]]);
  const m2 = /(\d+) (\w+) and (\d+) (\w+) balls/.exec(t);
  if (!m2) throw new Error(`no bag in ${t}`);
  return new Map([[m2[2] as string, Number(m2[1])], [m2[4] as string, Number(m2[3])]]);
}

// ---------------------------------------------------------------- c1 classical

describe('Q22 probe: classical probability', () => {
  it('coins-heads: count the 2^n sequences; key for "exactly" is the equally-likely-counts slip', () => {
    probe('Q22.coins-heads', ['exactly', 'at least', 'at most'], (x, where) => {
      const t = x.prompt.text;
      const n = Number(/(\d) fair coins|tossed (\d) times/.exec(t)?.slice(1).find((v) => v !== undefined));
      const m = /(exactly|at least|at most) (\d) heads?/.exec(t);
      const k = Number(m?.[2]);
      let good = 0;
      for (let mask = 0; mask < 2 ** n; mask++) {
        let h = 0;
        for (let i = 0; i < n; i++) h += (mask >> i) & 1;
        if (m?.[1] === 'exactly' ? h === k : m?.[1] === 'at least' ? h >= k : h <= k) good += 1;
      }
      expectAnswer(x, q(good, 2 ** n), where);
      if (m?.[1] === 'exactly') expectKey(x, q(1, n + 1), where);
      return m?.[1] ?? '';
    });
  });

  it('dice-sum: count the 36 ordered pairs; key is the 11-totals slip', () => {
    probe('Q22.dice-sum', ['exactly', 'at least', 'at most'], (x, where) => {
      const m = /(exactly|at least|at most) (\d+)/.exec(x.prompt.text);
      const s = Number(m?.[2]);
      const ok = (v: number) => (m?.[1] === 'exactly' ? v === s : m?.[1] === 'at least' ? v >= s : v <= s);
      expectAnswer(x, q(DICE.filter(([a, b]) => ok(a + b)).length, 36), where);
      const totals = Array.from({ length: 11 }, (_, i) => i + 2).filter(ok).length;
      expectKey(x, q(totals, 11), where);
      return m?.[1] ?? '';
    });
  });

  it('card-single: count the cards of the pack that fit the printed event', () => {
    const EVENTS: Record<string, (c: C) => boolean> = {
      'a face card': (c) => c.rank >= 11,
      'a red king': (c) => red(c) && c.rank === 13,
      'a black card numbered 2 to 10': (c) => !red(c) && c.rank >= 2 && c.rank <= 10,
      'a diamond': (c) => c.suit === 'diamonds',
      'a black queen or a black jack': (c) => !red(c) && (c.rank === 11 || c.rank === 12),
      'a card numbered 7 or above but below 10': (c) => c.rank >= 7 && c.rank <= 9,
    };
    probe('Q22.card-single', Object.keys(EVENTS), (x, where) => {
      const name = /(?:it|the card) is (.+?)[?.]$/.exec(x.prompt.text)?.[1] ?? '';
      const ok = EVENTS[name];
      expect(ok, `${where}: unknown event ${name}`).toBeDefined();
      expectAnswer(x, q(countCards(ok as (c: C) => boolean), 52), where);
      if (name === 'a face card') expectKey(x, q(16, 52), where);
      expect(x.conventions.join(' '), where).toMatch(/jack, queen and king/);
      return name;
    });
  });

  it('ball-single: count the balls of the printed bag', () => {
    probe('Q22.ball-single', ['not', 'or', 'neither'], (x, where) => {
      const t = x.prompt.text;
      const b = bag(t);
      const total = [...b.values()].reduce((s, v) => s + v, 0);
      const m = /(?:it is|ball is) (neither (\w+) nor (\w+)|not (\w+)|(\w+) or (\w+))[?.]/.exec(t);
      let good: number;
      let branch: string;
      if (m?.[2]) {
        good = total - (b.get(m[2]) ?? 0) - (b.get(m[3] ?? '') ?? 0);
        branch = 'neither';
      } else if (m?.[4]) {
        good = total - (b.get(m[4]) ?? 0);
        branch = 'not';
        expectKey(x, q(b.get(m[4]) ?? 0, total), where);
      } else {
        good = (b.get(m?.[5] ?? '') ?? 0) + (b.get(m?.[6] ?? '') ?? 0);
        branch = 'or';
        expectKey(x, q((b.get(m?.[5] ?? '') ?? 0) * (b.get(m?.[6] ?? '') ?? 0), total * total), where);
      }
      expectAnswer(x, q(good, total), where);
      return branch;
    });
  });

  it('axiom-valid-assignment: exactly one option has four values from 0 to 1 adding to 1', () => {
    probe(
      'Q22.axiom-valid-assignment',
      ['red', 'bus', 'tea', 'early'],
      (x, where) => {
        const valid = x.options.filter((o) => {
          const hs = [...o.text.matchAll(/= (−?)(\d)\.(\d\d)/g)].map((m) => (m[1] === '−' ? -1 : 1) * Number(`${m[2]}${m[3]}`));
          return hs.length === 4 && hs.every((h) => h >= 0 && h <= 100) && hs.reduce((s, h) => s + h, 0) === 100;
        });
        expect(valid.map((o) => o.id), where).toEqual([x.answer]);
        // Every wrong option breaks exactly the rule its slip names.
        for (const e of x.errors) {
          const text = x.options.find((o) => o.id === e.value)?.text ?? '';
          const hs = [...text.matchAll(/= (−?)(\d)\.(\d\d)/g)].map((m) => (m[1] === '−' ? -1 : 1) * Number(`${m[2]}${m[3]}`));
          const total = hs.reduce((s, h) => s + h, 0);
          if (/negative/.test(e.mistake)) expect(hs.some((h) => h < 0) && total === 100, where).toBe(true);
          else if (/more than 1/.test(e.mistake)) expect(total, where).toBe(110);
          else expect(total, where).toBe(90);
        }
        return /P\((\w+)/.exec(answerText(x))?.[1] ?? '';
      },
      false,
    );
  });

  it('fifty-three-days: walk every possible first day of the year', () => {
    const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    probe('Q22.fifty-three-days', ['leap one', 'leap adjacent', 'leap apart', 'common one', 'common adjacent', 'common apart'], (x, where) => {
      const t = x.prompt.text;
      const leap = !/not a leap year/.test(t);
      const m = /53 (\w+)s(?: or 53 (\w+)s)?\?/.exec(t);
      const named = [m?.[1], m?.[2]].filter((d): d is string => d !== undefined).map((d) => DAYS.indexOf(d));
      expect(named.every((i) => i >= 0), where).toBe(true);
      let good = 0;
      for (let start = 0; start < 7; start++) {
        const tally = Array.from({ length: 7 }, () => 0);
        for (let d = 0; d < (leap ? 366 : 365); d++) tally[(start + d) % 7] = (tally[(start + d) % 7] ?? 0) + 1;
        if (named.some((i) => tally[i] === 53)) good += 1;
      }
      expectAnswer(x, q(good, 7), where);
      const kind = named.length === 1 ? 'one' : Math.abs((named[0] ?? 0) - (named[1] ?? 0)) % 6 === 1 || Math.abs((named[0] ?? 0) - (named[1] ?? 0)) === 6 ? 'adjacent' : 'apart';
      if (leap && kind === 'apart') expect(answerText(x), where).toBe('4/7');
      return `${leap ? 'leap' : 'common'} ${kind}`;
    });
  });

  it('committee-at-random: count the selections; key is the with-replacement value', () => {
    probe('Q22.committee-at-random', ['all', 'exactly'], (x, where) => {
      const t = x.prompt.text;
      const r = Number(/(?:committee|panel) of (\d+)|pick (\d+) people/.exec(t)?.slice(1).find((v) => v !== undefined));
      const g = /[Ff]rom (?:a group of )?(\d+) ([A-Za-z ]+?) and (\d+) ([A-Za-z ]+?)[.,]/.exec(t);
      const [m, n] = [Number(g?.[1]), Number(g?.[3])];
      const ex = /exactly (\d+) /.exec(t);
      const j = ex ? Number(ex[1]) : r;
      expectAnswer(x, q(nCr(m, j) * nCr(n, r - j), nCr(m + n, r)), where);
      expectKey(x, q(nCr(r, j) * m ** j * n ** (r - j), (m + n) ** r), where);
      expect(x.conventions.join(' '), where).toMatch(/nobody can be chosen twice/);
      return ex ? 'exactly' : 'all';
    });
  });

  it('seated-together: list every pair of seats; the round-table key is the row count 2/n', () => {
    const tally = { 'row-apart': [0, 0, 0, 0] };
    probe('Q22.seated-together', ['row-together', 'row-apart', 'round-together'], (x, where) => {
      const t = x.prompt.text;
      const n = Number(/of (\d+) friends|, (\d+) people/.exec(t)?.slice(1).find((v) => v !== undefined));
      const round = /round table/.test(t);
      const apart = /do not sit/.test(t);
      let pairs = 0;
      let hits = 0;
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          if (i === j) continue;
          pairs += 1;
          const gap = Math.abs(i - j);
          const beside = gap === 1 || (round && gap === n - 1);
          if (beside !== apart) hits += 1;
        }
      expectAnswer(x, q(hits, pairs), where);
      if (round) expectKey(x, q(2, n), where);
      else if (apart) expectKey(x, q(2, n), where);
      else expectKey(x, q(1, n), where);
      const branch = round ? 'round-together' : apart ? 'row-apart' : 'row-together';
      if (branch === 'row-apart') {
        const ans = value(answerText(x));
        const below = x.options.filter((o) => {
          const v = value(o.text);
          return v[0] * ans[1] < ans[0] * v[1];
        }).length;
        tally['row-apart'][below] = (tally['row-apart'][below] ?? 0) + 1;
      }
      return branch;
    });
    // The answer to the row-apart case must not always sit in the same place among the sorted options.
    expect(Math.max(...tally['row-apart']) / tally['row-apart'].reduce((s, v) => s + v, 0)).toBeLessThan(0.85);
  });
});

// ---------------------------------------------------------------- c2 addition

describe('Q22 probe: addition theorem', () => {
  it('card-either-or: count cards in either group; key forgets the overlap', () => {
    const RANKS: Record<string, (c: C) => boolean> = {
      'a king': (c) => c.rank === 13,
      'a queen': (c) => c.rank === 12,
      'an ace': (c) => c.rank === 1,
      'a 7': (c) => c.rank === 7,
      'a face card': (c) => c.rank >= 11,
      'a 9 or a 10': (c) => c.rank === 9 || c.rank === 10,
    };
    const SUITS: Record<string, (c: C) => boolean> = {
      'a heart': (c) => c.suit === 'hearts',
      'a spade': (c) => c.suit === 'spades',
      'a club': (c) => c.suit === 'clubs',
      'a red card': red,
      'a black card': (c) => !red(c),
    };
    const suits = new Set<string>();
    probe('Q22.card-either-or', Object.keys(RANKS), (x, where) => {
      const m = /that (?:it|the card) is (?:either )?(.+) or (a heart|a spade|a club|a red card|a black card)[?.]$/.exec(x.prompt.text);
      const r = RANKS[m?.[1] ?? ''];
      const s = SUITS[m?.[2] ?? ''];
      expect(r && s, `${where}: ${x.prompt.text}`).toBeTruthy();
      const rr = r as (c: C) => boolean;
      const ss = s as (c: C) => boolean;
      expectAnswer(x, q(countCards((c) => rr(c) || ss(c)), 52), where);
      expectKey(x, q(countCards(rr) + countCards(ss), 52), where);
      suits.add(m?.[2] ?? '');
      return m?.[1] ?? '';
    });
    expect(suits.size).toBe(5);
  });

  it('addition-theorem: rearrange P(A ∪ B) = P(A) + P(B) − P(A ∩ B)', () => {
    probe('Q22.addition-theorem', ['union', 'both', 'neither'], (x, where) => {
      const t = x.prompt.text;
      const nums = [...t.matchAll(/P\([^)]*\) = (\d\.\d\d)/g)].map((m) => pct(m[1]));
      const [a, b, third] = nums as [Q, Q, Q];
      if (/Find P\(\w ∪ \w\)/.test(t)) {
        expectAnswer(x, sub(add(a, b), third), where);
        expectKey(x, add(a, b), where);
        return 'union';
      }
      if (/Find P\(\w ∩ \w\)/.test(t)) {
        expectAnswer(x, sub(add(a, b), third), where);
        expectKey(x, mul(a, b), where);
        return 'both';
      }
      expect(t, where).toMatch(/neither/);
      expectAnswer(x, sub(ONE, sub(add(a, b), third)), where);
      expectKey(x, sub(sub(ONE, a), b), where);
      expect(x.conventions.join(' '), where).toMatch(/two places/);
      return 'neither';
    });
  });

  it('divisible-either: count the numbers from 1 to N', () => {
    probe('Q22.divisible-either', ['coprime', 'common factor'], (x, where) => {
      const t = x.prompt.text;
      const N = Number(/1 to (\d+)/.exec(t)?.[1]);
      const m = /divisible by (\d+) or (?:by )?(\d+)/.exec(t);
      const [a, b] = [Number(m?.[1]), Number(m?.[2])];
      let good = 0;
      for (let i = 1; i <= N; i++) if (i % a === 0 || i % b === 0) good += 1;
      expectAnswer(x, q(good, N), where);
      expectKey(x, q(Math.floor(N / a) + Math.floor(N / b), N), where);
      return gcd(a, b) === 1 ? 'coprime' : 'common factor';
    });
  });

  it('survey-two-activities: fill a group of 100 people region by region', () => {
    probe('Q22.survey-two-activities', ['neither', 'exactly one', 'only first'], (x, where) => {
      const t = x.prompt.text;
      const m = /, (\d+)% .+?, (\d+)% .+?,? and (\d+)% do both/.exec(t);
      const [a, b, c] = [Number(m?.[1]), Number(m?.[2]), Number(m?.[3])];
      const onlyA = a - c;
      const onlyB = b - c;
      const none = 100 - onlyA - onlyB - c;
      if (/does neither/.test(t)) {
        expectAnswer(x, q(none, 100), where);
        expectKey(x, q(100 - a - b, 100), where);
        return 'neither';
      }
      if (/exactly one/.test(t)) {
        expectAnswer(x, q(onlyA + onlyB, 100), where);
        return 'exactly one';
      }
      expect(t, where).toMatch(/ but (does not|do not)/);
      expectAnswer(x, q(onlyA, 100), where);
      expectKey(x, q(a, 100), where);
      return 'only first';
    });
  });

  it('survey-three-events: fill the three-circle diagram from the middle outwards', () => {
    probe('Q22.survey-three-events', ['none', 'at least one'], (x, where) => {
      const v = rows(x).map((r) => Number((r[1] ?? '').replace('%', '')));
      const [A, B, C, AB, BC, CA, all] = v as [number, number, number, number, number, number, number];
      const regions = [all, AB - all, BC - all, CA - all, A - AB - CA + all, B - AB - BC + all, C - BC - CA + all];
      expect(regions.every((r) => r >= 0), where).toBe(true);
      const atLeast = regions.reduce((s, r) => s + r, 0);
      const none = /none of the three/.test(x.prompt.text);
      expectAnswer(x, q(none ? 100 - atLeast : atLeast, 100), where);
      expectKey(x, q(none ? 100 - (atLeast - all) : atLeast - all, 100), where);
      return none ? 'none' : 'at least one';
    });
  });
});

// ---------------------------------------------------------------- c3 conditional and multiplication

describe('Q22 probe: conditional probability and the multiplication theorem', () => {
  it('two-balls-no-replacement: list the ordered draws', () => {
    probe('Q22.two-balls-no-replacement', ['mixed', 'both'], (x, where) => {
      const t = x.prompt.text;
      const b = bag(t);
      const n = [...b.values()].reduce((s, v) => s + v, 0);
      const mixed = /one ball is (\w+) and the other (\w+)/.exec(t);
      const both = /both balls are (\w+)/.exec(t);
      if (mixed) {
        const [u, w] = [b.get(mixed[1] ?? '') ?? 0, b.get(mixed[2] ?? '') ?? 0];
        expectAnswer(x, q(2 * u * w, n * (n - 1)), where);
        expectKey(x, q(u * w, n * (n - 1)), where);
        return 'mixed';
      }
      const u = b.get(both?.[1] ?? '') ?? 0;
      expectAnswer(x, q(u * (u - 1), n * (n - 1)), where);
      expectKey(x, q(u * u, n * n), where);
      return 'both';
    });
  });

  it('conditional-formula: P(X | Y) = P(X ∩ Y) ÷ P(Y)', () => {
    probe('Q22.conditional-formula', ['first given second', 'second given first'], (x, where) => {
      const m = /P\((\w)\) = (\d\.\d\d), P\((\w)\) = (\d\.\d\d) and P\(\w ∩ \w\) = (\d\.\d\d)\. Find P\((\w) \| (\w)\)/.exec(x.prompt.text);
      expect(m, where).not.toBeNull();
      const p: Record<string, Q> = { [m?.[1] ?? '']: pct(m?.[2]), [m?.[3] ?? '']: pct(m?.[4]) };
      const both = pct(m?.[5]);
      expectAnswer(x, div(both, p[m?.[7] ?? ''] as Q), where);
      expectKey(x, div(both, p[m?.[6] ?? ''] as Q), where);
      return m?.[7] === m?.[3] ? 'first given second' : 'second given first';
    });
  });

  it('conditional-two-way-table: cut the table down to the condition', () => {
    probe('Q22.conditional-two-way-table', ['grad given dept', 'dept given grad'], (x, where) => {
      const table = rows(x).map((r) => ({ dept: r[0], grad: Number(r[1]), not: Number(r[2]) }));
      const m = /Given that the employee (works in (\w+)|is a graduate), what is the probability that the employee (is a graduate|works in (\w+))\?/.exec(x.prompt.text);
      if (m?.[2]) {
        const row = table.find((r) => r.dept === m[2]);
        expectAnswer(x, q(row?.grad ?? 0, (row?.grad ?? 0) + (row?.not ?? 0)), where);
        return 'grad given dept';
      }
      const row = table.find((r) => r.dept === m?.[4]);
      expectAnswer(x, q(row?.grad ?? 0, table.reduce((s, r) => s + r.grad, 0)), where);
      return 'dept given grad';
    });
  });

  it('two-cards-no-replacement: list every ordered pair of different cards', () => {
    const WANTS: Record<string, [(c: C) => boolean, (c: C) => boolean, boolean]> = {
      'both cards are aces': [(c) => c.rank === 1, (c) => c.rank === 1, false],
      'both cards are kings': [(c) => c.rank === 13, (c) => c.rank === 13, false],
      'both cards are hearts': [(c) => c.suit === 'hearts', (c) => c.suit === 'hearts', false],
      'both cards are spades': [(c) => c.suit === 'spades', (c) => c.suit === 'spades', false],
      'the first card is a king and the second a queen': [(c) => c.rank === 13, (c) => c.rank === 12, false],
      'the first card is a heart and the second a club': [(c) => c.suit === 'hearts', (c) => c.suit === 'clubs', false],
      'one card is a jack and the other an ace': [(c) => c.rank === 11, (c) => c.rank === 1, true],
    };
    probe('Q22.two-cards-no-replacement', Object.keys(WANTS), (x, where) => {
      const want = /probability that (.+?)[?.]$/.exec(x.prompt.text)?.[1] ?? '';
      const w = WANTS[want];
      expect(w, `${where}: ${want}`).toBeDefined();
      const [f, s, either] = w as [(c: C) => boolean, (c: C) => boolean, boolean];
      let hits = 0;
      DECK.forEach((u, i) => DECK.forEach((v, j) => {
        if (i !== j && ((f(u) && s(v)) || (either && f(v) && s(u)))) hits += 1;
      }));
      expectAnswer(x, q(hits, 52 * 51), where);
      expectKey(x, q((either ? 2 : 1) * countCards(f) * countCards(s), 52 * 52), where);
      return want;
    });
  });

  it('dice-given-total: the condition leaves only the pairs with that total', () => {
    probe('Q22.dice-given-total', ['doublet', 'one face', 'two faces'], (x, where) => {
      const t = x.prompt.text;
      const s = Number(/total (?:is|of the numbers shown is) (\d+)/.exec(t)?.[1]);
      const given = DICE.filter(([a, b]) => a + b === s);
      const d = /at least one die shows (\d)/.exec(t);
      const hits = d ? given.filter(([a, b]) => a === Number(d[1]) || b === Number(d[1])).length : given.filter(([a, b]) => a === b).length;
      expectAnswer(x, q(hits, given.length), where);
      expectKey(x, q(DICE.filter(([a, b]) => (d ? a === Number(d[1]) || b === Number(d[1]) : a === b)).length, 36), where);
      return d ? (2 * Number(d[1]) === s ? 'one face' : 'two faces') : 'doublet';
    });
  });

  it('three-balls-no-replacement: count ordered triples of balls', () => {
    probe('Q22.three-balls-no-replacement', ['one of each', 'same colour'], (x, where) => {
      const t = x.prompt.text;
      const counts = [...bag(t).values()];
      const n = counts.reduce((s, v) => s + v, 0);
      const triples = n * (n - 1) * (n - 2);
      const one = /all of different colours/.test(t);
      const good = one ? 6 * counts.reduce((p, v) => p * v, 1) : counts.reduce((s, v) => s + v * (v - 1) * (v - 2), 0);
      expectAnswer(x, q(good, triples), where);
      if (one) expectKey(x, q(counts.reduce((p, v) => p * v, 1), triples), where);
      else expectKey(x, q(counts.reduce((s, v) => s + v ** 3, 0), n ** 3), where);
      return one ? 'one of each' : 'same colour';
    });
  });

  it('second-ball-colour: an unseen first ball leaves the chance as it was', () => {
    probe('Q22.second-ball-colour', ['seen', 'unseen'], (x, where) => {
      const t = x.prompt.text;
      const b = bag(t);
      const n = [...b.values()].reduce((s, v) => s + v, 0);
      const want = /second ball is (\w+)\?/.exec(t)?.[1] ?? '';
      const seen = /; it is (\w+)\./.exec(t)?.[1];
      const w = b.get(want) ?? 0;
      if (seen !== undefined) {
        expect(seen, where).not.toBe(want);
        expectAnswer(x, q(w, n - 1), where);
        expectKey(x, q(w, n), where);
        return 'seen';
      }
      // Weigh both cases of the first ball by hand.
      const other = n - w;
      expectAnswer(x, add(mul(q(w, n), q(w - 1, n - 1)), mul(q(other, n), q(w, n - 1))), where);
      expectKey(x, q(w - 1, n - 1), where);
      return 'unseen';
    });
  });
});

// ---------------------------------------------------------------- c4 independence

describe('Q22 probe: independent events', () => {
  it('independent-both-neither: multiply the chances', () => {
    probe('Q22.independent-both-neither', ['both', 'neither'], (x, where) => {
      const ps = fracsIn(x.prompt.text);
      expect(ps.length, where).toBe(2);
      const both = /both of them succeed/.test(x.prompt.text);
      expectAnswer(x, patterns(ps, (s) => (both ? s.every(Boolean) : s.every((v) => !v))), where);
      return both ? 'both' : 'neither';
    });
  });

  it('independent-union: 1 − P(neither); key adds without taking away', () => {
    probe('Q22.independent-union', ['machines', 'events', 'riders'], (x, where) => {
      const t = x.prompt.text;
      const ps = [...t.matchAll(/0\.(\d)\b/g)].map((m) => q(Number(m[1]), 10));
      expect(ps.length, where).toBe(2);
      expectAnswer(x, patterns(ps, (s) => s.some(Boolean)), where);
      expectKey(x, add(ps[0] as Q, ps[1] as Q), where);
      return /machines/.test(t) ? 'machines' : /riders/.test(t) ? 'riders' : 'events';
    });
  });

  it('at-least-one-solves: every pattern of success and failure', () => {
    probe('Q22.at-least-one-solves', ['2', '3'], (x, where) => {
      const ps = fracsIn(x.prompt.text);
      expectAnswer(x, patterns(ps, (s) => s.some(Boolean)), where);
      expectKey(x, ps.reduce((a, b) => add(a, b), [0, 1] as Q), where);
      return String(ps.length);
    });
  });

  it('at-least-one-success-in-tries: 1 − (1 − p)^n', () => {
    probe('Q22.at-least-one-success-in-tries', ['2', '3', '4'], (x, where) => {
      const m = /with probability (\d+)\/(\d+), .+ In (\d) /.exec(x.prompt.text);
      const p = q(Number(m?.[1]), Number(m?.[2]));
      const n = Number(m?.[3]);
      expectAnswer(x, patterns(Array.from({ length: n }, () => p), (s) => s.some(Boolean)), where);
      expectKey(x, mul(p, q(n)), where);
      return String(n);
    });
  });

  it('independent-or-exclusive: compare P(A ∩ B) with 0 and with P(A) × P(B)', () => {
    const S = {
      independent: 'A and B are independent, because P(A ∩ B) = P(A) × P(B).',
      exclusive: 'A and B are mutually exclusive, because P(A ∩ B) = 0.',
      neither: 'A and B are neither independent nor mutually exclusive.',
    };
    probe(
      'Q22.independent-or-exclusive',
      ['independent', 'exclusive', 'neither'],
      (x, where) => {
        const m = /P\(A\) = (\d\.\d), P\(B\) = (\d\.\d) and P\(A ∩ B\) = (\d\.\d\d)\./.exec(x.prompt.text);
        const [a, b, c] = [pct(m?.[1]), pct(m?.[2]), pct(m?.[3])];
        const kind = c[0] === 0 ? 'exclusive' : mul(a, b)[0] * c[1] === c[0] * mul(a, b)[1] ? 'independent' : 'neither';
        expect(answerText(x), where).toBe(S[kind]);
        // The "both" statement is never right when both probabilities are above 0.
        expect(answerText(x), where).not.toMatch(/both independent and mutually exclusive/);
        // P(A ∪ B) must not pass 1.
        expect(sub(add(a, b), c)[0] <= sub(add(a, b), c)[1], where).toBe(true);
        return kind;
      },
      false,
    );
  });

  it('exactly-one-solves: patterns with exactly one success', () => {
    probe('Q22.exactly-one-solves', ['2', '3'], (x, where) => {
      const ps = fracsIn(x.prompt.text);
      expectAnswer(x, patterns(ps, (s) => s.filter(Boolean).length === 1), where);
      expectKey(x, ps.reduce((a, b) => add(a, b), [0, 1] as Q), where);
      return String(ps.length);
    });
  });
});

// ---------------------------------------------------------------- c5 two stages and Bayes

/** Shares and rates from a source table, each as an exact fraction of 1. */
const sourceTable = (x: McqQuestion) => rows(x).map((r) => ({ name: r[0] ?? '', share: pct(r[1]), rate: pct(r[2]) }));

describe('Q22 probe: two-stage problems and Bayes’ theorem', () => {
  it('total-probability: weight each rate by its share; key is the simple average', () => {
    probe('Q22.total-probability', ['2', '3'], (x, where) => {
      const tb = sourceTable(x);
      const want = tb.reduce<Q>((s, r) => add(s, mul(r.share, r.rate)), [0, 1]);
      expectAnswer(x, want, where);
      expect(answerText(x), where).toMatch(/^0\.\d{4}$/);
      expectKey(x, div(tb.reduce<Q>((s, r) => add(s, r.rate), [0, 1]), q(tb.length)), where);
      return String(tb.length);
    });
  });

  for (const [id, k] of [['Q22.bayes-two-sources', 2], ['Q22.bayes-three-sources', 3]] as const) {
    it(`${id}: one path over all paths; key ignores the shares`, () => {
      probe(id, k === 2 ? ['flaw', 'good'] : ['flaw'], (x, where) => {
        const t = x.prompt.text;
        const tb = sourceTable(x);
        expect(tb.length, where).toBe(k);
        const from = /came from (.+?)[?.]$/.exec(t)?.[1];
        const good = /not defective|not damaged|not faulty|free of errors/.test(t);
        const rate = (r: (typeof tb)[number]) => (good ? sub(ONE, r.rate) : r.rate);
        const total = tb.reduce<Q>((s, r) => add(s, mul(r.share, rate(r))), [0, 1]);
        const named = tb.find((r) => r.name === from);
        expect(named, where).toBeDefined();
        expectAnswer(x, div(mul((named as (typeof tb)[number]).share, rate(named as (typeof tb)[number])), total), where);
        expectKey(x, div(rate(named as (typeof tb)[number]), tb.reduce<Q>((s, r) => add(s, rate(r)), [0, 1])), where);
        return good ? 'good' : 'flaw';
      });
    });
  }

  it('bayes-which-bag: list die faces and balls; key depends on how the bag is chosen', () => {
    probe('Q22.bayes-which-bag', ['1 or 2', 'greater than 4', '1, 2 or 3', 'coin'], (x, where) => {
      const t = x.prompt.text;
      const m = /Bag I has (\d+) red and (\d+) white balls; Bag II has (\d+) red and (\d+) white balls\./.exec(t);
      const [r1, w1, r2, w2] = [1, 2, 3, 4].map((i) => Number(m?.[i]));
      const branch = /shows 1 or 2,/.test(t) ? '1 or 2' : /greater than 4/.test(t) ? 'greater than 4' : /1, 2 or 3/.test(t) ? '1, 2 or 3' : 'coin';
      const pI = branch === '1 or 2' || branch === 'greater than 4' ? q(1, 3) : q(1, 2);
      const p1 = mul(pI, q(r1 as number, (r1 as number) + (w1 as number)));
      const p2 = mul(sub(ONE, pI), q(r2 as number, (r2 as number) + (w2 as number)));
      expectAnswer(x, div(p1, add(p1, p2)), where);
      if (pI[0] * 2 === pI[1]) expectKey(x, q(r1 as number, (r1 as number) + (r2 as number)), where);
      else {
        const a = q(r1 as number, (r1 as number) + (w1 as number));
        const b = q(r2 as number, (r2 as number) + (w2 as number));
        expectKey(x, div(a, add(a, b)), where);
      }
      return branch;
    });
  });
});

// ---------------------------------------------------------------- c6 odds

describe('Q22 probe: odds', () => {
  it('odds-to-probability: lay out the chances for and against', () => {
    probe('Q22.odds-to-probability', ['in favour of', 'against'], (x, where) => {
      const m = /odds (in favour of|against) .+ are (\d+):(\d+)\./.exec(x.prompt.text);
      const [a, b] = [Number(m?.[2]), Number(m?.[3])];
      const favour = m?.[1] === 'in favour of';
      expectAnswer(x, q(favour ? a : b, a + b), where);
      expectKey(x, q(favour ? b : a, a + b), where);
      return m?.[1] ?? '';
    });
  });

  it('probability-to-odds: chances for against chances against; every why names the right order', () => {
    probe(
      'Q22.probability-to-odds',
      ['in favour of', 'against'],
      (x, where) => {
        const t = x.prompt.text;
        const m = /probability of .+ (?:is|as) (\d+)\/(\d+)\./.exec(t);
        const [k, n] = [Number(m?.[1]), Number(m?.[2])];
        const against = /odds against/.test(t);
        expect(answerText(x), where).toBe(against ? `${(n - k) / gcd(n - k, k)}:${k / gcd(n - k, k)}` : `${k / gcd(k, n - k)}:${(n - k) / gcd(k, n - k)}`);
        for (const e of x.errors) {
          if (/^Odds (against|in favour)/.test(e.why)) expect(e.why, where).toMatch(against ? /^Odds against/ : /^Odds in favour/);
          if (!against) expect(e.why, where).not.toMatch(/compare the chances against/);
        }
        return against ? 'against' : 'in favour of';
      },
      false,
    );
  });

  it('odds-two-solvers: turn each odds into a probability, then 1 − P(neither)', () => {
    probe('Q22.odds-two-solvers', ['puzzle', 'contest'], (x, where) => {
      const t = x.prompt.text;
      const f = /odds in favour of .+? are (\d+):(\d+)/.exec(t);
      const g = /odds against .+? are (\d+):(\d+)/.exec(t);
      const pa = q(Number(f?.[1]), Number(f?.[1]) + Number(f?.[2]));
      const pb = q(Number(g?.[2]), Number(g?.[1]) + Number(g?.[2]));
      expectAnswer(x, patterns([pa, pb], (s) => s.some(Boolean)), where);
      expectKey(x, patterns([pa, q(Number(g?.[1]), Number(g?.[1]) + Number(g?.[2]))], (s) => s.some(Boolean)), where);
      for (const s of visibleStrings(x)) expect(s, where).not.toMatch(/puzzle/.test(t) ? /\bquestion gets\b/ : /\bpuzzle\b/);
      return /contest/.test(t) ? 'contest' : 'puzzle';
    });
  });
});

// ---------------------------------------------------------------- c7 expectation and variance

const distribution = (x: McqQuestion) => rows(x).map((r) => ({ x: Number(r[0]), p: r[1] ?? '' }));

describe('Q22 probe: expectation and variance', () => {
  it('expectation-from-table: Σ x × p', () => {
    probe(
      'Q22.expectation-from-table',
      ['4', '5'],
      (x, where) => {
        const d = distribution(x).map((r) => ({ x: r.x, p: pct(r.p) }));
        expect(d.reduce<Q>((s, r) => add(s, r.p), [0, 1]), where).toEqual([1, 1]);
        expectAnswer(x, d.reduce<Q>((s, r) => add(s, mul(q(r.x), r.p)), [0, 1]), where);
        expectKey(x, q(d.reduce((s, r) => s + r.x, 0), d.length), where);
        expect(answerText(x), where).toMatch(/^\d+\.\d{2}$/);
        return String(d.length);
      },
      false,
    );
  });

  it('variance-from-table: average squared deviation from the mean; key takes away E(X)', () => {
    probe(
      'Q22.variance-from-table',
      ['3', '4'],
      (x, where) => {
        const d = distribution(x).map((r) => ({ x: r.x, p: pct(r.p) }));
        const mean = d.reduce<Q>((s, r) => add(s, mul(q(r.x), r.p)), [0, 1]);
        const v = d.reduce<Q>((s, r) => add(s, mul(mul(sub(q(r.x), mean), sub(q(r.x), mean)), r.p)), [0, 1]);
        expectAnswer(x, v, where);
        const ex2 = d.reduce<Q>((s, r) => add(s, mul(q(r.x * r.x), r.p)), [0, 1]);
        expectKey(x, sub(ex2, mean), where);
        return String(d.length);
      },
      false,
    );
  });

  it('game-expected-gain: net result face by face; key leaves out the fee', () => {
    const WINS: Record<string, (f: number) => boolean> = {
      'a six': (f) => f === 6,
      'a four': (f) => f === 4,
      'a 5 or a 6': (f) => f >= 5,
      'a multiple of 3': (f) => f % 3 === 0,
      'a number less than 3': (f) => f < 3,
      'a number from 2 to 5': (f) => f >= 2 && f <= 5,
      'a number greater than 1': (f) => f > 1,
    };
    const shown = new Set<string>();
    probe(
      'Q22.game-expected-gain',
      ['gain', 'loss', 'even'],
      (x, where) => {
        const t = x.prompt.text;
        const [fee, prize] = [...t.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));
        const name = /(?:shows|showing) (.+?)(?:, | wins)/.exec(t)?.[1] ?? '';
        const win = WINS[name];
        expect(win, `${where}: ${name}`).toBeDefined();
        shown.add(name);
        let total = 0;
        let wins = 0;
        for (let f = 1; f <= 6; f++) {
          total += (win as (f: number) => boolean)(f) ? (prize as number) - (fee as number) : -(fee as number);
          if ((win as (f: number) => boolean)(f)) wins += 1;
        }
        expect(wins, `${where}: half the faces win`).not.toBe(3);
        expectAnswer(x, q(total, 6), where);
        expectKey(x, q(wins * (prize as number), 6), where);
        expect(x.conventions.join(' '), where).toMatch(/not returned/);
        return total > 0 ? 'gain' : total < 0 ? 'loss' : 'even';
      },
      false,
    );
    expect(shown.size).toBe(7);
  });

  it('expectation-unknown-k: solve Σ P = 1, then Σ x × p', () => {
    probe(
      'Q22.expectation-unknown-k',
      ['k'],
      (x, where) => {
        const d = distribution(x).map((r) => ({ x: r.x, c: Number(/^(\d*)k$/.exec(r.p)?.[1] || 1) }));
        const total = d.reduce((s, r) => s + r.c, 0);
        expectAnswer(x, q(d.reduce((s, r) => s + r.x * r.c, 0), total), where);
        expectKey(x, q(d.reduce((s, r) => s + r.x * r.c, 0), 4), where);
        return 'k';
      },
      false,
    );
  });

  it('linear-change-mean-variance: E(aX + b), V(aX + b), SD(aX + b); minus signs are true minus signs', () => {
    probe(
      'Q22.linear-change-mean-variance',
      ['mean', 'negative mean', 'variance', 'sd'],
      (x, where) => {
        const t = x.prompt.text;
        const m = /mean (\d+) and variance (\d+)|E\(X\) = (\d+) and V\(X\) = (\d+)/.exec(t);
        const y = /Y = (−?)(\d*)X ([+−]) (\d+)/.exec(t);
        const mu = Number(m?.[1] ?? m?.[3]);
        const v = Number(m?.[2] ?? m?.[4]);
        const a = (y?.[1] === '−' ? -1 : 1) * Number(y?.[2] || 1);
        const b = (y?.[3] === '−' ? -1 : 1) * Number(y?.[4]);
        for (const o of x.options) expect(o.text, where).not.toMatch(/-/);
        if (/variance of Y/.test(t)) {
          expectAnswer(x, q(a * a * v), where);
          expectKey(x, q(a * v), where);
          for (const o of x.options) expect(value(o.text)[0] >= 0, `${where}: negative variance offered`).toBe(true);
          return 'variance';
        }
        if (/standard deviation of Y/.test(t)) {
          expectAnswer(x, q(Math.abs(a) * Math.sqrt(v)), where);
          for (const o of x.options) expect(value(o.text)[0] >= 0, `${where}: negative SD offered`).toBe(true);
          return 'sd';
        }
        expectAnswer(x, q(a * mu + b), where);
        expectKey(x, q(a * mu), where);
        return a * mu + b < 0 ? 'negative mean' : 'mean';
      },
      false,
    );
  });
});

describe('Q22 probe: coverage', () => {
  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
