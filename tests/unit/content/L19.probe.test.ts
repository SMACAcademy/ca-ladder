/**
 * Examiner probe for L19 (Companies Act, 2013). Every answer is decided again from the printed
 * question alone (prompt text, tables and conventions) by a rule table written here, apart from the
 * generators: which provision applies to the facts and what follows from it. Seeds 1000 to 1300 of
 * every template are probed, and each test records which case (and which variation) every seed drew,
 * failing if a case the template can produce never appears. Where a wrong verdict is named as the
 * result of a slip, the probe works the slip through and checks that it really gives that verdict.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { fact, factEntry } from '@/content/facts';
import { pack } from '@/content/L/L19.pack';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/L/L19';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const ACT = 'Answer under the Companies Act, 2013.';
// The small company limits in force on the exam date (first paper of the January 2027 sitting), read from the facts module.
const EXAM_ON = '2027-01-03';
const CAP_LIMIT = fact('smallCompanyPaidUpMaxCrore', EXAM_ON);
const TURN_LIMIT = fact('smallCompanyTurnoverMaxCrore', EXAM_ON);
const LIMITS_FROM = factEntry('smallCompanyPaidUpMaxCrore', EXAM_ON).from;
const LIMITS = `Take the prescribed limits for a small company as paid-up share capital not exceeding ₹ ${CAP_LIMIT} crore and turnover not exceeding ₹ ${TURN_LIMIT} crore, the limits in force from ${new Date(`${LIMITS_FROM}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}.`;

const probed = new Set<string>();

function build<Q extends Question>(id: string, seed: number): Q {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as Q;
}

const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionTexts = (q: McqQuestion) => q.options.map((o) => o.text);
const keyText = (q: McqQuestion) => {
  const k = q.errors.find((e) => e.key === true);
  return q.options.find((o) => o.id === k?.value)?.text ?? '';
};
const keyMistake = (q: McqQuestion) => q.errors.find((e) => e.key === true)?.mistake ?? '';
const statement = (q: TfQuestion) => q.prompt.text.split('\n\n').slice(1).join('\n\n');
const num = (s: string | undefined) => Number((s ?? '').replace(/[^\d.]/g, ''));

function mcqForm(q: McqQuestion) {
  expect(q.options).toHaveLength(4);
  expect(new Set(optionTexts(q)).size).toBe(4);
  const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort();
  expect(q.errors.map((e) => e.value).sort()).toEqual(wrong);
  expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
  for (const e of q.errors) expect(e.mistake.length * e.why.length).toBeGreaterThan(0);
}

function tfForm(q: TfQuestion, verdict: boolean) {
  expect(q.marks).toBe(2);
  expect(q.answer).toBe(verdict);
  expect(q.errors).toHaveLength(1);
  expect(q.errors[0]?.value).toBe(!verdict);
  expect(q.errors[0]?.key).toBe(true);
  expect(q.explanation.startsWith(verdict ? 'True. ' : 'False. ')).toBe(true);
}

// ---------------------------------------------------------------- bank-driven templates

/** One row per scenario: marker in the printed facts, label, the answer, and the key slip expected. */
type McqRow = [RegExp, string, string | RegExp, (string | RegExp)?];

function probeMcq(id: string, rows: McqRow[], extra?: (q: McqQuestion, label: string) => void) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    mcqForm(q);
    expect(q.conventions[0]).toBe(ACT);
    const hits = rows.filter(([re]) => re.test(q.prompt.text));
    expect(hits.map((h) => h[1]), q.prompt.text).toHaveLength(1);
    const [, label, ans, key] = hits[0] as McqRow;
    seen.add(label);
    if (typeof ans === 'string') expect(answerText(q), `${id} seed ${seed}`).toBe(ans);
    else expect(answerText(q), `${id} seed ${seed}`).toMatch(ans);
    if (typeof key === 'string') expect(keyText(q), `${id} seed ${seed} key`).toBe(key);
    else if (key !== undefined) expect(keyText(q), `${id} seed ${seed} key`).toMatch(key);
    extra?.(q, label);
  }
  expect([...seen].sort()).toEqual(rows.map((r) => r[1]).sort());
}

type TfRow = [RegExp, string, boolean];

function probeTf(id: string, rows: TfRow[]) {
  const seen = new Set<string>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    expect(q.conventions[0]).toBe(ACT);
    const s = statement(q);
    const hits = rows.filter(([re]) => re.test(s));
    expect(hits.map((h) => h[1]), s).toHaveLength(1);
    const [, label, verdict] = hits[0] as TfRow;
    seen.add(label);
    tfForm(q, verdict);
  }
  expect([...seen].sort()).toEqual(rows.map((r) => r[1]).sort());
}

// ---------------------------------------------------------------- c1 and c2

const SLE = 'Separate legal entity';
const PERPETUAL = 'Perpetual succession';
const LIMITED = 'Limited liability';
const PROPERTY = 'Separate property';
const TRANSFER = 'Transferability of shares';
const SUE = 'Capacity to sue and be sued in its own name';

const FRAUD = 'Prevention of fraud or improper conduct';
const REVENUE = 'Protection of revenue';
const ENEMY = 'Determination of the enemy character of a company';
const WELFARE = 'Avoidance of a welfare legislation';
const PROSPECTUS = 'Misstatement in a prospectus, under Sections 34 and 35';
const FRAUD_339 = 'Fraudulent conduct of business, under Section 339';

