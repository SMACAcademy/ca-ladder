/**
 * Examiner probe for L01 Indian regulatory framework.
 *
 * Recomputes every answer from the printed prompt alone, with the examiner's own tables (written from the
 * law, not from the generator's key tables), for seeds 4 to 400, beyond the three seeds of the report.
 * It also forces every branch: every scenario and statement of every bank, both court ladders, every body
 * in the matching set and the short note, and every swap position in the two ordering questions.
 */
import { describe, expect, it } from 'vitest';
import type { LongQuestion, McqQuestion, Question, SetQuestion, TfQuestion } from '@/content/types';
import { buildQuestion, type Template } from '@/generators/api';
import { templates } from '@/generators/L/L01';

const SEEDS = Array.from({ length: 397 }, (_, i) => i + 4);
const FRAME = 'Answer on the Indian regulatory framework as it stands now.';

function byId(id: string): Template {
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return t;
}
const build = <Q extends Question>(id: string, seed: number) => buildQuestion(byId(id), seed).question as Q;
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text;
const facts = (q: Question) => q.prompt.text.split('\n\n')[0] ?? '';

const MOF = 'Ministry of Finance';
const MCA = 'Ministry of Corporate Affairs';
const SEBI = 'Securities and Exchange Board of India (SEBI)';
const RBI = 'Reserve Bank of India (RBI)';
const IBBI = 'Insolvency and Bankruptcy Board of India (IBBI)';
const MLJ = 'Ministry of Law and Justice';

/** For a bank template: each rule is [what the facts say, the answer the law gives]. Every rule must be hit. */
function probeBank(id: string, rules: [RegExp, string][]) {
  const hit = new Set<number>();
  for (const seed of SEEDS) {
    const q = build<McqQuestion>(id, seed);
    expect(q.conventions[0]).toBe(FRAME);
    const f = facts(q);
    const matches = rules.map(([re], i) => (re.test(f) ? i : -1)).filter((i) => i >= 0);
    expect(matches, `${id} ${seed}: ${f}`).toHaveLength(1);
    const i = matches[0] as number;
    hit.add(i);
    expect(answerText(q), `${id} ${seed}: ${f}`).toBe(rules[i]?.[1]);
    expect(q.errors.filter((e) => e.key === true)).toHaveLength(1);
    expect(q.errors.map((e) => e.value).sort()).toEqual(q.options.map((o) => o.id).filter((o) => o !== q.answer).sort());
  }
  expect([...hit].sort((a, b) => a - b), id).toEqual(rules.map((_, i) => i));
}

/** For a true/false bank: each rule is [the statement, its verdict]. Every rule must be hit. */
function probeTf(id: string, rules: [RegExp, boolean][]) {
  const hit = new Set<number>();
  for (const seed of SEEDS) {
    const q = build<TfQuestion>(id, seed);
    const s = q.prompt.text.split('\n\n')[1] ?? '';
    const matches = rules.map(([re], i) => (re.test(s) ? i : -1)).filter((i) => i >= 0);
    expect(matches, `${id} ${seed}: ${s}`).toHaveLength(1);
    const i = matches[0] as number;
    hit.add(i);
    expect(q.answer, `${id}: ${s}`).toBe(rules[i]?.[1]);
    expect(q.errors).toHaveLength(1);
    expect(q.errors[0]?.value).toBe(!q.answer);
  }
  expect([...hit].sort((a, b) => a - b), id).toEqual(rules.map((_, i) => i));
}

