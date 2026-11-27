/**
 * Examiner probe for Q19. Every answer is recomputed from the printed question alone (prompt text,
 * tables and conventions), with plain arithmetic or the examiner's own ruling on each situation written
 * here, for seeds 1000 to 1300 of every template. The key slip (and, for figure questions, the other
 * named slips shown) are recomputed too. Each test records which branch every seed took and fails if a
 * branch the template can take never appears.
 */
import { describe, expect, it } from 'vitest';
import type { McqQuestion } from '@/content/types';
import { buildQuestion } from '@/generators/api';
import { visibleStrings } from '@/generators/harness';
import { templates } from '@/generators/Q/Q19';

const SEEDS = Array.from({ length: 301 }, (_, i) => 1000 + i);

const probed = new Set<string>();

function build(id: string, seed: number): McqQuestion {
  probed.add(id);
  const t = templates.find((x) => x.id === id);
  if (!t) throw new Error(`no template ${id}`);
  return buildQuestion(t, seed).question as McqQuestion;
}

// ---------------------------------------------------------------- reading the printed question

function num(s: string | undefined): number {
  const m = /\d[\d,]*(\.\d+)?/.exec(s ?? '');
  return m ? Number(m[0].replace(/,/g, '')) : NaN;
}
const rows = (q: McqQuestion): string[][] => q.prompt.tables?.[0]?.rows ?? [];
const answerText = (q: McqQuestion) => q.options.find((o) => o.id === q.answer)?.text ?? '';
const optionOf = (q: McqQuestion, id: string | undefined) => q.options.find((o) => o.id === id)?.text ?? '';
const keyText = (q: McqQuestion) => optionOf(q, q.errors.find((e) => e.key === true)?.value);
/** The option text of the shown slip whose mistake starts with `mistake`, or undefined when not shown. */
const slipText = (q: McqQuestion, mistake: string) => {
  const e = q.errors.find((x) => x.mistake.startsWith(mistake));
  return e === undefined ? undefined : optionOf(q, e.value);
};
const classOf = (s: string | undefined) => {
  const m = /^(\d+(?:\.\d+)?)–(\d+(?:\.\d+)?)$/.exec(s ?? '');
  if (!m) throw new Error(`not a class: ${s}`);
  return { lo: Number(m[1]), hi: Number(m[2]) };
};
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;

/** The shown figure is `expected`, to within the rounding the question states (or exactly). */
function expectFigure(q: McqQuestion, text: string | undefined, expected: number, where: string): void {
  expect(text, where).toBeDefined();
  const shown = num(text);
  if (near(shown, expected, 1e-6 * Math.max(1, Math.abs(expected)))) return;
  const conv = q.conventions.join(' ');
  if (/nearest (rupee|whole)/.test(conv)) expect(Math.abs(shown - expected), `${where}: ${text} vs ${expected}`).toBeLessThanOrEqual(0.5 + 1e-9);
  else if (/two decimal places/.test(conv)) expect(Math.abs(shown - expected), `${where}: ${text} vs ${expected}`).toBeLessThanOrEqual(0.005 + 1e-9);
  else if (/one decimal place/.test(conv)) expect(Math.abs(shown - expected), `${where}: ${text} vs ${expected}`).toBeLessThanOrEqual(0.05 + 1e-9);
  else throw new Error(`${where}: ${text} is not ${expected} and no rounding is stated`);
}

/** If the slip is shown, it shows `expected`. */
function expectSlip(q: McqQuestion, mistake: string, expected: number, where: string): void {
  const text = slipText(q, mistake);
  if (text !== undefined) expectFigure(q, text, expected, `${where} slip "${mistake}"`);
}

function expectWellFormed(q: McqQuestion, where: string): void {
  expect(q.marks, where).toBe(1);
  expect(q.kind, where).toBe('mcq');
  expect(new Set(q.options.map((o) => o.text)).size, where).toBe(4);
  const keys = q.errors.filter((e) => e.key === true);
  expect(keys.length, where).toBe(1);
  expect(keys[0]?.value, where).not.toBe(q.answer);
  expect(q.errors.map((e) => e.value).sort(), where).toEqual(q.options.filter((o) => o.id !== q.answer).map((o) => o.id).sort());
  for (const s of visibleStrings(q)) {
    expect(s, where).not.toMatch(/study material|textbook|publisher|\bthe book\b|\bpage \d|\bchapter\b|edition/i);
    expect(s, where).not.toMatch(/\b(he|she|his|her|hers|him|himself|herself)\b/i);
    expect(s, where).not.toMatch(/\bmedian\b|standard deviation|standard error/i);
  }
}

function probe(id: string, branches: string[], check: (q: McqQuestion, where: string) => string): void {
  const seen = new Map<string, number>();
  for (const seed of SEEDS) {
    const q = build(id, seed);
    const where = `${id} seed ${seed}`;
    expectWellFormed(q, where);
    const branch = check(q, where);
    seen.set(branch, (seen.get(branch) ?? 0) + 1);
  }
  for (const b of branches) expect(seen.get(b) ?? 0, `${id}: branch "${b}" never appeared (${[...seen.keys()].join(', ')})`).toBeGreaterThan(0);
  for (const b of seen.keys()) expect(branches, `${id}: unexpected branch "${b}"`).toContain(b);
}

/**
 * A situation question judged by the examiner's own reading: the first rule whose pattern matches the
 * printed prompt gives the right label. Every option must be a known label and the answer must be it.
 */
function judge(q: McqQuestion, where: string, rules: [RegExp, string][], labels: string[]): string {
  const hits = rules.filter(([re]) => re.test(q.prompt.text));
  expect(hits.length, `${where}: ${q.prompt.text}`).toBe(1);
  const want = hits[0]?.[1] as string;
  expect(answerText(q), where).toBe(want);
  for (const o of q.options) expect(labels, where).toContain(o.text);
  return want;
}

