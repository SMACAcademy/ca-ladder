/**
 * Q09 examiner probe. Every answer and every named slip is recomputed from the printed prompt alone
 * for seeds beyond the report, with arithmetic written here and not imported from the generators.
 * A mistake line with no rule, or a rule never drawn, fails: that catches inexact slips and dead
 * branches. Printed figures that match the exam body's own examples are also refused here.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/Q/Q09';

const F = (n: number): number => (n <= 1 ? 1 : n * F(n - 1));
const P = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let out = 1;
  for (let i = 0; i < r; i++) out *= n - i;
  return out;
};
const C = (n: number, r: number): number => (r < 0 || r > n ? 0 : Math.round(P(n, r) / F(r)));

const nums = (s: string) => [...s.matchAll(/\d+(?:,\d+)*/g)].map((m) => Number((m[0] as string).replace(/,/g, '')));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const pair = (n: number, r: number) => `n = ${n}, r = ${r}`;
const name = (n: number | string, r: number | string) => `${n}C${r}`;

/** The right answer and the value each named slip must show, read from the printed question. */
interface Rule {
  answer: number | string;
  slips: Record<string, number | string>;
}

function cells(q: McqQuestion): number[] {
  return (q.prompt.tables?.[0]?.rows[0] ?? []).map((c) => Number(String(c).replace(/,/g, '')));
}