describe('L19 examiner probe: features of a company and the corporate veil (c1, c2)', () => {
  it('mcq-feature: each situation turns on one feature; separate legal entity, which underlies them all, is never a wrong option, and perpetual succession is never offered against a sale of shares', () => {
    probeMcq(
      'L19.mcq-feature',
      [
        [/died together in an accident/, 'death of members', PERPETUAL, PROPERTY],
        [/is being wound up and cannot pay all its creditors/, 'fully paid member', LIMITED, PROPERTY],
        [/warehouse burnt down/, 'warehouse', PROPERTY, LIMITED],
        [/through a recognised stock exchange/, 'sale of shares', TRANSFER, PROPERTY],
        [/filed a suit in its own name/, 'suit', SUE, PROPERTY],
        [/employed by the company as its manager/, 'member employee', SLE, PERPETUAL],
      ],
      (q, label) => {
        if (label !== 'member employee') expect(optionTexts(q)).not.toContain(SLE);
        if (label === 'sale of shares') expect(optionTexts(q)).not.toContain(PERPETUAL);
        if (label === 'warehouse' || label === 'suit') expect(optionTexts(q)).not.toContain(SLE);
        // No reason given for a wrong option contradicts the printed facts.
        if (label === 'sale of shares' || label === 'death of members') for (const e of q.errors) expect(e.why).not.toMatch(/no member has died or left/);
      },
    );
  });

  it('tf-features: separate personality, limited liability, perpetual succession, property, contract with a member, citizenship, transfer', () => {
    probeTf('L19.tf-features', [
      [/artificial person created by law/, 'artificial person', true],
      [/can be made to pay the company’s debts from personal property/, 'member pays debts', false],
      [/holds 99% of the shares/, '99% holder', true],
      [/comes to an end if all its members die\.$/, 'ends on death', false],
      [/can enter into a valid contract with one of its own members\.$/, 'contract with member', true],
      [/is a citizen of India\.$/, 'citizen', false],
      [/shares of a public company are freely transferable/, 'public transfer', true],
      [/must allow its members to transfer their shares freely/, 'private transfer', false],
    ]);
  });

  it('mcq-lifting-veil: judicial and statutory grounds; the fraud ground is offered only when it is the answer, and sections keep their capital', () => {
    probeMcq(
      'L19.mcq-lifting-veil',
      [
        [/India is at war/, 'enemy', ENEMY, FRAUD_339],
        [/four investment companies/, 'tax device', REVENUE, WELFARE],
        [/promised not to compete/, 'evading a promise', FRAUD, REVENUE],
        [/bonus payable to its workers/, 'bonus', WELFARE, REVENUE],
        [/The prospectus issued by/, 'prospectus', PROSPECTUS, WELFARE],
        [/In the winding up of .+ defraud its creditors/, 'Section 339', FRAUD_339, PROSPECTUS],
      ],
      (q, label) => {
        if (label !== 'evading a promise') expect(optionTexts(q)).not.toContain(FRAUD);
        for (const e of q.errors) expect(e.mistake).not.toMatch(/\bsections? \d/);
      },
    );
  });

  it('tf-veil: recognised grounds true, an absolute shield or mere control false', () => {
    probeTf('L19.tf-veil', [
      [/formed only to evade a legal obligation/, 'evasion', true],
      [/the corporate veil can never be lifted\.$/, 'never lifted', false],
      [/carried on to defraud creditors, the persons knowingly party/, 'Section 339', true],
      [/merely because .+ holds almost all of its shares\.$/, 'mere control', false],
      [/enemies in time of war\.$/, 'enemy', true],
      [/means that the company is wound up\.$/, 'winding up', false],
      [/furnishing false or incorrect information/, 'Section 7(7)', true],
      [/can never be treated as an agent or trustee/, 'agency', false],
    ]);
  });
});

// ---------------------------------------------------------------- c3: classification from the printed table

const RESTRICTED = 'Restrict share transfers, limit members to 200, bar public invitations';
const UNRESTRICTED = 'None of the private company restrictions';
const P_SMALL = 'Private company; a small company';
const P_NOT = 'Private company; not a small company';
const PUB_NOT = 'Public company; not a small company';
const PUB_SMALL = 'Public company; a small company';

interface Classified {
  label: string;
  kase: string;
  key: string;
  private: boolean;
  boundary: boolean;
}

/** Classify one printed row by Sections 2(68), 2(71) and 2(85), with the limits stated in the question. */
function classify(row: string[]): Classified {
  expect(row).toHaveLength(6);
  const [, articles = '', , capCell = '', turnCell = '', other = ''] = row;
  expect([RESTRICTED, UNRESTRICTED]).toContain(articles);
  expect(capCell).toMatch(/^₹ [\d.]+ crore$/);
  expect(turnCell).toMatch(/^₹ [\d.]+ crore$/);
  const capital = num(capCell);
  const turnover = num(turnCell);
  const within = capital <= CAP_LIMIT && turnover <= TURN_LIMIT;
  const pubParent = /^.+ Limited, a public company, holds (\d+)% of its total voting power; not governed by a special Act$/.exec(other);
  const privParent = /^.+ Private Limited holds (\d+)% of its total voting power; not governed by a special Act$/.exec(other);
  const holds = /^Holds (\d+)% of the total voting power of .+ Private Limited; not governed by a special Act$/.exec(other);
  const s8 = other === 'Registered under Section 8 with a licence; neither a holding nor a subsidiary company; not governed by a special Act';
  const none = other === 'Neither a holding nor a subsidiary company; not a Section 8 company; not governed by a special Act';
  expect([pubParent, privParent, holds].filter((m) => m !== null).length + (s8 ? 1 : 0) + (none ? 1 : 0)).toBe(1);
  // Every relation printed is one of control (more than one-half), so it always decides the class.
  for (const m of [pubParent, privParent, holds]) if (m) expect(Number(m[1])).toBeGreaterThan(50);
  const boundary = capital === CAP_LIMIT || turnover === TURN_LIMIT;
  if (articles === UNRESTRICTED) return { label: PUB_NOT, kase: 'public', key: PUB_SMALL, private: false, boundary };
  if (pubParent) return { label: PUB_NOT, kase: 'sub-of-public', key: within ? P_SMALL : P_NOT, private: false, boundary };
  if (holds) return { label: P_NOT, kase: 'holding', key: P_SMALL, private: true, boundary };
  if (privParent) return { label: P_NOT, kase: 'sub-of-private', key: P_SMALL, private: true, boundary };
  if (s8) return { label: P_NOT, kase: 'section8', key: P_SMALL, private: true, boundary };
  if (within) return { label: P_SMALL, kase: 'small', key: P_NOT, private: true, boundary };
  return { label: P_NOT, kase: capital > CAP_LIMIT ? 'capital-over' : 'turnover-over', key: P_SMALL, private: true, boundary };
}

const ALL_CASES = ['capital-over', 'holding', 'public', 'section8', 'small', 'sub-of-private', 'sub-of-public', 'turnover-over'];

