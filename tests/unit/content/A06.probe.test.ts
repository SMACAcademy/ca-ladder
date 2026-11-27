/**
 * Examiner probe for A06. Every answer is recomputed from the printed question alone (prompt text, error
 * tables, options and conventions) for seeds 1000 to 1300 of every template, with a model of the 30 error
 * wordings written here: for each error, how much each ledger account is short of a debit (positive) or
 * of a credit (negative). The rectifying entry makes up those amounts and Suspense A/c takes whatever does
 * not balance; in the next year nominal accounts give way to Profit and Loss Adjustment A/c. Each test
 * records the branch every seed took (scenario, book, side, wording, verdict) and keeps drawing past seed
 * 1300 until every branch the template can take has appeared.
 */
import { describe, expect, it } from 'vitest';
import type { EntryLine, EntryQuestion, FormatQuestion, LongQuestion, McqQuestion, NumericQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { templates } from '@/generators/A/A06';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();
function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

// ---------------------------------------------------------------- branches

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

function sweep(want: string[], body: (seed: number, b: Branches) => void) {
  const b = new Branches();
  for (const seed of SEEDS) body(seed, b);
  for (let seed = 1301; !b.hasAll(want) && seed <= 30000; seed++) body(seed, b);
  b.expectAll(want);
}

// ---------------------------------------------------------------- the error model

type Type = 'omission' | 'commission' | 'principle' | 'compensating' | null;

interface Story {
  key: string;
  /** Branch detail beyond the key: book and side of a casting error, swap or slip of a wrong figure, and so on. */
  variant: string[];
  /** Amount each account is short of: debit positive, credit negative. */
  delta: Map<string, number>;
  type: Type;
  /** Parties named, which must be distinct within one question. */
  parties: string[];
}

const N = (s: string | undefined) => Number((s ?? '').replace(/,/g, ''));
const A = (name: string | undefined) => `${name ?? ''} A/c`;
const M = '₹ ([\\d,]+)';

const SUSPENSE = 'Suspense A/c';
const PLA = 'Profit and Loss Adjustment A/c';
const NOMINAL = new Set(['Sales', 'Purchases', 'Sales Returns', 'Purchases Returns', 'Repairs', 'Wages', 'Rent', 'Salaries', 'Advertisement', 'Discount Allowed', 'Discount Received'].map(A));
const ASSETS = new Set(['Furniture A/c', 'Machinery A/c', 'Buildings A/c', 'Office Equipment A/c']);

/** A wrong figure is either the right one with two neighbouring digits swapped, or a slip of hundreds up to a quarter of it. */
function figureKind(a: number, b: number): 'swap' | 'slip' {
  const x = String(a);
  const y = String(b);
  if (x.length === y.length) {
    const diffAt = [...x].map((c, i) => (c === y[i] ? -1 : i)).filter((i) => i >= 0);
    if (diffAt.length === 2 && diffAt[1] === (diffAt[0] ?? 0) + 1 && x[diffAt[0] ?? 0] === y[diffAt[1] ?? 0] && x[diffAt[1] ?? 0] === y[diffAt[0] ?? 0]) return 'swap';
  }
  const d = Math.abs(a - b);
  if (d % 100 !== 0 || d > Math.max(100, Math.min(5000, Math.floor(a / 400) * 100))) throw new Error(`implausible wrong figure ${b} for ${a}`);
  return 'slip';
}

const story = (key: string, delta: [string, number][], type: Type, parties: string[] = [], variant: string[] = []): Story => {
  const m = new Map<string, number>();
  for (const [k, v] of delta) m.set(k, (m.get(k) ?? 0) + v);
  for (const [k, v] of [...m]) if (v === 0) m.delete(k);
  return { key, variant, delta: m, type, parties };
};

const BOOK_NORMAL: Record<string, [string, number]> = { sales: ['Sales A/c', -1], purchases: ['Purchases A/c', 1], 'sales returns': ['Sales Returns A/c', 1], 'purchases returns': ['Purchases Returns A/c', -1] };
const ASSET_NAME: Record<string, string> = { Furniture: 'Furniture A/c', 'Office equipment': 'Office Equipment A/c', 'A machine': 'Machinery A/c' };
const H = '(Rent|Salaries|Wages|Advertisement)';

type Rule = [RegExp, (m: RegExpExecArray) => Story];

const RULES: Rule[] = [
  [new RegExp(`^Goods sold on credit to (.+?) for ${M} were not recorded in the books at all\\.$`), (m) => story('omit-sale', [[A(m[1]), N(m[2])], ['Sales A/c', -N(m[2])]], 'omission', [m[1] ?? ''])],
  [new RegExp(`^Goods bought on credit from (.+?) for ${M} were not recorded in the books at all\\.$`), (m) => story('omit-purchase', [['Purchases A/c', N(m[2])], [A(m[1]), -N(m[2])]], 'omission', [m[1] ?? ''])],
  [new RegExp(`^Cash of ${M} received from (.+?) was credited to the account of (.+)\\.$`), (m) => story('receipt-wrong-person', [[A(m[3]), N(m[1])], [A(m[2]), -N(m[1])]], 'commission', [m[2] ?? '', m[3] ?? ''])],
  [new RegExp(`^Goods sold on credit to (.+?) for ${M} were correctly entered in the sales book but debited to the account of (.+)\\.$`), (m) => story('sale-wrong-person', [[A(m[1]), N(m[2])], [A(m[3]), -N(m[2])]], 'commission', [m[1] ?? '', m[3] ?? ''])],
  [
    new RegExp(`^Goods sold on credit to (.+?) for ${M} were entered in the sales book as ${M}\\.$`),
    (m) => story('sale-book-amount', [[A(m[1]), N(m[2]) - N(m[3])], ['Sales A/c', N(m[3]) - N(m[2])]], 'commission', [m[1] ?? ''], [figureKind(N(m[2]), N(m[3])), N(m[2]) > N(m[3]) ? 'short' : 'excess']),
  ],
  [
    new RegExp(`^Goods bought on credit from (.+?) for ${M} were entered in the purchases book as ${M}\\.$`),
    (m) => story('purchase-book-amount', [['Purchases A/c', N(m[2]) - N(m[3])], [A(m[1]), N(m[3]) - N(m[2])]], 'commission', [m[1] ?? ''], [figureKind(N(m[2]), N(m[3])), N(m[2]) > N(m[3]) ? 'short' : 'excess']),
  ],
  [new RegExp(`^Goods sold on credit to (.+?) for ${M} were entered in the purchases book\\.$`), (m) => story('sale-in-purchases-book', [[A(m[1]), 2 * N(m[2])], ['Purchases A/c', -N(m[2])], ['Sales A/c', -N(m[2])]], null, [m[1] ?? ''])],
  [new RegExp(`^Goods bought on credit from (.+?) for ${M} were entered in the sales book\\.$`), (m) => story('purchase-in-sales-book', [['Purchases A/c', N(m[2])], ['Sales A/c', N(m[2])], [A(m[1]), -2 * N(m[2])]], null, [m[1] ?? ''])],
  [
    new RegExp(`^(Furniture|Office equipment|A machine) bought on credit from (.+?) for ${M} was entered in the purchases book\\.$`),
    (m) => story('asset-to-purchases', [[ASSET_NAME[m[1] ?? ''] ?? '?', N(m[3])], ['Purchases A/c', -N(m[3])]], 'principle', [m[2] ?? ''], [m[1] ?? '']),
  ],
  [
    new RegExp(`^${M} spent in cash on repairs to the (machinery|shop building) was debited to (Machinery|Buildings) A/c\\.$`),
    (m) => {
      expect(m[2] === 'machinery').toBe(m[3] === 'Machinery');
      return story('repairs-capitalised', [['Repairs A/c', N(m[1])], [A(m[3]), -N(m[1])]], 'principle', [], [m[3] ?? '']);
    },
  ],
  [new RegExp(`^Wages of ${M} paid for installing a new machine were debited to Wages A/c\\.$`), (m) => story('installation-to-wages', [['Machinery A/c', N(m[1])], ['Wages A/c', -N(m[1])]], 'principle')],
  [new RegExp(`^Rent of ${M} for the house of (.+?), the proprietor, was paid from the business cash and debited to Rent A/c\\.$`), (m) => story('private-rent', [['Drawings A/c', N(m[1])], ['Rent A/c', -N(m[1])]], 'principle')],
  [new RegExp(`^Old furniture sold for cash at its book value of ${M} was credited to Sales A/c\\.$`), (m) => story('asset-sale-to-sales', [['Sales A/c', N(m[1])], ['Furniture A/c', -N(m[1])]], 'principle')],
  [
    new RegExp(`^The purchases book was undercast by ${M} and the sales book was also undercast by ${M}\\.$`),
    (m) => {
      expect(N(m[1])).toBe(N(m[2]));
      return story('compensating', [['Purchases A/c', N(m[1])], ['Sales A/c', -N(m[2])]], 'compensating');
    },
  ],
  [
    new RegExp(`^The (sales|purchases|sales returns|purchases returns) book was (undercast|overcast) by ${M}\\.$`),
    (m) => {
      const [acc, side] = BOOK_NORMAL[m[1] ?? ''] ?? ['?', 0];
      return story('casting', [[acc, side * N(m[3]) * (m[2] === 'undercast' ? 1 : -1)]], 'commission', [], [`${m[1]}-${m[2]}`]);
    },
  ],
  [
    new RegExp(`^Goods sold on credit to (.+?) for ${M} were correctly entered in the sales book but not posted to the account of (.+)\\.$`),
    (m) => {
      expect(m[1]).toBe(m[3]);
      return story('sale-not-posted', [[A(m[1]), N(m[2])]], 'omission', [m[1] ?? '']);
    },
  ],
  [
    new RegExp(`^Goods bought on credit from (.+?) for ${M} were correctly entered in the purchases book but not posted to the account of (.+)\\.$`),
    (m) => {
      expect(m[1]).toBe(m[3]);
      return story('purchase-not-posted', [[A(m[1]), -N(m[2])]], 'omission', [m[1] ?? '']);
    },
  ],
  [
    new RegExp(`^Cash of ${M} received from (.+?) was posted to the debit of the account of (.+)\\.$`),
    (m) =>
      m[2] === m[3]
        ? story('receipt-wrong-side', [[A(m[2]), -2 * N(m[1])]], 'commission', [m[2] ?? ''])
        : story('receipt-to-debit-other', [[A(m[2]), -N(m[1])], [A(m[3]), -N(m[1])]], null, [m[2] ?? '', m[3] ?? '']),
  ],
  [
    new RegExp(`^Cash of ${M} paid to (.+?) was posted to the credit of the account of (.+)\\.$`),
    (m) => {
      expect(m[2]).toBe(m[3]);
      return story('payment-wrong-side', [[A(m[2]), 2 * N(m[1])]], 'commission', [m[2] ?? '']);
    },
  ],
  [
    new RegExp(`^Goods sold on credit to (.+?) for ${M} were correctly entered in the sales book but posted to the account of (.+?) as ${M}\\.$`),
    (m) => {
      expect(m[1]).toBe(m[3]);
      return story('posted-wrong-amount', [[A(m[1]), N(m[2]) - N(m[4])]], 'commission', [m[1] ?? ''], ['sale', figureKind(N(m[2]), N(m[4])), N(m[2]) > N(m[4]) ? 'short' : 'excess']);
    },
  ],
  [
    new RegExp(`^Goods bought on credit from (.+?) for ${M} were correctly entered in the purchases book but posted to the account of (.+?) as ${M}\\.$`),
    (m) => {
      expect(m[1]).toBe(m[3]);
      return story('posted-wrong-amount', [[A(m[1]), N(m[4]) - N(m[2])]], 'commission', [m[1] ?? ''], ['purchase', figureKind(N(m[2]), N(m[4])), N(m[2]) > N(m[4]) ? 'short' : 'excess']);
    },
  ],
  [
    new RegExp(`^${H} of ${M} paid in cash (was|were) posted to ${H} A/c as ${M}\\.$`),
    (m) => {
      expect(m[1]).toBe(m[4]);
      expect(m[3]).toBe(m[1] === 'Rent' || m[1] === 'Advertisement' ? 'was' : 'were');
      return story('expense-wrong-amount', [[A(m[1]), N(m[2]) - N(m[5])]], 'commission', [], [m[1] ?? '', figureKind(N(m[2]), N(m[5])), N(m[2]) > N(m[5]) ? 'short' : 'excess']);
    },
  ],
  [
    new RegExp(`^Discount of ${M} allowed to (.+?) was correctly entered in the cash book but not posted to the account of (.+)\\.$`),
    (m) => {
      expect(m[2]).toBe(m[3]);
      return story('discount-not-posted', [[A(m[2]), -N(m[1])]], 'omission', [m[2] ?? '']);
    },
  ],
  [
    new RegExp(`^${H} of ${M} paid in cash (was|were) posted twice to ${H} A/c\\.$`),
    (m) => {
      expect(m[1]).toBe(m[4]);
      return story('expense-posted-twice', [[A(m[1]), -N(m[2])]], 'commission', [], [m[1] ?? '']);
    },
  ],
  [
    new RegExp(`^${H} of ${M} paid in cash (was|were) correctly entered in the cash book but not posted to ${H} A/c\\.$`),
    (m) => {
      expect(m[1]).toBe(m[4]);
      return story('expense-not-posted', [[A(m[1]), N(m[2])]], 'omission', [], [m[1] ?? '']);
    },
  ],
  [
    new RegExp(`^${M} spent in cash on repairs to the machinery was posted to the debit of Machinery A/c as ${M}\\.$`),
    (m) => story('repairs-wrong-account-amount', [['Repairs A/c', N(m[1])], ['Machinery A/c', -N(m[2])]], null, [], [figureKind(N(m[1]), N(m[2])), N(m[1]) > N(m[2]) ? 'short' : 'excess']),
  ],
  [
    new RegExp(`^Goods sold on credit to (.+?) for ${M} were correctly entered in the sales book but posted to the credit of the account of (.+)\\.$`),
    (m) => story('sale-to-credit-other', [[A(m[1]), N(m[2])], [A(m[3]), N(m[2])]], null, [m[1] ?? '', m[3] ?? '']),
  ],
  [
    new RegExp(`^Discount of ${M} allowed to (.+?) was credited to Discount Received A/c; the account of (.+) was posted correctly\\.$`),
    (m) => {
      expect(m[2]).toBe(m[3]);
      return story('discount-wrong-account', [['Discount Allowed A/c', N(m[1])], ['Discount Received A/c', N(m[1])]], null, [m[2] ?? '']);
    },
  ],
  [
    new RegExp(`^A credit purchase of ${M} from (.+?) was posted to the credit of Sales A/c instead of the debit of Purchases A/c; the account of (.+) was posted correctly\\.$`),
    (m) => {
      expect(m[2]).toBe(m[3]);
      return story('purchase-credited-to-sales', [['Purchases A/c', N(m[1])], ['Sales A/c', N(m[1])]], null, [m[2] ?? '']);
    },
  ],
  [
    new RegExp(`^Goods of ${M} returned to (.+?) were posted to the debit of Sales Returns A/c instead of the credit of Purchases Returns A/c; the account of (.+) was posted correctly\\.$`),
    (m) => {
      expect(m[2]).toBe(m[3]);
      return story('returns-wrong-account', [['Purchases Returns A/c', -N(m[1])], ['Sales Returns A/c', -N(m[1])]], null, [m[2] ?? '']);
    },
  ],
];

/** Read one printed error; exactly one wording must fit. */
function readStory(text: string): Story {
  const hits: Story[] = [];
  for (const [re, f] of RULES) {
    const m = re.exec(text);
    if (m) hits.push(f(m));
  }
  if (hits.length !== 1) throw new Error(`${hits.length} readings of: ${text}`);
  const s = hits[0] as Story;
  for (const v of s.delta.values()) expect(Number.isInteger(v) && v !== 0, text).toBe(true);
  return s;
}

/** Net of what every account is short of; positive when the debit total of the trial balance came out short. */
const shortBy = (s: Story) => [...s.delta.values()].reduce((a, b) => a + b, 0);

/** The rectifying entry, same year (after the trial balance) or next year. */
function rectify(s: Story, nextYear = false): EntryLine[] {
  const m = new Map<string, number>();
  for (const [k, v] of s.delta) {
    const acc = nextYear && NOMINAL.has(k) ? PLA : k;
    m.set(acc, (m.get(acc) ?? 0) + v);
  }
  const gap = [...m.values()].reduce((a, b) => a + b, 0);
  if (gap !== 0) m.set(SUSPENSE, -gap);
  return [...m].filter(([, v]) => v !== 0).map(([account, v]) => ({ account, side: v > 0 ? 'dr' : 'cr', amount: Math.abs(v) }));
}

/** Change in the net profit on rectification: making up a missing debit to an expense lowers it. */
const profit = (s: Story) => -[...s.delta].filter(([k]) => NOMINAL.has(k)).reduce((a, [, v]) => a + v, 0);
const accountsWrong = (s: Story) => s.delta.size;
const suspenseLine = (s: Story) => 0 - shortBy(s) || 0;

// ---------------------------------------------------------------- reading the printed question

const lk = (l: EntryLine) => `${l.side}|${l.account}|${Math.round(l.amount)}`;
const sameLines = (a: EntryLine[], b: EntryLine[]) => a.length === b.length && a.map(lk).sort().join() === b.map(lk).sort().join();
const flip = (ls: EntryLine[]): EntryLine[] => ls.map((l) => ({ ...l, side: l.side === 'dr' ? 'cr' : 'dr' }));
const total = (ls: EntryLine[], side: 'dr' | 'cr') => ls.filter((l) => l.side === side).reduce((a, l) => a + l.amount, 0);

const errorLine = (q: Question) => q.prompt.text.split('\n').find((x) => x.startsWith('Error: '))?.slice(7) ?? '';
const tableErrors = (q: Question): Story[] => (q.prompt.tables?.[0]?.rows ?? []).map((r) => readStory(r[1] ?? ''));
const rupees = (n: number) => `₹ ${new Intl.NumberFormat('en-IN').format(n)}`;

/** 'Suspense A/c Dr ₹ 4,000; Sales A/c Cr ₹ 4,000' back into lines. */
function parseLines(text: string): EntryLine[] {
  return text.split('; ').map((part) => {
    const m = /^(.+) (Dr|Cr) ₹ ([\d,]+)$/.exec(part);
    if (!m) throw new Error(`cannot read entry part: ${part}`);
    return { account: m[1] ?? '', side: m[2] === 'Dr' ? 'dr' : 'cr', amount: N(m[3]) };
  });
}

const AFTER_TB = 'The errors were found after the trial balance was prepared but before the final accounts were prepared; the difference in the trial balance was placed in a Suspense Account.';
const NEXT_YEAR = 'The errors were found in the next accounting year, after the final accounts had been prepared; the balance of the Suspense Account was carried forward.';
const NO_DEP = 'Ignore depreciation.';
const STOCK = 'The closing stock figure is correct and is not affected by any error.';

/** Checks every entry question against the rectification recomputed here, and names behind its wrong entries. */
function checkEntry(q: EntryQuestion, s: Story, nextYear: boolean, where: string) {
  const want = rectify(s, nextYear);
  expect(sameLines(q.answer, want), `${where}: ${JSON.stringify(q.answer)} vs ${JSON.stringify(want)}`).toBe(true);
  expect(total(q.answer, 'dr'), where).toBe(total(q.answer, 'cr'));
  for (const l of q.answer) expect(q.accounts, where).toContain(l.account);
  expect(q.conventions, where).toContain(nextYear ? NEXT_YEAR : AFTER_TB);
  if (nextYear) expect(q.conventions.includes(NO_DEP), `${where}: depreciation convention`).toBe(want.some((l) => ASSETS.has(l.account)));
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  for (const e of q.errors) {
    expect(sameLines(e.value, q.answer), where).toBe(false);
    expect(total(e.value, 'dr'), `${where}: ${e.mistake}`).toBe(total(e.value, 'cr'));
    if (e.mistake === 'Corrected in the wrong direction.') expect(sameLines(e.value, flip(q.answer)), where).toBe(true);
    if (e.mistake === 'Used the nominal account as if the year were still open.') expect(sameLines(e.value, rectify(s, false)), where).toBe(true);
    if (e.mistake === 'Used the Suspense Account.') {
      expect(q.answer.some((l) => l.account === SUSPENSE), where).toBe(false);
      expect(e.value.some((l) => l.account === SUSPENSE), where).toBe(true);
    }
  }
}

// ---------------------------------------------------------------- scenario lists (from the coverage plan)

const TWO_SIDED = ['omit-sale', 'omit-purchase', 'receipt-wrong-person', 'sale-wrong-person'];
const PRINCIPLE = ['asset-to-purchases', 'repairs-capitalised', 'installation-to-wages', 'private-rent', 'asset-sale-to-sales'];
const BOOK_AMOUNT = ['sale-book-amount', 'purchase-book-amount'];
const WRONG_BOOK = ['sale-in-purchases-book', 'purchase-in-sales-book'];
const POSTING = ['sale-not-posted', 'purchase-not-posted', 'receipt-wrong-side', 'payment-wrong-side', 'posted-wrong-amount', 'expense-wrong-amount', 'discount-not-posted', 'expense-posted-twice', 'expense-not-posted'];
const MIXED = ['repairs-wrong-account-amount', 'receipt-to-debit-other', 'sale-to-credit-other', 'discount-wrong-account', 'purchase-credited-to-sales', 'returns-wrong-account'];
const CASTINGS = ['sales', 'purchases', 'sales returns', 'purchases returns'].flatMap((b) => [`casting:${b}-undercast`, `casting:${b}-overcast`]);
const k = (...keys: string[]) => keys.map((x) => `key:${x}`);
const hitStory = (b: Branches, s: Story) => b.hit(`key:${s.key}`, ...s.variant.map((v) => `${s.key}:${v}`));

// ---------------------------------------------------------------- entries

describe('A06 probe: entry templates recomputed from the printed error', () => {
  const cases: [string, string[], boolean, string[]][] = [
    ['A06.entry-two-sided', TWO_SIDED, false, []],
    ['A06.entry-error-of-principle', PRINCIPLE, false, ['asset-to-purchases:Furniture', 'asset-to-purchases:Office equipment', 'asset-to-purchases:A machine', 'repairs-capitalised:Machinery', 'repairs-capitalised:Buildings']],
    ['A06.entry-wrong-figure-in-book', BOOK_AMOUNT, false, BOOK_AMOUNT.flatMap((x) => [`${x}:swap`, `${x}:slip`, `${x}:short`, `${x}:excess`])],
    ['A06.entry-wrong-book', [...WRONG_BOOK, 'compensating'], false, []],
    ['A06.entry-casting', ['casting'], false, CASTINGS],
    ['A06.entry-one-sided-posting', POSTING, false, ['posted-wrong-amount:sale', 'posted-wrong-amount:purchase', 'posted-wrong-amount:swap', 'posted-wrong-amount:slip', 'posted-wrong-amount:short', 'posted-wrong-amount:excess', 'expense-wrong-amount:short', 'expense-wrong-amount:excess', 'expense-posted-twice:Rent', 'expense-posted-twice:Salaries', 'expense-posted-twice:Wages', 'expense-posted-twice:Advertisement']],
    ['A06.entry-two-accounts-and-suspense', MIXED, false, ['repairs-wrong-account-amount:short', 'repairs-wrong-account-amount:excess']],
    [
      'A06.entry-next-year',
      ['omit-sale', 'omit-purchase', ...BOOK_AMOUNT, ...WRONG_BOOK, ...PRINCIPLE, 'casting', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'repairs-wrong-account-amount', 'discount-wrong-account', 'purchase-credited-to-sales', 'returns-wrong-account'],
      true,
      ['asset', 'no-asset', ...CASTINGS],
    ],
  ];
  for (const [id, keys, nextYear, extra] of cases) {
    it(id, () => {
      sweep([...k(...keys), ...extra], (seed, b) => {
        const q = build<EntryQuestion>(id, seed);
        const s = readStory(errorLine(q));
        expect(keys, `${id} seed ${seed}`).toContain(s.key);
        checkEntry(q, s, nextYear, `${id} seed ${seed}`);
        hitStory(b, s);
        if (s.key === 'casting') b.hit(`casting:${s.variant[0]}`);
        if (nextYear) b.hit(q.answer.some((l) => ASSETS.has(l.account)) ? 'asset' : 'no-asset');
        // The prompt's opening agrees with the stage.
        expect(q.prompt.text, `${id} seed ${seed}`).toMatch(nextYear ? /^The final accounts of .+ for the year ended 31 March 20(2[3-6]) have been prepared\./ : /^The trial balance of .+ on 31 March 20(2[3-6]) did not agree\./);
      });
    });
  }
});

// ---------------------------------------------------------------- numeric and format

describe('A06 probe: numeric and format templates', () => {
  it('difference-from-wrong-amount', () => {
    sweep([...k('posted-wrong-amount', 'expense-wrong-amount'), 'swap', 'slip'], (seed, b) => {
      const q = build<NumericQuestion>('A06.difference-from-wrong-amount', seed);
      const s = readStory(errorLine(q));
      const [a, wrong] = [...errorLine(q).matchAll(/₹ ([\d,]+)/g)].map((m) => N(m[1]));
      expect(q.answer, `seed ${seed}`).toBe(Math.abs(shortBy(s)));
      expect(q.answer).toBe(Math.abs((a ?? 0) - (wrong ?? 0)));
      expect(q.errors.find((e) => e.key)?.value).toBe(a);
      expect(q.errors.find((e) => e.mistake.startsWith('Doubled'))?.value).toBe(2 * q.answer);
      hitStory(b, s);
      b.hit(s.variant.includes('swap') ? 'swap' : 'slip');
    });
  });

  it('suspense-opening-balance', () => {
    const keys = ['receipt-wrong-side', 'payment-wrong-side', 'casting', ...POSTING.filter((x) => !x.includes('wrong-side')), ...TWO_SIDED, ...PRINCIPLE];
    sweep([...k(...keys), 'debit', 'credit'], (seed, b) => {
      const q = build<NumericQuestion>('A06.suspense-opening-balance', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(4);
      expect(ss.filter((s) => s.key.includes('wrong-side'))).toHaveLength(1);
      expect(ss.filter((s) => suspenseLine(s) === 0)).toHaveLength(1);
      const parties = ss.flatMap((s) => s.parties);
      expect(new Set(parties).size, `seed ${seed}`).toBe(parties.length);
      // The opening balance is what closes the account: minus the sum of the suspense lines.
      const opening = -ss.reduce((a, s) => a + suspenseLine(s), 0);
      expect(q.answer, `seed ${seed}`).toBe(Math.abs(opening));
      const ws = ss.find((s) => s.key.includes('wrong-side')) as Story;
      expect(q.errors.find((e) => e.key)?.value, `seed ${seed}`).toBe(Math.abs(opening + suspenseLine(ws) / 2));
      expect(q.working.at(-1)?.text).toContain(`${opening > 0 ? 'debit' : 'credit'} balance of ${rupees(Math.abs(opening))}`);
      for (const s of ss) hitStory(b, s);
      b.hit(opening > 0 ? 'debit' : 'credit');
    });
  });

  it('suspense-remaining', () => {
    const keys = ['receipt-wrong-side', 'payment-wrong-side', 'sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'casting', ...TWO_SIDED, ...PRINCIPLE];
    sweep([...k(...keys), 'open-debit', 'open-credit', 'left-debit', 'left-credit'], (seed, b) => {
      const q = build<NumericQuestion>('A06.suspense-remaining', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(5);
      const m = /^The (debit|credit) total of the trial balance of .+? on 31 March \d{4} was short by ₹ ([\d,]+), and the difference was placed in a Suspense Account\./.exec(q.prompt.text);
      expect(m).not.toBeNull();
      const opening = (m?.[1] === 'debit' ? 1 : -1) * N(m?.[2]);
      const left = opening + ss.reduce((a, s) => a + suspenseLine(s), 0);
      expect(left).not.toBe(0);
      expect(q.answer, `seed ${seed}`).toBe(Math.abs(left));
      const ws = ss.find((s) => s.key.includes('wrong-side')) as Story;
      expect(q.errors.find((e) => e.key)?.value, `seed ${seed}`).toBe(Math.abs(left - suspenseLine(ws) / 2));
      expect(q.errors.find((e) => e.mistake.startsWith('Opened the Suspense Account on the wrong side'))?.value).toBe(Math.abs(left - 2 * opening));
      expect(q.working.at(-1)?.text).toContain(`${left > 0 ? 'debit' : 'credit'} balance of ${rupees(Math.abs(left))}`);
      for (const s of ss) hitStory(b, s);
      b.hit(opening > 0 ? 'open-debit' : 'open-credit', left > 0 ? 'left-debit' : 'left-credit');
    });
  });

  const profitCase = (id: string, keys: string[], withSuspense: boolean) =>
    it(id, () => {
      sweep([...k(...keys), 'up', 'down'], (seed, b) => {
        const q = build<NumericQuestion>(id, seed);
        const ss = tableErrors(q);
        const p = N(/shows a net profit of ₹ ([\d,]+)\./.exec(q.prompt.text)?.[1]);
        const change = ss.reduce((a, s) => a + profit(s), 0);
        expect(q.answer, `${id} seed ${seed}`).toBe(p + change);
        expect(q.conventions).toEqual(expect.arrayContaining([NO_DEP, STOCK, withSuspense ? AFTER_TB : 'The errors were found before the final accounts were prepared.']));
        if (!withSuspense) for (const s of ss) expect(suspenseLine(s), `${id} seed ${seed}: ${s.key} would need a Suspense Account`).toBe(0);
        const key = q.errors.find((e) => e.key)?.value;
        if (withSuspense) expect(key).toBe(p + ss.filter((s) => suspenseLine(s) === 0).reduce((a, s) => a + profit(s), 0));
        else expect(key).toBe(p - change);
        for (const s of ss) hitStory(b, s);
        b.hit(change >= 0 ? 'up' : 'down');
      });
    });
  profitCase('A06.corrected-net-profit', [...PRINCIPLE, ...TWO_SIDED, ...BOOK_AMOUNT, ...WRONG_BOOK], false);
  profitCase('A06.corrected-net-profit-with-suspense', ['casting', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'receipt-wrong-side', 'payment-wrong-side', 'sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted', 'repairs-wrong-account-amount', 'discount-wrong-account', 'purchase-credited-to-sales', 'returns-wrong-account', ...PRINCIPLE], true);

  it('format-suspense-account', () => {
    sweep([...k('casting', 'receipt-wrong-side', 'payment-wrong-side', 'sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', ...TWO_SIDED, ...PRINCIPLE), 'open-dr', 'open-cr'], (seed, b) => {
      const q = build<FormatQuestion>('A06.format-suspense-account', seed);
      const ss = tableErrors(q);
      checkSuspenseFormat(q, ss, `seed ${seed}`);
      for (const s of ss) hitStory(b, s);
      b.hit(q.answer[0]?.label.startsWith('To') ? 'open-dr' : 'open-cr');
    });
  });
});

/** The Suspense Account rebuilt here: one row per error through it, the opening difference that closes it, and the total. */
function checkSuspenseFormat(q: FormatQuestion, ss: Story[], where: string) {
  const rows: string[] = [];
  let net = 0;
  for (const s of ss) {
    const u = suspenseLine(s);
    if (u === 0) continue;
    expect(s.delta.size, `${where}: one other account`).toBe(1);
    const other = [...s.delta.keys()][0] ?? '';
    rows.push(`${u > 0 ? 'To' : 'By'} ${other}|${u > 0 ? `${u}/-` : `-/${-u}`}`);
    net += u;
  }
  const openLabel = net < 0 ? 'To Difference in Trial Balance' : 'By Difference in Trial Balance';
  const opening = `${openLabel}|${net < 0 ? `${-net}/-` : `-/${net}`}`;
  const debit = rows.concat(opening).reduce((a, r) => a + (Number(r.split('|')[1]?.split('/')[0]) || 0), 0);
  const want = [opening, ...rows, `Total|${debit}/${debit}`].sort();
  const got = q.answer.map((r) => `${r.label}|${r.cells.map((c) => (c === null ? '-' : String(c))).join('/')}`).sort();
  expect(got, where).toEqual(want);
  expect(q.answer[0]?.label, `${where}: difference first`).toBe(openLabel);
  for (const r of q.answer) expect(q.labels, where).toContain(r.label);
}

// ---------------------------------------------------------------- sets

describe('A06 probe: sets', () => {
  it('set-eight-errors-suspense', () => {
    const keys = ['casting', ...POSTING, ...TWO_SIDED, ...PRINCIPLE, ...BOOK_AMOUNT, ...WRONG_BOOK];
    sweep(k(...keys), (seed, b) => {
      const q = build<SetQuestion>('A06.set-eight-errors-suspense', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(8);
      expect(q.items).toHaveLength(9);
      expect(q.items.reduce((a, x) => a + x.marks, 0)).toBe(12);
      const parties = ss.flatMap((s) => s.parties);
      expect(new Set(parties).size, `seed ${seed}`).toBe(parties.length);
      ss.forEach((s, i) => {
        const item = q.items[i] as EntryQuestion;
        expect(item.kind).toBe('entry');
        expect(item.marks).toBe(1);
        checkEntry(item, s, false, `seed ${seed} item ${i + 1}`);
      });
      const f = q.items[8] as FormatQuestion;
      expect(f.marks).toBe(4);
      checkSuspenseFormat(f, ss, `seed ${seed}`);
      expect(q.explanation).toMatch(new RegExp(`^${ss.filter((s) => suspenseLine(s) !== 0).length} of the 8 errors`));
      for (const s of ss) hitStory(b, s);
    });
  });

  it('set-effect-on-profit', () => {
    const keys = ['casting', ...PRINCIPLE, ...WRONG_BOOK, 'receipt-wrong-side', 'payment-wrong-side', 'sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted', 'receipt-wrong-person', 'sale-wrong-person', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'discount-wrong-account', 'returns-wrong-account'];
    sweep([...k(...keys), 'none', 'up', 'down'], (seed, b) => {
      const q = build<SetQuestion>('A06.set-effect-on-profit', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(5);
      expect(q.items.reduce((a, x) => a + x.marks, 0)).toBe(8);
      expect(q.conventions).toEqual(expect.arrayContaining([AFTER_TB, NO_DEP, STOCK]));
      const p = N(/shows a net profit of ₹ ([\d,]+)\./.exec(q.prompt.text)?.[1]);
      ss.forEach((s, i) => {
        const item = q.items[i] as McqQuestion;
        const n = profit(s);
        checkProfitMcq(item, s, n === 0 ? 'No effect on the net profit' : n > 0 ? `Net profit increases by ${rupees(n)}` : `Net profit decreases by ${rupees(-n)}`, `seed ${seed} item ${i + 1}`);
        b.hit(n === 0 ? 'none' : n > 0 ? 'up' : 'down');
      });
      const last = q.items[5] as NumericQuestion;
      expect(last.answer, `seed ${seed}`).toBe(p + ss.reduce((a, s) => a + profit(s), 0));
      for (const s of ss) hitStory(b, s);
    });
  });

  it('set-next-year', () => {
    const keys = ['casting', ...PRINCIPLE, 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted', 'omit-sale', 'omit-purchase', ...BOOK_AMOUNT, ...WRONG_BOOK, 'receipt-wrong-side', 'payment-wrong-side', 'sale-not-posted', 'purchase-not-posted', 'posted-wrong-amount', 'discount-not-posted'];
    sweep([...k(...keys), 'pla-debit', 'pla-credit'], (seed, b) => {
      const q = build<SetQuestion>('A06.set-next-year', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(5);
      expect(q.items.reduce((a, x) => a + x.marks, 0)).toBe(6);
      expect(q.conventions).toEqual(expect.arrayContaining([NEXT_YEAR, NO_DEP, STOCK]));
      ss.forEach((s, i) => checkEntry(q.items[i] as EntryQuestion, s, true, `seed ${seed} item ${i + 1}`));
      const n = ss.reduce((a, s) => a - profit(s), 0);
      checkPla(q.items[5] as McqQuestion, ss, n, `seed ${seed}`);
      for (const s of ss) hitStory(b, s);
      b.hit(n > 0 ? 'pla-debit' : 'pla-credit');
    });
  });
});

/** The Profit and Loss Adjustment balance (debit positive) and how it is closed. */
function checkPla(q: McqQuestion, ss: Story[], n: number, where: string) {
  expect(n, where).not.toBe(0);
  const want = n > 0 ? `Debit balance of ${rupees(n)}, transferred to the debit of Capital A/c` : `Credit balance of ${rupees(-n)}, transferred to the credit of Capital A/c`;
  expect(q.options.find((o) => o.id === q.answer)?.text, where).toBe(want);
  const opt = (id: string) => q.options.find((o) => o.id === id)?.text ?? '';
  for (const e of q.errors) {
    if (e.mistake === 'Read the balance on the wrong side.') expect(opt(e.value)).toBe(n > 0 ? `Credit balance of ${rupees(n)}, transferred to the credit of Capital A/c` : `Debit balance of ${rupees(-n)}, transferred to the debit of Capital A/c`);
    if (e.mistake === 'Left out the errors rectified through the Suspense Account.') {
      const w = ss.filter((s) => suspenseLine(s) === 0).reduce((a, s) => a - profit(s), 0);
      expect(opt(e.value)).toContain(rupees(Math.abs(w)));
    }
  }
  expect(q.errors.some((e) => e.key && e.mistake === 'Read the balance on the wrong side.'), where).toBe(true);
}

/** An effect-on-profit MCQ whose answer is `want`; a no-effect question sizes its wrong options by the correction. */
function checkProfitMcq(q: McqQuestion, s: Story, want: string, where: string) {
  expect(q.options.find((o) => o.id === q.answer)?.text, where).toBe(want);
  if (profit(s) === 0) {
    const c = Math.min(...rectify(s).filter((l) => l.account !== SUSPENSE).map((l) => l.amount));
    const key = q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text ?? '';
    expect(key, where).toContain(rupees(c));
  } else {
    const key = q.errors.find((e) => e.key);
    expect(key?.mistake).toBe('Read the effect the wrong way round.');
  }
}

// ---------------------------------------------------------------- multiple choice

describe('A06 probe: multiple choice', () => {
  it('mcq-affects-trial-balance', () => {
    sweep([...k(...TWO_SIDED, ...PRINCIPLE, ...BOOK_AMOUNT, ...WRONG_BOOK, 'compensating', 'casting', ...POSTING, ...MIXED), 'agrees', 'debit-high', 'credit-high'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-affects-trial-balance', seed);
      const s = readStory(errorLine(q));
      const debitHigh = -shortBy(s);
      const want = debitHigh === 0 ? 'It does not affect the agreement of the trial balance' : debitHigh > 0 ? `The debit total exceeds the credit total by ${rupees(debitHigh)}` : `The credit total exceeds the debit total by ${rupees(-debitHigh)}`;
      expect(q.options.find((o) => o.id === q.answer)?.text, `seed ${seed}`).toBe(want);
      if (debitHigh === 0) {
        const c = Math.min(...rectify(s).filter((l) => l.account !== SUSPENSE).map((l) => l.amount));
        expect(q.options.find((o) => o.id === q.errors.find((e) => e.key)?.value)?.text).toContain(rupees(c));
      }
      hitStory(b, s);
      b.hit(debitHigh === 0 ? 'agrees' : debitHigh > 0 ? 'debit-high' : 'credit-high');
    });
  });

  it('mcq-disclosed-by-trial-balance: one fitting option, four distinct scenarios, a why that fits the trap', () => {
    sweep([...k(...TWO_SIDED, ...PRINCIPLE, ...BOOK_AMOUNT, ...WRONG_BOOK, 'compensating', 'casting', ...POSTING, ...MIXED), 'ask-not', 'ask-is', 'trap-wrong-book', 'trap-book-amount'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-disclosed-by-trial-balance', seed);
      const askNot = q.prompt.text.endsWith('will not be disclosed by the trial balance?');
      const stories = q.options.map((o) => readStory(o.text));
      expect(new Set(stories.map((s) => s.key)).size, `seed ${seed}: repeated scenario`).toBe(4);
      const fits = q.options.filter((_, i) => (shortBy(stories[i] as Story) !== 0) === !askNot);
      expect(fits.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      const trap = q.errors.find((e) => e.key);
      const trapStory = stories[q.options.findIndex((o) => o.id === trap?.value)] as Story;
      if (!askNot) {
        expect(trap?.why).toBe(WRONG_BOOK.includes(trapStory.key) ? 'Equal amounts went to a debit and a credit, though to the wrong accounts, so the totals still agree.' : 'The same wrong figure went to the debit and the credit, so the totals still agree.');
        b.hit(WRONG_BOOK.includes(trapStory.key) ? 'trap-wrong-book' : 'trap-book-amount');
      } else expect(MIXED).toContain(trapStory.key);
      for (const s of stories) hitStory(b, s);
      b.hit(askNot ? 'ask-not' : 'ask-is');
    });
  });

  it('mcq-type-of-error', () => {
    sweep([...k('omit-sale', 'omit-purchase', 'receipt-wrong-person', 'sale-wrong-person', ...BOOK_AMOUNT, ...PRINCIPLE, 'compensating', 'casting', ...POSTING), 'omission', 'commission', 'principle', 'compensating'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-type-of-error', seed);
      const s = readStory(errorLine(q));
      expect(s.type, `seed ${seed}: an unclassified error was asked`).not.toBeNull();
      const name = { omission: 'Error of omission', commission: 'Error of commission', principle: 'Error of principle', compensating: 'Compensating error' }[s.type as Exclude<Type, null>];
      expect(q.options.find((o) => o.id === q.answer)?.text, `seed ${seed}`).toBe(name);
      expect(q.options).toHaveLength(4);
      hitStory(b, s);
      b.hit(s.type as string);
    });
  });

  it('mcq-one-sided-or-two-sided', () => {
    sweep([...k('casting', ...POSTING, ...TWO_SIDED, ...PRINCIPLE, ...BOOK_AMOUNT, ...WRONG_BOOK, ...MIXED), 'ask-one', 'ask-two'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-one-sided-or-two-sided', seed);
      const askOne = q.prompt.text.endsWith('is a one-sided error?');
      const stories = q.options.map((o) => readStory(o.text));
      expect(new Set(stories.map((s) => s.key)).size, `seed ${seed}: repeated scenario`).toBe(4);
      const fits = q.options.filter((_, i) => (accountsWrong(stories[i] as Story) === 1) === askOne);
      expect(fits.map((o) => o.id), `seed ${seed}`).toEqual([q.answer]);
      for (const s of stories) hitStory(b, s);
      b.hit(askOne ? 'ask-one' : 'ask-two');
    });
  });

  it('mcq-rectification-stage', () => {
    sweep([...k('casting', 'expense-wrong-amount', 'expense-posted-twice', 'expense-not-posted'), 'before-tb', 'after-tb', 'next-year'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-rectification-stage', seed);
      const s = readStory(errorLine(q));
      expect(accountsWrong(s)).toBe(1);
      const [acc, v] = [...s.delta][0] as [string, number];
      const answer = q.options.find((o) => o.id === q.answer)?.text ?? '';
      let stage: string;
      if (q.prompt.text.includes('before preparing the trial balance')) {
        stage = 'before-tb';
        expect(answer).toBe(`No journal entry: post ${rupees(Math.abs(v))} to the ${v > 0 ? 'debit' : 'credit'} of ${acc} with a note`);
        // No option may be named by a single slip that does not produce it.
        for (const e of q.errors) {
          const text = q.options.find((o) => o.id === e.value)?.text ?? '';
          if (text.includes('Suspense A/c')) expect(e.mistake, `seed ${seed}`).toMatch(/Suspense A\/c/);
        }
      } else if (q.prompt.text.includes('after preparing the trial balance')) {
        stage = 'after-tb';
        expect(answer.startsWith('Journal entry: ')).toBe(true);
        expect(sameLines(parseLines(answer.slice(15)), rectify(s))).toBe(true);
      } else {
        stage = 'next-year';
        expect(q.conventions).toContain(NEXT_YEAR);
        expect(sameLines(parseLines(answer.slice(15)), rectify(s, true))).toBe(true);
      }
      hitStory(b, s);
      b.hit(stage);
    });
  });

  it('mcq-effect-on-profit', () => {
    sweep([...k(...TWO_SIDED, ...PRINCIPLE, ...BOOK_AMOUNT, ...WRONG_BOOK, 'casting', ...POSTING, ...MIXED), 'of-error', 'of-rectifying', 'none', 'up', 'down'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-effect-on-profit', seed);
      const s = readStory(errorLine(q));
      const n = profit(s);
      const ofError = q.prompt.text.includes('What was the effect of the error on the net profit?');
      const want = n === 0 ? 'No effect on the net profit' : ofError ? `Net profit was ${n > 0 ? 'understated' : 'overstated'} by ${rupees(Math.abs(n))}` : `Net profit ${n > 0 ? 'increases' : 'decreases'} by ${rupees(Math.abs(n))}`;
      checkProfitMcq(q, s, want, `seed ${seed}`);
      expect(q.conventions).toEqual(expect.arrayContaining([AFTER_TB, NO_DEP, STOCK]));
      hitStory(b, s);
      b.hit(ofError ? 'of-error' : 'of-rectifying', n === 0 ? 'none' : n > 0 ? 'up' : 'down');
    });
  });

  it('mcq-pl-adjustment-balance', () => {
    sweep(['pla-debit', 'pla-credit', ...k('casting', ...PRINCIPLE, 'expense-wrong-amount', 'omit-sale', ...WRONG_BOOK, 'receipt-wrong-side', 'posted-wrong-amount')], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-pl-adjustment-balance', seed);
      const ss = tableErrors(q);
      expect(ss).toHaveLength(4);
      expect(q.conventions).toEqual(expect.arrayContaining([NEXT_YEAR, NO_DEP, STOCK]));
      const n = ss.reduce((a, s) => a - profit(s), 0);
      checkPla(q, ss, n, `seed ${seed}`);
      for (const s of ss) hitStory(b, s);
      b.hit(n > 0 ? 'pla-debit' : 'pla-credit');
    });
  });
});

// ---------------------------------------------------------------- true/false

const TF = 'State whether the statement is true or false, and give a reason.\n\n';
const statementOf = (q: TfQuestion) => {
  expect(q.prompt.text.startsWith(TF)).toBe(true);
  return q.prompt.text.slice(TF.length);
};
/** 'In the books of X: <error> <claim>' split by the claim pattern. */
function splitClaim(st: string, claim: RegExp): [Story, RegExpExecArray] {
  const m = /^In the books of [^:]+: (.+)$/.exec(st);
  const c = claim.exec(m?.[1] ?? '');
  if (!m || !c) throw new Error(`cannot split: ${st}`);
  return [readStory((m[1] ?? '').slice(0, c.index).trimEnd()), c];
}

describe('A06 probe: true/false verdicts recomputed', () => {
  it('tf-trial-balance', () => {
    sweep(['T', 'F', 'affects', 'agrees'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-trial-balance', seed);
      const [s, c] = splitClaim(statementOf(q), /This error (affects|does not affect) the agreement of the trial balance\.$/);
      expect(q.answer, `seed ${seed}`).toBe((shortBy(s) !== 0) === (c[1] === 'affects'));
      if (shortBy(s) !== 0) expect(q.reason).toContain(rupees(Math.abs(shortBy(s))));
      b.hit(q.answer ? 'T' : 'F', shortBy(s) !== 0 ? 'affects' : 'agrees');
    });
  });

  it('tf-types-of-errors', () => {
    sweep(['T', 'F', 'omission', 'commission', 'principle', 'compensating'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-types-of-errors', seed);
      const [s, c] = splitClaim(statementOf(q), /This is (an error of omission|an error of commission|an error of principle|a compensating error)\.$/);
      expect(s.type).not.toBeNull();
      expect(q.answer, `seed ${seed}`).toBe(c[1]?.endsWith(s.type === 'compensating' ? 'compensating error' : `error of ${s.type}`));
      b.hit(q.answer ? 'T' : 'F', s.type as string);
    });
  });

  it('tf-one-or-two-sided', () => {
    sweep(['T', 'F', 'one', 'two', 'mixed'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-one-or-two-sided', seed);
      const [s, c] = splitClaim(statementOf(q), /This is a (one-sided|two-sided) error\.$/);
      expect(q.answer, `seed ${seed}`).toBe((accountsWrong(s) === 1) === (c[1] === 'one-sided'));
      b.hit(q.answer ? 'T' : 'F', accountsWrong(s) === 1 ? 'one' : 'two');
      if (MIXED.includes(s.key)) b.hit('mixed');
    });
  });

  it('tf-suspense', () => {
    sweep(['T', 'F', 'side', 'close', 'remedy', 'error-through', 'error-not'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-suspense', seed);
      const st = statementOf(q);
      const side = /^The (debit|credit) total of the trial balance of .+? is ₹ [\d,]+ less than the (debit|credit) total\. The difference is placed on the (debit|credit) side of a Suspense Account\.$/.exec(st);
      const err = /^After the trial balance of .+? is prepared, this error is found: (.+) It is rectified through the Suspense Account\.$/.exec(st);
      if (side) {
        expect(side[1]).not.toBe(side[2]);
        expect(q.answer, `seed ${seed}`).toBe(side[3] === side[1]);
        b.hit('side');
      } else if (/The account is closed once every error that upset the trial balance has been rectified\.$/.test(st)) {
        expect(q.answer).toBe(true);
        b.hit('close');
      } else if (/corrects the errors that caused it\.$/.test(st)) {
        expect(q.answer).toBe(false);
        b.hit('remedy');
      } else if (err) {
        const s = readStory(err[1] ?? '');
        expect(q.answer, `seed ${seed}`).toBe(shortBy(s) !== 0);
        b.hit(shortBy(s) !== 0 ? 'error-through' : 'error-not');
      } else throw new Error(`unknown statement: ${st}`);
      b.hit(q.answer ? 'T' : 'F');
    });
  });

  it('tf-rectification-stage', () => {
    sweep(['T', 'F', 'pla-nominal', 'pla-personal', 'note-one', 'note-two', 'capital-T', 'capital-F'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-rectification-stage', seed);
      const st = statementOf(q);
      const pla = /^.+? finds this error after the final accounts for last year were prepared: (.+) It is rectified through Profit and Loss Adjustment A\/c\.$/.exec(st);
      const note = /^.+? finds this error before preparing its trial balance: (.+) It is put right by a note in the account concerned, without a journal entry\.$/.exec(st);
      if (/It is transferred to the capital account\.$/.test(st)) {
        expect(q.answer).toBe(true);
        b.hit('capital-T');
      } else if (/It is carried forward to the next year in the same account\.$/.test(st)) {
        expect(q.answer).toBe(false);
        b.hit('capital-F');
      } else if (pla) {
        const s = readStory(pla[1] ?? '');
        const nominal = [...s.delta.keys()].some((x) => NOMINAL.has(x));
        expect(q.answer, `seed ${seed}`).toBe(nominal);
        b.hit(nominal ? 'pla-nominal' : 'pla-personal');
      } else if (note) {
        const s = readStory(note[1] ?? '');
        expect(q.answer, `seed ${seed}`).toBe(accountsWrong(s) === 1);
        b.hit(accountsWrong(s) === 1 ? 'note-one' : 'note-two');
      } else throw new Error(`unknown statement: ${st}`);
      b.hit(q.answer ? 'T' : 'F');
    });
  });

  it('tf-effect-on-profit', () => {
    sweep(['T', 'F', 'none', 'up', 'down', 'claim-none', 'claim-raise', 'claim-reduce'], (seed, b) => {
      const q = build<TfQuestion>('A06.tf-effect-on-profit', seed);
      const [s, c] = splitClaim(statementOf(q), /Rectifying this error (will not change the net profit|will (raise|reduce) the net profit by ₹ ([\d,]+))\.$/);
      const claim = c[2] === undefined ? 0 : (c[2] === 'raise' ? 1 : -1) * N(c[3]);
      expect(q.answer, `seed ${seed}`).toBe(profit(s) === claim);
      expect(q.conventions).toEqual(expect.arrayContaining([AFTER_TB, NO_DEP, STOCK]));
      b.hit(q.answer ? 'T' : 'F', profit(s) === 0 ? 'none' : profit(s) > 0 ? 'up' : 'down', claim === 0 ? 'claim-none' : claim > 0 ? 'claim-raise' : 'claim-reduce');
    });
  });
});

// ---------------------------------------------------------------- long answers

describe('A06 probe: long answers', () => {
  const WORDINGS: [string, RegExp[]][] = [
    ['A06.long-types-of-errors', [/^The accountant of .+ explains to .+ the kinds of errors/, /^What are the different types of errors in accounts\?/]],
    ['A06.long-errors-not-disclosed', [/^The trial balance of .+ agrees, and .+ concludes/, /^"A trial balance that agrees is not proof/]],
    ['A06.long-stages-of-rectification', [/^Errors are found in the books of .+ at different times/, /^Explain how the rectification of errors in the books of/]],
    ['A06.long-suspense-account', [/^The trial balance of .+ does not agree and the accountant opens/, /^.+ asks whether opening a Suspense Account has corrected/]],
  ];
  for (const [id, wordings] of WORDINGS) {
    it(`${id}: four one-mark steps and both prompt wordings`, () => {
      sweep(['w0', 'w1'], (seed, b) => {
        const q = build<LongQuestion>(id, seed);
        expect(q.steps).toHaveLength(4);
        expect(q.steps.every((x) => x.marks === 1)).toBe(true);
        expect(q.marks).toBe(4);
        const i = wordings.findIndex((w) => w.test(q.prompt.text));
        expect(i, q.prompt.text).toBeGreaterThanOrEqual(0);
        b.hit(`w${i}`);
      });
    });
  }
});

// ---------------------------------------------------------------- the model agrees with the classification rulings

describe('A06 probe: rulings', () => {
  it('a purchase of an asset entered in the purchases book is classified and taught as an error of principle', () => {
    sweep(['seen'], (seed, b) => {
      const q = build<McqQuestion>('A06.mcq-type-of-error', seed);
      const s = readStory(errorLine(q));
      if (s.key !== 'asset-to-purchases') return;
      expect(q.options.find((o) => o.id === q.answer)?.text).toBe('Error of principle');
      expect(q.errors.find((e) => e.key)?.mistake).toBe('Called it an error of commission.');
      b.hit('seen');
    });
  });

  it('goods in the wrong subsidiary book and mixed errors never appear in a classification question', () => {
    for (const id of ['A06.mcq-type-of-error', 'A06.tf-types-of-errors']) {
      for (const seed of SEEDS) {
        const q = build<McqQuestion | TfQuestion>(id, seed);
        const text = q.kind === 'mcq' ? errorLine(q) : (/^In the books of [^:]+: (.+) This is /.exec(statementOf(q))?.[1] ?? '');
        expect([...WRONG_BOOK, ...MIXED], `${id} seed ${seed}`).not.toContain(readStory(text).key);
      }
    }
  });

  it('the Profit and Loss Adjustment balance never goes to this year’s Profit and Loss Account as the answer', () => {
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('A06.mcq-pl-adjustment-balance', seed);
      expect(q.options.find((o) => o.id === q.answer)?.text).toMatch(/transferred to the (debit|credit) of Capital A\/c$/);
    }
  });
});

describe('A06 probe: coverage', () => {
  it('probes every one of the 34 A06 templates', () => {
    expect(templates).toHaveLength(34);
    expect(templates.map((t) => t.id).filter((id) => !probed.has(id))).toEqual([]);
  });
});
