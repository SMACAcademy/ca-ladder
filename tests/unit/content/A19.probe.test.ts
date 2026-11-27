/**
 * Examiner probe for A19. Answers are recomputed from the printed question alone (prompt, tables and
 * conventions) with plain arithmetic written here, for seeds 4 to 304 of every computed template (the report
 * shows seeds 1 to 3). Wrong options are recomputed as the exact result of the named mistake. Each test
 * records the branches it met (profit or loss, capital or profit-sharing write-off, a cascade of debits,
 * a stage with nothing for the partners, every true/false statement) and fails if one never appeared.
 */
import { describe, expect, it } from 'vitest';
import type { EntryQuestion, FormatQuestion, FormatRow, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A19';

const SEEDS = Array.from({ length: 301 }, (_, i) => 4 + i);

function build<Q extends Question>(id: string, seed: number): Q {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const money = (s: string | undefined): number => {
  const n = Number((s ?? '').replace(/[^\d]/g, ''));
  return (s ?? '').includes('(Dr)') ? -n : n;
};
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number) => Math.abs(a - b) <= 0.51;
const cellsOf = (q: FormatQuestion, label: string): number[] => (q.answer.find((r: FormatRow) => r.label === label)?.cells ?? []).map((c) => c ?? 0);
const rows = (q: Question) => (q.prompt.tables ?? []).flatMap((t) => t.rows);
const val = (q: Question, label: string): number => {
  const r = rows(q).find((x) => (x[0] ?? '').startsWith(label));
  if (!r) throw new Error(`no row ${label} in ${q.prompt.text}`);
  return money(r[1]);
};
/** A value that may sit on either side of a printed balance sheet. */
const bs = (q: Question, label: string): number => {
  for (const r of rows(q)) {
    if (r[0] === label) return money(r[1]);
    if (r[2] === label) return money(r[3]);
  }
  return 0;
};
function firmOf(q: Question) {
  const m = /^(.+?) are partners in (.+?), sharing profits in the ratio ([\d:]+)\./.exec(q.prompt.text);
  if (!m) throw new Error(`no firm: ${q.prompt.text}`);
  return { names: (m[1] ?? '').split(/, | and /), ratio: (m[3] ?? '').split(':').map(Number) };
}
const hasSlip = (q: NumericQuestion, value: number) => q.errors.some((e) => near(e.value, value));
const mistake = (q: NumericQuestion, text: string) => q.errors.find((e) => e.mistake.startsWith(text))?.value;

/** Maximum loss, one distribution: returns the cash paid, carrying debits until nobody is in debit. */
function maxLoss(bal: number[], ratio: number[], cash: number, weights: number[]) {
  const loss = sum(bal) - cash;
  const net = bal.map((b, i) => b - (loss * (ratio[i] ?? 0)) / sum(ratio));
  const left = [...net];
  let passes = 0;
  while (left.some((x) => x < -1e-6)) {
    passes += 1;
    const deficit = -sum(left.filter((x) => x < 0));
    const live = left.flatMap((x, i) => (x > 1e-6 ? [i] : []));
    const w = sum(live.map((i) => weights[i] ?? 0));
    left.forEach((x, i) => {
      left[i] = live.includes(i) ? x - (deficit * (weights[i] ?? 0)) / w : 0;
    });
  }
  return { loss, net, paid: left, passes };
}

/** Highest relative capital: the top partner comes down to the second, then the two to the lowest. */
function relative(caps: number[], ratio: number[]) {
  const per = caps.map((c, i) => c / (ratio[i] ?? 1));
  const [hi = 0, mid = 0, lo = 0] = [...per].sort((a, b) => b - a);
  const top = per.indexOf(hi);
  const second = per.indexOf(mid);
  return { top, second, first: (hi - mid) * (ratio[top] ?? 0), next: (mid - lo) * ((ratio[top] ?? 0) + (ratio[second] ?? 0)) };
}
function tierPay(caps: number[], ratio: number[], paidSoFar: number, cash: number): number[] {
  const { top, second, first, next } = relative(caps, ratio);
  const out = caps.map(() => 0);
  let skip = paidSoFar;
  let left = cash;
  const tiers: [number, number[]][] = [
    [first, ratio.map((r, i) => (i === top ? r : 0))],
    [next, ratio.map((r, i) => (i === top || i === second ? r : 0))],
    [Infinity, [...ratio]],
  ];
  for (const [size, terms] of tiers) {
    const room = size - skip;
    if (room <= 0) {
      skip -= size;
      continue;
    }
    skip = 0;
    const take = Math.min(room, left);
    terms.forEach((t, i) => {
      out[i] = (out[i] ?? 0) + (take * t) / sum(terms);
    });
    left -= take;
  }
  return out;
}

describe('A19 probe: dissolution and settlement', () => {
  it('premium-refund', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A19.premium-refund', s);
      const { names, ratio } = firmOf(q);
      const t = q.prompt.text;
      const premium = money(/premium of (₹ [\d,]+)/.exec(t)?.[1]);
      const payer = /\. (\p{L}+) paid a premium/u.exec(t)?.[1] ?? '';
      const term = Number(/dissolved for (\d+) years?/.exec(t)?.[1]);
      const run = Number(/after (\d+) years?/.exec(t)?.[1]);
      const who = /Find the amount (\p{L}+) bears/u.exec(t)?.[1] ?? '';
      const others = names.filter((n) => n !== payer);
      const share = ratio[names.indexOf(who)] ?? 0;
      const base = sum(others.map((n) => ratio[names.indexOf(n)] ?? 0));
      expect(others).toContain(who);
      expect(q.answer).toBe((premium * (term - run) * share) / (term * base));
      expect(hasSlip(q, (premium * run * share) / (term * base))).toBe(true);
    }
  });

  it('capital-available and rateable-advances', () => {
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A19.capital-available', s);
      expect(a.answer).toBe(val(a, 'Cash in hand') - val(a, 'Creditors') - val(a, 'Wages unpaid') - val(a, 'Loan from'));
      const b = build<NumericQuestion>('A19.rateable-advances', s);
      const m = /It owes creditors (₹ [\d,]+)\. (\p{L}+) has an advance of (₹ [\d,]+) in the firm and \p{L}+ an advance of (₹ [\d,]+)\./u.exec(b.prompt.text);
      const cash = money(/has (₹ [\d,]+) in cash/.exec(b.prompt.text)?.[1]);
      const [cred, adv1, adv2] = [money(m?.[1]), money(m?.[3]), money(m?.[4])];
      const left = cash - cred;
      expect(left).toBeLessThan(adv1 + adv2);
      expect(left).toBeGreaterThan(0);
      expect(b.answer).toBe((left * adv1) / (adv1 + adv2));
    }
  });

  it('capital-shortfall: no partner is left in debit and the key slip is exact', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A19.capital-shortfall', s);
      const { names, ratio } = firmOf(q);
      const caps = names.map((n) => val(q, `${n}’s capital`));
      const left = money(/(₹ [\d,]+) is left/.exec(q.prompt.text)?.[1]);
      const who = names.indexOf(/amount paid to (\p{L}+)\./u.exec(q.prompt.text)?.[1] ?? '');
      const short = sum(caps) - left;
      const pay = caps.map((c, i) => c - (short * (ratio[i] ?? 0)) / sum(ratio));
      expect(short).toBeGreaterThan(0);
      for (const p of pay) expect(p).toBeGreaterThan(0);
      expect(q.answer).toBe(pay[who]);
      expect(hasSlip(q, (left * (caps[who] ?? 0)) / sum(caps)), `seed ${s}: ${JSON.stringify(q.errors.map((e) => e.value))} ${q.answer} ${(left * (caps[who] ?? 0)) / sum(caps)}`).toBe(true);
    }
  });

  it('format-settlement-order', () => {
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A19.format-settlement-order', s);
      const { names, ratio } = firmOf(q);
      const caps = names.map((n) => val(q, `${n}’s capital`));
      const cash = money(/leaving (₹ [\d,]+) in cash/.exec(q.prompt.text)?.[1]);
      const left = cash - val(q, 'Creditors') - rows(q).filter((r) => (r[0] ?? '').endsWith('loan')).reduce((t, r) => t + money(r[1]), 0);
      const short = sum(caps) - left;
      names.forEach((n, i) => {
        expect(cellsOf(q, `${n}’s capital`)[1], `seed ${s}`).toBe((caps[i] ?? 0) - (short * (ratio[i] ?? 0)) / sum(ratio));
      });
    }
  });

  it('realisation results, both signs', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A19.realisation-profit', s);
      const book = rows(a).filter((r) => (r[0] ?? '').endsWith('at book value') && !(r[0] ?? '').startsWith('Creditors')).reduce((t, r) => t + money(r[1]), 0);
      const r1 = val(a, 'Total realised') + val(a, 'Creditors at book') - book - val(a, 'Paid to creditors') - val(a, 'Realisation expenses');
      expect(a.answer).toBe(r1);
      seen.add(r1 >= 0 ? 'profit' : 'loss');
      const b = build<NumericQuestion>('A19.realisation-adjusted', s);
      const r2 = val(b, 'Cash received') + val(b, 'Part of those') - val(b, 'Assets other') + val(b, 'Received from debtors') + val(b, 'Provision') - val(b, 'Debtors, gross') + val(b, 'Asset not in') - val(b, 'Liability not') - val(b, 'Realisation expenses');
      expect(b.answer).toBe(r2);
      expect(mistake(b, 'Left out the asset taken over')).toBe(r2 - val(b, 'Part of those'));
      const c = build<NumericQuestion>('A19.llp-realisation', s);
      const r3 = val(c, 'Realised') + val(c, 'Investment') + val(c, 'Bad debts') - val(c, 'Assets other') - val(c, 'Outstanding bill');
      expect(c.answer).toBe(r3);
    }
    expect([...seen].sort()).toEqual(['loss', 'profit']);
  });

  it('final-payment and the ledgers agree with the printed balance sheet', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      for (const id of ['A19.final-payment', 'A19.format-capital-accounts', 'A19.format-realisation']) {
        const q = build<Question>(id, s);
        const { names, ratio } = firmOf(q);
        const book = ['Machinery', 'Furniture', 'Stock', 'Debtors'].reduce((t, l) => t + bs(q, l), 0);
        const provision = money(rows(q).find((r) => (r[2] ?? '').startsWith('Less: Provision'))?.[3]);
        const creditors = bs(q, 'Creditors');
        const taken = val(q, 'Stock taken over');
        const taker = /Stock taken over by (\p{L}+) at/u.exec(rows(q).map((r) => r[0]).join(' '))?.[1] ?? '';
        const realised = val(q, 'Machinery realised') + val(q, 'Furniture realised') + val(q, 'Debtors realised');
        const result = creditors + provision + realised + taken - book - val(q, 'Creditors settled') - val(q, 'Realisation expenses paid');
        seen.add(`${id}:${result >= 0 ? 'profit' : 'loss'}`);
        if (id === 'A19.format-realisation') {
          names.forEach((n, i) => {
            const label = `${result >= 0 ? 'To' : 'By'} ${n}’s Capital A/c (${result >= 0 ? 'profit' : 'loss'})`;
            expect(sum(cellsOf(q as FormatQuestion, label))).toBe((Math.abs(result) * (ratio[i] ?? 0)) / sum(ratio));
          });
          continue;
        }
        const reserve = bs(q, 'General Reserve');
        const close = names.map((n, i) => bs(q, `${n}’s Capital`) + ((reserve + result) * (ratio[i] ?? 0)) / sum(ratio) - (n === taker ? taken : 0));
        const printed = /(profit|loss) of (₹ [\d,]+)/.exec(q.prompt.text);
        expect(printed?.[1]).toBe(result >= 0 ? 'profit' : 'loss');
        expect(money(printed?.[2])).toBe(Math.abs(result));
        for (const c of close) expect(c).toBeGreaterThan(0);
        // The bank closes at nil.
        const loans = rows(q).filter((r) => (r[0] ?? '').endsWith('’s Loan')).reduce((t, r) => t + money(r[1]), 0);
        expect(bs(q, 'Bank') + realised - val(q, 'Creditors settled') - val(q, 'Realisation expenses paid') - loans).toBe(sum(close));
        if (id === 'A19.final-payment') {
          const who = names.indexOf(/amount paid to (\p{L}+) to close/u.exec(q.prompt.text)?.[1] ?? '');
          expect((q as NumericQuestion).answer).toBe(close[who]);
        } else {
          expect(cellsOf(q as FormatQuestion, 'To Bank A/c')).toEqual(close);
        }
      }
    }
    expect(seen.size).toBe(6);
  });
});

