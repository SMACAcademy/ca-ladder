/**
 * Examiner probe for A09. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic written here, for seeds 1000 to 1300 of every
 * template. Each test also records which branch every seed took (method, part-year path, profit or
 * loss, statement or wording) and fails if a branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type {
  EntryLine,
  EntryQuestion,
  FormatQuestion,
  FormatRow,
  LongQuestion,
  McqQuestion,
  NumericQuestion,
  Question,
  SetQuestion,
  TfQuestion,
} from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/A/A09';
import { ALL_ASSETS } from '@/generators/A/A09.shared';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

// ---------------------------------------------------------------- reading the printed question

const MONTHS = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'];

/** Every template the probe has built, so the last test can check none was left out. */
const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

/** '₹ 1,20,000', '15%', '8 years', 'Nil' as a number. */
function num(cell: string | undefined): number {
  if (cell === undefined) return NaN;
  if (cell.trim() === 'Nil') return 0;
  const m = /-?[\d,]+(\.\d+)?/.exec(cell);
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}

const rows = (q: Question, t = 0): string[][] => q.prompt.tables?.[t]?.rows ?? [];
const row = (q: Question, r: number, t = 0): string[] => rows(q, t)[r] ?? [];
const head = (q: Question, t = 0): string[] => q.prompt.tables?.[t]?.head ?? [];
const rupeesIn = (s: string): number[] => [...s.matchAll(/₹ ([\d,]+)/g)].map((m) => Number((m[1] ?? '').replace(/,/g, '')));

/** Month index (0 = April) and financial year (by its 1 April calendar year) of a printed date. */
function dateParts(date: string): { idx: number; fy: number } {
  const m = /(\d{1,2}) (\w+) (\d{4})/.exec(date);
  if (!m) throw new Error(`no date in ${date}`);
  const idx = MONTHS.indexOf(m[2] ?? '');
  const cy = Number(m[3]);
  if (idx < 0) throw new Error(`bad month in ${date}`);
  return { idx, fy: idx >= 9 ? cy - 1 : cy };
}
const monthNo = (date: string) => {
  const d = dateParts(date);
  return d.fy * 12 + d.idx;
};
const datesIn = (s: string) => [...s.matchAll(/\d{1,2} (?:January|February|March|April|May|June|July|August|September|October|November|December) \d{4}/g)].map((m) => m[0]);

/** Method and rate read from a convention line. */
function methodOf(q: Question): { slm: boolean; r: number } {
  for (const c of q.conventions) {
    const m = /at (\d+)% (of original cost )?a year on the (straight-line|written-down value) method/.exec(c);
    if (m) return { slm: m[3] === 'straight-line', r: Number(m[1]) / 100 };
  }
  throw new Error(`no method in ${q.conventions.join(' | ')}`);
}

/**
 * Depreciation by financial year for an asset held from the first day of month `from` to the end of
 * month `to - 1` (month numbers as monthNo): straight-line on cost, written-down value on the book
 * value at the start of each financial year.
 */
function byYear(slm: boolean, cost: number, r: number, from: number, to: number): Map<number, number> {
  const out = new Map<number, number>();
  let book = cost;
  for (let fy = Math.floor(from / 12); fy * 12 < to; fy++) {
    const months = Math.min(to, fy * 12 + 12) - Math.max(from, fy * 12);
    const charge = ((slm ? cost : book) * r * months) / 12;
    book -= charge;
    out.set(fy, charge);
  }
  return out;
}
const total = (m: Map<number, number>) => [...m.values()].reduce((a, b) => a + b, 0);
const at = (m: Map<number, number>, fy: number) => m.get(fy) ?? 0;

/** Vehicles are delivered or registered, never installed (ruling R72). */
const VEHICLES = ['delivery van', 'goods truck', 'mini tempo', 'forklift'];
const ROAD_VEHICLES = ['delivery van', 'goods truck', 'mini tempo'];
const vehicleIn = (s: string) => VEHICLES.find((v) => s.toLowerCase().includes(v));
const promptText = (q: Question) => [q.prompt.text, ...(q.prompt.tables ?? []).flatMap((t) => [...t.head, ...t.rows.flat()])].join(' | ');
const installWords = /install|foundation|test runs/i;

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const whole = (n: number) => close(n, Math.round(n));

const key = (l: EntryLine) => `${l.side}|${l.account}|${Math.round(l.amount)}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) => a.map(key).sort().join() === b.map(key).sort().join();
const dr = (account: string, amount: number): EntryLine => ({ account, side: 'dr', amount });
const cr = (account: string, amount: number): EntryLine => ({ account, side: 'cr', amount });

/** The row's label and cells, for comparing a ledger account row by row. */
const show = (r: FormatRow) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : Math.round(c))).join('/')}|${r.given ? 'g' : ''}${r.subtotal ? 's' : ''}`;
const fr = (label: string, d: number | null, c: number | null, flags: { given?: boolean; subtotal?: boolean } = {}): FormatRow => ({
  label,
  cells: [d, c],
  ...(flags.given ? { given: true } : {}),
  ...(flags.subtotal ? { subtotal: true } : {}),
});

/** Each year of a ledger account (closed by a Balance c/d row) has equal debits and credits. */
function eachYearBalances(q: FormatQuestion): boolean {
  let d = 0;
  let c = 0;
  let closed = false;
  let years = 0;
  for (const r of q.answer) {
    if (r.subtotal) {
      if (!closed || !close(r.cells[0] ?? NaN, d) || !close(r.cells[1] ?? NaN, c)) return false;
      [d, c, closed] = [0, 0, false];
      continue;
    }
    if (closed) [d, c, closed] = [0, 0, false];
    d += r.cells[0] ?? 0;
    c += r.cells[1] ?? 0;
    if (/Balance c\/d$/.test(r.label)) {
      years++;
      if (!close(d, c)) return false;
      closed = true;
    }
  }
  return years > 0;
}

/** Collects the branches seen and checks, at the end, that every expected branch appeared. */
class Branches {
  private seen = new Set<string>();
  hit(...names: string[]) {
    for (const n of names) this.seen.add(n);
  }
  hasAll(want: string[]) {
    return want.every((w) => this.seen.has(w));
  }
  expectAll(want: string[]) {
    expect(want.filter((w) => !this.seen.has(w))).toEqual([]);
  }
}

/**
 * Runs `body` for seeds 1000 to 1300, then keeps going past 1300 (up to seed 40000) until every branch
 * in `want` has appeared, so rare branches are forced and checked too.
 */
function sweep(want: string[], body: (seed: number, b: Branches) => void) {
  const b = new Branches();
  for (const seed of SEEDS) body(seed, b);
  for (let seed = 1301; !b.hasAll(want) && seed <= 40000; seed++) body(seed, b);
  b.expectAll(want);
}

/** Index of the first pattern matching the text, as a branch name. */
function which(text: string, patterns: RegExp[], prefix = 'w'): string {
  const i = patterns.findIndex((p) => p.test(text));
  if (i < 0) throw new Error(`no wording matched: ${text}`);
  return `${prefix}${i}`;
}
const allOf = (n: number, prefix = 'w') => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

/** The numeric error with the named mistake, by a phrase of its mistake text. */
function errorValue(q: NumericQuestion, phrase: string): number | undefined {
  return q.errors.find((e) => e.mistake.includes(phrase))?.value;
}

// ---------------------------------------------------------------- numeric templates