// ---------------------------------------------------------------- c1 to c4: collecting, classifying and presenting

describe('Q19 probe: data, tables and diagrams', () => {
  it('primary-or-secondary: published or borrowed figures are secondary, figures gathered for the enquiry are primary', () => {
    probe('Q19.primary-or-secondary', ['primary', 'secondary'], (q, where) => {
      const borrowed = /published|publication|census tables|annual reports/.test(q.prompt.text);
      const fresh = /own staff|field assistants|has its staff|emails a short questionnaire/.test(q.prompt.text);
      expect(borrowed !== fresh, where).toBe(true);
      expect(answerText(q), where).toMatch(borrowed ? /^Secondary data: already collected/ : /^Primary data: collected first-hand/);
      return borrowed ? 'secondary' : 'primary';
    });
  });

  const METHODS = ['Direct personal interview', 'Indirect oral interview', 'Telephone interview', 'Mailed questionnaire', 'Observation', 'Questionnaire filled by enumerators'];

  it('collection-method: each situation names one method', () => {
    const rules: [RegExp, string][] = [
      [/asks each owner in person|sits with each of 40 weavers/, 'Direct personal interview'],
      [/neighbours and passers-by|cannot be traced/, 'Indirect oral interview'],
      [/rings 500 customers|on the phone/, 'Telephone interview'],
      [/posts a questionnaire|emails a form/, 'Mailed questionnaire'],
      [/counts the two-wheelers|times each packer/, 'Observation'],
      [/trained enumerators|field staff of a statistics office/, 'Questionnaire filled by enumerators'],
    ];
    probe('Q19.collection-method', METHODS, (q, where) => judge(q, where, rules, METHODS));
  });

  it('collection-method-suits: the method that fits the area, money and respondents', () => {
    const labels = ['Mailed questionnaire', 'Questionnaire filled by enumerators', 'Direct personal interview', 'Indirect oral interview'];
    const rules: [RegExp, string][] = [
      [/read English|graduates now living in many states/, 'Mailed questionnaire'],
      [/cannot read/, 'Questionnaire filled by enumerators'],
      [/30 shopkeepers in one market|25 nurses of one hospital/, 'Direct personal interview'],
      [/would not give true answers|have left the town/, 'Indirect oral interview'],
    ];
    probe('Q19.collection-method-suits', labels, (q, where) => {
      const want = judge(q, where, rules, labels);
      // A posted form is never offered as right where respondents cannot read.
      if (/cannot read/.test(q.prompt.text)) expect(keyText(q), where).toBe('Mailed questionnaire');
      return want;
    });
  });

  const MEASURED = /Height|Weight|Time taken|Temperature|Rainfall|Distance/;
  const COUNTED = /^Number of/;
  const kindOfText = (s: string) => (COUNTED.test(s) ? 'discrete' : MEASURED.test(s) ? 'continuous' : 'attribute');

  it('variable-type: counted is discrete, measured is continuous, described in words is an attribute', () => {
    probe('Q19.variable-type', ['discrete', 'continuous', 'attribute'], (q, where) => {
      const target = /(discrete variable|continuous variable|an attribute)\?$/.exec(q.prompt.text)?.[1] ?? '';
      const kind = target.startsWith('discrete') ? 'discrete' : target.startsWith('continuous') ? 'continuous' : 'attribute';
      const fits = q.options.filter((o) => kindOfText(o.text) === kind);
      expect(fits.map((o) => o.id), where).toEqual([q.answer]);
      return kind;
    });
  });

  it('variable-match: exactly the right pairing is the answer', () => {
    probe('Q19.variable-match', ['discrete', 'continuous', 'attribute'], (q, where) => {
      const right = q.options.filter((o) => {
        const m = /^(.+): (discrete variable|continuous variable|attribute)$/.exec(o.text);
        expect(m, where).not.toBeNull();
        return kindOfText(m?.[1] ?? '') === (m?.[2] ?? '').replace(' variable', '');
      });
      expect(right.map((o) => o.id), where).toEqual([q.answer]);
      // The key slip pairs a measurement with "discrete variable".
      expect(keyText(q), where).toMatch(/: discrete variable$/);
      expect(kindOfText(keyText(q).split(':')[0] ?? ''), where).toBe('continuous');
      return kindOfText(answerText(q).split(':')[0] ?? '');
    });
  });

  it('classification-type: time, place, attribute or class intervals', () => {
    const labels = ['Chronological (time series)', 'Geographical (spatial)', 'Qualitative (by attribute)', 'Quantitative (by class intervals)'];
    const rules: [RegExp, string][] = [
      [/for each year|for each month/, 'Chronological (time series)'],
      [/each district|five states/, 'Geographical (spatial)'],
      [/graduates and non-graduates|mother tongue/, 'Qualitative (by attribute)'],
      [/in classes/, 'Quantitative (by class intervals)'],
    ];
    probe('Q19.classification-type', labels, (q, where) => judge(q, where, rules, labels));
  });

  it('table-part: each part of the table named from where it sits and what it holds', () => {
    const labels = ['Table number', 'Title', 'Head note', 'Caption', 'Stub', 'Body', 'Footnote', 'Source note'];
    const rules: [RegExp, string][] = [
      [/across the top of the columns/, 'Caption'],
      [/down the left-hand side/, 'Stub'],
      [/just below the title/, 'Head note'],
      [/figures in the rows and columns/, 'Body'],
      [/provisional” just below the figures/, 'Footnote'],
      [/“Source:/, 'Source note'],
      [/heading “Sales by region/, 'Title'],
      [/“Table 4”/, 'Table number'],
    ];
    probe('Q19.table-part', labels, (q, where) => judge(q, where, rules, labels));
  });

  it('diagram-choice: the diagram that suits the data, with no arguable label offered', () => {
    const labels = ['Line diagram', 'Pie chart', 'Histogram', 'Simple bar diagram', 'Multiple bar diagram', 'Sub-divided bar diagram', 'Ogive', 'Frequency polygon'];
    const rules: [RegExp, string][] = [
      [/twelve years and how they have moved/, 'Line diagram'],
      [/is split between food/, 'Pie chart'],
      [/frequency distribution of its 200 workers/, 'Histogram'],
      [/exports and imports, side by side/, 'Multiple bar diagram'],
      [/one bar for each year’s total cost, split/, 'Sub-divided bar diagram'],
      [/less than any given mark/, 'Ogive'],
    ];
    // Labels that could be argued to fit each situation must never be offered as wrong.
    const arguable: Record<string, string[]> = {
      'Line diagram': ['Simple bar diagram', 'Multiple bar diagram', 'Sub-divided bar diagram'],
      'Pie chart': ['Sub-divided bar diagram', 'Simple bar diagram', 'Multiple bar diagram'],
      Histogram: ['Frequency polygon', 'Ogive'],
      'Multiple bar diagram': ['Line diagram', 'Simple bar diagram'],
      'Sub-divided bar diagram': ['Pie chart', 'Simple bar diagram'],
      Ogive: ['Line diagram'],
    };
    probe('Q19.diagram-choice', Object.keys(arguable), (q, where) => {
      const want = judge(q, where, rules, labels);
      for (const o of q.options) expect(arguable[want], where).not.toContain(o.text);
      return want;
    });
  });

  it('pie-angle: item ÷ total × 360°, with the percentage share as the key slip', () => {
    probe('Q19.pie-angle', ['household', 'costs', 'students'], (q, where) => {
      const name = /the sector for (.+)\?$/.exec(q.prompt.text)?.[1];
      const values = rows(q).map((r) => num(r[1]));
      const v = num(rows(q).find((r) => r[0] === name)?.[1]);
      const total = sum(values);
      expectFigure(q, answerText(q), (v / total) * 360, where);
      expectFigure(q, keyText(q), (v / total) * 100, where);
      expectSlip(q, 'Shared out 180°', (v / total) * 180, where);
      expectSlip(q, 'Gave the angle of all the other items', 360 - (v / total) * 360, where);
      expectSlip(q, 'Divided by the total of the other items', (v / (total - v)) * 360, where);
      return /household/.test(q.prompt.text) ? 'household' : /costs/.test(q.prompt.text) ? 'costs' : 'students';
    });
  });

  it('pie-sector-value: total × angle ÷ 360, rounding stated whenever a shown option is rounded', () => {
    probe('Q19.pie-sector-value', ['exact', 'rounded'], (q, where) => {
      const total = num(/expenses of (₹ [\d,]+)/.exec(q.prompt.text)?.[1]);
      const angle = num(/an angle of ([\d.]+)°/.exec(q.prompt.text)?.[1]);
      expectFigure(q, answerText(q), (total * angle) / 360, where);
      expectFigure(q, keyText(q), (total * angle) / 100, where);
      expectSlip(q, 'Took the whole circle as 180°', (total * angle) / 180, where);
      expectSlip(q, 'Found the amount for all the other items', (total * (360 - angle)) / 360, where);
      expectSlip(q, 'Divided by the angle of the rest', (total * angle) / (360 - angle), where);
      expectSlip(q, 'Turned the angle into a percentage, then divided by 360 instead of 100', (total * (angle / 3.6)) / 360, where);
      return /nearest rupee/.test(q.conventions.join(' ')) ? 'rounded' : 'exact';
    });
  });

  it('percentage-bar-top: running total of that year’s percentages up to the segment', () => {
    probe('Q19.percentage-bar-top', ['2024–25/2', '2024–25/3', '2025–26/2', '2025–26/3'], (q, where) => {
      const year = /In the bar for (\S+),/.exec(q.prompt.text)?.[1] ?? '';
      const part = /top of the (.+) segment lie\?$/.exec(q.prompt.text)?.[1];
      const head = q.prompt.tables?.[0]?.head ?? [];
      const col = head.indexOf(year);
      const other = col === 1 ? 2 : 1;
      const r = rows(q);
      const at = r.findIndex((x) => x[0] === part);
      const pctOf = (c: number, i: number) => (num(r[i]?.[c]) / sum(r.map((x) => num(x[c])))) * 100;
      const upTo = (c: number) => sum(r.slice(0, at + 1).map((_, i) => pctOf(c, i)));
      expectFigure(q, answerText(q), upTo(col), where);
      expectFigure(q, keyText(q), pctOf(col, at), where);
      expectSlip(q, 'Gave where the segment starts', upTo(col) - pctOf(col, at), where);
      expectSlip(q, 'Read the bar for the other year', upTo(other), where);
      expectSlip(q, 'Stacked the amounts', sum(r.slice(0, at + 1).map((x) => num(x[col]))), where);
      return `${year}/${at + 1}`;
    });
  });

  it('two-way-table-missing: other row’s missing cell from its row total, then the column total', () => {
    probe('Q19.two-way-table-missing', ['employees', 'students', 'accounts'], (q, where) => {
      const r = rows(q);
      const col = r[0]?.indexOf('?') ?? -1;
      const target = r.findIndex((x) => x[x.length - 1] === '?');
      const other = r[1 - target] as string[];
      const y = num(other[other.length - 1]) - sum(other.slice(1, -1).filter((x) => x !== '?').map(num));
      const x = num(r[2]?.[col]) - y;
      expectFigure(q, answerText(q), x, where);
      const known = (r[target] as string[]).slice(1, -1).filter((s) => s !== '?').map(num);
      expectFigure(q, keyText(q), x + sum(known), where);
      expectSlip(q, 'Gave the figure for', y, where);
      expectSlip(q, 'Took the column total off the grand total', num(r[2]?.[4]) - num(r[2]?.[col]), where);
      return / (employees|students|accounts) are /.exec(q.prompt.text)?.[1] ?? '';
    });
  });

  it('tf-tables: one statement of the asked verdict, judged by the examiner', () => {
    const TRUE = [
      'The stub of a table holds the row headings.',
      'A source note at the foot of a table names where the data came from.',
      'A head note, placed just below the title, usually states the unit in which the figures are given.',
      'Tabulation makes comparison easier by setting related figures side by side in rows and columns.',
      'A table number is given so that the table can be referred to easily.',
    ];
    const FALSE = [
      'The caption of a table holds the row headings.',
      'A footnote is placed just below the title to state the unit of the figures.',
      'The body of a table holds the column headings.',
      'A source note explains a particular figure in the body of the table.',
      'The title of a table is written below the body.',
    ];
    probeStatements('Q19.tf-tables', TRUE, FALSE);
  });

  it('tf-graphs: one statement of the asked verdict, judged by the examiner', () => {
    const TRUE = [
      'In a histogram, the area of each bar is in proportion to the class frequency.',
      'A less-than ogive is plotted against the upper class boundaries.',
      'A frequency polygon can be drawn by joining the mid-points of the tops of the bars of a histogram.',
      'The less-than and more-than ogives of a distribution meet at the value that splits the observations into two equal halves.',
      'The bars of a histogram touch one another because the classes run on without gaps.',
    ];
    const FALSE = [
      'In a histogram with unequal class widths, the bar heights equal the class frequencies.',
      'A more-than ogive is plotted against the upper class boundaries.',
      'A frequency polygon is closed at the lower boundary of the first class and the upper boundary of the last class.',
      'A less-than ogive falls from left to right.',
      'The class mark is the difference between the upper and lower class boundaries.',
    ];
    probeStatements('Q19.tf-graphs', TRUE, FALSE);
  });
});