describe('A19 probe: insolvency', () => {
  it('deficiency-fixed uses the solvent capitals', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A19.deficiency-fixed', s);
      const { names, ratio } = firmOf(q);
      const out = /, (\p{L}+) is insolvent/u.exec(q.prompt.text)?.[1] ?? '';
      const who = /borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1] ?? '';
      const def = money(/deficiency on .+? is (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const solvent = names.filter((n) => n !== out);
      const caps = solvent.map((n) => val(q, `${n}’s fixed capital`));
      const i = solvent.indexOf(who);
      expect(q.answer).toBe((def * (caps[i] ?? 0)) / sum(caps));
      const pr = solvent.map((n) => ratio[names.indexOf(n)] ?? 0);
      if ((pr[0] ?? 0) * (caps[1] ?? 0) !== (pr[1] ?? 0) * (caps[0] ?? 0)) expect(near(mistake(q, 'Used the profit-sharing ratio') ?? NaN, (def * (pr[i] ?? 0)) / sum(pr))).toBe(true);
    }
  });

  it('fluctuating-ratio', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A19.fluctuating-ratio', s);
      const { names, ratio } = firmOf(q);
      const t = q.prompt.tables?.[0]?.rows ?? [];
      const cap = (t[0] ?? []).slice(1).map((x) => money(x));
      const dr = (t[1] ?? []).slice(1).map((x) => money(x));
      const out = names.indexOf(/ (\p{L}+) is insolvent/u.exec(q.prompt.text)?.[1] ?? '');
      const who = names.indexOf(/borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1] ?? '');
      const adj = cap.map((c, i) => c + (val(q, 'General Reserve') * (ratio[i] ?? 0)) / sum(ratio) - (dr[i] ?? 0));
      const lossShare = (val(q, 'Loss on realisation') * (ratio[out] ?? 0)) / sum(ratio);
      const def = lossShare - (adj[out] ?? 0);
      expect(def).toBeGreaterThan(0);
      const other = [0, 1, 2].find((i) => i !== out && i !== who) ?? 0;
      expect(near(q.answer, (def * (adj[who] ?? 0)) / ((adj[who] ?? 0) + (adj[other] ?? 0)))).toBe(true);
    }
  });

  it('debit-excluded', () => {
    for (const s of SEEDS) {
      const q = build<NumericQuestion>('A19.debit-excluded', s);
      const { names, ratio } = firmOf(q);
      const bal = names.map((n) => val(q, `${n}’s capital before`));
      const out = names.indexOf(/ (\p{L}+) is insolvent/u.exec(q.prompt.text)?.[1] ?? '');
      const who = names.indexOf(/borne by (\p{L}+)\./u.exec(q.prompt.text)?.[1] ?? '');
      const loss = money(/loss on realisation of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const def = -(bal[out] ?? 0) + (loss * (ratio[out] ?? 0)) / sum(ratio);
      const credit = bal.map((b) => Math.max(b, 0));
      expect(near(q.answer, (def * (credit[who] ?? 0)) / sum(credit))).toBe(true);
      // Every partner who bears the deficiency stays in credit after the loss, so the open case is not tested.
      bal.forEach((b, i) => {
        if (b > 0) expect(b - (loss * (ratio[i] ?? 0)) / sum(ratio)).toBeGreaterThan(0);
      });
    }
  });

  it('entry-deficiency', () => {
    for (const s of SEEDS) {
      const q = build<EntryQuestion>('A19.entry-deficiency', s);
      const m = /fixed capitals are (\p{L}+) (₹ [\d,]+) and (\p{L}+) (₹ [\d,]+)\./u.exec(q.prompt.text);
      const def = money(/and (₹ [\d,]+) of /.exec(q.prompt.text)?.[1]);
      const [c1, c2] = [money(m?.[2]), money(m?.[4])];
      expect(q.answer.find((l) => l.account === `${m?.[1]}’s Capital A/c`)?.amount).toBe((def * c1) / (c1 + c2));
      expect(q.answer.find((l) => l.account === `${m?.[3]}’s Capital A/c`)?.side).toBe('dr');
    }
  });

  it('all-insolvent, numeric and format', () => {
    const estates = (q: Question) => sum((q.prompt.tables?.[0]?.rows[1] ?? []).slice(1).map((x) => money(x)));
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A19.all-insolvent-shortfall', s);
      expect(a.answer).toBe(val(a, 'Creditors') - (val(a, 'Bank balance') + val(a, 'Realised') - val(a, 'Realisation expenses') + estates(a)));
      const b = build<FormatQuestion>('A19.format-all-insolvent', s);
      const { ratio } = firmOf(b);
      const t = b.prompt.tables?.[0]?.rows ?? [];
      const caps = (t[0] ?? []).slice(1).map((x) => money(x));
      const paid = (t[1] ?? []).slice(1).map((x) => money(x));
      const loss = val(b, 'Assets at book') + val(b, 'Realisation expenses') - val(b, 'Realised');
      const close = caps.map((c, i) => (loss * (ratio[i] ?? 0)) / sum(ratio) - c - (paid[i] ?? 0));
      for (const x of close) expect(x).toBeGreaterThan(0);
      expect(cellsOf(b, 'By Deficiency A/c')).toEqual(close);
      expect(sum(close)).toBe(val(b, 'Creditors') - (val(b, 'Bank balance') + val(b, 'Realised') - val(b, 'Realisation expenses') + estates(b)));
    }
  });

  it('set-full-insolvency, on the printed facts', () => {
    for (const s of SEEDS) {
      const q = build<SetQuestion>('A19.set-full-insolvency', s);
      const { names, ratio } = firmOf(q);
      const out = names.indexOf(/ (\p{L}+) is insolvent/u.exec(q.prompt.text)?.[1] ?? '');
      const book = ['Machinery', 'Stock', 'Debtors'].reduce((t, l) => t + bs(q, l), 0);
      const realised = val(q, 'Machinery realised') + val(q, 'Stock realised') + val(q, 'Debtors realised');
      const loss = book + val(q, 'Creditors settled') + val(q, 'Realisation expenses paid') - bs(q, 'Creditors') - realised;
      expect(loss).toBeGreaterThan(0);
      const res = bs(q, 'General Reserve');
      const est = val(q, 'Received from');
      const open = names.map((n, i) => bs(q, `${n}’s Capital`) + (res * (ratio[i] ?? 0)) / sum(ratio));
      const shares = ratio.map((r) => (loss * r) / sum(ratio));
      const def = (shares[out] ?? 0) - (open[out] ?? 0) - est;
      expect(def).toBeGreaterThan(0);
      const solvent = [0, 1, 2].filter((i) => i !== out);
      const base = sum(solvent.map((i) => open[i] ?? 0));
      const items = q.items as FormatQuestion[];
      const caps = items[1] as FormatQuestion;
      const bank = items[2] as FormatQuestion;
      const pay = solvent.map((i) => (open[i] ?? 0) - (def * (open[i] ?? 0)) / base);
      expect(solvent.map((i) => cellsOf(caps, 'To Bank A/c')[i])).toEqual(pay);
      expect(sum(pay) + val(q, 'Creditors settled') + val(q, 'Realisation expenses paid')).toBe(bs(q, 'Bank') + realised + est + sum(solvent.map((i) => shares[i] ?? 0)));
      expect(cellsOf(bank, 'Total')[0]).toBe(cellsOf(bank, 'Total')[1]);
    }
  });
});

