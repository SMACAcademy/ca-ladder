import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  checkPins,
  computeHashes,
  diffHashes,
  loadAllTemplates,
  parseKey,
  templateHash,
} from '../../../scripts/content-hash';
import { mcqSample } from '@/generators/samples/mcq.sample';

const PINNED = fileURLToPath(new URL('../../../src/generated/content-hash.json', import.meta.url));

function readPinned(): Record<string, string> {
  if (!existsSync(PINNED)) expect.fail('src/generated/content-hash.json is missing; run content:hash');
  return JSON.parse(readFileSync(PINNED, 'utf8')) as Record<string, string>;
}

describe('templateHash', () => {
  it('templateHash is stable across runs', () => {
    expect(templateHash(mcqSample)).toBe(templateHash(mcqSample));
    expect(templateHash(mcqSample)).toMatch(/^[0-9a-f]{64}$/);
  });

  it('changes when the generated content changes', () => {
    const edited = {
      ...mcqSample,
      generate: (...args: Parameters<typeof mcqSample.generate>) => {
        const q = mcqSample.generate(...args);
        return q === null ? null : { ...q, explanation: `${q.explanation} Extra.` };
      },
    };
    expect(templateHash(edited)).not.toBe(templateHash(mcqSample));
  });

  it('keys hashes by id and version', () => {
    const hashes = computeHashes([mcqSample]);
    expect(Object.keys(hashes)).toEqual([`${mcqSample.id}@${mcqSample.version}`]);
  });
});

describe('diffHashes', () => {
  it('diffHashes reports changed ids', () => {
    const prev = { 'A.one@1': 'aaa', 'A.two@1': 'bbb', 'A.three@1': 'ccc' };
    const next = { 'A.one@1': 'aaa', 'A.two@1': 'xxx', 'A.four@1': 'ddd' };
    expect(diffHashes(prev, next)).toEqual({
      changed: ['A.two@1'],
      added: ['A.four@1'],
      removed: ['A.three@1'],
    });
  });
});

describe('checkPins', () => {
  const pinned = { 'T.a@1': 'h1', 'T.b@1': 'h2' };

  it('passes when every pinned hash matches', () => {
    expect(checkPins(pinned, { ...pinned, 'T.c@1': 'h3' })).toEqual([]);
  });

  it('reports a changed hash with the exact message', () => {
    expect(checkPins(pinned, { 'T.a@1': 'other', 'T.b@1': 'h2' })).toEqual([
      'content changed for T.a; bump version and run content:hash',
    ]);
  });

  it('fails when a pinned key vanishes without a higher version', () => {
    expect(checkPins(pinned, { 'T.a@1': 'h1' })).toHaveLength(1);
    expect(checkPins(pinned, { 'T.a@1': 'h1', 'T.b@0': 'x' })).toHaveLength(1);
  });

  it('allows a pinned key to vanish when a higher version of the same id exists', () => {
    expect(checkPins(pinned, { 'T.a@1': 'h1', 'T.b@2': 'new' })).toEqual([]);
  });

  it('fails on an empty pin', () => {
    expect(checkPins({}, { 'T.a@1': 'h1' })).toEqual(['no pinned hashes; run content:hash']);
  });
});

describe('computeHashes', () => {
  it('throws on a duplicate id and version', () => {
    expect(() => computeHashes([mcqSample, mcqSample])).toThrow(/Duplicate template sample.mcq@1/);
  });
});

describe('released content', () => {
  it('released content hash matches', async () => {
    const pinned = readPinned();
    const current = computeHashes(await loadAllTemplates());
    const failures = checkPins(pinned, current);
    if (failures.length > 0) expect.fail(failures.join('\n'));
    // Every template of every topic is built and hashed, which takes over 30 s on a busy machine.
  }, 180_000);

  it('pins at most one version of each template', () => {
    const ids = Object.keys(readPinned()).map((k) => parseKey(k).id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