describe('L01 probe: bank multiple-choice answers from the printed facts', () => {
  it('sources of law', () =>
    probeBank('L01.mcq-source-of-law', [
      [/^Parliament passes a Bill/, 'Legislation (an Act of a legislature)'],
      [/empowers the Central Government to make rules/, 'Delegated (subordinate) legislation'],
      [/^SEBI frames regulations/, 'Delegated (subordinate) legislation'],
      [/applies a principle that the Supreme Court laid down/, 'Judicial precedent'],
      [/For generations the traders/, 'Custom'],
      [/declares a provision of an Act void/, 'The Constitution, the supreme law'],
    ]));

  it('route of a Bill under the Constitution', () =>
    probeBank('L01.mcq-bill-route', [
      [/wants to introduce a Money Bill/, 'Only in the Lok Sabha, on the recommendation of the President'],
      [/passed a Money Bill and sent it to the Rajya Sabha/, 'The Rajya Sabha may only make recommendations, which the Lok Sabha may accept or reject'],
      [/the Rajya Sabha rejects it/, 'The President may summon a joint sitting of both Houses to decide on the Bill'],
      [/Neither House of Parliament is in session/, 'The President may promulgate an ordinance, which must later be laid before Parliament'],
      [/The President has doubts/, 'The President may return it once for reconsideration; if the Houses pass it again, assent cannot be withheld'],
      [/is not really a Money Bill/, 'The Speaker of the Lok Sabha decides whether it is a Money Bill, and that decision is final'],
      [/introduced first in the Rajya Sabha/, 'It may be introduced in the Rajya Sabha, as an ordinary Bill may begin in either House'],
    ]));

  it('modes of enforcement', () =>
    probeBank('L01.mcq-enforcement', [
      [/sues .* for damages/, 'Civil proceedings for a private remedy'],
      [/hand back possession/, 'Civil proceedings for a private remedy'],
      [/charge sheet/, 'Criminal prosecution for an offence'],
      [/^SEBI passes an order imposing a monetary penalty/, 'Regulatory action by a regulator or authority'],
      [/RBI cancels the certificate/, 'Regulatory action by a regulator or authority'],
      [/Registrar of Companies, acting as adjudicating officer/, 'Regulatory action by a regulator or authority'],
      [/takes the matter to the Securities Appellate Tribunal/, 'An appeal to a higher forum'],
      [/challenges the conviction before the Court of Session/, 'An appeal to a higher forum'],
    ]));

  it('where an appeal lies (single question)', () =>
    probeBank('L01.mcq-appeal-forum', [
      [/National Company Law Tribunal passes an order under the Companies Act/, 'The National Company Law Appellate Tribunal (NCLAT)'],
      [/National Company Law Tribunal admits an application/, 'The National Company Law Appellate Tribunal (NCLAT)'],
      [/lost its appeal before the National Company Law Appellate Tribunal/, 'The Supreme Court of India'],
      [/^SEBI imposes a penalty/, 'The Securities Appellate Tribunal (SAT)'],
      [/lost an appeal before the Securities Appellate Tribunal/, 'The Supreme Court of India'],
      [/Competition Commission of India/, 'The National Company Law Appellate Tribunal (NCLAT)'],
      [/Debts Recovery Tribunal orders/, 'The Debts Recovery Appellate Tribunal'],
      [/Court of Session convicts/, 'The High Court'],
      [/Judicial Magistrate of the first class convicts/, 'The Court of Session'],
    ]));

  it('the two ministries', () =>
    probeBank('L01.mcq-ministry-role', [
      [/Union Budget/, MOF],
      [/Central Board of Direct Taxes/, MOF],
      [/sell part of its shareholding/, MOF],
      [/public sector banks/, MOF],
      [/amending Bill drafted/, MLJ],
      [/how a provision of the Constitution should be interpreted/, MLJ],
      [/case conducted by its law officers/, MLJ],
      [/appointing judges/, MLJ],
    ]));

  it('MCA and IBBI', () =>
    probeBank('L01.mcq-corporate-regulator', [
      [/want to incorporate/, MCA],
      [/register .* LLP/, MCA],
      [/an unlisted company, has not filed its annual return/, MCA],
      [/New rules under the Companies Act/, MCA],
      [/registered as an insolvency professional/, IBBI],
      [/insolvency professional agency/, IBBI],
      [/committee of creditors/, IBBI],
      [/information utility/, IBBI],
    ]));

  it('SEBI and RBI', () =>
    probeBank('L01.mcq-financial-regulator', [
      [/register as a stock broker/, SEBI],
      [/Asset Management Limited wants to launch a mutual fund/, SEBI],
      [/unpublished price-sensitive information/, SEBI],
      [/open offer/, SEBI],
      [/licence to start a new private sector bank/, RBI],
      [/series of bank notes/, RBI],
      [/start business as a non-banking financial company/, RBI],
      [/policy repo rate/, RBI],
      [/sent abroad each year/, RBI],
    ]));

  it('near misses: the activity, not the actor, decides the body', () =>
    probeBank('L01.mcq-regulator-near-miss', [
      [/is listed on a stock exchange\. Its business is lending/, RBI],
      [/a listed company, has not filed its annual return/, MCA],
      [/registered as a valuer/, IBBI],
      [/accused of misconduct/, IBBI],
      [/Bank Limited, a bank, wants its asset management company/, SEBI],
      [/A Bill amending the Insolvency and Bankruptcy Code/, MLJ],
      [/Prices are rising fast/, RBI],
      [/listed public sector company and plans the sale/, MOF],
    ]));
});