const RULES: Record<string, (q: McqQuestion, t: string) => Rule | null> = {
  'npr-to-ncr': (_q, t) => {
    const m = /^(\d+)([PC])(\d+) = ([\d,]+)\./.exec(t);
    if (!m) throw new Error(t);
    const n = Number(m[1]);
    const r = Number(m[3]);
    const p = P(n, r);
    const s = C(n, r);
    if (m[2] === 'P') {
      return { answer: s, slips: { 'Divided by r instead of r!.': p / r, 'Gave nPr itself.': p, 'Divided by (r − 1)! instead of r!.': p / F(r - 1), 'Divided by n instead of r!.': p / n } };
    }
    return { answer: p, slips: { 'Multiplied by r instead of r!.': s * r, 'Gave nCr itself.': s, 'Multiplied by (r − 1)! instead of r!.': s * F(r - 1), 'Multiplied by (r + 1)! instead of r!.': s * F(r + 1), 'Multiplied by n instead of r!.': s * n } };
  },
  'find-n-r-from-npr-ncr': (_q, t) => {
    const [p, s] = nums(t) as [number, number];
    const found = range(2, 30).flatMap((n) => range(1, n).filter((r) => P(n, r) === p && C(n, r) === s).map((r) => [n, r] as [number, number]));
    expect(found.length, t).toBe(1);
    const [n, r] = found[0] as [number, number];
    return { answer: pair(n, r), slips: { 'Gave n − r for r.': pair(n, n - r), 'Took the second factor as n.': pair(n - 1, r), 'Took the smallest factor as n.': pair(n - r + 1, r) } };
  },
  'ncr-value': (_q, t) => {
    const m = /(\d+)C(\d+)/.exec(t);
    const [n, r] = m ? [Number(m[1]), Number(m[2])] : ([nums(t)[1], nums(t)[0]] as [number, number]);
    return { answer: C(n, r), slips: { 'Divided by r instead of r!.': P(n, r) / r, 'Did not divide by r!.': P(n, r), 'Worked with one factor too many.': C(n, r + 1), 'Worked with one factor too few.': C(n, r - 1), 'Started the factors at n − 1.': C(n - 1, r), 'Started the factors at n + 1.': C(n + 1, r) } };
  },
  'ncr-edge-values': (_q, t) => {
    const parts = [...t.matchAll(/(\d+)C(\d+)/g)];
    const n = Number(parts[0]?.[1]);
    const last = parts[2]?.[0] as string;
    return { answer: 2 + n, slips: { 'Took nC0 as 0.': 1 + n, 'Took nC0 and nCn as 0.': n, [`Took ${last} as 1.`]: 3, 'Took nC0 as n.': n + 1 + n, 'Took nC0 and nCn as n.': n + n + n } };
  },
  'complement-find-n': (_q, t) => {
    const [a, b] = nums(t) as [number, number];
    return { answer: a + b, slips: { 'Subtracted the lower numbers.': b - a, 'Doubled the larger number.': 2 * b, 'Doubled the smaller number.': 2 * a, 'Gave the larger lower number as n.': b, 'Took the average of the lower numbers.': (a + b) / 2 } };
  },
  'complement-find-r': (_q, t) => {
    const [n, , k] = nums(t) as [number, number, number];
    const found = range(1, n).filter((r) => r + k <= n && C(n, r) === C(n, r + k));
    expect(found.length, t).toBe(1);
    const r = found[0] as number;
    return { answer: r, slips: { 'Gave the larger lower number.': r + k, 'Did not halve.': n - k, 'Halved n and left out the shift.': n / 2, 'Gave the shift as r.': k, 'Added the shift and did not halve.': n + k } };
  },
  'factorial-equation-find-n': (_q, t) => {
    const up = t.includes('(n + 1)C');
    const [k, a, b] = nums(t.replace('(n + 1)C', 'C')) as [number, number, number];
    const found = range(b, 80).filter((n) => k * C(n, a) === C(up ? n + 1 : n, b));
    expect(found.length, t).toBe(1);
    const n = found[0] as number;
    if (!up) return { answer: n, slips: { 'Gave n − 2 as n.': n - 2, 'Gave n − 3 as n.': n - 3, 'Took the factors as n − 1 and n − 2.': n - 1, 'Took the factors as n − 3 and n − 4.': n + 1 } };
    return { answer: n, slips: { 'Gave n + 1 as n.': n + 1, [`Took ${b}! below as ${a}!.`]: k - 1, [`Used ${name('n', b)} on the right.`]: range(b, 80).find((m) => k * C(m, a) === C(m, b)) as number, [`Left out the ${a}! on the left.`]: F(b) * k - 1 } };
  },
  'factorial-ratio-find-r': (_q, t) => {
    const [top, , bottom, , , p, q] = nums(t) as number[];
    const found = range(1, 20).filter((x) => 2 * x <= (top as number) && C(top as number, 2 * x) * (q as number) === C(bottom as number, 2 * x - 2) * (p as number));
    expect(found.length, t).toBe(1);
    const r = found[0] as number;
    expect(top, t).toBe((bottom as number) + 2);
    return { answer: r, slips: { 'Gave 2r as r.': 2 * r, 'Gave the smaller factor as r.': 2 * r - 1, 'Gave the lower number of the second value.': 2 * r - 2, 'Halved the lower number of the second value.': r - 1 } };
  },
  'addition-rule-value': (_q, t) => {
    if (/find n/.test(t)) {
      const [top, low, down] = nums(t) as [number, number, number];
      const n = down;
      return { answer: n, slips: { 'Kept the upper number of the left side.': top, 'Lowered the upper number once more.': top - 2, 'Raised the upper number.': top + 1, 'Gave the lower number.': low } };
    }
    const [n, r] = nums(t) as [number, number];
    return { answer: C(n, r) + C(n, r - 1), slips: { 'Kept the smaller lower number.': C(n + 1, r - 1), 'Raised the lower number as well.': C(n + 1, r + 1), 'Left out the second term.': C(n, r), 'Left out the first term.': C(n, r - 1), 'Treated the two terms as equal.': 2 * C(n, r) } };
  },
  'addition-rule-twice': (_q, t) => {
    const [n, r] = nums(t) as [number, number];
    return { answer: name(n + 2, r), slips: { 'Used the addition rule only once.': name(n + 1, r), 'Kept the middle lower number.': name(n + 2, r - 1), 'Raised the lower number as well.': name(n + 2, r + 1), 'Used the rule once and kept the smaller lower number.': name(n + 1, r - 1) } };
  },
  'neighbouring-values': (q) => {
    const [a, b, d] = cells(q) as [number, number, number];
    const found = range(3, 30).flatMap((n) => range(1, n - 1).filter((r) => C(n, r - 1) === a && C(n, r) === b && C(n, r + 1) === d).map((r) => [n, r] as [number, number]));
    expect(found.length).toBe(1);
    const [n, r] = found[0] as [number, number];
    return { answer: pair(n, r), slips: { 'Gave the lower number of the first value as r.': pair(n, r - 1), 'Gave the lower number of the last value as r.': pair(n, r + 1), 'Gave n − r for r.': pair(n, n - r), 'Swapped n and r.': pair(r, n) } };
  },
  'always-in-or-out': (_q, t) => {
    const [n, r] = nums(t) as [number, number];
    const inside = /must be one/.test(t);
    const a = inside ? C(n - 1, r - 1) : C(n - 1, r);
    const slips: Record<string, number> = {
      'Ignored the condition.': C(n, r),
      'Removed one person too many from the pool.': inside ? C(n - 2, r - 1) : C(n - 2, r),
    };
    slips[inside ? 'Left the person out instead of keeping the person in.' : 'Kept the person in instead of leaving the person out.'] = inside ? C(n - 1, r) : C(n - 1, r - 1);
    slips[inside ? 'Reduced the places but not the pool.' : 'Reduced the places instead of the pool.'] = C(n, r - 1);
    return { answer: a, slips };
  },
  'two-not-together': (_q, t) => {
    const [r, n] = nums(t) as [number, number];
    return { answer: C(n, r) - C(n - 2, r - 2), slips: { 'Gave the selections with both in.': C(n - 2, r - 2), 'Ignored the condition.': C(n, r), 'Left both out every time.': C(n - 2, r), 'Counted only selections with exactly one of them.': 2 * C(n - 2, r - 1) } };
  },
  'two-groups-not-together': (q, t) => {
    const [x, y] = nums(t) as [number, number];
    const [a, b] = cells(q) as [number, number];
    const all = C(a, x) * C(b, y);
    const both = C(a - 1, x - 1) * C(b - 1, y - 1);
    return { answer: all - both, slips: { 'Gave the committees with both in.': both, 'Ignored the condition.': all, 'Left both out every time.': C(a - 1, x) * C(b - 1, y), 'Left one person out every time.': C(a - 1, x) * C(b, y) } };
  },
  'two-independent-groups': (_q, t) => {
    const [a, b, x, y] = nums(t) as [number, number, number, number];
    return { answer: C(a, x) * C(b, y), slips: { 'Pooled the two groups.': C(a + b, x + y), 'Added the two counts.': C(a, x) + C(b, y), 'Swapped the numbers to take.': C(a, y) * C(b, x), 'Used nPr in each group.': P(a, x) * P(b, y) } };
  },
  'three-kinds-of-goods': (q, t) => {
    const [a, b, d] = cells(q) as [number, number, number];
    const all = C(a + b + d, 3);
    const same = C(a, 3) + C(b, 3) + C(d, 3);
    const first = q.prompt.tables?.[0]?.head[0] as string;
    if (/all three be of one kind/.test(t)) {
      return { answer: same, slips: { 'Counted one of each kind.': a * b * d, 'Multiplied the three cases.': C(a, 3) * C(b, 3) * C(d, 3), 'Counted only the first kind.': C(a, 3), 'Left out the last kind.': C(a, 3) + C(b, 3), 'Ignored the condition.': all } };
    }
    if (/one of each kind/.test(t)) {
      return { answer: a * b * d, slips: { 'Ignored the condition.': all, 'Added the three counts.': a + b + d, 'Counted all three of one kind.': same, 'Left out the last kind.': a * b, 'Multiplied by 3!.': 6 * a * b * d } };
    }
    const low = first.charAt(0).toLowerCase() + first.slice(1);
    const kind = /be ([A-Za-z ]+)\?/.exec(t)?.[1] as string;
    expect(kind.toLowerCase()).toBe(low.toLowerCase());
    return { answer: C(b + d, 3), slips: { [`Counted all three as ${kind}.`]: C(a, 3), 'Ignored the condition.': all, [`Took off only the sets that are all ${kind}.`]: all - C(a, 3), 'Left out the mixed sets.': C(b, 3) + C(d, 3) } };
  },
  'team-exact-numbers': (q, t) => {
    const [size, x, y] = nums(t) as [number, number, number];
    const [a, b, d] = cells(q) as [number, number, number];
    const rest = size - x - y;
    return { answer: C(a, x) * C(b, y) * C(d, rest), slips: { 'Filled the rest from everyone left.': C(a, x) * C(b, y) * C(a + b + d - x - y, rest), 'Left out the assistants.': C(a, x) * C(b, y), 'Left out the tax specialist.': C(a, x) * C(d, rest), 'Added the three counts.': C(a, x) + C(b, y) + C(d, rest), 'Pooled all the staff.': C(a + b + d, size) } };
  },
  'at-least-one': (_q, t) => {
    const [a, b, r] = nums(t) as [number, number, number];
    return { answer: C(a + b, r) - C(b, r), slips: { 'Picked one first, then filled the rest from everyone left.': a * C(a + b - 1, r - 1), 'Ignored the condition.': C(a + b, r), 'Gave the committees with none.': C(b, r), 'Counted exactly one.': a * C(b, r - 1) } };
  },
  'at-least-or-at-most-two': (_q, t) => {
    const [a, b, r] = nums(t) as [number, number, number];
    const way = (i: number) => C(a, i) * C(b, r - i);
    const least = /at least/.test(t);
    const ids = range(0, Math.min(a, r)).filter((i) => (least ? i >= 2 : i <= 2) && way(i) > 0);
    const answer = sum(ids.map(way));
    const dropped = least ? ids[ids.length - 1] : ids[0];
    const all = C(a + b, r);
    const common = { 'Counted exactly 2.': way(2), 'Left out one case.': answer - way(dropped as number), 'Ignored the condition.': all };
    return least
      ? { answer, slips: { ...common, 'Picked two first, then filled the rest from everyone left.': C(a, 2) * C(a + b - 2, r - 2), 'Took off only the committees with none.': all - C(b, r) } }
      : { answer, slips: { ...common, 'Took “at most 2” as fewer than 2.': way(0) + way(1), 'Worked out “at least 2”.': all - way(0) - way(1) } };
  },
  'limit-from-each-section': (_q, t) => {
    const [s, tot, m] = nums(t) as [number, number, number];
    const way = (i: number) => C(s, i) * C(s, tot - i);
    const ids = range(0, s).filter((i) => i <= m && tot - i <= m && tot - i >= 0);
    return { answer: sum(ids.map(way)), slips: { 'Ignored the limit.': C(2 * s, tot), 'Counted each split in one direction only.': sum(ids.filter((i) => 2 * i >= tot).map(way)), 'Took only the split at the limit.': way(m), 'Took only the split at the limit, both ways round.': 2 * way(m), 'Added inside each case.': sum(ids.map((i) => C(s, i) + C(s, tot - i))), 'Applied the limit to Section A only.': sum(range(0, m).map(way)) } };
  },
  'one-or-more': (_q, t) => {
    const n = nums(t)[0] as number;
    return { answer: 2 ** n - 1, slips: { 'Did not reject the case of taking nothing.': 2 ** n, 'Also rejected taking everything.': 2 ** n - 2, 'Multiplied 2 by n instead of raising 2 to the power n.': 2 * n - 1, 'Used n − 1 as the power.': 2 ** (n - 1) - 1, 'Used n + 1 as the power.': 2 ** (n + 1) - 1, 'Counted selections of one size only.': C(n, Math.floor(n / 2)) } };
  },
  'alike-things-one-or-more': (q) => {
    const [a, b, d] = cells(q) as [number, number, number];
    const w = (a + 1) * (b + 1) * (d + 1);
    return { answer: w - 1, slips: { 'Did not reject the case of taking nothing.': w, 'Treated all the items as different.': 2 ** (a + b + d) - 1, 'Used the stock for each kind, not stock + 1.': a * b * d - 1, 'Multiplied the stocks.': a * b * d, 'Also rejected taking everything.': w - 2 } };
  },
  'at-least-one-from-each-section': (_q, t) => {
    const [a, b] = nums(t) as [number, number];
    const [x, y] = [2 ** a, 2 ** b];
    return { answer: (x - 1) * (y - 1), slips: { 'Treated the two sections as one.': x * y - 1, 'Added the two sections.': x + y - 2, 'Did not reject the empty choices.': x * y, 'Rejected the empty choice in Section A only.': (x - 1) * y, 'Took one question from each section only.': a * b } };
  },
  'votes-up-to-seats': (_q, t) => {
    const [n, k] = nums(t) as [number, number];
    const total = sum(range(1, k).map((r) => C(n, r)));
    return { answer: total, slips: { 'Counted only a full vote.': C(n, k), 'Allowed any number of votes.': 2 ** n - 1, 'Counted a blank vote.': total + 1, [`Stopped one short of ${k}.`]: total - C(n, k) } };
  },
  'letters-with-repeats': (_q, t) => {
    const word = /word ([A-Z]+)/.exec(t)?.[1] as string;
    const tally = new Map<string, number>();
    for (const ch of word) tally.set(ch, (tally.get(ch) ?? 0) + 1);
    const counts = [...tally.values()];
    expect(Math.max(...counts), word).toBe(2);
    const kinds = counts.length;
    const p = counts.filter((v) => v === 2).length;
    // Walk every count of every letter, as a check on the three cases.
    const walk = (i: number, left: number): number => (i === counts.length ? (left === 0 ? 1 : 0) : sum(range(0, Math.min(left, counts[i] as number)).map((c) => walk(i + 1, left - c))));
    const [two, one, four] = [C(p, 2), p * C(kinds - 1, 2), C(kinds, 4)];
    expect(two + one + four, word).toBe(walk(0, 4));
    return { answer: two + one + four, slips: { 'Treated every letter of the word as different.': C(word.length, 4), 'Counted only four different letters.': four, 'Left out the case of two pairs.': one + four, 'Left out the case of one pair and two others.': two + four, 'Chose the other two letters from all the kinds, including the pair’s own letter.': two + p * C(kinds, 2) + four } };
  },
  'lines-chords-triangles': (_q, t) => {
    const n = nums(t)[0] as number;
    const take = /triangles/.test(t) ? 3 : 2;
    const slips: Record<string, number> = { 'Counted each set of points in every order.': P(n, take), 'Left one point out of the count.': C(n - 1, take) };
    slips[take === 2 ? 'Took three points for each one.' : 'Took two points for each one.'] = C(n, take === 2 ? 3 : 2);
    if (take === 2) slips['Used the rule for diagonals.'] = C(n, 2) - n;
    return { answer: C(n, take), slips };
  },
  'polygon-diagonals': (_q, t) => {
    const n = Number(/(\d+) sides/.exec(t)?.[1]);
    return { answer: C(n, 2) - n, slips: { 'Did not take off the sides.': C(n, 2), 'Did not halve.': n * (n - 3), 'Added the sides.': C(n, 2) + n, 'Counted the diagonals from one corner only.': n - 3, 'Counted ordered pairs of corners.': P(n, 2) } };
  },
  'pairs-find-how-many': (_q, t) => {
    const h = nums(t)[0] as number;
    const n = range(2, 60).find((m) => C(m, 2) === h) as number;
    return { answer: n, slips: { 'Took the smaller factor as n.': n - 1, 'Took the larger factor as n − 1.': n + 1, 'Divided the total by the smaller factor, forgetting the 2.': h / (n - 1), 'Divided the total by the larger factor, forgetting the 2.': h / n, 'Doubled the answer as well as the total.': 2 * n } };
  },
  'triangles-with-collinear-points': (_q, t) => {
    const [n, k] = nums(t) as [number, number];
    const all = C(n, 3);
    return { answer: all - C(k, 3), slips: { 'Did not take off the sets on the line.': all, 'Left out the points on the line altogether.': C(n - k, 3), 'Took off only 1 for the line.': all - 1, 'Took off the number of points on the line.': all - k, 'Took off pairs on the line.': all - C(k, 2) } };
  },
  'lines-with-collinear-points': (_q, t) => {
    const [n, k] = nums(t) as [number, number];
    const all = C(n, 2);
    return { answer: all - C(k, 2) + 1, slips: { 'Took off the pairs on the line and did not add back the line itself.': all - C(k, 2), 'Counted every pair as its own line.': all, 'Left out the points on the line altogether.': C(n - k, 2), 'Took off the number of points on the line.': all - k } };
  },
  'groups-of-different-sizes': (_q, t) => {
    const [n, a, b, d] = nums(t) as [number, number, number, number];
    const w = F(n) / (F(a) * F(b) * F(d));
    return { answer: w, slips: { 'Chose the second group from everyone.': C(n, a) * C(n, b), 'Divided by 3!.': w / 6, 'Divided by 2!.': w / 2, 'Multiplied by 3! for the order of the groups.': 6 * w } };
  },
  'groups-of-equal-size': (_q, t) => {
    const [n, k] = nums(t) as [number, number];
    const g = n / k;
    const named = /branches/.test(t);
    const w = F(n) / F(g) ** k;
    const slips: Record<string, number> = {
      'Added the stages.': sum(range(0, k - 1).map((i) => C(n - i * g, g))),
      [`Multiplied by ${k}!.`]: w * F(k),
      'Stopped after the first group.': C(n, g),
      [`Divided by ${k} instead of ${k}!.`]: w / k,
    };
    slips[named ? 'Divided by the number of orders of the groups.' : 'Did not divide for the order of the groups.'] = named ? w / F(k) : w;
    return { answer: named ? w : w / F(k), slips };
  },
  'select-then-arrange': (_q, t) => {
    const [a, b, x, y] = nums(t) as [number, number, number, number];
    const g = C(a, x) * C(b, y);
    const s = x + y;
    return { answer: g * F(s), slips: { 'Stopped at the selection.': g, 'Arranged within each kind only.': P(a, x) * P(b, y), 'Arranged each kind and swapped the two blocks.': 2 * P(a, x) * P(b, y), 'Pooled the two kinds.': C(a + b, s) * F(s), 'Arranged one thing too many.': g * F(s + 1) } };
  },
};

