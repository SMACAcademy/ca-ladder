/**
 * Writes the objective questions of the guide topics without their answers, for a reader who has not seen them, and
 * afterwards compares the reader's answers with the marked ones.
 *
 *     npx tsx scripts/blind-test.ts write <folder>       one <paper>.txt per paper and key.json
 *     npx tsx scripts/blind-test.ts compare <folder>     reads every *.answers.txt ("B01.q01 b", one a line)
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { buildQuestion, type Template } from '../src/generators/api';

const PAPERS = ['B', 'C', 'T', 'G', 'K', 'U', 'F', 'S', 'R', 'M', 'V', 'D', 'X', 'I'];
const SEED = 7;
type Item = { text: string; answer: string };
type Prompt = { text: string; tables?: { head: string[]; rows: string[][] }[] };

const [mode, folder] = process.argv.slice(2);
if ((mode !== 'write' && mode !== 'compare') || !folder) throw new Error('Usage: blind-test.ts write|compare <folder>');

const shown = (p: Prompt): string =>
  [p.text, ...(p.tables ?? []).map((t) => [t.head, ...t.rows].map((r) => r.join(' | ')).join('\n'))].join('\n');

if (mode === 'write') {
  const key: Record<string, Item> = {};
  for (const paper of PAPERS) {
    const out: string[] = [];
    const dir = join(process.cwd(), 'src/content', paper);
    for (const f of readdirSync(dir).filter((n) => n.endsWith('.pack.ts')).sort()) {
      const { templates } = (await import(pathToFileURL(join(dir, f)).href)) as { templates: Template[] };
      for (const t of templates) {
        const q = buildQuestion(t, SEED).question;
        const options = (o: { id: string; text: string }[]) => o.map((x) => `   ${x.id}) ${x.text}`).join('\n');
        const add = (id: string, text: string, answer: string) => { key[id] = { text, answer }; out.push(`[${id}] ${text}`); };
        const notes = q.conventions.length > 0 ? `\n   (${q.conventions.join(' ')})` : '';
        if (q.kind === 'mcq') add(t.id, `${shown(q.prompt as Prompt)}${notes}\n${options(q.options)}`, q.answer);
        else if (q.kind === 'tf') add(t.id, `${shown(q.prompt as Prompt)}${notes}`, q.answer ? 'true' : 'false');
        else if (q.kind === 'set') {
          out.push(`CASE ${t.id}: ${shown(q.prompt as Prompt)}${notes}`);
          q.items.forEach((item, i) => {
            if (item.kind === 'mcq') add(`${t.id}#${i + 1}`, `${shown(item.prompt as Prompt)}\n${options(item.options)}`, item.answer);
          });
        }
      }
    }
    writeFileSync(join(folder, `${paper}.txt`), out.join('\n\n'), 'utf8');
    console.log(paper, out.length, 'blocks', out.join(' ').split(/\s+/).length, 'words');
  }
  writeFileSync(join(folder, 'key.json'), JSON.stringify(key), 'utf8');
  console.log(Object.keys(key).length, 'answers in the key');
} else {
  const key = JSON.parse(readFileSync(join(folder, 'key.json'), 'utf8')) as Record<string, Item>;
  const given = new Map<string, string>();
  for (const f of readdirSync(folder).filter((n) => n.endsWith('.answers.txt')))
    for (const line of readFileSync(join(folder, f), 'utf8').split('\n')) {
      const m = /^\[?([A-Z]\d\d\.q\d+(?:#\d+)?)\]?\s+(a|b|c|d|true|false)\b\s*(.*)$/i.exec(line.trim());
      if (m) given.set(m[1]!, `${m[2]!.toLowerCase()} ${m[3]!}`);
    }
  let same = 0;
  for (const [id, item] of Object.entries(key)) {
    const g = given.get(id);
    if (g === undefined) continue;
    if (g.split(' ')[0] === item.answer) { same++; if (g.trim().includes(' ')) console.log(`note ${id}: ${g}`); }
    else console.log(`\nDIFFERS ${id}: reader ${g} · marked ${item.answer}\n${item.text}`);
  }
  console.log(`\n${given.size} answered of ${Object.keys(key).length}, ${same} agree`);
}
