/**
 * Examiner probe for A23: answers recomputed from the printed prompt alone, over seeds beyond the
 * report, and every branch forced by walking seeds until each one has been seen.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/A/A23';
import { pack } from '@/content/A/A23.pack';

const SEEDS = Array.from({ length: 400 }, (_, i) => i + 4);

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;

function row(q: Question, label: string): number | undefined {
  const cell = q.prompt.tables?.[0]?.rows.find((r) => (r[0] ?? '').startsWith(label))?.[1];
  return cell === undefined ? undefined : Number(cell.replace(/[^\d.]/g, ''));
}
function d(q: Question, label: string): number {
  const v = row(q, label);
  if (v === undefined) throw new Error(`no row ${label}`);
  return v;
}
const nominalOf = (q: Question) => d(q, 'Preference shares redeemed') * d(q, 'Face value per preference');
const payOf = (q: Question) => (nominalOf(q) * (100 + d(q, 'Premium on redemption'))) / 100;
const up = (x: number) => Math.ceil(x - 1e-9);
const bal = (ls: EntryLine[]) => ls.reduce((s, l) => s + (l.side === 'dr' ? l.amount : -l.amount), 0);

function errorsOf(q: NumericQuestion): Map<string, number> {
  return new Map(q.errors.map((e) => [e.mistake, e.value]));
}

describe('A23 probe: numeric answers from the printed prompt', () => {
  it('every reserve figure', () => {
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A23.num-crr-profits', s);
      expect(a.answer).toBe(nominalOf(a));
      const b = build<NumericQuestion>('A23.num-crr-fresh-par', s);
      expect(b.answer).toBe(nominalOf(b) - d(b, 'Equity shares issued') * d(b, 'Face value per equity'));
      const c = build<NumericQuestion>('A23.num-crr-fresh-premium', s);
      const proceeds = d(c, 'Equity shares issued') * d(c, 'Face value per equity');
      expect(c.answer).toBe(nominalOf(c) - proceeds);
      expect(errorsOf(c).get('Counted the securities premium received as proceeds.')).toBe(nominalOf(c) - proceeds - d(c, 'Equity shares issued') * d(c, 'Securities premium per'));
    }
  });

  it('minimum proceeds: every slip is its exact value', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A23.num-min-proceeds', s);
      const n = nominalOf(q);
      const prem = payOf(q) - n;
      const keep = d(q, 'General Reserve to be kept');
      const usable = d(q, 'General Reserve') - keep + d(q, 'Profit and Loss');
      expect(q.answer).toBe(n - (usable - prem));
      const e = errorsOf(q);
      expect(e.get('Did not set aside the premium on redemption.')).toBe(n - usable);
      const sp = e.get('Counted the Securities Premium Account as available.');
      if (sp !== undefined) expect(sp).toBe(q.answer - d(q, 'Securities Premium'));
    }
  });

  it('minimum shares, in every multiple and face value; no multiple row when none applies', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A23.num-min-shares', s);
      const need = d(q, 'Nominal value') - d(q, 'Divisible profits');
      const face = d(q, 'Face value per equity');
      const m = row(q, 'Issue in multiples') ?? 1;
      seen.add(`${face}/${m}`);
      expect(row(q, 'Issue in multiples')).not.toBe(1);
      expect(Number.isInteger(need / face)).toBe(false);
      expect(q.answer).toBe(Math.ceil(need / face / m) * m);
      const e = errorsOf(q);
      expect(e.get('Divided by the issue price, premium included.')).toBe(up(need / (face + d(q, 'Securities premium per')) / m) * m);
      expect(e.get('Rounded down.')).toBe(Math.floor(need / face / m) * m);
      expect(q.working.map((w) => w.text).join(' ')).toContain((need / face).toFixed(2).slice(-3));
    }
    expect(seen.size).toBe(9);
  });

  it('funds test: answer and every slip', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A23.num-min-shares-funds', s);
      const price = d(q, 'Face value per equity') + d(q, 'Securities premium per');
      const own = d(q, 'Bank balance before') - d(q, 'Bank balance to be kept') + d(q, 'Sale price');
      const gap = payOf(q) - own;
      expect(gap).toBeGreaterThan(0);
      expect(q.answer).toBe(up(gap / price));
      const e = errorsOf(q);
      expect(e.get('Divided by the face value.')).toBe(up(gap / d(q, 'Face value per equity')));
      const book = e.get('Took the investments at book value.');
      if (book !== undefined) expect(book).toBe(up((payOf(q) - (own - d(q, 'Sale price') + d(q, 'Book value'))) / price));
    }
  });

  it('both tests: each branch governs, and a slip taken to the end never reaches the right answer', () => {
    let legalWins = 0;
    let fundsWins = 0;
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A23.num-min-shares-both', s);
      const face = d(q, 'Face value per equity');
      const price = face + d(q, 'Securities premium per');
      const n = nominalOf(q);
      const avail = d(q, 'Divisible profits');
      const cash = d(q, 'Cash available');
      const legal = up((n - avail) / face);
      const funds = up((payOf(q) - cash) / price);
      expect(q.answer).toBe(Math.max(legal, funds));
      if (legal > funds) legalWins++;
      else fundsWins++;
      const e = errorsOf(q);
      expect(e.get('Took the smaller of the two tests.')).toBe(Math.min(legal, funds));
      const a = e.get('Ran the Section 55 test at the issue price.');
      if (a !== undefined) expect(a).toBe(Math.max(up((n - avail) / price), funds));
      const b = e.get('Ran the cash test at face value.');
      if (b !== undefined) expect(b).toBe(Math.max(legal, up((payOf(q) - cash) / face)));
      for (const v of e.values()) expect(v).not.toBe(q.answer);
    }
    expect(legalWins).toBeGreaterThan(20);
    expect(fundsWins).toBeGreaterThan(20);
  });

  it('partly called, forfeited and untraced shares', () => {
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A23.num-partly-called-crr', s);
      const appCap = d(a, 'Received on application') + d(a, 'Received on allotment towards');
      expect(appCap + d(a, 'Call due after')).toBe(d(a, 'Face value per equity'));
      expect(a.answer).toBe(nominalOf(a) - d(a, 'Equity shares allotted') * appCap);
      expect(a.answer).toBeGreaterThan(0);
      const b = build<NumericQuestion>('A23.num-forfeited-crr', s);
      const left = d(b, 'Preference shares before') - d(b, 'Preference shares forfeited');
      const proceeds = d(b, 'Equity shares issued') * d(b, 'Face value per equity');
      expect(b.answer).toBe(left * 100 - proceeds);
      expect(errorsOf(b).get('Included the forfeited shares in the shares redeemed.')).toBe(d(b, 'Preference shares before') * 100 - proceeds);
      const c = build<NumericQuestion>('A23.num-cash-untraced', s);
      expect(c.answer).toBeCloseTo(((d(c, 'Preference shares redeemed') - d(c, 'Shares whose holders')) * payOf(c)) / d(c, 'Preference shares redeemed'), 6);
    }
  });
});

describe('A23 probe: entries, set and formats', () => {
  it('every wrong entry balances, every account in a slip is offered, no slip equals the answer', () => {
    for (const t of templates) {
      for (const s of SEEDS) {
        const q = buildQuestion(t, s).question;
        const entries: EntryQuestion[] = q.kind === 'entry' ? [q] : q.kind === 'set' ? (q as SetQuestion).items.filter((i): i is EntryQuestion => i.kind === 'entry') : [];
        for (const e of entries) {
          expect(bal(e.answer)).toBe(0);
          for (const w of e.errors) {
            expect(bal(w.value)).toBe(0);
            for (const l of w.value) {
              expect(e.accounts, `${t.id} ${s}`).toContain(l.account);
              expect(l.amount).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });

  it('entry-crr-transfer and the set keep reserves sufficient, in the stated order', () => {
    for (const s of SEEDS) {
      const a = build<EntryQuestion>('A23.entry-crr-transfer', s);
      const crr = d(a, 'Nominal value redeemed') - d(a, 'Proceeds of the fresh issue');
      expect(a.answer.find((l) => l.account === 'General Reserve A/c')?.amount).toBe(d(a, 'General Reserve'));
      expect(a.answer.find((l) => l.account === 'Profit and Loss A/c')?.amount).toBe(crr - d(a, 'General Reserve'));
      const q = build<SetQuestion>('A23.set-redemption-fresh-issue', s);
      const n = nominalOf(q);
      const t = n - d(q, 'Equity shares issued') * d(q, 'Face value per equity');
      expect(d(q, 'General Reserve') + d(q, 'Profit and Loss')).toBeGreaterThan(t + payOf(q) - n);
      const parts = q.items as EntryQuestion[];
      expect(bal(parts[1]?.answer ?? [])).toBe(0);
      expect(parts[0]?.conventions.join(' ')).toMatch(/no application account/);
    }
  });

  it('sale of investments reaches both a gain and a loss', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A23.entry-sale-investments', s);
      const diff = d(q, 'Sale price') - d(q, 'Book value');
      seen.add(diff > 0 ? 'gain' : 'loss');
      const pl = q.answer.find((l) => l.account === 'Profit and Loss A/c');
      expect(pl?.amount).toBe(Math.abs(diff));
      expect(pl?.side).toBe(diff > 0 ? 'cr' : 'dr');
    }
    expect(seen.size).toBe(2);
  });

  it('the extract: a partly paid share is never paid above its face value, and the balance sheet holds', () => {
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A23.format-bs-extract', s);
      const face = d(q, 'Face value per preference');
      expect(d(q, 'Called up and paid per partly')).toBeLessThan(face);
      expect(q.prompt.text).toContain(`of ₹ ${face} each`);
      const cell = (l: string) => q.answer.find((r) => r.label === l)?.cells[0] as number;
      const cap = d(q, 'Equity shares issued') * d(q, 'Face value per equity');
      const prem = d(q, 'Equity shares issued') * d(q, 'Premium per equity');
      expect(cell('Cash and cash equivalents (bank)')).toBe(d(q, 'Bank balance before') + cap + prem - payOf(q));
      const fundsBefore = d(q, 'Equity share capital before') + d(q, 'Partly paid preference') * d(q, 'Called up and paid') + nominalOf(q) + d(q, 'General Reserve before') + d(q, 'Profit and Loss Account before') + d(q, 'Securities Premium before');
      expect(cell('Total shareholders’ funds')).toBe(fundsBefore + cap + prem - payOf(q));
    }
  });

  it('the notes and the holders account tie up', () => {
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A23.format-reserves-note', s);
      const prem = d(q, 'Equity shares issued') * d(q, 'Premium per equity');
      const before = d(q, 'General Reserve before') + d(q, 'Profit and Loss Account before') + d(q, 'Securities Premium before');
      expect(q.answer.find((r) => r.subtotal)?.cells[0]).toBe(before + prem - (payOf(q) - nominalOf(q)));
      const h = build<FormatQuestion>('A23.format-holders-account', s);
      const owed = (d(h, 'Shares whose holders') * payOf(h)) / d(h, 'Preference shares redeemed');
      expect(h.answer.find((r) => r.label === 'By Balance b/d')?.cells[1]).toBeCloseTo(owed, 6);
    }
  });
});

describe('A23 probe: theory', () => {
  it('reaches every statement of every true/false template', () => {
    for (const [id, n] of [['A23.tf-purpose', 6], ['A23.tf-section-55', 6], ['A23.tf-fresh-issue', 6], ['A23.tf-crr', 6], ['A23.tf-partly-paid', 6]] as const) {
      const seen = new Set<string>();
      for (const s of SEEDS) seen.add(build<TfQuestion>(id, s).reason);
      expect(seen.size, id).toBe(n);
    }
  });

  it('mcq-premium-use: both branches; each wrong option is open to any class under the Act', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A23.mcq-premium-use', s);
      const classed = q.prompt.text.includes('prescribed class');
      seen.add(String(classed));
      if (classed) expect(q.prompt.text).toMatch(/issued after the Companies Act, 2013/);
      const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.text);
      expect(wrong.sort()).toEqual(['Buying its own shares', 'Issuing fully paid bonus equity shares to its members', 'Writing off the expenses of an issue of its equity shares']);
    }
    expect(seen.size).toBe(2);
  });

  it('mcq-crr-figure offers no tie, and each wrong option is its slip', () => {
    for (const s of SEEDS) {
      const q = build<McqQuestion>('A23.mcq-crr-figure', s);
      expect(new Set(q.options.map((o) => o.text)).size).toBe(4);
      expect(q.errors.map((e) => e.value).sort()).toEqual(q.options.map((o) => o.id).filter((id) => id !== q.answer).sort());
    }
  });

  it('no printed year runs past the last completed financial year', () => {
    for (const s of SEEDS) {
      for (const id of ['A23.format-reserves-note', 'A23.format-bs-extract', 'A23.format-holders-account']) {
        expect(build<FormatQuestion>(id, s).prompt.text).not.toMatch(/31 March 2027/);
      }
    }
  });

  it('the pack keeps the literal 20 years and names no rule-based figure', () => {
    const text = JSON.stringify(pack);
    expect(text).toMatch(/normally not exceeding 20 years/);
    expect(text).not.toMatch(/30 years|thirty years/i);
  });
});