describe('L19 examiner probe: private, public, One Person and small companies (c3)', () => {
  it('mcq-classify-company: the class follows from the printed row; "Public company; a small company" is never the answer; a figure equal to a limit is within it', () => {
    const seen = new Set<string>();
    let boundarySeen = false;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L19.mcq-classify-company', seed);
      mcqForm(q);
      expect(q.conventions).toEqual([ACT, LIMITS, 'Turnover is for the immediately preceding financial year.']);
      const row = q.prompt.tables?.[0]?.rows[0] ?? [];
      const c = classify(row);
      seen.add(c.kase);
      expect(answerText(q), `seed ${seed}`).toBe(c.label);
      expect(answerText(q)).not.toBe(PUB_SMALL);
      expect(optionTexts(q).sort()).toEqual([P_NOT, P_SMALL, PUB_NOT, PUB_SMALL].sort());
      expect(keyText(q), `seed ${seed} key`).toBe(c.key);
      if (c.kase === 'small' && c.boundary) {
        boundarySeen = true;
        expect(keyMistake(q)).toBe('Treated a figure equal to the limit as above it.');
      }
    }
    expect([...seen].sort()).toEqual(ALL_CASES);
    expect(boundarySeen).toBe(true);
  });

  it('set-classify-case: three classes, the directors minimum (never for a deemed-public subsidiary) and the 200-member count with employees left out; each named slip gives the wrong verdict', () => {
    const seen = new Set<string>();
    const dirVerdicts = new Set<string>();
    const memVerdicts = new Set<boolean>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L19.set-classify-case', seed);
      expect(q.marks).toBe(7);
      expect(q.items.map((i) => i.marks)).toEqual([1, 1, 1, 2, 2]);
      expect(q.conventions).toContain(LIMITS);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(rows).toHaveLength(3);
      const byName = new Map(rows.map((r) => [r[0] ?? '', r]));
      rows.forEach((row, i) => {
        const item = q.items[i] as McqQuestion;
        const c = classify(row);
        seen.add(c.kase);
        expect(item.prompt.text).toBe(`How is ${row[0]} classified?`);
        mcqForm(item);
        expect(answerText(item), `seed ${seed} part ${i + 1}`).toBe(c.label);
        expect(keyText(item)).toBe(c.key);
      });

      const d = q.items[3] as TfQuestion;
      const dm = /^The minimum number of directors (.+) must have is (\d)\.$/.exec(statement(d));
      expect(dm).not.toBeNull();
      const dRow = byName.get(dm?.[1] ?? '') ?? [];
      const dc = classify(dRow);
      expect(dc.kase).not.toBe('sub-of-public');
      const need = dc.private ? 2 : 3; // Section 149(1)
      const claim = Number(dm?.[2]);
      tfForm(d, claim === need);
      // The slip: applying the other class's minimum.
      expect(claim === (dc.private ? 3 : 2)).toBe(!d.answer);
      dirVerdicts.add(`${dc.private ? 'private' : 'public'} ${d.answer}`);

      const m = q.items[4] as TfQuestion;
      const mm = /^Of the (\d+) members of (.+), (\d+) are its employees\. It plans to admit (\d+) new members, none of them employees\. After that it can remain a private company without changing the limit in its articles\.$/.exec(statement(m));
      expect(mm).not.toBeNull();
      const [members, employees, admit] = [Number(mm?.[1]), Number(mm?.[3]), Number(mm?.[4])];
      const mRow = byName.get(mm?.[2] ?? '') ?? [];
      expect(mRow[2]).toBe(String(members));
      expect(classify(mRow).private).toBe(true);
      expect(employees).toBeLessThan(members);
      const fits = members - employees + admit <= 200; // Section 2(68): employee members left out
      tfForm(m, fits);
      memVerdicts.add(fits);
      if (fits) expect(members + admit > 200, `seed ${seed}: counting employees must change the verdict`).toBe(true);
      else expect(members - employees <= 200, `seed ${seed}: checking the present count must give True`).toBe(true);
    }
    expect([...seen].sort()).toEqual(ALL_CASES);
    expect([...dirVerdicts].sort()).toEqual(['private false', 'private true', 'public false', 'public true']);
    expect(memVerdicts.size).toBe(2);
  });

  it('long-small-company: both limits tested, the excluded classes and every variation forced', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L19.long-small-company', seed);
      expect(q.conventions).toEqual([ACT, LIMITS]);
      longForm(q);
      const t = q.prompt.text;
      const m = /^(.+ Private Limited) has paid-up share capital of ₹ ([\d.]+) crore and a turnover of ₹ ([\d.]+) crore for the immediately preceding financial year\. It is neither a holding nor a subsidiary company, is not registered under Section 8 and is not governed by any special Act\./.exec(t);
      expect(m).not.toBeNull();
      const capital = Number(m?.[2]);
      const turnover = Number(m?.[3]);
      const small = capital <= CAP_LIMIT && turnover <= TURN_LIMIT;
      let v: string;
      let vSmall: boolean;
      const vt = /if its turnover for the preceding financial year were ₹ ([\d.]+) crore, other facts/.exec(t);
      const vc = /if its paid-up share capital were ₹ ([\d.]+) crore, other facts/.exec(t);
      if (vt) {
        v = 'turnover';
        vSmall = capital <= CAP_LIMIT && Number(vt[1]) <= TURN_LIMIT;
      } else if (vc) {
        v = 'capital';
        vSmall = Number(vc[1]) <= CAP_LIMIT && turnover <= TURN_LIMIT;
      } else if (/if .+ Private Limited held 60% of the total voting power of /.test(t)) {
        v = 'subsidiary';
        vSmall = false;
      } else if (/converted itself into a public company/.test(t)) {
        v = 'public';
        vSmall = false;
      } else throw new Error(t);
      seen.add(`${v} ${small}`);
      expect(q.steps[0]?.text).toMatch(/^Provision: Section 2\(85\) defines a small company/);
      expect(q.steps[2]?.text).toBe(`Conclusion: ${m?.[1]} ${small ? 'is' : 'is not'} a small company.`);
      expect(q.steps[4]?.text).toBe(`Variation conclusion: In that case the company ${vSmall ? 'would be' : 'would not be'} a small company.`);
    }
    expect([...seen].sort()).toEqual(['capital false', 'capital true', 'public false', 'public true', 'subsidiary false', 'subsidiary true', 'turnover false', 'turnover true']);
  });

  it('tf-opc: Indian citizen (resident or not), one OPC each, no minors, no NBFC investment activity, one director', () => {
    probeTf('L19.tf-opc', [
      [/^Only a natural person who is an Indian citizen, whether resident in India or otherwise, can form a One Person Company\.$/, 'citizen', true],
      [/Limited can be the sole member of .+ \(OPC\) Private Limited\.$/, 'body corporate', false],
      [/must name a person who will become its member/, 'nominee', true],
      [/^A minor may become the member or the nominee/, 'minor', false],
      [/may form any number of One Person Companies\.$/, 'many', false],
      [/^A One Person Company is a private company\.$/, 'private', true],
      [/non-banking financial investment activities/, 'NBFC', false],
      [/must have at least two directors\.$/, 'directors', false],
    ]);
  });
});

// ---------------------------------------------------------------- c5

const GOVT = 'Government company';
const FOREIGN = 'Foreign company';
const SEC8 = 'Section 8 company';
const DORMANT = 'Dormant company';
const LISTED = 'Listed company';