describe('L01 probe: true/false verdicts from the printed statement', () => {
  it('sources', () =>
    probeTf('L01.tf-sources', [
      [/Constitution of India is the supreme law/, true],
      [/can override the provisions of that Act/, false],
      [/binding on all courts within the territory/, true],
      [/even where it conflicts with an Act/, false],
      [/Regulations framed by SEBI .* delegated legislation/, true],
      [/Only Parliament can make laws/, false],
      [/High Court is binding on the Supreme Court/, false],
      [/^Ignorance of the law is no excuse/, true],
    ]));

  it('law-making', () =>
    probeTf('L01.tf-law-making', [
      [/Money Bill can be introduced only in the Lok Sabha/, true],
      [/joint sitting .* Money Bill/, false],
      [/ordinary Bill may be introduced in either House/, true],
      [/ordinance .* as long as the Government wishes/, false],
      [/becomes an Act only when the President gives assent/, true],
      [/the President may still withhold assent/, false],
      [/date that the Central Government notifies later/, true],
      [/without going to the Rajya Sabha/, false],
    ]));

  it('enforcement', () =>
    probeTf('L01.tf-enforcement', [
      [/can investigate, issue directions and impose/, true],
      [/only by a court, never by a regulator/, false],
      [/strike down executive action/, true],
      [/has no remedy against it/, false],
      [/both to a civil claim .* and to a criminal prosecution/, true],
      [/police enforce contracts/, false],
      [/Tribunals such as the National Company Law Tribunal are bodies set up by statute/, true],
      [/cannot be penalised for breaking a law/, false],
    ]));

  it('judiciary', () =>
    probeTf('L01.tf-judiciary', [
      [/Supreme Court is the highest court of appeal/, true],
      [/act under the directions of the Ministry/, false],
      [/High Court can issue writs/, true],
      [/Court of Session is the highest criminal court of a State/, false],
      [/adjudicating authority for the insolvency resolution of companies/, true],
      [/lies directly to the Supreme Court/, false],
      [/controls the district courts/, true],
      [/final and can never be taken to any court/, false],
    ]));

  it('ministries', () =>
    probeTf('L01.tf-ministries', [
      [/Budget is prepared by the Department of Economic Affairs/, true],
      [/Central Board of Direct Taxes works under the Ministry of Corporate Affairs/, false],
      [/Legislative Department .* drafts Bills/, true],
      [/without any help from the Ministry of Law/, false],
      [/Department of Legal Affairs advises/, true],
      [/decides disputes between citizens and the Government/, false],
      [/sale of the Central Government’s shares/, true],
      [/Ministry of Finance issues the bank notes/, false],
    ]));

  it('MCA and IBBI', () =>
    probeTf('L01.tf-mca-ibbi', [
      [/administers the Companies Act, 2013 and the Limited Liability/, true],
      [/IBBI decides applications/, false],
      [/must be registered with the IBBI/, true],
      [/incorporated by SEBI/, false],
      [/IBBI was set up under the Insolvency/, true],
      [/has no role under the Insolvency/, false],
      [/Registrars of Companies work under/, true],
      [/IBBI regulates the banks/, false],
    ]));

  it('SEBI and RBI', () =>
    probeTf('L01.tf-sebi-rbi', [
      [/SEBI was given statutory powers/, true],
      [/RBI regulates stock brokers/, false],
      [/RBI conducts monetary policy/, true],
      [/SEBI grants licences to new banks/, false],
      [/appeal against an order of SEBI lies to the Securities Appellate Tribunal/, true],
      [/set up after Independence as a department/, false],
      [/manages foreign exchange under the Foreign Exchange Management Act/, true],
      [/regulates only companies whose securities are not listed/, false],
    ]));
});

