import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { packOutline, unpackOutline, type WireOutline } from '@/content/outlineWire';
import type { GeneratedOutline, LevelKind, Outline } from '@/content/types';

const fileOf = (path: string) => fileURLToPath(new URL(`../../../${path}`, import.meta.url));
const generated = JSON.parse(readFileSync(fileOf('src/generated/outline.json'), 'utf8')) as GeneratedOutline;
const servedText = readFileSync(fileOf('public/outline.2.json'), 'utf8');
const served = JSON.parse(servedText) as WireOutline;
const topics = generated.courses.flatMap((c) => c.units.flatMap((u) => u.topics));

/** Ladder of every kind, so a kind missing from the short form fails here and not on a screen. */
const KINDS: LevelKind[] = ['lesson', 'cards', 'recognition', 'practice', 'guided', 'medium', 'complex', 'mixed', 'challenge', 'lookback', 'long'];

function oneTopic(concepts: { id: string; title: string }[]): Outline {
  return {
    generatedAt: 'content-test',
    courses: [
      {
        id: 'A',
        title: 'Accounting',
        units: [
          {
            id: 'A-U1',
            title: 'Unit',
            topics: [
              {
                id: 'A09',
                title: 'Topic',
                order: 9,
                levels: KINDS.map((kind, i) => ({ id: `A09.L${String(i + 1).padStart(2, '0')}`, kind, title: `Level ${i + 1}` })),
                concepts,
                counts: { concepts: concepts.length, cards: 12, handwritten: 3, templates: 4 },
              },
            ],
          },
        ],
      },
    ],
  };
}

describe('outline wire form', () => {
  it('gives back every field a screen reads, for the real outline', () => {
    const withoutSummaries = {
      ...generated,
      courses: generated.courses.map((c) => ({
        ...c,
        units: c.units.map((u) => ({ ...u, topics: u.topics.map(({ summary: _summary, ...topic }) => topic) })),
      })),
    };
    expect(unpackOutline(served)).toEqual(withoutSummaries);
  });

  it('keeps every level kind and a concept id out of the usual pattern', () => {
    const outline = oneTopic([
      { id: 'c1', title: 'First' },
      { id: 'special', title: 'Second' },
    ]);
    expect(unpackOutline(JSON.parse(JSON.stringify(packOutline(outline))))).toEqual(outline);
  });

  it('refuses any other form of the file', () => {
    for (const data of [null, 'text', { generatedAt: 'old', courses: [] }, { format: 1, courses: [] }]) {
      expect(() => unpackOutline(data)).toThrow('expected form');
    }
  });
});

describe('outline wire form: damaged ladders', () => {
  const damaged = (kinds: string) => {
    const wire = JSON.parse(JSON.stringify(packOutline(oneTopic([{ id: 'c1', title: 'First' }])))) as WireOutline;
    wire.courses[0]!.units[0]!.topics[0]![3] = kinds;
    return wire;
  };

  it('refuses an unknown kind letter', () => {
    expect(() => unpackOutline(damaged('l?krpgmxycbw'.slice(0, 11)))).toThrow('expected form');
  });

  it('refuses fewer kinds than levels', () => {
    expect(() => unpackOutline(damaged('lk'))).toThrow('expected form');
  });
});

describe('what the app shell carries per topic', () => {
  it('serves the outline without any summary', () => {
    for (const topic of topics) expect(servedText).not.toContain(topic.summary);
  });

  it('serves the outline in fewer than 750 bytes per topic', () => {
    expect(Buffer.byteLength(servedText) / topics.length).toBeLessThan(750);
  });
});