describe('L19 examiner probe: other classes of companies (c5)', () => {
  it('mcq-other-classes: one defining fact per class; every reason for a wrong option rests on the printed facts', () => {
    probeMcq(
      'L19.mcq-other-classes',
      [
        [/Central Government holds 40% and the Government of Kerala holds 15%/, 'government', GOVT, LISTED],
        [/is incorporated in Singapore/, 'foreign', FOREIGN, LISTED],
        [/licence from the Central Government to promote sports/, 'Section 8', SEC8, GOVT],
        [/hold a plot of land for a future project/, 'dormant', DORMANT, LISTED],
        [/traded on a recognised stock exchange/, 'listed', LISTED, DORMANT],
      ],
      (q, label) => {
        for (const e of q.errors) expect(e.mistake).not.toMatch(/section 8/);
        if (label === 'dormant') for (const e of q.errors) expect(e.why).not.toMatch(/No government holds 51%/);
      },
    );
  });

  it('tf-other-classes: Section 8 name and dividend, government subsidiary, electronic place of business, dormant status, listing, guarantee and unlimited companies', () => {
    probeTf('L19.tf-other-classes', [
      [/may be registered without the word "Limited"/, 'Section 8 name', true],
      [/a Section 8 company, may pay a dividend/, 'Section 8 dividend', false],
      [/^A subsidiary of a government company is itself a government company\.$/, 'government subsidiary', true],
      [/only through a website, with no office in India, can still be a foreign company\.$/, 'electronic', true],
      [/whose name has been struck off/, 'struck off', false],
      [/^An inactive company may apply/, 'inactive', true],
      [/becomes a listed company as soon as it files a prospectus with the Registrar\.$/, 'prospectus', false],
      [/members of an unlimited company have no limit/, 'unlimited', true],
      [/limited by guarantee must have a share capital\.$/, 'guarantee', false],
    ]);
  });

  it('tf-government-company: Central and State holdings added against 51%; every named slip gives the wrong verdict', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('L19.tf-government-company', seed);
      const s = statement(q);
      const m = /^(.+) of the paid-up share capital of (.+) Limited\. The rest is held by the public\. \2 Limited is a government company\.$/.exec(s);
      expect(m).not.toBeNull();
      const head = m?.[1] ?? '';
      const parts = [...head.matchAll(/(?:The Central Government|the Government of \w+|The Government of \w+) holds (\d+)%/g)].map((x) => Number(x[1]));
      expect(parts.length).toBeGreaterThan(0);
      const total = parts.reduce((a, b) => a + b, 0);
      const verdict = total >= 51; // Section 2(45)
      tfForm(q, verdict);
      const slip = q.errors[0]?.mistake ?? '';
      if (verdict && parts.length > 1) {
        expect(slip).toBe('Counted only one government’s holding.');
        expect(Math.max(...parts)).toBeLessThan(51);
      } else if (verdict) {
        expect(slip).toMatch(/three-fourths/);
        expect(total).toBeLessThan(75);
      } else if (total === 50) expect(slip).toBe('Treated a holding of one half as enough.');
      else expect(slip).toMatch(/largest shareholder/);
      seen.add(`${parts.length} ${verdict} ${total === 50}`);
    }
    expect([...seen].sort()).toEqual(['1 false false', '1 false true', '1 true false', '2 false false', '2 false true', '2 true false']);
  });
});

// ---------------------------------------------------------------- c4: groups, by an independent rule table

type Holdings = Map<string, number>;
const k = (a: string, b: string) => `${a}>${b}`;

/** Subsidiaries of `owner` under Section 2(87): own holding plus those of subsidiaries above one-half, grown to a fixed point. */
function subsOf(owner: string, h: Holdings, board: Set<string> = new Set()): Set<string> {
  const names = new Set([...h.keys()].flatMap((x) => x.split('>')));
  const subs = new Set<string>();
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of names) {
      if (c === owner || subs.has(c)) continue;
      let v = h.get(k(owner, c)) ?? 0;
      for (const s of subs) v += h.get(k(s, c)) ?? 0;
      if (v > 50 || board.has(k(owner, c))) {
        subs.add(c);
        grew = true;
      }
    }
  }
  return subs;
}

const controlled = (owner: string, target: string, h: Holdings) => [owner, ...subsOf(owner, h)].reduce((a, s) => a + (h.get(k(s, target)) ?? 0), 0);

/**
 * The relation of `target` to `owner` (Sections 2(87) and 2(6)), with `parent` the company in between.
 * Associate status is read from the direct holding only, so the probe also asserts that no fact pattern
 * falls where an indirect holding between 20% and one-half would decide it.
 */
function relation(owner: string, target: string, parent: string, h: Holdings, board: Set<string> = new Set()): string {
  const direct = h.get(k(owner, target)) ?? 0;
  if (subsOf(owner, h, board).has(target)) return `A subsidiary of ${owner}`;
  expect(controlled(owner, target, h) >= 20 && direct < 20, `contested associate zone: ${owner} / ${target}`).toBe(false);
  if (subsOf(parent, h).has(target)) {
    expect(direct).toBeLessThan(20);
    return `A subsidiary of ${parent} but not of ${owner}`;
  }
  return direct >= 20 ? `An associate of ${owner}` : `Neither a subsidiary nor an associate of ${owner}`;
}

