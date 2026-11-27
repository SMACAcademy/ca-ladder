import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { packOutline } from '@/content/outlineWire';
import type { GeneratedOutline } from '@/content/types';
import { generateCatalogue } from '../../../scripts/catalogue';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));
const COMMITTED = join(ROOT, 'src', 'generated');

let out: string;

beforeEach(() => {
  out = mkdtempSync(join(tmpdir(), 'catalogue-fresh-'));
});

afterEach(() => {
  rmSync(out, { recursive: true, force: true });
});

const topicFiles = (dir: string) => readdirSync(join(dir, 'topics')).sort();
const topicList = (dir: string) => /export const allTopicIds: string\[\] = (\[.*\]);/.exec(readFileSync(join(dir, 'catalogue.ts'), 'utf8'))?.[1];

describe('catalogue', () => {
  it('catalogue is fresh', async () => {
    await generateCatalogue(ROOT, out);

    // The committed outline is what the packs and generators build today: run `npm run catalogue` if not.
    const fresh: unknown = JSON.parse(readFileSync(join(out, 'outline.json'), 'utf8'));
    const committed = JSON.parse(readFileSync(join(COMMITTED, 'outline.json'), 'utf8')) as GeneratedOutline;
    expect(fresh).toEqual(committed);

    // The file the app serves is the generated outline, packed.
    expect(readFileSync(join(ROOT, 'public', 'outline.2.json'), 'utf8')).toBe(`${JSON.stringify(packOutline(committed))}\n`);

    // The same topics, in the same order, each with its module.
    expect(topicList(out)).toBeDefined();
    expect(topicList(out)).toBe(topicList(COMMITTED));
    expect(topicFiles(out)).toEqual(topicFiles(COMMITTED));
  }, 60_000);
});