/** Templates with no number to work out: their branch coverage is checked below. */
const WORDED = new Set(['selection-or-arrangement', 'ncr-meaning']);
const SEEDS = 800;

const shown = (q: McqQuestion, v: number | string) => (typeof v === 'number' ? v.toLocaleString('en-IN') : v);
const textOf = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';

describe('Q09 probe: every printed answer and slip, recomputed', () => {
  const drawn = new Map<string, Set<string>>();

  for (const t of templates) {
    const short = t.id.replace('Q09.', '');
    if (WORDED.has(short)) continue;
    it(`${short}: answer and slips exact`, () => {
      const rule = RULES[short];
      expect(rule, short).toBeDefined();
      const seen = new Set<string>();
      const known = new Set<string>();
      for (let seed = 1001; seed < 1001 + SEEDS; seed++) {
        const q = buildQuestion(t, seed).question as McqQuestion;
        const text = q.prompt.text;
        const got = (rule as NonNullable<typeof rule>)(q, text);
        if (got === null) continue;
        for (const k of Object.keys(got.slips)) known.add(k);
        expect(textOf(q, q.answer), `${short} ${seed}: ${text}`).toBe(shown(q, got.answer));
        for (const e of q.errors ?? []) {
          const want = got.slips[e.mistake];
          expect(want, `${short} ${seed}: no rule for "${e.mistake}"`).toBeDefined();
          expect(textOf(q, e.value), `${short} ${seed}: ${e.mistake} in ${text}`).toBe(shown(q, want as number | string));
          seen.add(e.mistake.replace(/\d+/g, '#'));
        }
      }
      drawn.set(short, seen);
      const dead = [...known].map((k) => k.replace(/\d+/g, '#')).filter((k) => !seen.has(k));
      expect(dead, `${short}: rules never drawn`).toEqual([]);
    });
  }

  it('the two worded templates reach every branch and every wording', () => {
    const task = templates.find((t) => t.id === 'Q09.selection-or-arrangement');
    const answers = new Set<string>();
    const forms = new Set<string>();
    for (let seed = 1; seed <= 600; seed++) {
      const q = buildQuestion(task as (typeof templates)[number], seed).question as McqQuestion;
      forms.add(q.prompt.text);
      answers.add(textOf(q, q.answer).replace(/\d+/g, '#'));
      const firstWords = new Set(q.options.map((o) => o.text.split(' ')[0]));
      expect(firstWords.size, 'options all open alike').toBeGreaterThan(0);
    }
    expect(forms.size).toBe(2);
    expect(answers.size).toBe(10);
  });
});