describe('L19 examiner probe: holding, subsidiary and associate companies (c4)', () => {
  it('mcq-subsidiary: combined holdings, exactly one-half, a chain through a subsidiary, a small holding and Board control; each key is the result of its slip', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L19.mcq-subsidiary', seed);
      mcqForm(q);
      const m = /^(.+ Limited) holds (\d+)% of the total voting power of (.+ Private Limited)\. \1 holds (\d+)% and \3 holds (\d+)% of the total voting power of (.+ Private Limited)\.( Under an agreement with the other shareholders, \1 can appoint or remove all the directors of \6\.)?\n\nWhat is \6 in relation to \1\?$/.exec(q.prompt.text);
      expect(m, q.prompt.text).not.toBeNull();
      const [, H = '', b, B = '', x, y, G = '', boardText] = m ?? [];
      const h: Holdings = new Map([[k(H, B), Number(b)], [k(H, G), Number(x)], [k(B, G), Number(y)]]);
      const board = boardText ? new Set([k(H, G)]) : new Set<string>();
      const right = relation(H, G, B, h, board);
      expect(answerText(q), `seed ${seed}`).toBe(right);
      let kase: string;
      let slipGives: string;
      if (boardText) {
        kase = 'board';
        slipGives = relation(H, G, B, h); // ignoring the Board agreement
      } else if (Number(y) > 50) {
        kase = 'chain';
        slipGives = `A subsidiary of ${B} but not of ${H}`;
      } else if (Number(x) + Number(y) > 50) {
        kase = 'combined';
        slipGives = relation(H, G, B, new Map([[k(H, B), Number(b)], [k(H, G), Number(x)]])); // own holding only
      } else if (Number(x) + Number(y) === 50) {
        kase = 'half';
        slipGives = `A subsidiary of ${H}`; // exactly one-half taken as more
      } else {
        kase = 'small';
        slipGives = `An associate of ${H}`;
      }
      seen.add(kase);
      expect(slipGives).not.toBe(right);
      expect(keyText(q), `seed ${seed} ${kase}`).toBe(slipGives);
    }
    expect([...seen].sort()).toEqual(['board', 'chain', 'combined', 'half', 'small']);
  });

  it('tf-holding: more than one-half, at least 20% for an associate, a majority of the Board; each named slip gives the wrong verdict', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<TfQuestion>('L19.tf-holding', seed);
      const s = statement(q);
      const x = Number(/holds (\d+)% of the total voting power/.exec(s)?.[1]);
      const dir = /can appoint or remove (\d+) of its (\d+) directors/.exec(s);
      let verdict: boolean;
      let kase: string;
      if (/is an associate company of/.test(s)) {
        kase = 'associate';
        verdict = x >= 20 && x <= 50;
        if (verdict && x === 50) expect(q.errors[0]?.mistake).toMatch(/exactly one-half/);
        else if (verdict) expect(q.errors[0]?.mistake).toMatch(/overlooked significant influence/);
      } else if (dir) {
        kase = 'board';
        verdict = Number(dir[1]) * 2 > Number(dir[2]) || x > 50;
        if (verdict) expect(x).toBeLessThanOrEqual(50); // ignoring the Board gives False
      } else {
        expect(s).toMatch(/is therefore a subsidiary of/);
        kase = 'majority';
        verdict = x > 50;
        if (verdict) expect(x).toBeLessThan(75); // the three-fourths slip gives False
        else if (x === 50) expect(q.errors[0]?.mistake).toMatch(/exactly one-half/);
      }
      tfForm(q, verdict);
      seen.add(`${kase} ${verdict}`);
    }
    expect([...seen].sort()).toEqual(['associate false', 'associate true', 'board false', 'board true', 'majority false', 'majority true']);
  });

  it('set-subsidiary-chain: subsidiaries through subsidiaries, relations to the top and the middle company, and part 4 (a sale or a subsidiary of the middle company) with a slip that changes the verdict', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L19.set-subsidiary-chain', seed);
      expect(q.marks).toBe(7);
      expect(q.items.map((i) => i.marks)).toEqual([2, 1, 1, 2, 1]);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const h: Holdings = new Map(rows.map((r) => [k(r[0] ?? '', r[1] ?? ''), num(r[2])]));

      const t1 = q.items[0] as TfQuestion;
      const m1 = /^(.+) is a subsidiary of (.+)\.$/.exec(statement(t1));
      expect(m1).not.toBeNull();
      const [, A = '', H = ''] = m1 ?? [];
      const v1 = subsOf(H, h).has(A);
      tfForm(t1, v1);
      const hA = h.get(k(H, A)) ?? 0;
      if (v1) expect(hA).toBeLessThan(75);
      seen.add(`part 1 ${v1}`);

      for (const i of [1, 2, 4]) {
        const item = q.items[i] as McqQuestion;
        mcqForm(item);
        const mm = /^What is (.+) in relation to (.+)\?$/.exec(item.prompt.text);
        const parent = optionTexts(item).map((o) => /^A subsidiary of (.+) but not of /.exec(o)?.[1]).find((p) => p !== undefined) ?? '';
        const right = relation(mm?.[2] ?? '', mm?.[1] ?? '', parent, h);
        expect(answerText(item), `seed ${seed} part ${i + 1}`).toBe(right);
        seen.add(`part ${i + 1} ${/ but not of /.test(right) ? 'parent only' : right.split(' ')[1]}`);
      }

      const t4 = q.items[3] as TfQuestion;
      const s4 = statement(t4);
      const sale = /^If (.+) sold its entire holding in (.+) to an outsider, \2 would still be a subsidiary of (.+)\.$/.exec(s4);
      if (sale) {
        const [, seller = '', co = '', top = ''] = sale;
        expect(subsOf(top, h).has(co)).toBe(true); // it was a subsidiary before the sale
        const less = new Map(h);
        less.delete(k(seller, co));
        tfForm(t4, subsOf(top, less).has(co));
        expect(t4.reason).not.toMatch(/ 0%/);
        seen.add(`part 4 sale ${t4.answer}`);
      } else {
        const m4 = /^(.+) is a subsidiary of (.+)\.$/.exec(s4);
        expect(m4).not.toBeNull();
        const [, C = '', mid = ''] = m4 ?? [];
        const v4 = subsOf(mid, h).has(C);
        tfForm(t4, v4);
        const own = h.get(k(mid, C)) ?? 0;
        const all = [...h].filter(([key]) => key.endsWith(`>${C}`) && !key.startsWith(`${H}>`)).reduce((a, [, v]) => a + v, 0);
        if (v4) expect(own).toBeLessThanOrEqual(50); // leaving out the subsidiary's holding gives False
        else expect(all).toBeGreaterThan(50); // counting a non-subsidiary's holding gives True
        seen.add(`part 4 middle ${v4}`);
      }
    }
    for (const want of ['part 1 true', 'part 1 false', 'part 4 sale false', 'part 4 middle true', 'part 4 middle false']) expect([...seen]).toContain(want);
    for (const p of [2, 3, 5]) expect([...seen].filter((s) => s.startsWith(`part ${p} `)).length, `part ${p} relations`).toBeGreaterThanOrEqual(2);
  });

  it('long-subsidiary: combined voting power, associate when not more than one-half, a sale and a Board variation', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L19.long-subsidiary', seed);
      longForm(q);
      const m = /^(.+ Limited) holds (\d+)% of the total voting power of (.+ Private Limited)\. \1 holds (\d+)% and \3 holds (\d+)% of the total voting power of (.+ Private Limited)\./.exec(q.prompt.text);
      expect(m).not.toBeNull();
      const [, H = '', b, B = '', x, y, G = ''] = m ?? [];
      const h: Holdings = new Map([[k(H, B), Number(b)], [k(H, G), Number(x)], [k(B, G), Number(y)]]);
      const now = relation(H, G, B, h);
      const sale = /\(b\) What would be your answer if .+ sold its entire holding in /.test(q.prompt.text);
      const board = /appoint or remove a majority of the directors of /.test(q.prompt.text);
      expect(sale !== board).toBe(true);
      const after = new Map(h);
      if (sale) after.delete(k(B, G));
      const then = relation(H, G, B, after, board ? new Set([k(H, G)]) : new Set());
      expect(q.steps[1]?.text).toContain(`${x}% + ${y}% = ${Number(x) + Number(y)}%`);
      expect(q.steps[2]?.text.startsWith(`Conclusion: ${G} ${now.startsWith('A subsidiary') ? 'is a' : 'is not a'} subsidiary of ${H}`)).toBe(true);
      if (now.startsWith('An associate')) expect(q.steps[2]?.text).toMatch(/it is an associate/);
      expect(q.steps[4]?.text.startsWith(`Variation conclusion: ${G} would ${then.startsWith('A subsidiary') ? 'be a' : 'not be a'} subsidiary of ${H}`)).toBe(true);
      if (then.startsWith('An associate')) expect(q.steps[4]?.text).toMatch(/it would be an associate\.$/);
      seen.add(`${now.split(' of ')[0]} ${sale ? 'sale' : 'board'}`);
    }
    expect([...seen].sort()).toEqual(['A subsidiary board', 'A subsidiary sale', 'An associate board', 'An associate sale']);
  });
});

