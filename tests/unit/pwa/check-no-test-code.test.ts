import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { findTestCode } from '../../../scripts/check-no-test-code.mjs';

describe('findTestCode', () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'no-test-code-'));
    await mkdir(join(dir, '_next'));
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('finds nothing in a clean export', async () => {
    await writeFile(join(dir, 'index.html'), '<p>Hi</p>');
    await writeFile(join(dir, '_next', 'a.js'), 'window.x=1');
    expect(await findTestCode(dir)).toEqual([]);
  });

  it('reports each test-only name with its file', async () => {
    await writeFile(join(dir, '_next', 'a.js'), 'window.__fl={seedLearner:1}');
    await writeFile(join(dir, '_next', 'b.js'), 'failNextWrite()');
    const found = await findTestCode(dir);
    expect(found).toEqual(
      expect.arrayContaining([
        { file: '_next/a.js', name: '__fl' },
        { file: '_next/a.js', name: 'seedLearner' },
        { file: '_next/b.js', name: 'failNextWrite' },
      ]),
    );
    expect(found).toHaveLength(3);
  });

  it('reports the URL test switches __noidb and __sw', async () => {
    await writeFile(join(dir, '_next', 'c.js'), 'new URLSearchParams(s).get("__noidb")');
    await writeFile(join(dir, '_next', 'd.js'), 'new URLSearchParams(s).get("__sw")');
    expect(await findTestCode(dir)).toEqual(
      expect.arrayContaining([
        { file: '_next/c.js', name: '__noidb' },
        { file: '_next/d.js', name: '__sw' },
      ]),
    );
  });
});