/** The examiner's own ranking of the courts, highest first, one list per side. */
const CIVIL = ['Supreme Court of India', 'High Court', 'Court of the District Judge', 'Court of the Civil Judge (Senior Division)', 'Court of the Civil Judge (Junior Division)'];
const CRIMINAL = ['Supreme Court of India', 'High Court', 'Court of Session', 'Court of the Chief Judicial Magistrate', 'Court of a Judicial Magistrate of the first class', 'Court of a Judicial Magistrate of the second class'];
/** The stages of an ordinary Bill begun in the Lok Sabha. */
const STAGES = [/^Introduction/, /second reading/, /third reading/, /Rajya Sabha/, /^Assent/, /^Publication/];

const ROMAN = ['(i)', '(ii)', '(iii)', '(iv)'];
const listed = (text: string) => [...text.matchAll(/^\((?:i|ii|iii|iv)\) (.+)$/gm)].map((m) => m[1] ?? '');
const labels = (shown: string[], seq: string[]) => seq.map((s) => ROMAN[shown.indexOf(s)]).join(', ');

function swapAt<T>(xs: T[], at: number): T[] {
  const ys = [...xs];
  [ys[at], ys[at + 1]] = [ys[at + 1] as T, ys[at] as T];
  return ys;
}

describe('L01 probe: ordering questions', () => {
  it('court ladder: both sides, the right order, each wrong option one neighbouring swap, the key the second swap', () => {
    const sides = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L01.mcq-court-order', seed);
      const shown = listed(q.prompt.text);
      expect(shown).toHaveLength(4);
      const civil = /civil dispute/.test(q.prompt.text);
      sides.add(civil ? 'civil' : 'criminal');
      expect(q.conventions[1]).toBe(civil ? 'Subordinate civil courts are named as in most States; the names differ in some States.' : 'Criminal courts are named as in the Bharatiya Nagarik Suraksha Sanhita, 2023.');
      const rank = civil ? CIVIL : CRIMINAL;
      expect(shown.every((s) => rank.includes(s)), q.prompt.text).toBe(true);
      const order = [...shown].sort((a, b) => rank.indexOf(a) - rank.indexOf(b));
      expect(answerText(q)).toBe(labels(shown, order));
      const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.text).sort();
      expect(wrong).toEqual([0, 1, 2].map((at) => labels(shown, swapAt(order, at))).sort());
      const key = q.errors.find((e) => e.key === true);
      expect(q.options.find((o) => o.id === key?.value)?.text).toBe(labels(shown, swapAt(order, 1)));
      expect(key?.mistake).toBe(`Placed the ${order[2]} above the ${order[1]}.`);
    }
    expect([...sides].sort()).toEqual(['civil', 'criminal']);
  });

  it('stages of a Bill: the right order, each wrong option one neighbouring swap, the key the early assent or else the last swap', () => {
    const keyPositions = new Set<number>();
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L01.mcq-law-making-order', seed);
      const shown = listed(q.prompt.text);
      const rank = (s: string) => STAGES.findIndex((re) => re.test(s));
      expect(shown.every((s) => rank(s) >= 0)).toBe(true);
      const order = [...shown].sort((a, b) => rank(a) - rank(b));
      expect(answerText(q)).toBe(labels(shown, order));
      const wrong = q.options.filter((o) => o.id !== q.answer).map((o) => o.text).sort();
      expect(wrong).toEqual([0, 1, 2].map((at) => labels(shown, swapAt(order, at))).sort());
      const assentAt = order.findIndex((s) => /^Assent/.test(s));
      const keyAt = assentAt > 0 ? assentAt - 1 : 2;
      keyPositions.add(keyAt);
      const key = q.errors.find((e) => e.key === true);
      expect(q.options.find((o) => o.id === key?.value)?.text).toBe(labels(shown, swapAt(order, keyAt)));
      for (const e of q.errors) {
        const text = q.options.find((o) => o.id === e.value)?.text ?? '';
        const at = [0, 1, 2].find((k) => labels(shown, swapAt(order, k)) === text) ?? -1;
        expect(e.mistake).toBe(`Put “${order[at + 1]}” before “${order[at]}”.`);
      }
    }
    // With two of the six stages left out, assent is never second, so the key is the second or the last swap.
    expect([...keyPositions].sort()).toEqual([1, 2]);
  });
});