describe('A09 probe: numeric templates recomputed from the printed question', () => {
  it('slm-annual', () => {
    sweep(allOf(3), (seed, b) => {
      const q = build<NumericQuestion>('A09.slm-annual', seed);
      const [cost, res, life] = row(q, 0).map(num) as [number, number, number];
      expect(q.answer, `seed ${seed}`).toBe((cost - res) / life);
      expect(errorValue(q, 'Ignored the residual'), `seed ${seed}`).toBe(Math.round(cost / life));
      expect(res / cost).toBeGreaterThanOrEqual(0.02 - 1e-9);
      expect(res / cost).toBeLessThanOrEqual(0.1 + 1e-9);
      b.hit(which(q.prompt.text, [/sold as scrap/, /put .* into use/, /has recorded/]));
    });
  });

  it('slm-rate-from-life', () => {
    sweep(allOf(3), (seed, b) => {
      const q = build<NumericQuestion>('A09.slm-rate-from-life', seed);
      const [cost, res, life] = row(q, 0).map(num) as [number, number, number];
      const rate = ((cost - res) / life / cost) * 100;
      expect(q.answer, `seed ${seed}`).toBeCloseTo(rate, 9);
      expect(errorValue(q, 'Ignored the residual'), `seed ${seed}`).toBeCloseTo(100 / life, 2);
      const onBook = errorValue(q, 'book value after one year');
      if (onBook !== undefined) expect(onBook, `seed ${seed}`).toBeCloseTo(Math.round((((cost - res) / life) / (cost - (cost - res) / life)) * 10000) / 100, 9);
      b.hit(which(q.prompt.text, [/Find the yearly rate/, /express the straight-line/, /What percentage of the cost/]));
    });
  });

  it('wdv-annual', () => {
    sweep(['k1', 'k2', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.wdv-annual', seed);
      const [cost, opening, rate] = row(q, 0).map(num) as [number, number, number];
      const r = rate / 100;
      const bought = dateParts(datesIn(q.prompt.text).find((d) => /^1 April/.test(d)) ?? '').fy;
      const from = dateParts(head(q)[1] ?? '').fy;
      const k = from - bought;
      expect(opening, `seed ${seed}`).toBeCloseTo(cost * (1 - r) ** k, 6);
      expect(q.answer, `seed ${seed}`).toBeCloseTo(opening * r, 6);
      expect(errorValue(q, 'original cost'), `seed ${seed}`).toBe(Math.round(cost * r));
      b.hit(`k${k}`, which(q.prompt.text, [/Its book value on/, /has been depreciated every year since/, /Using the figures below/]));
    });
  });

  it('wdv-second-year', () => {
    sweep(['repairs', 'no-repairs', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.wdv-second-year', seed);
      const [cost, rate] = row(q, 0).map(num) as [number, number];
      const r = rate / 100;
      expect(q.answer, `seed ${seed}`).toBeCloseTo(cost * (1 - r) * r, 6);
      const repairs = /Repairs of (₹ [\d,]+)/.exec(q.prompt.text);
      if (repairs) expect(errorValue(q, 'Added the repairs'), `seed ${seed}`).toBe(q.answer + num(repairs[1]));
      b.hit(repairs ? 'repairs' : 'no-repairs', which(q.prompt.text, [/bought .* on 1 April/, /paid for .* put it into use/, /records .* at the cost below/]));
    });
  });

  it('book-value-after-n', () => {
    sweep(['slm', 'wdv', 'n2', 'n3', 'n4', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.book-value-after-n', seed);
      const from = dateParts(datesIn(q.prompt.text).find((d) => d.startsWith('1 April')) ?? '').fy;
      const to = dateParts(datesIn(q.prompt.text).find((d) => d.startsWith('31 March')) ?? '').fy;
      const n = to - from + 1;
      if (head(q).length === 3) {
        const [cost, res, life] = row(q, 0).map(num) as [number, number, number];
        expect(q.answer, `seed ${seed}`).toBeCloseTo(cost - (n * (cost - res)) / life, 6);
        expect(life).toBeGreaterThan(n);
        b.hit('slm');
      } else {
        const [cost, rate] = row(q, 0).map(num) as [number, number];
        expect(q.answer, `seed ${seed}`).toBeCloseTo(cost * (1 - rate / 100) ** n, 6);
        b.hit('wdv');
      }
      b.hit(`n${n}`, which(q.prompt.text, [/Find its book value/, /What is the book value/, /Work out the amount/]));
    });
  });

  it('prorata-purchase: every month of purchase, both methods, and a whole full-year figure', () => {
    sweep(['slm', 'wdv', 'vehicle', 'equipment', 'vehicle-delivered', ...Array.from({ length: 11 }, (_, i) => `m${i + 1}`), ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.prorata-purchase', seed);
      const vehicle = vehicleIn(q.prompt.text);
      if (vehicle) {
        expect(q.prompt.text, `seed ${seed}`).not.toMatch(/installed/);
        if (/ready for use that day/.test(q.prompt.text)) b.hit('vehicle-delivered');
      }
      b.hit(vehicle ? 'vehicle' : 'equipment');
      const r0 = row(q, 0);
      const d = dateParts(r0[0] ?? '');
      const m = 12 - d.idx;
      const ending = dateParts(/year ending (\d+ March \d{4})/.exec(q.prompt.text)?.[1] ?? '').fy;
      expect(d.fy, `seed ${seed}`).toBe(ending);
      let annual: number;
      if (r0.length === 4) {
        const [, cost, res, life] = r0.map(num) as [number, number, number, number];
        annual = (cost - res) / life;
        expect(whole(annual), `seed ${seed}: full-year straight-line charge ${annual}`).toBe(true);
        b.hit('slm');
      } else {
        const [, cost, rate] = r0.map(num) as [number, number, number];
        annual = (cost * rate) / 100;
        b.hit('wdv');
      }
      expect(q.answer, `seed ${seed}`).toBeCloseTo((annual * m) / 12, 6);
      expect(errorValue(q, 'full year'), `seed ${seed}`).toBe(Math.round(annual));
      expect(errorValue(q, 'months only to 31 December') !== undefined, `seed ${seed}`).toBe(d.idx <= 8);
      for (const w of q.working) expect(w.text, `seed ${seed}`).not.toMatch(/₹ [\d,]+\.\d/);
      b.hit(`m${m}`, which(q.prompt.text, [/started using it the same day/, /ready for use that day/, /bought and put to use on/]));
    });
  });

  it('prorata-two-assets', () => {
    sweep(['slm', 'wdv', 'vehicle', 'equipment', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.prorata-two-assets', seed);
      const { slm, r } = methodOf(q);
      let sum = 0;
      for (const rr of rows(q)) {
        const months = 12 - dateParts(rr[1] ?? '').idx;
        sum += ((num(rr[2]) + num(rr[3])) * r * months) / 12;
      }
      expect(q.answer, `seed ${seed}`).toBeCloseTo(sum, 6);
      const upkeep = rupeesIn(q.prompt.text)[0] ?? NaN;
      const first = num(row(q, 0)[2]);
      // The upkeep slip can coincide with another slip; the value is then kept under that one.
      expect(q.errors.some((e) => e.value === Math.round(sum + upkeep * r)), `seed ${seed}`).toBe(true);
      expect(num(row(q, 0)[3])).toBe(0);
      expect(first).toBeGreaterThan(0);
      // The extra-charge column names the second asset's charge: never installation for a vehicle.
      const vehicle = vehicleIn(row(q, 1)[0] ?? '');
      if (vehicle) {
        expect(head(q)[3], `seed ${seed}`).toBe(ROAD_VEHICLES.includes(vehicle) ? 'Registration charges' : 'Carriage charges');
        for (const t of visibleStrings(q)) expect(t, `seed ${seed}`).not.toMatch(/install/i);
      } else expect(['Installation charges', 'Carriage charges'], `seed ${seed}`).toContain(head(q)[3]);
      b.hit(vehicle ? 'vehicle' : 'equipment');
      b.hit(slm ? 'slm' : 'wdv', which(q.prompt.text, [/maintenance contract/, /paid .* for servicing/, /routine upkeep/]));
    });
  });

  it('residual-from-charge', () => {
    sweep(allOf(3), (seed, b) => {
      const q = build<NumericQuestion>('A09.residual-from-charge', seed);
      const [cost, annual, life] = row(q, 0).map(num) as [number, number, number];
      expect(q.answer, `seed ${seed}`).toBe(cost - annual * life);
      expect(q.answer).toBeGreaterThan(0);
      b.hit(which(q.prompt.text, [/find the residual value that has been assumed/, /What residual value must/, /built into that charge/]));
    });
  });

  it('disposal-slm-profit: profit and loss, proceeds below 90% of cost', () => {
    sweep(['profit', 'loss', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.disposal-slm-profit', seed);
      const [cost, res, life, years, proceeds] = row(q, 0).map(num) as [number, number, number, number, number];
      const bought = dateParts(datesIn(q.prompt.text).find((d) => d.startsWith('1 April')) ?? '');
      const sold = dateParts(datesIn(q.prompt.text).find((d) => d.startsWith('31 March')) ?? '');
      expect(sold.fy - bought.fy + 1, `seed ${seed}: years used`).toBe(years);
      const book = cost - (years * (cost - res)) / life;
      expect(q.answer, `seed ${seed}`).toBeCloseTo(proceeds - book, 6);
      expect(proceeds, `seed ${seed}`).toBeLessThan(0.9 * cost);
      expect(q.display.startsWith(q.answer > 0 ? 'Profit' : 'Loss')).toBe(true);
      expect(errorValue(q, 'original cost'), `seed ${seed}`).toBe(proceeds - cost);
      // A reversed sign can coincide with another named slip; the value is then kept under that slip.
      expect(q.errors.some((e) => e.value === -q.answer), `seed ${seed}`).toBe(true);
      b.hit(q.answer > 0 ? 'profit' : 'loss', which(q.prompt.text, [/after charging depreciation for that year/, /had already been charged/, /once that year’s depreciation/]));
    });
  });

  it('disposal-wdv-prorata: every purchase quarter, sale month, rate and sign', () => {
    sweep(['vehicle', 'equipment', 'profit', 'loss', 'buy0', 'buy3', 'buy6', 'buy9', 'sell2', 'sell5', 'sell8', 'r10', 'r15', 'r20', 'r25', 'part-first-year', 'full-first-year', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.disposal-wdv-prorata', seed);
      const { slm, r } = methodOf(q);
      expect(slm).toBe(false);
      const [bought = '', costCell, sold = '', proceedsCell] = row(q, 0);
      const cost = num(costCell);
      const proceeds = num(proceedsCell);
      const book = cost - total(byYear(false, cost, r, monthNo(bought), monthNo(sold) + 1));
      expect(q.answer, `seed ${seed}`).toBeCloseTo(proceeds - book, 6);
      expect(proceeds, `seed ${seed}`).toBeLessThan(0.9 * cost);
      const install = rupeesIn(q.prompt.text)[0] ?? NaN;
      expect(install).toBeLessThan(cost / 10);
      const vehicle = vehicleIn(q.prompt.text);
      if (vehicle) {
        for (const t of visibleStrings(q)) expect(t, `seed ${seed}`).not.toMatch(/install/i);
        expect(head(q)[1], `seed ${seed}`).toBe(ROAD_VEHICLES.includes(vehicle) ? 'Cost (including registration charges)' : 'Cost (including carriage charges)');
      }
      b.hit(vehicle ? 'vehicle' : 'equipment');
      const fyS = dateParts(sold).fy;
      const before = cost - total(byYear(false, cost, r, monthNo(bought), fyS * 12));
      expect(errorValue(q, 'no depreciation for the year of sale'), `seed ${seed}`).toBe(Math.round(proceeds - before));
      expect(errorValue(q, 'full year in the year of sale'), `seed ${seed}`).toBe(Math.round(proceeds - before * (1 - r)));
      const idxB = dateParts(bought).idx;
      b.hit(q.answer > 0 ? 'profit' : 'loss', `buy${idxB}`, `sell${dateParts(sold).idx}`, `r${r * 100}`, idxB > 0 ? 'part-first-year' : 'full-first-year');
      b.hit(which(q.prompt.text, [/put it to use the same day, and sold it/, /Its recorded cost already includes/, /were added to its cost/]));
    });
  });

  it('change-method-prospective: prospective only, with and without a residual value', () => {
    sweep(['nil-residual', 'residual', 'k2', 'k3', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.change-method-prospective', seed);
      const [cost, k, n, res] = row(q, 0).map(num) as [number, number, number, number];
      const rate = Number(/at (\d+)% a year/.exec(q.prompt.text)?.[1]) / 100;
      const starts = datesIn(q.prompt.text).filter((d) => d.startsWith('1 April')).map((d) => dateParts(d).fy);
      expect(Math.max(...starts) - Math.min(...starts), `seed ${seed}: years on WDV`).toBe(k);
      expect(q.prompt.text, `seed ${seed}`).toContain(`${k + n} years`);
      const book = cost * (1 - rate) ** k;
      expect(q.answer, `seed ${seed}`).toBeCloseTo((book - res) / n, 6);
      for (const s of visibleStrings(q)) expect(s, `seed ${seed}`).not.toMatch(/retrospect|accounting policy|₹ 0\b/i);
      expect(errorValue(q, 'original cost'), `seed ${seed}`).toBe(Math.round((cost - res) / n));
      b.hit(res === 0 ? 'nil-residual' : 'residual', `k${k}`, which(q.prompt.text, [/decides that the straight-line method/, /With effect from/, /changes the depreciation method/]));
    });
  });

  it('revised-life: shorter and longer revisions, within three years of the original', () => {
    sweep(['shorter', 'longer', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.revised-life', seed);
      const [cost, res, life, k, n] = row(q, 0).map(num) as [number, number, number, number, number];
      const book = cost - (k * (cost - res)) / life;
      expect(q.answer, `seed ${seed}`).toBeCloseTo((book - res) / n, 6);
      const left = life - k;
      expect(n).not.toBe(left);
      expect(Math.abs(n - left), `seed ${seed}`).toBeLessThanOrEqual(3);
      expect(k + n, `seed ${seed}: revised total life`).toBeLessThanOrEqual(12);
      expect(n).toBeGreaterThanOrEqual(2);
      expect(q.prompt.text).toMatch(n < left ? /only \d+ more years/ : /another \d+ years/);
      expect(errorValue(q, 'original depreciable amount'), `seed ${seed}`).toBe(Math.round((cost - res) / (k + n)));
      b.hit(n < left ? 'shorter' : 'longer', which(q.prompt.text, [/a technical review finds/, /revises the useful life/, /A review on/]));
    });
  });

  it('amortise-intangible: useful life shorter than the legal period, patent term believable', () => {
    sweep([...allOf(5, 'item'), ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.amortise-intangible', seed);
      const [cost, legal, life] = row(q, 0).map(num) as [number, number, number];
      expect(q.answer, `seed ${seed}`).toBe(cost / life);
      expect(life).toBeLessThan(legal);
      expect(life).toBeLessThanOrEqual(10);
      if (/patent/.test(q.prompt.text)) expect(legal, `seed ${seed}`).toBeLessThanOrEqual(16);
      expect(errorValue(q, 'legal period'), `seed ${seed}`).toBe(Math.round(cost / legal));
      b.hit(which(q.prompt.text, [/patent/, /licence to use a manufacturing/, /software licence/, /training videos/, /franchise/], 'item'));
      b.hit(which(q.prompt.text, [/acquired .* on 1 April/, /available for use from that day/, /records .* at the cost below/]));
    });
  });

  it('total-dep-mixed-assets', () => {
    sweep(['a-slm', 'c-wdv', 'c-slm', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.total-dep-mixed-assets', seed);
      const y = dateParts(head(q)[3] ?? '').fy;
      let sum = 0;
      for (const [, bought = '', costCell, bookCell = '', basis = ''] of rows(q)) {
        const cost = num(costCell);
        const d = dateParts(bought);
        const used = d.fy === y ? 12 - d.idx : 12;
        const life = /(\d+)-year life, residual (₹ [\d,]+)/.exec(basis);
        const wdv = /Written-down value at (\d+)%/.exec(basis);
        const slmRate = /Straight-line at (\d+)% of cost/.exec(basis);
        if (life) {
          const yearly = (cost - num(life[2])) / Number(life[1]);
          expect(num(bookCell), `seed ${seed}: SLM book value`).toBeCloseTo(cost - yearly * (y - d.fy), 6);
          sum += yearly;
          b.hit('a-slm');
        } else if (wdv) {
          const r = Number(wdv[1]) / 100;
          if (bookCell === '—') {
            sum += (cost * r * used) / 12;
            b.hit('c-wdv');
          } else {
            expect(num(bookCell), `seed ${seed}: WDV book value`).toBeCloseTo(cost * (1 - r) ** (y - d.fy), 6);
            sum += num(bookCell) * r;
          }
        } else if (slmRate) {
          sum += (cost * Number(slmRate[1]) * used) / 1200;
          b.hit('c-slm');
        } else throw new Error(basis);
      }
      expect(q.answer, `seed ${seed}`).toBeCloseTo(sum, 6);
      b.hit(which(q.prompt.text, [/holds the three assets/, /asset register/, /charges on all three/]));
    });
  });

  it('cost-to-capitalise: classified by an independent list of outlays', () => {
    const CAPITAL = ['Purchase price', 'Freight and cartage to bring it to the site', 'Installation charges', 'Preparing the foundation for it', 'Test runs before it was ready for use', 'Fee of the engineer who supervised the installation', 'Customs duty paid on import (not refundable)'];
    const REVENUE = ['Insurance premium for its first year of use', 'Repairs after a breakdown in its third month of use', 'Annual maintenance contract for its first year of use', 'Wages of the operator after it started working'];
    const V_CAPITAL = ['Purchase price', 'Delivery charges to bring it from the dealer', 'Attachments fitted before it was first used', 'Customs duty paid on import (not refundable)', 'Registration charges before it was first used'];
    const V_REVENUE = ['Insurance premium for its first year of use', 'Repairs after a breakdown in its third month of use', 'Servicing contract for its first year of use', 'Wages of the driver after it started working'];
    const vehicleLabels = [...V_CAPITAL, ...V_REVENUE].map((l) => `v:${l}`);
    sweep([...CAPITAL, ...REVENUE, ...vehicleLabels, 'forklift', ...allOf(3)], (seed, b) => {
      const q = build<NumericQuestion>('A09.cost-to-capitalise', seed);
      const vehicle = vehicleIn(q.prompt.text);
      const [capitalList, revenueList] = vehicle ? [V_CAPITAL, V_REVENUE] : [CAPITAL, REVENUE];
      let cost = 0;
      for (const [label = '', amount] of rows(q)) {
        if (capitalList.includes(label)) cost += num(amount);
        else expect(revenueList, `seed ${seed}: unknown outlay ${label}`).toContain(label);
        if (vehicle) expect(label, `seed ${seed}`).not.toMatch(installWords);
        if (vehicle === 'forklift') expect(label, `seed ${seed}`).not.toMatch(/Registration/);
        b.hit(vehicle ? `v:${label}` : label);
      }
      if (vehicle === 'forklift') b.hit('forklift');
      expect(q.answer, `seed ${seed}`).toBe(cost);
      b.hit(which(q.prompt.text, [/Find the amount to be recorded/, /What amount should be debited/, /later be depreciated/]));
    });
  });
});