// ---------------------------------------------------------------- c6

describe('L19 examiner probe: share capital (c6)', () => {
  it('mcq-capital-category: authorised, issued, subscribed and called-up worked from the printed share numbers', () => {
    const seen = new Set<string>();
    const slip: Record<string, string> = { authorised: 'issued', issued: 'subscribed', subscribed: 'called-up', 'called-up': 'subscribed' };
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L19.mcq-capital-category', seed);
      mcqForm(q);
      const ask = /What is the (authorised|issued|subscribed|called-up) capital of /.exec(q.prompt.text)?.[1] ?? '';
      const face = num(/equity shares of (₹ [\d,]+) each/.exec(q.prompt.text)?.[1]);
      const call = num(/; (₹ [\d,]+) per share has been called so far, and every call made has been paid/.exec(q.prompt.text)?.[1]);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      expect(rows.map((r) => r[0])).toEqual(['Shares the memorandum allows', 'Shares offered to the public', 'Shares applied for and allotted']);
      const [a, i, s] = rows.map((r) => num(r[1]));
      const fig: Record<string, number> = { authorised: (a ?? 0) * face, issued: (i ?? 0) * face, subscribed: (s ?? 0) * face, 'called-up': (s ?? 0) * call };
      const rupees = (n: number) => `₹ ${new Intl.NumberFormat('en-IN').format(n)}`;
      expect(answerText(q), `seed ${seed}`).toBe(rupees(fig[ask] ?? 0));
      expect(keyText(q)).toBe(rupees(fig[slip[ask] ?? ''] ?? 0));
      seen.add(ask);
    }
    expect([...seen].sort()).toEqual(['authorised', 'called-up', 'issued', 'subscribed']);
  });

  it('mcq-paid-up-capital: called-up less calls in arrear, premium left out (Section 2(64)); each wrong figure is its slip', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L19.mcq-paid-up-capital', seed);
      mcqForm(q);
      const rows = q.prompt.tables?.[0]?.rows ?? [];
      const shares = num(/^([\d,]+) shares of ₹ 10 each$/.exec(rows[0]?.[1] ?? '')?.[1]);
      const premium = rows[1]?.[1] === 'None' ? 0 : num(/^(₹ [\d,]+) per share, received in full on application$/.exec(rows[1]?.[1] ?? '')?.[1]);
      const called = num(rows[2]?.[1]);
      const dm = /^Holders of ([\d,]+) shares have not paid the last call of (₹ [\d,]+) per share$/.exec(rows[3]?.[1] ?? '');
      const defaulted = num(dm?.[1]);
      const last = num(dm?.[2]);
      const paid = shares * called - defaulted * last;
      const rupees = (n: number) => `₹ ${new Intl.NumberFormat('en-IN').format(n)}`;
      expect(answerText(q), `seed ${seed}`).toBe(rupees(paid));
      expect(keyText(q)).toBe(rupees(shares * called));
      const slips: Record<string, number> = {
        'Treated the last call as unpaid on every share.': shares * (called - last),
        'Gave the subscribed capital.': shares * 10,
        'Added the securities premium.': paid + shares * premium,
      };
      for (const e of q.errors) {
        const text = q.options.find((o) => o.id === e.value)?.text;
        if (e.key === true) continue;
        expect(text, e.mistake).toBe(rupees(slips[e.mistake] ?? -1));
      }
      seen.add(`premium ${premium > 0} fully-called ${called === 10}`);
    }
    // With no premium and every rupee called, the subscribed capital equals the called-up figure, leaving only two
    // distinct slips, so the generator rejects that draw.
    expect([...seen].sort()).toEqual(['premium false fully-called false', 'premium true fully-called false', 'premium true fully-called true']);
  });

  it('tf-share-capital: Section 43 kinds, Section 2(64) paid-up, authorised and called-up capital', () => {
    probeTf('L19.tf-share-capital', [
      [/^Preference shares carry a preferential right/, 'preference', true],
      [/^Equity share capital is share capital that carries a preferential right/, 'equity', false],
      [/differential rights as to dividend, voting or otherwise/, 'differential', true],
      [/includes the securities premium/, 'premium', false],
      [/^Authorised capital is the most share capital/, 'authorised', true],
      [/beyond its authorised capital without first altering the memorandum\.$/, 'beyond authorised', false],
      [/^Called-up capital is the part of the subscribed capital/, 'called-up', true],
      [/can be more than its issued capital\.$/, 'subscribed more', false],
    ]);
  });
});

// ---------------------------------------------------------------- c7 and c8

const BOARD = 'A resolution of the Board of Directors';
const ORDINARY = 'An ordinary resolution of the members';
const SPECIAL = 'A special resolution of the members';
const SPECIAL_CG = 'A special resolution and the approval of the Central Government';
const VOID = 'Void; it cannot be ratified, even by all the members';
const RATIFY_OR = 'Binding if the members ratify it by an ordinary resolution in general meeting';
const ALTER_ARTICLES = 'Binding if the company alters its articles by special resolution to cover it';

