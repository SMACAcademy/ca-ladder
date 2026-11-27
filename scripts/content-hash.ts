/**
 * Content hash pin. Every released template version is hashed over the questions it builds for
 * seeds 1..50 and the result is stored in src/generated/content-hash.json. A test fails when a
 * pinned template changes without a version bump, so released questions never change silently.
 *
 * Run with `npm run content:hash` after bumping a template version or adding a template.
 */
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildQuestion, type Template } from '../src/generators/api';
import { allTopicIds, catalogue } from '../src/generated/catalogue';

export const HASH_SEEDS = 50;

/** JSON with object keys sorted at every depth, so the text does not depend on key insertion order. */
export function stableStringify(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) return v;
    const sorted: Record<string, unknown> = {};
    for (const k of Object.keys(v).sort()) sorted[k] = (v as Record<string, unknown>)[k];
    return sorted;
  });
}

/** sha256 of the sorted-key JSON of the questions built for seeds 1..50. */
export function templateHash(t: Template): string {
  const questions: unknown[] = [];
  for (let seed = 1; seed <= HASH_SEEDS; seed++) questions.push(buildQuestion(t, seed).question);
  return createHash('sha256').update(stableStringify(questions)).digest('hex');
}

/** Hashes keyed by `${id}@${version}`, in sorted key order. */
export function computeHashes(templates: Template[]): Record<string, string> {
  const seen = new Set<string>();
  const entries = templates.map((t) => {
    const key = `${t.id}@${t.version}`;
    if (seen.has(key)) throw new Error(`Duplicate template ${key}`);
    seen.add(key);
    return [key, templateHash(t)] as const;
  });
  entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return Object.fromEntries(entries);
}

export function diffHashes(
  prev: Record<string, string>,
  next: Record<string, string>,
): { changed: string[]; added: string[]; removed: string[] } {
  const changed = Object.keys(next).filter((k) => k in prev && prev[k] !== next[k]);
  const added = Object.keys(next).filter((k) => !(k in prev));
  const removed = Object.keys(prev).filter((k) => !(k in next));
  return { changed: changed.sort(), added: added.sort(), removed: removed.sort() };
}

export function parseKey(key: string): { id: string; version: number } {
  const at = key.lastIndexOf('@');
  return { id: key.slice(0, at), version: Number(key.slice(at + 1)) };
}

/**
 * Failures of the released-content pin: an empty pin, a pinned hash that changed, or a pinned key
 * that vanished without a higher version of the same template. Empty list means the pin holds.
 */
export function checkPins(pinned: Record<string, string>, current: Record<string, string>): string[] {
  if (Object.keys(pinned).length === 0) return ['no pinned hashes; run content:hash'];
  const versions = Object.keys(current).map(parseKey);
  const failures: string[] = [];
  for (const [key, hash] of Object.entries(pinned)) {
    const { id, version } = parseKey(key);
    if (key in current) {
      if (current[key] !== hash) failures.push(`content changed for ${id}; bump version and run content:hash`);
    } else if (!versions.some((c) => c.id === id && c.version > version)) {
      failures.push(`released template ${id}@${version} disappeared; keep it or bump its version`);
    }
  }
  return failures;
}

/** Templates of the given topics (default: every topic in the catalogue), in catalogue order. */
export async function loadTemplates(topicIds: string[] = allTopicIds): Promise<Template[]> {
  const loaded: Template[] = [];
  for (const id of topicIds) {
    const entry = catalogue[id];
    if (entry === undefined) throw new Error(`Unknown topic ${id}`);
    loaded.push(...(await entry.templates()).templates);
  }
  return loaded;
}

export function loadAllTemplates(): Promise<Template[]> {
  return loadTemplates(allTopicIds);
}

const invokedDirectly =
  process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url));

if (invokedDirectly) {
  const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
  const out = join(root, 'src', 'generated', 'content-hash.json');
  const started = Date.now();
  loadAllTemplates().then(
    (templates) => {
      const hashes = computeHashes(templates);
      writeFileSync(out, `${JSON.stringify(hashes, null, 2)}\n`, 'utf8');
      console.log(
        `Content hash written: ${Object.keys(hashes).length} template(s) in ${Date.now() - started} ms`,
      );
    },
    (e: unknown) => {
      console.error(e instanceof Error ? e.message : e);
      process.exitCode = 1;
    },
  );
}