// ---------------------------------------------------------------- true/false templates

/** A statement rule: its pattern, and the verdict (fixed, or worked out from the text). */
type Rule = [RegExp, boolean | ((t: string) => boolean)];

function probeTf(id: string, rules: Rule[], extra?: (q: TfQuestion, seed: number) => void) {
  const want = rules.flatMap(([, v], i) => (typeof v === 'function' ? [`s${i}:true`, `s${i}:false`] : [`s${i}`]));
  sweep(want, (seed, b) => {
    const q = build<TfQuestion>(id, seed);
    const t = q.prompt.text;
    expect(t.startsWith('State whether the statement is true or false, and give a reason.')).toBe(true);
    const i = rules.findIndex(([re]) => re.test(t));
    expect(i, `${id} seed ${seed}: no rule for ${t}`).toBeGreaterThanOrEqual(0);
    const rule = rules[i] as Rule;
    const verdict = typeof rule[1] === 'function' ? rule[1](t) : rule[1];
    expect(q.answer, `${id} seed ${seed}`).toBe(verdict);
    expect(q.marks).toBe(2);
    expect(q.reason.length).toBeGreaterThan(20);
    expect(q.errors.every((e) => e.value === !q.answer)).toBe(true);
    for (const s of visibleStrings(q)) expect(s, `${id} seed ${seed}`).not.toMatch(/retrospect/i);
    extra?.(q, seed);
    b.hit(`s${i}`, `s${i}:${verdict}`);
  });
}

