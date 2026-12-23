/**
 * Looks through many draws of every sum in the guide topics (CA Intermediate and CA Final) for options that are legal
 * but poor: a negative or nil option beside a positive answer, an option too near the answer to tell apart, a draw
 * that fails its own check. `check-guide.ts` finds what is broken; this finds what only some draws spoil.
 *
 *     npx tsx scripts/sweep-draws.ts M06 M07        (all guide topics when none is named)
 *     npx tsx scripts/sweep-draws.ts R M            (whole papers: run several side by side to finish sooner)
 */
import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildQuestion, type Template } from '../src/generators/api';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const PAPERS = ['B', 'C', 'T', 'G', 'K', 'U', 'F', 'S', 'R', 'M', 'V', 'D', 'X', 'I'];
const SEEDS = 500;
/** An option nearer the answer than this share of it is a trap in the arithmetic, not in the rule. */
const NEAR = 0.002;

/** The first figure of an option, or null when it is not a figure. */
const figure = (text: string): number | null => {
  const m = /-?\s?(?:₹\s?)?-?[\d,]+(?:\.\d+)?/.exec(text.replace(/−/g, '-'));
  return m ? Number(m[0].replace(/[₹,\s]/g, '')) : null;
};

const named = process.argv.slice(2);
const papers = named.length > 0 ? named.filter((n) => n.length === 1) : PAPERS;
const ids = named.filter((n) => n.length > 1).concat(papers.flatMap((p) => {
  const dir = join(ROOT, 'src/content', p);
  return existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.pack.ts')).map((f) => f.slice(0, 3)) : [];
}));

let found = 0;
let looked = 0;
let compared = 0;
for (const id of ids) {
  const { templates } = (await import(pathToFileURL(join(ROOT, 'src/content', id[0]!, `${id}.pack.ts`)).href)) as { templates: Template[] };
  for (const t of templates) {
    if (t.kind !== 'mcq' || (t as { fixed?: boolean }).fixed) continue;
    const count = { negative: 0, nil: 0, near: 0, 'fails its check': 0 };
    const example: Partial<Record<keyof typeof count, string>> = {};
    for (let seed = 1; seed <= SEEDS; seed++) {
      const q = buildQuestion(t, seed).question;
      if (q.kind !== 'mcq') continue;
      looked++;
      const texts = q.options.map((o) => o.text);
      const at = q.options.findIndex((o) => o.id === q.answer);
      const values = texts.map(figure);
      const right = values[at];
      const note = (k: keyof typeof count) => { count[k]++; example[k] ??= `seed ${seed}: ${texts.join(' | ')} (right: ${texts[at]})`; };
      if (!t.verify(q)) note('fails its check');
      if (right === null || right === undefined) continue;
      compared++;
      const wrong = values.filter((v, i): v is number => i !== at && v !== null);
      if (right >= 0 && wrong.some((v) => v < 0 && v !== -right)) note('negative');
      if (right !== 0 && wrong.some((v) => v === 0)) note('nil');
      if (right !== 0 && wrong.some((v) => Math.abs(v - right) < Math.abs(right) * NEAR)) note('near');
    }
    for (const k of Object.keys(count) as (keyof typeof count)[]) {
      if (count[k] === 0) continue;
      found++;
      console.log(`${t.id} ${k} ${((100 * count[k]) / SEEDS).toFixed(1)}% · ${example[k]}`);
    }
  }
}
console.log(`${ids.length} topic(s), ${looked} draws built, ${compared} compared, ${found} finding(s).`);