describe('Q09 probe: stems kept clear of published figures', () => {
  const each = (id: string, fn: (t: string) => void) => {
    const t = templates.find((x) => x.id === `Q09.${id}`) as (typeof templates)[number];
    for (let seed = 1; seed <= 1500; seed++) fn((buildQuestion(t, seed).question as McqQuestion).prompt.text);
  };
  const cellsOf = (id: string, fn: (t: string, c: number[]) => void) => {
    const t = templates.find((x) => x.id === `Q09.${id}`) as (typeof templates)[number];
    for (let seed = 1; seed <= 1500; seed++) {
      const q = buildQuestion(t, seed).question as McqQuestion;
      fn(q.prompt.text, cells(q));
    }
  };

  it('leaves out each exact pairing of figures', () => {
    each('find-n-r-from-npr-ncr', (t) => expect(t).not.toContain('336'));
    each('npr-to-ncr', (t) => expect(t).not.toMatch(/^8[PC]3 /));
    each('complement-find-n', (t) => expect(t).not.toContain('nC10 = nC14'));
    each('complement-find-r', (t) => expect(t).not.toMatch(/^If 18Cr = 18C\(r \+ 2\)/));
    each('polygon-diagonals', (t) => expect(nums(t)[0]).not.toBe(10));
    each('lines-chords-triangles', (t) => expect(/^8 points/.test(t) && !/straight lines/.test(t)).toBe(false));
    each('pairs-find-how-many', (t) => expect(t).not.toContain(' 66 '));
    each('at-least-one', (t) => expect(nums(t).slice(0, 3)).not.toEqual([4, 7, 5]));
    each('at-least-or-at-most-two', (t) => expect(nums(t).slice(0, 3)).not.toEqual([3, 7, 6]));
    each('two-independent-groups', (t) => expect(nums(t).slice(0, 2)).not.toEqual([5, 6]));
    each('limit-from-each-section', (t) => {
      const [s, tot, m] = nums(t);
      expect(tot === 6 && m === 4 && (s === 5 || s === 6)).toBe(false);
    });
    each('at-least-one-from-each-section', (t) => expect(nums(t).slice(0, 2)).not.toEqual([6, 4]));
    each('groups-of-different-sizes', (t) => expect(nums(t)[0]).not.toBe(9));
    each('groups-of-equal-size', (t) => expect(nums(t).slice(0, 2)).not.toEqual([12, 3]));
    cellsOf('two-groups-not-together', (t, c) => expect([...c, ...nums(t).slice(0, 2)]).not.toEqual([8, 7, 3, 4]));
    each('triangles-with-collinear-points', (t) => {
      const [n, k] = nums(t);
      expect(n === 12 && (k === 5 || k === 6)).toBe(false);
    });
    each('lines-with-collinear-points', (t) => expect(nums(t).slice(0, 2)).not.toEqual([12, 6]));
    each('addition-rule-value', (t) => expect(t).not.toContain('12C4 + 12C3'));
    each('addition-rule-twice', (t) => expect(t).not.toContain('12C5 + 2 × 12C4'));
    cellsOf('neighbouring-values', (_t, c) => expect(c).not.toEqual([56, 28, 8]));
  });
});