describe('A09 probe: true/false verdicts from the statement alone, every statement and both verdicts', () => {
  it('tf-wdv-uniform-charge', () => {
    probeTf('A09.tf-wdv-uniform-charge', [
      [/falling depreciation and the rising repairs together tend to put a fairly even burden/, true],
      [/will charge the same amount of depreciation on its .* every year/, false],
      [/straight-line method .* repair costs on it rise every year\. The total .* will therefore rise/, true],
      [/keeps the combined cost of depreciation and repairs .* level/, false],
      [/rises each year, in step with its repair bills/, false],
      [
        /The depreciation for the second year is/,
        (t) => {
          const [cost = NaN, claimed = NaN] = rupeesIn(t);
          const r = Number(/at (\d+)% a year/.exec(t)?.[1]) / 100;
          return close(claimed, cost * (1 - r) * r);
        },
      ],
    ]);
  });

  it('tf-land-not-depreciated (a quarry belongs to a stone-working firm)', () => {
    probeTf(
      'A09.tf-land-not-depreciated',
      [
        [/plot of freehold land .* should be depreciated over its expected period of use/, false],
        [
          /depreciation on the building will be worked out on/,
          (t) => {
            const [all = NaN, land = NaN, base = NaN] = rupeesIn(t);
            return close(base, all - land);
          },
        ],
        [/Since the land is not depreciated, the building is not depreciated either/, false],
        [/not depreciated because its useful life is unlimited, and this does not depend/, true],
        [/should depreciate its freehold land because land prices/, false],
        [/warehouse .* is depreciated over its useful life, even though the land itself is not/, true],
        [/holds as a stone quarry is depreciated as the stone is extracted/, true],
      ],
      (q, seed) => {
        if (/stone quarry/.test(q.prompt.text)) expect(q.prompt.text, `seed ${seed}`).toMatch(/(Stone Crushers|Granite Works|Building Stones) holds as a stone quarry/);
      },
    );
  });

  it('tf-change-method-estimate (prospective treatment only)', () => {
    probeTf(
      'A09.tf-change-method-estimate',
      [
        [/Under AS 10 this is treated as a change in an accounting estimate/, true],
        [/requires .* to review the depreciation method .* at least at each financial year-end/, true],
        [/may switch the depreciation method .* every year if doing so shows a smoother profit/, false],
        [
          /The yearly charge from that date is/,
          (t) => {
            const [book = NaN, , claimed = NaN] = rupeesIn(t);
            const n = Number(/remaining useful life is (\d+) years/.exec(t)?.[1]);
            return close(claimed * n, book);
          },
        ],
        [/over the total useful life counted from the date of purchase/, false],
        [/less any residual value, over the remaining useful life/, true],
      ],
      (q) => expect(q.conventions).toContain('As per AS 10, the change is applied prospectively.'),
    );
  });

  it('tf-depreciation-cash', () => {
    probeTf('A09.tf-depreciation-cash', [
      [/its bank balance goes down by/, false],
      [/reduces the profit .* but no cash is paid out when the charge is recorded/, true],
      [/brings fresh cash into/, false],
      [/automatically sets aside cash/, false],
      [/spreads that cost over the years of use without any further payment/, true],
      [/pays nothing at all for its .*, depreciation is still charged on it/, true],
    ]);
  });

  it('tf-amortisation-vs-depreciation', () => {
    probeTf(
      'A09.tf-amortisation-vs-depreciation',
      [
        [/is called amortisation, the counterpart of depreciation for tangible assets/, true],
        [/Amortisation applies only to tangible assets/, false],
        [/The whole ₹ [\d,]+ should be written off in the year of purchase/, false],
        [/Amortisation on the straight-line basis is/, true],
        [/cannot wear out physically, .* does not need to amortise it/, false],
        [/Both depreciation on the .* and amortisation of .* reduce the profit/, true],
      ],
      (q, seed) => {
        const t = q.prompt.text;
        if (!/Amortisation on the straight-line basis is/.test(t)) return;
        const [cost = NaN, yearly = NaN] = rupeesIn(t);
        expect(yearly * Number(/useful life of (\d+) years/.exec(t)?.[1]), `seed ${seed}`).toBeCloseTo(cost, 6);
      },
    );
  });

  it('tf-provision-account-asset-at-cost', () => {
    probeTf('A09.tf-provision-account-asset-at-cost', [
      [/The asset account therefore continues to show the .* at its original cost/, true],
      [/the yearly depreciation on its .* is credited to the asset account/, false],
      [
        /the asset account shows/,
        (t) => {
          const [cost = NaN, , shown = NaN] = rupeesIn(t);
          return close(shown, cost);
        },
      ],
      [
        /the provision account has a balance of/,
        (t) => {
          const [, yearly = NaN, shown = NaN] = rupeesIn(t);
          return close(shown, yearly * Number(/After (\d+) years/.exec(t)?.[1]));
        },
      ],
      [/increases the depreciation that .* charges to the profit and loss account/, false],
      [/the depreciation accumulated on it is transferred from the Provision for Depreciation Account/, true],
    ]);
  });
});