describe('L01 probe: sets and short notes', () => {
  const FORUM: [RegExp, string][] = [
    [/lost (?:its|an) appeal before/, 'The Supreme Court of India'],
    [/National Company Law Tribunal|Competition Commission/, 'The National Company Law Appellate Tribunal (NCLAT)'],
    [/SEBI imposes/, 'The Securities Appellate Tribunal (SAT)'],
    [/Debts Recovery Tribunal/, 'The Debts Recovery Appellate Tribunal'],
    [/Court of Session convicts/, 'The High Court'],
    [/Judicial Magistrate of the first class convicts/, 'The Court of Session'],
  ];

  it('appeal routes: every part goes to the forum the law names, and the parts are four different orders', () => {
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L01.set-appeal-route', seed);
      expect(q.items).toHaveLength(4);
      expect(new Set(q.items.map((i) => i.prompt.text.slice(4))).size).toBe(4);
      for (const item of q.items) {
        const want = FORUM.find(([re]) => re.test(item.prompt.text))?.[1];
        expect(answerText(item as McqQuestion), item.prompt.text).toBe(want);
      }
    }
  });

  const OWNER: [RegExp, string][] = [
    [/Budget|taxes|disinvestment/, MOF],
    [/Registers companies|Liability Partnership|Administers the Companies Act/, MCA],
    [/stock brokers|investors in securities|insider trading/, SEBI],
    [/bank notes|supervises banks|non-banking/, RBI],
    [/insolvency professionals|insolvency resolution process|information utilities/, IBBI],
    [/Drafts Bills|interpretation of laws|appointment of judges/, MLJ],
  ];

  it('matching: every body can appear, each body once, every function to its own body, the bodies listed are the answers', () => {
    const seen = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<SetQuestion>('L01.set-match-regulator', seed);
      const answers = q.items.map((i) => answerText(i as McqQuestion) ?? '');
      expect(new Set(answers).size).toBe(4);
      for (const a of answers) {
        seen.add(a);
        expect(q.prompt.text).toContain(a);
      }
      for (const item of q.items) expect(answerText(item as McqQuestion), item.prompt.text).toBe(OWNER.find(([re]) => re.test(item.prompt.text))?.[1]);
    }
    expect(seen.size).toBe(6);
  });

  it('short notes: four one-mark points, every body reached, founding dates as fixed history', () => {
    const bodies = new Set<string>();
    for (const seed of SEEDS) {
      const q = build<LongQuestion>('L01.long-note-regulator', seed);
      expect(q.marks).toBe(4);
      expect(q.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1]);
      const body = /role of the (.+)\. \(4 marks\)$/.exec(q.prompt.text)?.[1] ?? '';
      bodies.add(body);
      const all = q.steps.map((s) => s.text).join(' ');
      if (body === SEBI) expect(all).toMatch(/1988.*Securities and Exchange Board of India Act, 1992/);
      if (body === RBI) expect(all).toMatch(/1 April 1935 under the Reserve Bank of India Act, 1934/);
      if (body === IBBI) expect(all).toMatch(/1 October 2016 under the Insolvency and Bankruptcy Code, 2016/);
      const j = build<LongQuestion>('L01.long-note-judiciary', seed);
      expect(j.steps.map((s) => s.text.split(':')[0])).toEqual(['Supreme Court', 'High Courts', 'Subordinate courts', 'Tribunals']);
      expect(j.steps.map((s) => s.marks)).toEqual([1, 1, 1, 1]);
    }
    expect(bodies).toEqual(new Set([MOF, MCA, SEBI, RBI, IBBI, MLJ]));
  });

  it('the ordinance is taught as lapsing six weeks after Parliament reassembles unless an Act replaces it', () => {
    let seen = 0;
    for (const seed of SEEDS) {
      const q = build<McqQuestion>('L01.mcq-bill-route', seed);
      if (!/Neither House of Parliament is in session/.test(q.prompt.text)) continue;
      seen++;
      expect(q.explanation).toMatch(/ceases to operate six weeks after they reassemble, or earlier if both Houses disapprove it/);
      expect(q.explanation).not.toMatch(/unless approved/);
    }
    expect(seen).toBeGreaterThan(0);
  });
});