describe('L19 examiner probe: the memorandum and ultra vires (c7)', () => {
  it('mcq-moa-clause: Section 4(1) clauses, with the nominee clause for a One Person Company', () => {
    probeMcq('L19.mcq-moa-clause', [
      [/registered office of the company is to be in the State of Karnataka/, 'office', 'Registered office clause', 'Subscription (association) clause'],
      [/formed to manufacture and sell solar panels/, 'objects', 'Objects clause', 'Name clause'],
      [/liability of its members is limited to the amount unpaid/, 'liability', 'Liability clause', 'Capital clause'],
      [/registered with share capital of ₹ 5 crore/, 'capital', 'Capital clause', 'Liability clause'],
      [/with the number of shares each agrees to take/, 'subscription', 'Subscription (association) clause', 'Capital clause'],
      [/shall become the member of the company if .+, its only member, dies/, 'nominee', 'Nominee clause', 'Subscription (association) clause'],
      [/the company is to be called "/, 'name', 'Name clause', 'Registered office clause'],
    ]);
  });

  it('mcq-alteration: name and change of State need Central Government approval (Section 13(2), 13(4)); objects a special resolution; capital an ordinary resolution (Section 61); a move in the city the Board; another town under the same Registrar a special resolution', () => {
    probeMcq('L19.mcq-alteration', [
      [/wants to change its name to /, 'name', SPECIAL_CG, SPECIAL],
      [/to Indore in Madhya Pradesh/, 'State', SPECIAL_CG, SPECIAL],
      [/alter its objects clause .+ never raised money from the public through a prospectus/, 'objects', SPECIAL, ORDINARY],
      [/The articles of .+ allow it to increase its authorised share capital/, 'capital', ORDINARY, SPECIAL],
      [/within the local limits of the same city/, 'same city', BOARD, SPECIAL],
      [/another town in the same State, both within the jurisdiction of the same Registrar/, 'same Registrar', SPECIAL, BOARD],
    ]);
  });

  it('mcq-ultra-vires: beyond the memorandum void; beyond the directors ratified by ordinary resolution; beyond the articles by altering them', () => {
    probeMcq('L19.mcq-ultra-vires', [
      [/covers only the manufacture and sale of textiles\. Its directors lent ₹ 2 crore/, 'loan', VOID, RATIFY_OR],
      [/trade in gold bullion/, 'bullion', VOID, RATIFY_OR],
      [/single purchase of machinery above ₹ 50 lakh.+worth ₹ 80 lakh/, 'machinery', RATIFY_OR, VOID],
      [/ten-year lease of a godown/, 'lease', RATIFY_OR, VOID],
      [/opened a branch in Dubai/, 'branch', ALTER_ARTICLES, RATIFY_OR],
      [/began making varnishes/, 'varnishes', ALTER_ARTICLES, RATIFY_OR],
    ]);
  });

  it('tf-moa: void even with unanimous approval, alteration rules, the nominee and name clauses, personal liability of directors', () => {
    probeTf('L19.tf-moa', [
      [/is void, even if every member later approves it\.$/, 'unanimous', true],
      [/may alter its objects clause by an ordinary resolution\.$/, 'objects ordinary', false],
      [/memorandum of a One Person Company must state the person/, 'nominee', true],
      [/from one State to another needs only a special resolution/, 'State', false],
      [/must end with the word "Limited"\.$/, 'Limited', true],
      [/need not state the State in which its registered office/, 'office', false],
      [/can be made personally liable to make good the loss\.$/, 'directors liable', true],
      [/only with the approval of the Central Government\.$/, 'capital approval', false],
    ]);
  });

  it('long-ultra-vires: (a) always void; (b) beyond the directors (contract above the articles’ limit) ratified by the later approval, or beyond the articles unenforceable until they are altered', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L19.long-ultra-vires', seed);
      longForm(q);
      const t = q.prompt.text;
      const m = /^The objects clause of (.+ Limited) covers only (.+)\. Its directors signed a contract with (.+) worth ₹ (\d+) lakh for (.+)\. Later, all the members of \1 passed a resolution approving the contract\. \3 now sues \1 to enforce it\./.exec(t);
      expect(m).not.toBeNull();
      const [, co = '', , p = '', amount] = m ?? [];
      expect(q.steps[2]?.text).toBe(`Conclusion: The contract is void, and ${p} cannot enforce it against ${co}.`);
      if (/the articles required the members’ approval by ordinary resolution for any contract above ₹ 50 lakh, and the directors had not obtained it/.test(t)) {
        expect(Number(amount)).toBeGreaterThan(50);
        expect(q.steps[4]?.text).toMatch(new RegExp(`ratifies it, so the contract binds ${co} and ${p} can enforce it\\.$`));
        seen.add('directors');
      } else {
        expect(t).toMatch(/but the articles of .+ had forbidden it, other facts being the same\?$/);
        expect(q.steps[4]?.text).toMatch(new RegExp(`as the facts stand ${p} cannot enforce the contract`));
        seen.add('articles');
      }
    }
    expect([...seen].sort()).toEqual(['articles', 'directors']);
  });
});

describe('L19 examiner probe: articles, constructive notice and indoor management (c8)', () => {
  it('mcq-indoor-management: internal irregularities bind the company; knowledge, forgery, inquiry and the public articles do not', () => {
    probeMcq(
      'L19.mcq-indoor-management',
      [
        [/borrow beyond ₹ 1 crore only with the members’ approval/, 'resolution', /^Yes, because .+ may assume that the resolution the articles require was duly passed$/, /^No, because .+ had constructive notice of the articles$/],
        [/had lacked a quorum/, 'appointment', /^Yes, because .+ may assume that .+ was properly appointed$/, /^No, because the appointment of .+ was invalid$/],
        [/everyone present knew/, 'knowledge', /^No, because .+ knew that the required resolution had not been passed$/, /^Yes, because a lender may always assume/],
        [/forged signatures of two directors/, 'forgery', 'No, because a forged document is a nullity, and the doctrine does not cover forgery', /^Yes, because .+ acted in good faith/],
        [/at one-third of its value/, 'inquiry', /^No, because the unusual terms called for inquiry, which .+ did not make$/, /^Yes, because a managing director may be assumed/],
        [/must be signed by two directors/, 'constructive notice', /^No, because .+ is deemed to know the articles/, /^Yes, because .+ may assume that internal requirements were met$/],
      ],
      (q) => {
        expect(q.prompt.text).toMatch(/\n\nCan the person dealing with the company hold it bound\?$/);
        expect(q.conventions).toContain('Any approval mentioned is required by the articles only, not by any provision of the Act.');
      },
    );
  });

  it('tf-aoa: constructive notice of the public documents only; indoor management and its exceptions; Sections 5 and 14', () => {
    probeTf('L19.tf-aoa', [
      [/is deemed to know the contents of its memorandum and articles\.$/, 'constructive', true],
      [/protects .+ even though .+ knew/, 'knew', false],
      [/does not protect a person who relies on a forged document\.$/, 'forgery', true],
      [/deemed to know whether the internal proceedings/, 'internal', false],
      [/may alter its articles by a special resolution/, 'Section 14', true],
      [/conflict with its memorandum, the articles prevail\.$/, 'conflict', false],
      [/contain the regulations for its internal management\.$/, 'internal rules', true],
      [/must adopt the model articles/, 'model', false],
      [/provisions for entrenchment/, 'entrenchment', true],
    ]);
  });

  it('long-indoor-management: (a) the lender recovers under indoor management; (b) each exception (insider knowledge, inquiry, forgery) defeats it', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L19.long-indoor-management', seed);
      longForm(q);
      expect(q.conventions).toContain('No provision of the Act requires the members’ approval for this borrowing; only the articles do.');
      const t = q.prompt.text;
      const m = /^The articles of (.+ Limited) allow its directors to borrow up to ₹ (\d+) crore, .+ The directors borrowed ₹ (\d+) crore from (.+?) without any such resolution\. \4 did not know/.exec(t);
      expect(m).not.toBeNull();
      const [, co = '', limit, borrowed, lender = ''] = m ?? [];
      expect(Number(borrowed)).toBeGreaterThan(Number(limit));
      expect(q.steps[2]?.text).toBe(`Conclusion: ${co} is bound, and ${lender} can recover the loan.`);
      expect(q.steps[4]?.text).toBe(`Variation conclusion: ${lender} could not rely on the doctrine, and ${co} would not be bound.`);
      const v = /were a director of .+ who had attended the board meeting/.test(t) ? 'insider' : /personal bank account/.test(t) ? 'inquiry' : /forged signatures/.test(t) ? 'forgery' : '';
      expect(v).not.toBe('');
      if (v === 'insider') expect(q.steps[3]?.text).toMatch(/insider/);
      seen.add(v);
    }
    expect([...seen].sort()).toEqual(['forgery', 'inquiry', 'insider']);
  });
});