// ---------------------------------------------------------------- multiple-choice templates

const pct = (n: number) => `${Number((Math.round(n * 100) / 100).toFixed(2))}%`;
const inr = (n: number) => `₹ ${Math.round(n).toLocaleString('en-IN')}`;
const optionText = (q: McqQuestion, id: string) => q.options.find((o) => o.id === id)?.text ?? '';
const answerOf = (q: McqQuestion) => optionText(q, q.answer);
/** Option text of the error whose mistake contains `phrase`. */
const optionFor = (q: McqQuestion, phrase: string) => {
  const e = q.errors.find((x) => x.mistake.includes(phrase));
  return e === undefined ? undefined : optionText(q, e.value);
};

describe('A09 probe: multiple-choice answers and every wrong option worked out from the question', () => {
  it('mcq-identify-method: each wrong option is the result of its named slip', () => {
    sweep(['slm', 'wdv', ...allOf(3)], (seed, b) => {
      const q = build<McqQuestion>('A09.mcq-identify-method', seed);
      const cost = rupeesIn(q.prompt.text)[0] ?? NaN;
      const [d1 = NaN, d2 = NaN, d3 = NaN] = rows(q).map((r) => num(r[1]));
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      let checks: [string, string][];
      if (close(d1, d2) && close(d2, d3)) {
        const rate = (d1 / cost) * 100;
        expect(answerOf(q), `seed ${seed}`).toBe(`Straight-line method at ${pct(rate)}`);
        checks = [
          ['fixed percentage', `Written-down value method at ${pct(rate)}`],
          ['against that year’s opening book value', `Straight-line method at ${pct((d1 / (cost - d1)) * 100)}`],
          ['Added the three years', `Straight-line method at ${pct(rate * 3)}`],
          ['as a rate on its opening book value', `Written-down value method at ${pct((d1 / (cost - d1)) * 100)}`],
        ];
        b.hit('slm');
      } else {
        const rate = (1 - d2 / d1) * 100;
        expect(close(d1, (cost * rate) / 100) && close(d3, (d2 * (100 - rate)) / 100), `seed ${seed}`).toBe(true);
        expect(answerOf(q), `seed ${seed}`).toBe(`Written-down value method at ${pct(rate)}`);
        checks = [
          ['first year’s charge', `Straight-line method at ${pct(rate)}`],
          ['against the original cost', `Written-down value method at ${pct((d2 / cost) * 100)}`],
          ['Averaged the charges', `Straight-line method at ${pct(((d1 + d2 + d3) / 3 / cost) * 100)}`],
          ['share of book value kept', `Written-down value method at ${pct(100 - rate)}`],
        ];
        b.hit('wdv');
      }
      for (const [phrase, text] of checks) {
        const shown = optionFor(q, phrase);
        if (shown !== undefined) expect(shown, `seed ${seed}: ${phrase}`).toBe(text);
      }
      expect(q.errors.some((e) => e.key === true && q.options.some((o) => o.id === e.value))).toBe(true);
      b.hit(which(q.prompt.text, [/Which method and rate were used/, /Identify the method and rate/, /work out how/]));
    });
  });

  it('mcq-factor-not-relevant: answer classified by an independent list of measurement factors', () => {
    const FACTORS = ['The cost of the asset, including the costs of bringing it into use', 'The expected residual value', 'The expected useful life', 'The expected pattern in which its benefits will be used up'];
    const OTHERS = ['The current market price of the asset', 'The expected price of a replacement asset', 'The rate of income tax the business pays', 'The profit earned by the business this year'];
    sweep(['not', 'is', ...allOf(3, 'not'), ...allOf(3, 'is')], (seed, b) => {
      const q = build<McqQuestion>('A09.mcq-factor-not-relevant', seed);
      const askNot = q.prompt.text.includes('**not**');
      for (const o of q.options) expect([...FACTORS, ...OTHERS], `seed ${seed}`).toContain(o.text);
      expect((askNot ? OTHERS : FACTORS).includes(answerOf(q)), `seed ${seed}`).toBe(true);
      for (const e of q.errors) expect((askNot ? FACTORS : OTHERS).includes(optionText(q, e.value)), `seed ${seed}`).toBe(true);
      b.hit(askNot ? 'not' : 'is', which(q.prompt.text, [/working out the depreciation on its/, /Which of the following/, /The accountant of/], askNot ? 'not' : 'is'));
    });
  });

  it('mcq-effect-on-profit: every kind of error and every wording, options worked out', () => {
    const want = ['omitted', 'twice', 'on-cost', ...allOf(2, 'omitted'), ...allOf(2, 'twice'), ...allOf(3, 'on-cost')];
    sweep(want, (seed, b) => {
      const q = build<McqQuestion>('A09.mcq-effect-on-profit', seed);
      const t = q.prompt.text;
      let dir: string;
      let x: number;
      let kind: string;
      let w: string;
      if (/original cost/.test(t)) {
        const [cost, book, rate] = row(q, 0).map(num) as [number, number, number];
        x = ((cost - book) * rate) / 100;
        dir = 'understated';
        kind = 'on-cost';
        w = which(t, [/the accountant applied the rate/, /was worked out on the original cost/, /charged \d+% on the original cost/], kind);
        const whole = optionFor(q, 'whole charge made');
        if (whole !== undefined) expect(whole, `seed ${seed}`).toBe(`Net profit understated by ${inr((cost * rate) / 100)}; book value of the asset understated by ${inr((cost * rate) / 100)}`);
      } else {
        x = num(row(q, 0)[1]);
        const twice = /twice/.test(t);
        dir = twice ? 'understated' : 'overstated';
        kind = twice ? 'twice' : 'omitted';
        w = twice ? which(t, [/recorded the depreciation .* twice/, /was entered twice/], kind) : which(t, [/forgot to record/, /was not recorded/], kind);
      }
      const flip = dir === 'overstated' ? 'understated' : 'overstated';
      expect(answerOf(q), `seed ${seed}`).toBe(`Net profit ${dir} by ${inr(x)}; book value of the asset ${dir} by ${inr(x)}`);
      expect(optionFor(q, 'Reversed the direction'), `seed ${seed}`).toBe(`Net profit ${flip} by ${inr(x)}; book value of the asset ${flip} by ${inr(x)}`);
      const plOnly = optionFor(q, 'only the profit and loss');
      if (plOnly !== undefined) expect(plOnly).toBe(`Net profit ${dir} by ${inr(x)}; no effect on the book value of the asset`);
      const assetOnly = optionFor(q, 'only the asset');
      if (assetOnly !== undefined) expect(assetOnly).toBe(`No effect on net profit; book value of the asset ${dir} by ${inr(x)}`);
      expect(q.conventions).toContain('Depreciation is credited directly to the asset account.');
      b.hit(kind, w);
    });
  });

  it('mcq-cause-of-depreciation: answer classified by an independent list of causes', () => {
    const CAUSES = ['Wear and tear from regular use', 'Newer technology making it out of date', 'The passing of time, even when it is not used'];
    const NOT = ['Repayment of the loan taken to buy it', 'A loss made by the business during the year', 'A rise in the price of new assets of the same type', 'The insurance premium paid on it'];
    sweep(['not', 'is', ...CAUSES, ...NOT], (seed, b) => {
      const q = build<McqQuestion>('A09.mcq-cause-of-depreciation', seed);
      const askNot = q.prompt.text.includes('**not**');
      expect((askNot ? NOT : CAUSES).includes(answerOf(q)), `seed ${seed}`).toBe(true);
      for (const e of q.errors) expect((askNot ? CAUSES : NOT).includes(optionText(q, e.value)), `seed ${seed}`).toBe(true);
      b.hit(askNot ? 'not' : 'is', answerOf(q));
    });
  });

  it('mcq-method-suits-asset: the method follows the pattern of use described', () => {
    const SITUATIONS = [/need more repairs each year as it ages, and to be most productive/, /gives most of its useful output in the first few years/, /is most productive in its early years, while repair bills climb/, /ten-year lease of a godown/, /office furniture/, /steel storage racks/];
    sweep(allOf(6, 's'), (seed, b) => {
      const q = build<McqQuestion>('A09.mcq-method-suits-asset', seed);
      const s = which(q.prompt.text, SITUATIONS, 's');
      const wdv = Number(s.slice(1)) < 3;
      expect(answerOf(q), `seed ${seed}`).toBe(
        wdv ? 'Written-down value method, because the charge is highest in the early years and falls as repairs rise' : 'Straight-line method, because the benefit is used up evenly over the years',
      );
      b.hit(s);
    });
  });
});

