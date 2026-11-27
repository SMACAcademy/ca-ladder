import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { auditPaths, denylistRequired } from '../../../scripts/audit-originality';

/** A throwaway root holding the given files. */
function root(files: Record<string, string>): string {
  const dir = mkdtempSync(join(tmpdir(), 'audit-'));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(join(dir, path, '..'), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
  return dir;
}

describe('originality audit', () => {
  const licence = 'The name(s) of the Copyright Holder(s) or the Author(s) of the Font Software';

  it('flags a source reference in learner-facing files', () => {
    const dir = root({ 'public/notes.txt': licence });
    expect(auditPaths(['public/notes.txt'], [], { root: dir })).toEqual([{ file: 'public/notes.txt', category: 'generic' }]);
  });

  it('leaves the font licence text alone, but still checks it against the denylist', () => {
    const dir = root({ 'public/fonts/OFL.txt': `${licence}\nSome Listed Term` });
    expect(auditPaths(['public/fonts/OFL.txt'], [], { root: dir })).toEqual([]);
    expect(auditPaths(['public/fonts/OFL.txt'], ['some listed term'], { root: dir })).toEqual([
      { file: 'public/fonts/OFL.txt', category: 'denylist' },
    ]);
  });
});

describe('denylistRequired', () => {
  it('requires the denylist with --require-denylist or in CI', () => {
    expect(denylistRequired(['--require-denylist'], {})).toBe(true);
    expect(denylistRequired([], { CI: 'true' })).toBe(true);
    expect(denylistRequired([], {})).toBe(false);
  });

  it('never requires it with --denylist-optional, the run inside npm run check', () => {
    expect(denylistRequired(['--denylist-optional'], { CI: 'true' })).toBe(false);
    expect(denylistRequired(['--denylist-optional', '--require-denylist'], {})).toBe(false);
  });
});