// ---------------------------------------------------------------- shared checks

/** The house pattern for a law long answer. */
function longForm(q: LongQuestion) {
  expect(q.marks).toBe(7);
  expect(q.conventions[0]).toBe(ACT);
  expect(q.steps.map((s) => s.marks)).toEqual([2, 2, 1, 1, 1]);
  expect(q.steps.map((s) => s.text.split(':')[0])).toEqual(['Provision', 'Facts applied', 'Conclusion', 'Variation', 'Variation conclusion']);
  expect(q.prompt.text).toMatch(/\n\n\(a\) .+\n\(b\) What would be your answer if .+, other facts being the same\?$/);
  expect(q.explanation).toMatch(/^On the facts given: .+ On the changed facts: /);
}

describe('L19 examiner probe: learner text, hand-written questions and coverage', () => {
  it('no source, no lowercase section citation, no earlier small company limits, seeds 1000 to 1100', () => {
    for (const t of templates) {
      for (let seed = 1000; seed <= 1100; seed++) {
        const q = build<Question>(t.id, seed);
        for (const s of visibleStrings(q)) {
          expect(s).not.toMatch(/study material|the book|chapter|page \d|\bv\.? |AIR \d|SCC|Companies Act, 1956/);
          expect(s).not.toMatch(/\bsections? \d|\bSec\. |\bs\. ?\d/);
          expect(s).not.toMatch(/earlier limits/);
          // Any small company limit stated anywhere is the one in force on the exam date.
          for (const m of s.matchAll(/(?:limit of|not exceed(?:ing)?) ₹ (\d+) crore|above ₹ (\d+) crore, so it is not a small/g)) expect([String(CAP_LIMIT), String(TURN_LIMIT)]).toContain(m[1] ?? m[2]);
        }
        const conv = q.conventions.filter((c) => /small company/.test(c));
        for (const c of conv) expect(c).toBe(LIMITS);
      }
    }
  });

  it('hand-written questions: figures re-worked and answer positions spread', () => {
    const hw = pack.handwritten;
    const byId = (id: string) => hw.find((q) => q.id === id) as Question;
    const hw5 = byId('hw:L19:05') as McqQuestion;
    expect(answerText(hw5)).toBe(`₹ ${new Intl.NumberFormat('en-IN').format(200000 * 8 - 5000 * 3)}`);
    expect(optionTexts(hw5)).toContain(`₹ ${new Intl.NumberFormat('en-IN').format(200000 * 8 - 5000 * 3 + 200000 * 2)}`);
    const hw6 = byId('hw:L19:06') as McqQuestion;
    expect(answerText(hw6)).toBe('A subsidiary of Vindhya Cement Limited');
    expect(keyText(hw6)).toBe('An associate of Vindhya Cement Limited');
    const hw4 = byId('hw:L19:04') as McqQuestion;
    expect(answerText(hw4)).toMatch(/holds 51% of the paid-up share capital$/);
    const positions = hw.filter((q): q is McqQuestion => q.kind === 'mcq').map((q) => q.answer);
    expect(new Set(positions).size).toBeGreaterThanOrEqual(3);
    for (const q of hw.filter((x): x is LongQuestion => x.kind === 'long')) longForm(q);
  });

  it('small company limits: ₹ 10 crore and ₹ 100 crore from 1 December 2025 on the exam date, earlier limits before it', () => {
    expect([CAP_LIMIT, TURN_LIMIT, LIMITS_FROM]).toEqual([10, 100, '2025-12-01']);
    expect(factEntry('smallCompanyTurnoverMaxCrore', EXAM_ON).from).toBe('2025-12-01');
    expect([fact('smallCompanyPaidUpMaxCrore', '2025-11-30'), fact('smallCompanyTurnoverMaxCrore', '2025-11-30')]).toEqual([4, 40]);
    expect(LIMITS).toContain('the limits in force from 1 December 2025.');
  });

  it('figures drawn as percentages of the limits print as clean amounts and keep their side of the limit', () => {
    const ids = ['L19.mcq-classify-company', 'L19.set-classify-case', 'L19.long-small-company'];
    const amounts = new Set<string>();
    for (const id of ids) {
      for (const seed of SEEDS) {
        for (const s of visibleStrings(build<Question>(id, seed))) for (const m of s.matchAll(/₹ ([\d.]+) crore/g)) amounts.add(m[1] as string);
      }
    }
    // Whole crores, or a single half crore; never a float tail such as 3.5000000000000004.
    for (const a of amounts) expect(a, a).toMatch(/^\d+(\.5)?$/);
    // The boundary figures themselves appear, so "equal to the limit is within it" is exercised.
    expect(amounts.has(String(CAP_LIMIT)) && amounts.has(String(TURN_LIMIT))).toBe(true);
    // The pack's own scenario figures: ₹ 6 crore / ₹ 140 crore (not small) and ₹ 10 crore / ₹ 80 crore (small).
    const texts = JSON.stringify(pack);
    expect(texts).toContain(`paid-up share capital of ₹ ${0.6 * CAP_LIMIT} crore and turnover of ₹ ${1.4 * TURN_LIMIT} crore`);
    expect(texts).toContain(`a private company with ₹ ${CAP_LIMIT} crore capital and ₹ ${0.8 * TURN_LIMIT} crore turnover is small`);
  });

  it('every template was probed', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