// ---------------------------------------------------------------- journal entries

/** The one offered account that is not a standard account, a distractor or an expense: the asset's own account. */
function assetAccount(q: EntryQuestion): string {
  const standard = /^(Bank|Cash|Purchases|Repairs|Depreciation|Profit and Loss|Provision for Depreciation|Profit on Sale of Asset|Loss on Sale of Asset) A\/c$|Expenses A\/c$|Inwards A\/c$/;
  const own = q.accounts.filter((a) => !standard.test(a));
  expect(own, `accounts ${q.accounts.join(', ')}`).toHaveLength(1);
  return own[0] ?? '';
}

/** Lines of a sale: proceeds and any loss debited; the amount removed from the asset and any profit credited. */
function saleLines(account: string, removed: number, proceeds: number, provision = 0): EntryLine[] {
  const result = proceeds - (removed - provision);
  return [
    ...(provision > 0 ? [dr('Provision for Depreciation A/c', provision)] : []),
    dr('Bank A/c', proceeds),
    ...(result < 0 ? [dr('Loss on Sale of Asset A/c', -result)] : []),
    cr(account, removed),
    ...(result > 0 ? [cr('Profit on Sale of Asset A/c', result)] : []),
  ];
}

/** Layout of an entry: it balances, uses only offered accounts, whole rupees, a narration, a key slip unlike the answer. */
function entryShape(q: EntryQuestion, seed: number) {
  const d = q.answer.filter((l) => l.side === 'dr').reduce((a, l) => a + l.amount, 0);
  const c = q.answer.filter((l) => l.side === 'cr').reduce((a, l) => a + l.amount, 0);
  expect(close(d, c), `seed ${seed}: entry balances`).toBe(true);
  for (const l of q.answer) {
    expect(q.accounts, `seed ${seed}`).toContain(l.account);
    expect(whole(l.amount) && l.amount > 0, `seed ${seed}`).toBe(true);
  }
  expect(q.narration, `seed ${seed}`).toMatch(/^Being [^.]+\.$/);
  expect(q.errors.some((e) => e.key === true), `seed ${seed}`).toBe(true);
  for (const e of q.errors) expect(sameLines(e.value, q.answer), `seed ${seed}`).toBe(false);
}

describe('A09 probe: journal entries rebuilt line by line from the question', () => {
  it('entry-purchase-with-installation', () => {
    sweep(['installation charges', 'registration charges', 'carriage charges', 'cash-offered', 'no-cash', ...allOf(3)], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-purchase-with-installation', seed);
      entryShape(q, seed);
      const paid = rows(q).reduce((a, r) => a + num(r[1]), 0);
      const account = assetAccount(q);
      expect(sameLines(q.answer, [dr(account, paid), cr('Bank A/c', paid)]), `seed ${seed}`).toBe(true);
      expect(q.accounts.some((a) => /Expenses A\/c$|Inwards A\/c$/.test(a))).toBe(true);
      b.hit((row(q, 1)[0] ?? '').toLowerCase(), q.accounts.includes('Cash A/c') ? 'cash-offered' : 'no-cash');
      b.hit(which(q.prompt.text, [/for use in the business and paid/, /to buy .* and bring it into use/, /acquired .* for its own use/]));
    });
  });

  it('entry-annual-charge-direct: straight-line in years 1 to 3 and written-down value', () => {
    sweep(['slm1', 'slm2', 'slm3', 'wdv', ...allOf(2, 'slm'), ...allOf(2, 'wdv')], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-annual-charge-direct', seed);
      entryShape(q, seed);
      const { slm, r } = methodOf(q);
      const [date = '', amount] = row(q, 0);
      const ended = dateParts(/year ended (\d+ March \d{4})/.exec(q.prompt.text)?.[1] ?? '').fy;
      const charge = num(amount) * r;
      expect(sameLines(q.answer, [dr('Depreciation A/c', charge), cr(assetAccount(q), charge)]), `seed ${seed}`).toBe(true);
      expect(head(q)[1]).toBe(slm ? 'Cost' : 'Book value');
      const k = ended - dateParts(date).fy + 1;
      if (!slm) expect(k).toBe(1);
      b.hit(slm ? `slm${k}` : 'wdv', which(q.prompt.text, slm ? [/for the cost shown below/, /Journalise the depreciation/] : [/showed the book value/, /The book value of the/], slm ? 'slm' : 'wdv'));
    });
  });

  it('entry-annual-charge-provision: part-year first year and a later year with the provision given', () => {
    sweep(['first-year', 'later-year', 'k1', 'k2'], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-annual-charge-provision', seed);
      entryShape(q, seed);
      const { slm, r } = methodOf(q);
      let charge: number;
      if (head(q)[0] === 'Bought on') {
        expect(slm).toBe(true);
        const [bought = '', cost] = row(q, 0);
        charge = (num(cost) * r * (12 - dateParts(bought).idx)) / 12;
        b.hit('first-year');
      } else {
        expect(slm).toBe(false);
        const cost = num(row(q, 0)[1]);
        const prov = num(row(q, 1)[1]);
        const starts = datesIn(q.prompt.text).filter((d) => d.startsWith('1 April')).map((d) => dateParts(d).fy);
        const k = Math.max(...starts) - Math.min(...starts);
        expect(prov, `seed ${seed}: provision so far`).toBeCloseTo(cost - cost * (1 - r) ** k, 6);
        charge = (cost - prov) * r;
        b.hit('later-year', `k${k}`);
      }
      expect(sameLines(q.answer, [dr('Depreciation A/c', charge), cr('Provision for Depreciation A/c', charge)]), `seed ${seed}`).toBe(true);
    });
  });

  it('entry-transfer-to-pl', () => {
    sweep(['two', 'three', ...allOf(3)], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-transfer-to-pl', seed);
      entryShape(q, seed);
      const sum = rows(q).reduce((a, r) => a + num(r[1]), 0);
      expect(sameLines(q.answer, [dr('Profit and Loss A/c', sum), cr('Depreciation A/c', sum)]), `seed ${seed}`).toBe(true);
      b.hit(rows(q).length === 2 ? 'two' : 'three', which(q.prompt.text, [/At the close of the year/, /Journalise the closing transfer/, /Record the entry that closes/]));
    });
  });

  it('entry-disposal-loss: every purchase quarter, early and late sales, proceeds below book value', () => {
    sweep(['buy0', 'buy3', 'buy6', 'buy9', 'k1', 'k2', 'k3', 'early-sale', 'late-sale', ...allOf(2)], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-disposal-loss', seed);
      entryShape(q, seed);
      const { slm, r } = methodOf(q);
      expect(slm).toBe(true);
      const [bought = '', costCell, sold = '', proceedsCell] = row(q, 0);
      const cost = num(costCell);
      const proceeds = num(proceedsCell);
      const months = monthNo(sold) - monthNo(bought) + 1;
      const book = cost - (cost * r * months) / 12;
      expect(proceeds, `seed ${seed}`).toBeLessThan(book);
      expect(proceeds).toBeLessThan(0.9 * cost);
      expect(sameLines(q.answer, saleLines(assetAccount(q), book, proceeds)), `seed ${seed}`).toBe(true);
      const k = dateParts(sold).fy - dateParts(bought).fy;
      b.hit(`buy${dateParts(bought).idx}`, `k${k}`, dateParts(sold).idx <= 4 ? 'early-sale' : 'late-sale');
      b.hit(which(q.prompt.text, [/receiving the proceeds by cheque/, /the buyer paid by cheque/]));
    });
  });

  it('entry-disposal-provision-method: both methods, profit and loss', () => {
    sweep(['slm', 'wdv', 'profit', 'loss', ...allOf(2)], (seed, b) => {
      const q = build<EntryQuestion>('A09.entry-disposal-provision-method', seed);
      entryShape(q, seed);
      const { slm, r } = methodOf(q);
      const [bought = '', costCell, sold = '', proceedsCell] = row(q, 0);
      const cost = num(costCell);
      const proceeds = num(proceedsCell);
      const provision = total(byYear(slm, cost, r, monthNo(bought), monthNo(sold) + 1));
      expect(whole(provision), `seed ${seed}`).toBe(true);
      expect(proceeds).toBeLessThan(0.9 * cost);
      const account = assetAccount(q);
      expect(sameLines(q.answer, saleLines(account, cost, proceeds, provision)), `seed ${seed}`).toBe(true);
      expect(rupeesIn(q.prompt.text)[0] ?? NaN).toBeGreaterThan(cost);
      b.hit(slm ? 'slm' : 'wdv', proceeds > cost - provision ? 'profit' : 'loss');
      b.hit(which(q.prompt.text, [/keeps its .* at cost and credits/, /The asset account is kept at cost/]));
    });
  });
});