describe('A19 probe: piecemeal', () => {
  it('cash-for-partners and relative-excess', () => {
    for (const s of SEEDS) {
      const a = build<NumericQuestion>('A19.cash-for-partners', s);
      const loan = rows(a).find((r) => (r[0] ?? '').endsWith('’s loan'));
      expect(a.answer).toBe(val(a, 'Bank balance') - val(a, 'Set aside') + val(a, 'First instalment') - val(a, 'Creditors') - money(loan?.[1]));
      const b = build<NumericQuestion>('A19.relative-excess', s);
      const { names, ratio } = firmOf(b);
      const caps = names.map((n) => val(b, `${n}’s capital`));
      const who = names.indexOf(/amount by which (\p{L}+)’s capital exceeds/u.exec(b.prompt.text)?.[1] ?? '');
      const base = Math.min(...caps.map((c, i) => c / (ratio[i] ?? 1)));
      expect(b.answer).toBe((caps[who] ?? 0) - base * (ratio[who] ?? 0));
    }
  });

  it('maximum-loss-payment and format-maximum-loss, each slip exact, every branch', () => {
    const seen = new Set<string>();
    const more = Array.from({ length: 1500 }, (_, i) => 4 + i);
    for (const s of more) {
      for (const id of ['A19.maximum-loss-payment', 'A19.format-maximum-loss']) {
        const q = build<Question>(id, s);
        const { names, ratio } = firmOf(q);
        const caps = names.map((n) => val(q, `${n}’s capital`));
        const cash = val(q, 'Cash available');
        const byCap = q.conventions.some((c) => c.includes('ratio of their capitals'));
        const r = maxLoss(caps, ratio, cash, byCap ? caps : ratio);
        seen.add(`${id}:${byCap ? 'capital' : 'profit'}:${r.passes}`);
        if (id === 'A19.maximum-loss-payment') {
          const n = q as NumericQuestion;
          const who = names.indexOf(/amount paid to (\p{L}+) at this/u.exec(q.prompt.text)?.[1] ?? '');
          expect(near(n.answer, r.paid[who] ?? NaN), `seed ${s}`).toBe(true);
          const slip = mistake(n, 'Used the other ratio');
          if (slip !== undefined) {
            const other = maxLoss(caps, ratio, cash, byCap ? ratio : caps);
            expect(near(slip, other.paid[who] ?? NaN), `seed ${s}: slip ${slip}, exact ${other.paid[who]}`).toBe(true);
          }
        } else {
          const f = q as FormatQuestion;
          const paid = cellsOf(f, 'Cash paid');
          r.paid.forEach((p, i) => expect(near(p, paid[i] ?? NaN), `seed ${s}`).toBe(true));
          const carried = cellsOf(f, 'Deficiency written off');
          r.net.forEach((n, i) => {
            if ((r.paid[i] ?? 0) > 0.5) expect(near(n - (r.paid[i] ?? 0), carried[i] ?? NaN), `seed ${s}`).toBe(true);
            else expect(carried[i]).toBe(0);
          });
        }
      }
    }
    for (const b of ['capital', 'profit']) expect(seen.has(`A19.maximum-loss-payment:${b}:1`), b).toBe(true);
    expect([...seen].some((x) => x.startsWith('A19.format-maximum-loss') && x.endsWith(':2')), [...seen].join(' ')).toBe(true);
  });

  it('format-relative-capital: three different capitals per unit and a real first payment', () => {
    for (const s of SEEDS) {
      const q = build<FormatQuestion>('A19.format-relative-capital', s);
      const { names, ratio } = firmOf(q);
      const caps = names.map((n) => val(q, `${n}’s capital`));
      const r = relative(caps, ratio);
      expect(new Set(caps.map((c, i) => c / (ratio[i] ?? 1))).size).toBe(3);
      expect(r.first).toBeGreaterThan(0);
      expect(cellsOf(q, 'First payment')[r.top]).toBe(r.first);
      expect(sum(cellsOf(q, 'Next payment'))).toBe(r.next);
      // After the two tiers the balances stand in the profit-sharing ratio.
      const left = caps.map((c, i) => c - (cellsOf(q, 'First payment')[i] ?? 0) - (cellsOf(q, 'Next payment')[i] ?? 0));
      left.forEach((x, i) => expect(near(x * (ratio[0] ?? 1), (left[0] ?? 0) * (ratio[i] ?? 1))).toBe(true));
    }
  });

  it('the two piecemeal sets: application, statement, and the methods agree', () => {
    const seen = new Set<string>();
    for (const s of SEEDS) {
      for (const id of ['A19.set-maximum-loss', 'A19.set-relative-capital']) {
        const q = build<SetQuestion>(id, s);
        const { names, ratio } = firmOf(q);
        const caps = names.map((n) => val(q, `${n}’s capital`));
        const loanRow = rows(q).find((r) => (r[0] ?? '').endsWith('’s loan'));
        let [cred, loan] = [val(q, 'Creditors'), money(loanRow?.[1])];
        const saved = val(q, 'Expenses estimated') - val(q, 'Expenses actually');
        const inst = [val(q, 'First instalment') + val(q, 'Bank balance') - val(q, 'Expenses estimated'), val(q, 'Second instalment'), val(q, 'Third instalment') + saved];
        const stmt = (q.items as FormatQuestion[])[2] as FormatQuestion;
        let bal = [...caps];
        let paidSoFar = 0;
        ['First instalment', 'Second instalment', 'Third instalment'].forEach((label, k) => {
          let cash = inst[k] ?? 0;
          const toCred = Math.min(cred, cash);
          cred -= toCred;
          cash -= toCred;
          const toLoan = Math.min(loan, cash);
          loan -= toLoan;
          cash -= toLoan;
          const row = cellsOf(stmt, label);
          expect(row[0], `seed ${s}`).toBe(toCred);
          expect(row[1], `seed ${s}`).toBe(toLoan);
          const byMl = cash > 0 ? maxLoss(bal, ratio, cash, ratio).paid : [0, 0, 0];
          const byHrc = cash > 0 ? tierPay(caps, ratio, paidSoFar, cash) : [0, 0, 0];
          byMl.forEach((p, i) => {
            expect(near(p, row[i + 2] ?? NaN), `seed ${s} ${id} ${label}`).toBe(true);
            expect(near(p, byHrc[i] ?? NaN), `seed ${s} methods`).toBe(true);
          });
          bal = bal.map((b, i) => b - (byMl[i] ?? 0));
          paidSoFar += cash;
          if (cash === 0) seen.add(`${id}:nil-stage`);
        });
        expect(cred + loan).toBe(0);
        for (const b of bal) expect(b).toBeGreaterThan(0);
        bal.forEach((b, i) => expect(near(b, cellsOf(stmt, 'Unpaid: loss on realisation')[i + 2] ?? NaN)).toBe(true));
        bal.forEach((b, i) => expect(near(b * (ratio[0] ?? 1), (bal[0] ?? 0) * (ratio[i] ?? 1))).toBe(true));
      }
    }
    expect(seen.has('A19.set-maximum-loss:nil-stage')).toBe(true);
    expect(seen.has('A19.set-relative-capital:nil-stage')).toBe(true);
  });
});

describe('A19 probe: true or false', () => {
  it('both verdicts appear in every pool, and the only wrong option is the other verdict', () => {
    for (const id of ['A19.tf-dissolution', 'A19.tf-order', 'A19.tf-realisation', 'A19.tf-insolvency', 'A19.tf-llp', 'A19.tf-piecemeal']) {
      const verdicts = new Set<boolean>();
      const statements = new Set<string>();
      for (let s = 1; s < 600; s += 1) {
        const q = build<TfQuestion>(id, s);
        statements.add(q.reason);
        verdicts.add(q.answer);
        expect(q.errors.every((e) => e.value !== q.answer)).toBe(true);
      }
      expect(statements.size, id).toBeGreaterThanOrEqual(6);
      expect(verdicts.size, id).toBe(2);
    }
  });

  it('no true statement rests on a ground the current Act has dropped', () => {
    for (let s = 1; s < 600; s += 1) {
      const q = build<TfQuestion>('A19.tf-llp', s);
      expect(`${q.prompt.text} ${q.reason}`).not.toMatch(/pay its debts|pay debts/);
    }
  });
});