/** Which-statement questions: the asked verdict appears once, the other three times, and the answer is that one. */
function probeStatements(id: string, truths: string[], falsehoods: string[]): void {
  probe(id, ['correct', 'not correct'], (q, where) => {
    const askCorrect = q.prompt.text.endsWith('Which of these statements is correct?');
    expect(askCorrect || q.prompt.text.endsWith('Which of these statements is not correct?'), where).toBe(true);
    for (const o of q.options) expect([...truths, ...falsehoods], where).toContain(o.text);
    const fit = q.options.filter((o) => (askCorrect ? truths : falsehoods).includes(o.text));
    expect(fit.map((o) => o.id), where).toEqual([q.answer]);
    return askCorrect ? 'correct' : 'not correct';
  });
}

// ---------------------------------------------------------------- c5, c6: frequency distributions and graphs

describe('Q19 probe: frequency distributions and graphs', () => {
  it('class-mark-width: mid-value of the limits; width from the boundaries for inclusive classes', () => {
    probe('Q19.class-mark-width', ['inclusive/mid', 'inclusive/width', 'exclusive/mid'], (q, where) => {
      const ks = rows(q).map((r) => classOf(r[0]));
      const inclusive = /inclusive/.test(q.conventions.join(' '));
      expect(inclusive || /include the lower limit and exclude the upper limit/.test(q.conventions.join(' ')), where).toBe(true);
      if (/width/.test(q.prompt.text)) {
        expect(inclusive, where).toBe(true);
        const w = (ks[0]?.hi as number) + 0.5 - ((ks[0]?.lo as number) - 0.5);
        expectFigure(q, answerText(q), w, where);
        expectFigure(q, keyText(q), (ks[0]?.hi as number) - (ks[0]?.lo as number), where);
        // The withdrawn filler slip (half the difference of the limits) is never offered.
        expect(q.errors.some((e) => e.mistake === 'Halved the difference of the limits.'), where).toBe(false);
        return 'inclusive/width';
      }
      const k = classOf(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
      expectFigure(q, answerText(q), (k.lo + k.hi) / 2, where);
      expectFigure(q, keyText(q), k.lo + k.hi, where);
      expectSlip(q, 'Gave the upper limit', k.hi, where);
      expectSlip(q, 'Gave the lower limit', k.lo, where);
      return `${inclusive ? 'inclusive' : 'exclusive'}/mid`;
    });
  });

  it('class-boundaries: each limit moves by half the gap (0.5 for whole numbers, 0.05 for one decimal)', () => {
    probe('Q19.class-boundaries', ['whole', 'decimal'], (q, where) => {
      const ks = rows(q).map((r) => classOf(r[0]));
      const gap = Math.round(((ks[1]?.lo as number) - (ks[0]?.hi as number)) * 100) / 100;
      const decimal = /one decimal place/.test(q.conventions.join(' '));
      expect(gap, where).toBe(decimal ? 0.1 : 1);
      const k = classOf(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
      const [a, b] = answerText(q).split(' to ').map(Number);
      expect(a, where).toBeCloseTo(k.lo - gap / 2, 9);
      expect(b, where).toBeCloseTo(k.hi + gap / 2, 9);
      const [ka, kb] = keyText(q).split(' to ').map(Number);
      if (decimal) {
        expect(ka, where).toBeCloseTo(k.lo - 0.5, 9);
        expect(kb, where).toBeCloseTo(k.hi + 0.5, 9);
      } else {
        expect([ka, kb], where).toEqual([k.lo, k.hi]);
      }
      return decimal ? 'decimal' : 'whole';
    });
  });

  it('relative-frequency: class frequency ÷ total × 100, key slip the less-than cumulative frequency', () => {
    probe('Q19.relative-frequency', ['marks', 'wages', 'weights', 'ages'], (q, where) => {
      const r = rows(q);
      const fs = r.map((x) => num(x[1]));
      const name = /the class (\S+)\?$/.exec(q.prompt.text)?.[1];
      const at = r.findIndex((x) => x[0] === name);
      const total = sum(fs);
      expect(total, where).toBe(num(/of ([\d,]+) /.exec(q.prompt.text)?.[1]));
      expectFigure(q, answerText(q), ((fs[at] as number) / total) * 100, where);
      expectFigure(q, keyText(q), (sum(fs.slice(0, at + 1)) / total) * 100, where);
      expectSlip(q, 'Used the more-than cumulative frequency', (sum(fs.slice(at)) / total) * 100, where);
      expectSlip(q, 'Divided by the total of the other classes', ((fs[at] as number) / (total - (fs[at] as number))) * 100, where);
      expectSlip(q, 'Used the cumulative frequency up to the lower limit', (sum(fs.slice(0, at)) / total) * 100, where);
      expectSlip(q, 'Gave the class frequency itself', fs[at] as number, where);
      expectSlip(q, `Found ${fs[at]}% of the total`, ((fs[at] as number) * total) / 100, where);
      // The frequency equals the answer at a total of 100, and f% of the total can pass 100% above it.
      if (total === 100) expect(slipText(q, 'Gave the class frequency itself'), where).toBeUndefined();
      if (total >= 100) expect(slipText(q, 'Found '), where).toBeUndefined();
      // Examiner: no option may claim that one class holds 100% or more of the members.
      for (const o of q.options) expect(num(o.text), `${where}: ${o.text}`).toBeLessThan(100);
      return /marks/.test(q.prompt.text) ? 'marks' : /wages/.test(q.prompt.text) ? 'wages' : /weights/.test(q.prompt.text) ? 'weights' : 'ages';
    });
  });

  it('cumulative-frequency: classes wholly below the point, or starting at or above it', () => {
    probe('Q19.cumulative-frequency', ['below', 'or more'], (q, where) => {
      const below = /below ([\d.]+)\?$/.exec(q.prompt.text);
      const x = Number((below ?? /of ([\d.]+) or more\?$/.exec(q.prompt.text))?.[1]);
      const r = rows(q);
      const ks = r.map((row) => classOf(row[0]));
      const fs = r.map((row) => num(row[1]));
      const count = sum(ks.map((k, i) => ((below ? k.hi <= x : k.lo >= x) ? (fs[i] as number) : 0)));
      expectFigure(q, answerText(q), count, where);
      expectFigure(q, keyText(q), below ? count + (fs[ks.findIndex((k) => k.lo === x)] as number) : count - (fs[ks.findIndex((k) => k.lo === x)] as number), where);
      expectSlip(q, 'Counted from the wrong end', sum(fs) - count, where);
      return below ? 'below' : 'or more';
    });
  });

  it('frequency-from-cumulative: the difference of the cumulative figures at the two limits', () => {
    probe('Q19.frequency-from-cumulative', ['less-than', 'more-than'], (q, where) => {
      const k = classOf(/in the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
      const less = /less-than cumulative/.test(q.prompt.text);
      const at = (x: number) => num(rows(q).find((r) => (less ? r[0] === `Less than ${x}` : r[0] === `${x} or more`))?.[1]);
      const f = less ? at(k.hi) - at(k.lo) : at(k.lo) - at(k.hi);
      expect(f, where).toBeGreaterThan(0);
      expectFigure(q, answerText(q), f, where);
      expectFigure(q, keyText(q), less ? at(k.hi) : at(k.lo), where);
      expectSlip(q, 'Added the two cumulative figures', at(k.hi) + at(k.lo), where);
      return less ? 'less-than' : 'more-than';
    });
  });

  it('largest-class-from-cumulative: the largest successive difference, matched to its own class', () => {
    probe('Q19.largest-class-from-cumulative', ['first half', 'second half'], (q, where) => {
      const r = rows(q);
      const bounds = r.map((x) => num(x[0]));
      const cfs = r.map((x) => num(x[1]));
      const fs = cfs.slice(1).map((c, i) => c - (cfs[i] as number));
      const max = Math.max(...fs);
      expect(fs.filter((f) => f === max), where).toHaveLength(1);
      const top = fs.indexOf(max);
      expect(answerText(q), where).toBe(`${bounds[top]}–${bounds[top + 1]}`);
      expect(keyText(q), where).toBe(`${bounds[fs.length - 1]}–${bounds[fs.length]}`);
      return top < 3 ? 'first half' : 'second half';
    });
  });

  it('histogram-unequal-height: frequency × narrowest width ÷ class width', () => {
    probe('Q19.histogram-unequal-height', ['2 times', '3 times', '4 times'], (q, where) => {
      const r = rows(q);
      const ks = r.map((x) => classOf(x[0]));
      const widths = ks.map((k) => k.hi - k.lo);
      const b = Math.min(...widths);
      expect(q.conventions.join(' '), where).toContain(`per class width of ${b}, the narrowest width`);
      const name = /the class (\S+)\?$/.exec(q.prompt.text)?.[1];
      const at = r.findIndex((x) => x[0] === name);
      const f = num(r[at]?.[1]);
      const w = widths[at] as number;
      expectFigure(q, answerText(q), (f * b) / w, where);
      expectFigure(q, keyText(q), f, where);
      expectSlip(q, 'Multiplied by the width ratio', (f * w) / b, where);
      expectSlip(q, 'Gave the frequency per single unit', f / w, where);
      if (at > 0) expectSlip(q, 'Scaled by the width of the class before', (f * b) / (widths[at - 1] as number), where);
      return `${w / b} times`;
    });
  });

  it('histogram-tallest-bar: the largest frequency per unit of width, not the largest frequency', () => {
    probe('Q19.histogram-tallest-bar', ['tallest is not the most frequent'], (q, where) => {
      const r = rows(q);
      const ks = r.map((x) => classOf(x[0]));
      const fs = r.map((x) => num(x[1]));
      const dens = fs.map((f, i) => f / ((ks[i]?.hi as number) - (ks[i]?.lo as number)));
      const top = Math.max(...dens);
      expect(dens.filter((d) => near(d, top, 1e-9)), where).toHaveLength(1);
      const best = dens.findIndex((d) => near(d, top, 1e-9));
      expect(answerText(q), where).toBe(r[best]?.[0]);
      const most = fs.indexOf(Math.max(...fs));
      expect(keyText(q), where).toBe(r[most]?.[0]);
      return 'tallest is not the most frequent';
    });
  });

  it('polygon-ends: half a class width beyond the outer boundaries', () => {
    probe('Q19.polygon-ends', ['width 5', 'width 10', 'width 50', 'width 100'], (q, where) => {
      const ks = rows(q).map((x) => classOf(x[0]));
      const h = (ks[0]?.hi as number) - (ks[0]?.lo as number);
      const first = ks[0]?.lo as number;
      const last = ks[ks.length - 1]?.hi as number;
      expect(answerText(q), where).toBe(`${first - h / 2} and ${last + h / 2}`);
      expect(keyText(q), where).toBe(`${first} and ${last}`);
      expect(first - h / 2, where).toBeGreaterThan(0);
      return `width ${h}`;
    });
  });

  it('ogive-point: less-than at the upper boundary, more-than at the lower boundary', () => {
    probe('Q19.ogive-point', ['less-than', 'more-than'], (q, where) => {
      const r = rows(q);
      const ks = r.map((x) => classOf(x[0]));
      const fs = r.map((x) => num(x[1]));
      const k = classOf(/the class (\S+)\?$/.exec(q.prompt.text)?.[1]);
      const at = ks.findIndex((x) => x.lo === k.lo);
      const less = /A less-than ogive/.test(q.prompt.text);
      const le = sum(fs.slice(0, at + 1));
      const ge = sum(fs.slice(at));
      const fmt = (x: number, y: number) => `(${x}, ${y.toLocaleString('en-IN')})`;
      expect(answerText(q), where).toBe(less ? fmt(k.hi, le) : fmt(k.lo, ge));
      expect(keyText(q), where).toBe(less ? fmt(k.lo, le) : fmt(k.hi, ge));
      return less ? 'less-than' : 'more-than';
    });
  });

  it('ogive-read-count: number below the class plus the straight-line share of the class', () => {
    probe('Q19.ogive-read-count', ['0.2', '0.4', '0.6', '0.8', '0.25', '0.75'], (q, where) => {
      expect(q.conventions.join(' '), where).toMatch(/straight lines/);
      const x = Number(/below ([\d.]+)\.$/.exec(q.prompt.text)?.[1]);
      const r = rows(q);
      const ks = r.map((row) => classOf(row[0]));
      const fs = r.map((row) => num(row[1]));
      const at = ks.findIndex((k) => k.lo <= x && x < k.hi);
      const k = ks[at] as { lo: number; hi: number };
      const t = (x - k.lo) / (k.hi - k.lo);
      const before = sum(fs.slice(0, at));
      const f = fs[at] as number;
      expectFigure(q, answerText(q), before + t * f, where);
      expect(Number.isInteger(before + t * f), where).toBe(true);
      expectFigure(q, keyText(q), before + (1 - t) * f, where);
      expectSlip(q, 'Read only up to the start', before, where);
      expectSlip(q, 'Counted the whole class', before + f, where);
      expectSlip(q, 'Left out the classes below', t * f, where);
      return String(Math.round(t * 100) / 100);
    });
  });

  it('ogive-read-value: lower boundary plus the straight-line share of the width', () => {
    probe('Q19.ogive-read-value', ['0.2', '0.4', '0.6', '0.8', '0.25', '0.75'], (q, where) => {
      expect(q.conventions.join(' '), where).toMatch(/straight lines/);
      const target = num(/below which ([\d,]+) of/.exec(q.prompt.text)?.[1]);
      const r = rows(q);
      const xs = r.map((row) => num(row[0]));
      const ys = r.map((row) => num(row[1]));
      const i = ys.findIndex((y, j) => j > 0 && (ys[j - 1] as number) < target && target <= y);
      const [x0, x1, y0, y1] = [xs[i - 1] as number, xs[i] as number, ys[i - 1] as number, ys[i] as number];
      const t = (target - y0) / (y1 - y0);
      expectFigure(q, answerText(q), x0 + t * (x1 - x0), where);
      expectFigure(q, keyText(q), x1 - t * (x1 - x0), where);
      expectSlip(q, 'Stopped at the lower boundary', x0, where);
      expectSlip(q, 'Divided by the cumulative frequency', x0 + ((target - y0) / y1) * (x1 - x0), where);
      expectSlip(q, 'Did not take off the number below', x0 + (target / (y1 - y0)) * (x1 - x0), where);
      return String(Math.round(t * 100) / 100);
    });
  });
});

// ---------------------------------------------------------------- c7, c8: census and sampling

describe('Q19 probe: census and sampling', () => {
  it('census-or-sample: destructive tests and huge populations call for a sample; lists of every unit for a census', () => {
    probe('Q19.census-or-sample', ['sample', 'census'], (q, where) => {
      const needSample = (s: string) => /bulbs|crackers|yield of paddy|blood sugar/.test(s);
      const needCensus = (s: string) => /salary sheet|electoral roll|merit list|admission register/.test(s);
      for (const o of q.options) expect(needSample(o.text) !== needCensus(o.text), where).toBe(true);
      const askSample = /sample survey the right choice/.test(q.prompt.text);
      const fit = q.options.filter((o) => (askSample ? needSample(o.text) : needCensus(o.text)));
      expect(fit.map((o) => o.id), where).toEqual([q.answer]);
      return askSample ? 'sample' : 'census';
    });
  });

  it('sampling-terms: each term and its meaning, both ways', () => {
    const MEANING: [string, RegExp][] = [
      ['Population', /^The whole group of units/],
      ['Sample', /^A part of the population chosen/],
      ['Sampling frame', /^A complete list of the units/],
      ['Sampling unit', /^Each of the units/],
      ['Parameter', /^A measure that describes the population/],
      ['Statistic', /^A measure worked out from the sample/],
      ['Census', /^The collection of information from every unit/],
    ];
    const branches = MEANING.flatMap(([t]) => [`term ${t}`, `meaning ${t}`]);
    probe('Q19.sampling-terms', branches, (q, where) => {
      const quoted = /“([^”]+)”/.exec(q.prompt.text)?.[1] ?? '';
      const named = MEANING.find(([t]) => t === quoted);
      if (named) {
        expect(answerText(q), where).toMatch(named[1]);
        return `meaning ${named[0]}`;
      }
      const term = MEANING.find(([, re]) => re.test(quoted));
      expect(term, where).toBeDefined();
      expect(answerText(q), where).toBe(term?.[0]);
      return `term ${term?.[0]}`;
    });
  });

  it('errors-statement: one true statement about errors, with its paired false statement as the key', () => {
    const TRUE = [
      'Sampling errors arise only in a sample survey; a census is free of them.',
      'Non-sampling errors can arise in a census as well as in a sample survey.',
      'Sampling errors can be reduced by taking a larger sample.',
      'Non-sampling errors are often larger in a census than in a sample survey, because far more people collect and handle the data.',
      'Bias that comes from a faulty method of selection does not go away when the sample is made larger.',
    ];
    probe('Q19.errors-statement', TRUE.map((_, i) => `T${i + 1}`), (q, where) => {
      const truths = q.options.filter((o) => TRUE.includes(o.text));
      expect(truths.map((o) => o.id), where).toEqual([q.answer]);
      return `T${TRUE.indexOf(answerText(q)) + 1}`;
    });
  });

  it('sampling-principle: the principle each situation rests on', () => {
    const labels = ['Law of statistical regularity', 'Principle of inertia of large numbers', 'Principle of optimisation', 'Principle of validity'];
    const rules: [RegExp, string][] = [
      [/mirror the whole lot|a handful drawn at random/, 'Law of statistical regularity'],
      [/from 300 to 1,200 households|1,000 tosses/, 'Principle of inertia of large numbers'],
      [/lowest cost that still gives|fixed budget/, 'Principle of optimisation'],
      [/known chance of selection|hand-picked samples cannot give/, 'Principle of validity'],
    ];
    probe('Q19.sampling-principle', labels, (q, where) => judge(q, where, rules, labels));
  });

  it('sampling-method: the method each situation describes, multistage never offered beside a cluster situation', () => {
    const labels = ['Simple random sampling', 'Stratified sampling', 'Systematic sampling', 'Cluster sampling', 'Multistage sampling', 'Purposive sampling'];
    const rules: [RegExp, string][] = [
      [/mixes them in a drum|table of random numbers/, 'Simple random sampling'],
      [/from each year in proportion|from each group/, 'Stratified sampling'],
      [/every 20th household|every 50th packet/, 'Systematic sampling'],
      [/interviews every household in those villages|checks every voucher/, 'Cluster sampling'],
      [/then villages at random|then a few classes/, 'Multistage sampling'],
      [/thinks are typical|by judgement/, 'Purposive sampling'],
    ];
    probe('Q19.sampling-method', labels, (q, where) => {
      const want = judge(q, where, rules, labels);
      if (want === 'Cluster sampling') expect(q.options.map((o) => o.text), where).not.toContain('Multistage sampling');
      return want;
    });
  });

  it('tf-sampling: one statement of the asked verdict, judged by the examiner', () => {
    const TRUE = [
      'A sample survey is the only practical method when testing destroys the item tested.',
      'A parameter describes the population, while a statistic is worked out from a sample.',
      'In stratified sampling the population is split into groups that are alike within themselves, and a sample is drawn from every group.',
      'Non-sampling errors can occur in a census as well as in a sample survey.',
      'In simple random sampling without replacement, a unit once drawn cannot be drawn again.',
    ];
    const FALSE = [
      'A census is free from every kind of error.',
      'Making the sample larger removes the bias caused by a faulty method of selection.',
      'In cluster sampling a few units are drawn at random from every cluster.',
      'Sampling errors can be removed completely by careful collection and recording of the data.',
      'In purposive sampling every unit has a known chance of being selected.',
    ];
    probeStatements('Q19.tf-sampling', TRUE, FALSE);
  });

  const C = (n: number, r: number) => {
    let out = 1;
    for (let i = 1; i <= r; i++) out = (out * (n - r + i)) / i;
    return Math.round(out);
  };
  const P = (n: number, r: number) => {
    let out = 1;
    for (let i = 0; i < r; i++) out *= n - i;
    return out;
  };

  it('possible-samples: N^n in order with replacement, NCn without', () => {
    probe('Q19.possible-samples', ['with', 'without'], (q, where) => {
      const m = / has (\d+) \S+\. .+ sample of (\d+) \S+ (with|without) replacement/.exec(q.prompt.text);
      expect(m, where).not.toBeNull();
      const big = Number(m?.[1]);
      const n = Number(m?.[2]);
      const wr = m?.[3] === 'with';
      expect(q.conventions.join(' '), where).toMatch(wr ? /counted in the order drawn/ : /counted once whatever the order/);
      expectFigure(q, answerText(q), wr ? big ** n : C(big, n), where);
      expectFigure(q, keyText(q), wr ? C(big, n) : big ** n, where);
      expectSlip(q, wr ? 'Did not allow a unit' : 'Counted the order of drawing', P(big, n), where);
      expectSlip(q, 'Multiplied the number of units', big * n, where);
      // The unordered count with replacement is never offered.
      if (wr) expect(q.options.map((o) => num(o.text)), where).not.toContain(C(big + n - 1, n));
      return wr ? 'with' : 'without';
    });
  });

  // In a sample of 2 the ordered count equals the answer, so a sample of 2 reaches a learner only when
  // the equal-division slip NCn ÷ N is a whole number and makes up the third slip.
  it('samples-containing-unit: fix the unit, choose the rest from the others', () => {
    probe('Q19.samples-containing-unit', ['n 2', 'n 3', 'n 4', 'n 5'], (q, where) => {
      const m = /has (\d+) branches.+ picks (\d+) branches/.exec(q.prompt.text);
      const big = Number(m?.[1]);
      const n = Number(m?.[2]);
      expectFigure(q, answerText(q), C(big - 1, n - 1), where);
      expectFigure(q, keyText(q), C(big, n), where);
      expectSlip(q, 'Counted the samples that leave out', C(big - 1, n), where);
      expectSlip(q, 'Counted the order of the other branches', P(big - 1, n - 1), where);
      expectSlip(q, 'Chose the other branches from all of them', C(big, n - 1), where);
      const equal = slipText(q, 'Divided all the samples equally');
      if (equal !== undefined) {
        expect(C(big, n) % big, where).toBe(0);
        expectFigure(q, equal, C(big, n) / big, where);
      }
      return `n ${n}`;
    });
  });

  it('stratified-allocation: sample × stratum ÷ population, equal split as the key slip', () => {
    probe('Q19.stratified-allocation', ['3 strata', '4 strata'], (q, where) => {
      const n = num(/sample of ([\d,]+)/.exec(q.prompt.text)?.[1]);
      const sizes = rows(q).map((r) => num(r[1]));
      const N = sum(sizes);
      const name = /come from the (.+) stratum\?$/.exec(q.prompt.text)?.[1];
      const s = num(rows(q).find((r) => r[0] === name)?.[1]);
      expectFigure(q, answerText(q), (n * s) / N, where);
      expect(Number.isInteger((n * s) / N), where).toBe(true);
      expectFigure(q, keyText(q), n / sizes.length, where);
      expectSlip(q, 'Divided by the size of the other strata', (n * s) / (N - s), where);
      expectSlip(q, 'Divided the stratum size by the sample size', s / n, where);
      expectSlip(q, 'Took the sample size as a percentage', (s * n) / 100, where);
      return `${sizes.length} strata`;
    });
  });

  it('stratified-from-one-stratum: the same sampling fraction carried to the other stratum', () => {
    probe('Q19.stratified-from-one-stratum', ['3 strata', '4 strata'], (q, where) => {
      const m = /The (.+) stratum gives ([\d,]+) .+ does the (.+) stratum give\?$/.exec(q.prompt.text);
      const size = (nm: string | undefined) => num(rows(q).find((r) => r[0] === nm)?.[1]);
      const na = num(m?.[2]);
      const sa = size(m?.[1]);
      const sb = size(m?.[3]);
      const N = sum(rows(q).map((r) => num(r[1])));
      expectFigure(q, answerText(q), (na * sb) / sa, where);
      expect(Number.isInteger((na * sb) / sa), where).toBe(true);
      expectFigure(q, keyText(q), na, where);
      expectSlip(q, 'Turned the ratio', (na * sa) / sb, where);
      expectSlip(q, 'Gave the total sample', (na * N) / sa, where);
      expectSlip(q, 'Divided by the whole population', (na * sb) / N, where);
      // The slip names the given stratum, not a "first" one.
      for (const e of q.errors) expect(e.mistake, where).not.toMatch(/first stratum/);
      return `${rows(q).length} strata`;
    });
  });

  it('systematic-sample: start + (m − 1) × N ÷ n', () => {
    probe('Q19.systematic-sample', ['k 5', 'k 8', 'k 10', 'k 20', 'k 25', 'k 40', 'k 50'], (q, where) => {
      const m = /numbered 1 to ([\d,]+)\. A systematic sample of (\d+) .+ is number (\d+)\. What is the number of the (\d+)/.exec(q.prompt.text);
      const N = num(m?.[1]);
      const n = Number(m?.[2]);
      const r = Number(m?.[3]);
      const pos = Number(m?.[4]);
      const k = N / n;
      expect(Number.isInteger(k), where).toBe(true);
      expect(r, where).toBeLessThanOrEqual(k);
      expectFigure(q, answerText(q), r + (pos - 1) * k, where);
      expectFigure(q, keyText(q), r + pos * k, where);
      expectSlip(q, 'Left out the random start', pos * k, where);
      expectSlip(q, 'Started from number 1', 1 + (pos - 1) * k, where);
      expectSlip(q, 'Used the sample size as the interval', r + (pos - 1) * n, where);
      return `k ${k}`;
    });
  });
});

// ---------------------------------------------------------------- the answer's place among the options

/** Each template's answer is neither the smallest nor the largest option on at least a quarter of the seeds, and each named slip shows up. */
describe('Q19 probe: the answer is not always at one end of the options', () => {
  const cases: [string, string[]][] = [
    ['Q19.relative-frequency', ['Used the cumulative frequency up to the lower limit', 'Gave the class frequency itself', 'Found ']],
    ['Q19.pie-sector-value', ['Turned the angle into a percentage, then divided by 360']],
    ['Q19.samples-containing-unit', ['Divided all the samples equally']],
  ];
  for (const [id, slips] of cases) {
    it(id, () => {
      let middle = 0;
      const shown = new Map<string, number>();
      for (const seed of SEEDS) {
        const q = build(id, seed);
        const vals = q.options.map((o) => num(o.text));
        const a = num(answerText(q));
        if (a !== Math.min(...vals) && a !== Math.max(...vals)) middle += 1;
        for (const sl of slips) if (slipText(q, sl) !== undefined) shown.set(sl, (shown.get(sl) ?? 0) + 1);
      }
      expect(middle / SEEDS.length, id).toBeGreaterThanOrEqual(0.25);
      for (const sl of slips) expect(shown.get(sl) ?? 0, `${id}: slip "${sl}" never shown`).toBeGreaterThan(0);
    });
  }
});

describe('Q19 probe coverage', () => {
  it('probes every Q19 template', () => {
    expect([...probed].sort()).toEqual(templates.map((t) => t.id).sort());
  });
});