// ---------------------------------------------------------------- ledger accounts

/** Dates in column `col` of the prompt table run in date order. */
function inDateOrder(q: Question, col: number): boolean {
  const ns = rows(q).map((r) => {
    const d = /(\d{1,2}) \w+ \d{4}/.exec(r[col] ?? '');
    return d ? monthNo(r[col] ?? '') * 40 + Number(d[1]) : NaN;
  });
  return ns.every((n, i) => i === 0 || n >= (ns[i - 1] ?? -Infinity));
}

describe('A09 probe: ledger accounts rebuilt row by row from the question', () => {
  it('format-asset-account-one-year: both methods, rows in date order', () => {
    sweep(['slm', 'wdv', ...allOf(3)], (seed, b) => {
      const q = build<FormatQuestion>('A09.format-asset-account-one-year', seed);
      const { slm, r } = methodOf(q);
      expect(inDateOrder(q, 0), `seed ${seed}: table in date order`).toBe(true);
      const find = (re: RegExp) => rows(q).find((x) => re.test(x[1] ?? '')) ?? [];
      const [start = '', , openingCell] = find(/^Balance of the /);
      const [bought = '', , addedCell] = find(/^Another /);
      const opening = num(openingCell);
      const added = num(addedCell);
      let depOld: number;
      if (slm) {
        const [origin = '', , baseCell] = find(/^Original cost of the /);
        const base = num(baseCell);
        expect(opening, `seed ${seed}: opening book value`).toBeCloseTo(base - base * r * (dateParts(start).fy - dateParts(origin).fy), 6);
        depOld = base * r;
      } else depOld = opening * r;
      const dep = depOld + (added * r * (12 - dateParts(bought).idx)) / 12;
      const closing = opening + added - dep;
      const want = [
        fr('To Balance b/d', opening, null, { given: true }),
        fr('To Bank A/c', added, null),
        fr('By Depreciation A/c', null, dep),
        fr('By Balance c/d', null, closing),
        fr('Total', opening + added, opening + added, { subtotal: true }),
        fr('To Balance b/d', closing, null),
      ];
      expect(q.answer.map(show), `seed ${seed}`).toEqual(want.map(show));
      expect(eachYearBalances(q)).toBe(true);
      for (const x of q.answer) if (!x.given) expect(q.labels).toContain(x.label);
      b.hit(slm ? 'slm' : 'wdv', which(q.prompt.text, [/credits depreciation directly to its/, /had a debit balance on/, /Using the details below/]));
    });
  });

  it('format-asset-account-disposal: both methods, profit and loss, repairs kept out', () => {
    sweep(['slm', 'wdv', 'profit', 'loss', ...allOf(3)], (seed, b) => {
      const q = build<FormatQuestion>('A09.format-asset-account-disposal', seed);
      const { slm, r } = methodOf(q);
      expect(inDateOrder(q, 0), `seed ${seed}: table in date order`).toBe(true);
      const [d1 = '', , c1] = row(q, 0);
      const [d2 = '', , c2] = row(q, 2);
      const [ds = '', , sCell] = row(q, 3);
      expect(row(q, 1)[1]).toMatch(/Repairs .* charged to the Repairs A\/c/);
      const [cost1, cost2, proceeds] = [num(c1), num(c2), num(sCell)];
      const y = dateParts(d1).fy;
      expect(dateParts(d2).fy).toBe(y + 1);
      expect(dateParts(ds).fy).toBe(y + 2);
      const one = byYear(slm, cost1, r, monthNo(d1), monthNo(ds) + 1);
      const two = byYear(slm, cost2, r, monthNo(d2), (y + 3) * 12);
      const bal1 = cost1 - at(one, y);
      const bal2 = bal1 - at(one, y + 1) + cost2 - at(two, y + 1);
      const book = cost1 - total(one);
      const bal3 = cost2 - total(two);
      const result = proceeds - book;
      expect(proceeds).toBeLessThan(0.9 * cost1);
      const want = [
        fr('To Bank A/c', cost1, null),
        fr('By Depreciation A/c', null, at(one, y)),
        fr('By Balance c/d', null, bal1),
        fr('To Balance b/d', bal1, null),
        fr('To Bank A/c', cost2, null),
        fr('By Depreciation A/c', null, at(one, y + 1) + at(two, y + 1)),
        fr('By Balance c/d', null, bal2),
        fr('To Balance b/d', bal2, null),
        ...(result > 0 ? [fr('To Profit on Sale A/c', result, null)] : []),
        fr('By Bank A/c', null, proceeds),
        ...(result < 0 ? [fr('By Loss on Sale A/c', null, -result)] : []),
        fr('By Depreciation A/c', null, at(one, y + 2) + at(two, y + 2)),
        fr('By Balance c/d', null, bal3),
        fr('To Balance b/d', bal3, null),
      ];
      expect(q.answer.map(show), `seed ${seed}`).toEqual(want.map(show));
      expect(eachYearBalances(q)).toBe(true);
      expect(q.answer.some((x) => /Repairs/.test(x.label))).toBe(false);
      for (const x of q.answer) expect(q.labels).toContain(x.label);
      b.hit(slm ? 'slm' : 'wdv', result > 0 ? 'profit' : 'loss', which(q.prompt.text, [/The table shows the purchases/, /Over three years/, /does not keep a provision/]));
    });
  });

  it('format-provision-account: items numbered in date order, same-year purchases forced', () => {
    sweep(['same-year', 'earlier-year', 'r10', 'r15', 'r20', ...allOf(2)], (seed, b) => {
      const q = build<FormatQuestion>('A09.format-provision-account', seed);
      const { slm, r } = methodOf(q);
      expect(slm).toBe(true);
      expect(inDateOrder(q, 1), `seed ${seed}: items numbered in date order`).toBe(true);
      const y = dateParts(datesIn(q.prompt.text).find((d) => d.startsWith('1 April')) ?? '').fy;
      const sold = /sold on (\d+ \w+ \d{4}) for (₹ [\d,]+)/.exec(q.prompt.text);
      const opening = rupeesIn(q.prompt.text)[0] ?? NaN;
      const account = /its (.+? A\/c) at cost|the (.+? A\/c) is kept at cost/.exec(q.prompt.text)?.slice(1).find(Boolean) ?? '';
      const items = rows(q).map((x) => ({ bought: x[1] ?? '', cost: num(x[2]) }));
      const [one, two, three] = items.map((it, i) => byYear(true, it.cost, r, monthNo(it.bought), i === 0 ? monthNo(sold?.[1] ?? '') + 1 : (y + 2) * 12)) as [
        Map<number, number>,
        Map<number, number>,
        Map<number, number>,
      ];
      const before = (m: Map<number, number>) => [...m.entries()].filter(([fy]) => fy < y).reduce((a, [, c]) => a + c, 0);
      expect(before(one) + before(two), `seed ${seed}: opening balance`).toBeCloseTo(opening, 6);
      expect(before(three)).toBe(0);
      expect(dateParts(sold?.[1] ?? '').fy).toBe(y + 1);
      expect(num(sold?.[2])).toBeLessThan(0.9 * (items[0]?.cost ?? 0));
      const dep1 = at(one, y) + at(two, y) + at(three, y);
      const dep2 = at(one, y + 1) + at(two, y + 1) + at(three, y + 1);
      const transfer = total(one);
      const bal1 = opening + dep1;
      const bal2 = bal1 + dep2 - transfer;
      const want = [
        fr('By Balance b/d', null, opening, { given: true }),
        fr('By Depreciation A/c', null, dep1),
        fr('To Balance c/d', bal1, null),
        fr('Total', bal1, bal1, { subtotal: true }),
        fr('By Balance b/d', null, bal1),
        fr(`To ${account}`, transfer, null),
        fr('By Depreciation A/c', null, dep2),
        fr('To Balance c/d', bal2, null),
        fr('Total', bal1 + dep2, bal1 + dep2, { subtotal: true }),
        fr('By Balance b/d', null, bal2),
      ];
      expect(q.answer.map(show), `seed ${seed}`).toEqual(want.map(show));
      expect(eachYearBalances(q)).toBe(true);
      const sameYear = dateParts(items[0]?.bought ?? '').fy === dateParts(items[1]?.bought ?? '').fy;
      b.hit(sameYear ? 'same-year' : 'earlier-year', `r${Math.round(r * 100)}`, which(q.prompt.text, [/keeps its .* at cost and credits/, /The Provision for Depreciation A\/c of/]));
    });
  });
});

// ---------------------------------------------------------------- set and long answers

const LONGS: [string, number, RegExp[]][] = [
  ['A09.long-slm-vs-wdv', 5, [/is choosing a depreciation method/, /must decide how to depreciate it/, /Compare the straight-line/]],
  ['A09.long-factors-of-depreciation', 4, [/has just put .* into use/, /must settle a few figures/, /What factors does/]],
  ['A09.long-objectives-of-depreciation', 4, [/asks why depreciation must be charged/, /has never charged depreciation/, /Explain to the owner/]],
];

describe('A09 probe: the journal set and the long answers', () => {
  it('set-journalise-year: all four entries rebuilt, profit and loss, proceeds below the opening book value', () => {
    sweep(['profit', 'loss', ...allOf(2)], (seed, b) => {
      const q = build<SetQuestion>('A09.set-journalise-year', seed);
      const { slm, r } = methodOf(q);
      expect(slm).toBe(false);
      const [old, added, proceeds] = [num(row(q, 0)[2]), num(row(q, 1)[2]), num(row(q, 2)[2])];
      const bought = row(q, 1)[0] ?? '';
      expect(proceeds, `seed ${seed}`).toBeLessThan(old);
      const depOld = old * r;
      const dep = depOld + (added * r * (12 - dateParts(bought).idx)) / 12;
      const book = old - depOld;
      expect(q.items).toHaveLength(4);
      const [a, bb, c, d] = q.items as [EntryQuestion, EntryQuestion, EntryQuestion, EntryQuestion];
      const account = a.answer.find((l) => l.side === 'dr')?.account ?? '';
      expect(account).not.toMatch(/Purchases|Cash|Bank/);
      expect(sameLines(a.answer, [dr(account, added), cr('Bank A/c', added)]), `seed ${seed} (a)`).toBe(true);
      expect(sameLines(bb.answer, [dr('Depreciation A/c', dep), cr(account, dep)]), `seed ${seed} (b)`).toBe(true);
      expect(sameLines(c.answer, saleLines(account, book, proceeds)), `seed ${seed} (c)`).toBe(true);
      expect(sameLines(d.answer, [dr('Profit and Loss A/c', dep), cr('Depreciation A/c', dep)]), `seed ${seed} (d)`).toBe(true);
      q.items.forEach((item, i) => {
        entryShape(item as EntryQuestion, seed);
        expect(item.id).toBe(`gen:A09.set-journalise-year:2:${seed}#${i + 1}`);
      });
      expect(q.items.reduce((s, x) => s + x.marks, 0)).toBe(q.marks);
      b.hit(proceeds > book ? 'profit' : 'loss', which(q.prompt.text, [/credits depreciation directly to its/, /is kept without a provision account/]));
    });
  });

  for (const [id, marks, wordings] of LONGS) {
    it(`${id}: one mark a step, marks add up, every wording`, () => {
      sweep(allOf(wordings.length), (seed, b) => {
        const q = build<LongQuestion>(id, seed);
        expect(q.marks).toBe(marks);
        expect(q.steps.map((s) => s.marks)).toEqual(Array.from({ length: marks }, () => 1));
        for (const s of q.steps) expect(s.text.length).toBeGreaterThan(40);
        b.hit(which(q.prompt.text, wordings));
      });
    });
  }
});

describe('A09 probe: installation wording only for plant, machinery and equipment (ruling R72)', () => {
  it('no question about a vehicle alone speaks of installing it, a foundation or test runs, model answers included', () => {
    const others = ALL_ASSETS.filter((a) => !VEHICLES.includes(a));
    let checked = 0;
    for (const t of templates) {
      for (const seed of SEEDS) {
        const q = buildQuestion(t, seed).question;
        const parts = q.kind === 'set' ? [q, ...q.items] : [q];
        const all = parts.map(promptText).join(' | ').toLowerCase();
        if (!vehicleIn(all) || others.some((a) => all.includes(a.toLowerCase()))) continue;
        checked++;
        for (const part of parts) {
          const steps = part.kind === 'long' ? part.steps.map((s) => s.text) : [];
          for (const text of [...visibleStrings(part), ...steps]) expect(text, `${t.id} seed ${seed}`).not.toMatch(installWords);
        }
      }
    }
    expect(checked).toBeGreaterThan(1000);
  });

  it('long-factors-of-depreciation gives cost examples that fit the asset class', () => {
    sweep(['road', 'forklift', 'equipment'], (seed, b) => {
      const q = build<LongQuestion>('A09.long-factors-of-depreciation', seed);
      const vehicle = vehicleIn(q.prompt.text);
      const step = q.steps[0]?.text ?? '';
      if (vehicle === undefined) expect(step).toContain('such as freight, installation and trial runs');
      else if (ROAD_VEHICLES.includes(vehicle)) expect(step).toContain('such as delivery and registration charges');
      else expect(step).toContain('such as delivery charges and attachments fitted before first use');
      b.hit(vehicle === undefined ? 'equipment' : vehicle === 'forklift' ? 'forklift' : 'road');
    });
  });
});

describe('A09 probe: coverage', () => {
  it('probes every one of the 39 A09 templates', () => {
    expect(templates).toHaveLength(39);
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
