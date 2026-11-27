import { describe, expect, it } from 'vitest';
import type { Card, TopicPack } from '@/content/types';
import { quickSheet } from '@/ui/sheet/sheetModel';

const card = (id: string, conceptId: string): Card => ({
  id,
  conceptId,
  front: `rule ${id}`,
  back: `detail ${id}`,
  example: `example ${id}`,
  usualMistake: `mistake ${id}`,
});

const pack = {
  topic: { title: 'Sample topic' },
  concepts: [
    { id: 'c1', title: 'First' },
    { id: 'c2', title: 'Second' },
    { id: 'c3', title: 'Third, no cards' },
  ],
  // Cards are not in concept order, on purpose.
  cards: [card('t.card-01', 'c2'), card('t.card-02', 'c1'), card('t.card-03', 'c2'), card('t.card-04', 'c1')],
  glossary: [{ term: 'Term', definition: 'Meaning' }],
} as unknown as TopicPack;

describe('quickSheet', () => {
  it('sheet groups cards by concept in pack order', () => {
    const sheet = quickSheet(pack);
    expect(sheet.title).toBe('Sample topic');
    expect(sheet.sections.map((s) => [s.conceptId, s.title])).toEqual([
      ['c1', 'First'],
      ['c2', 'Second'],
    ]);
    expect(sheet.sections[0]!.items.map((i) => i.rule)).toEqual(['rule t.card-02', 'rule t.card-04']);
    expect(sheet.sections[1]!.items[0]).toEqual({
      rule: 'rule t.card-01',
      detail: 'detail t.card-01',
      example: 'example t.card-01',
      watchOut: 'mistake t.card-01',
    });
    expect(sheet.glossary).toEqual(pack.glossary);
  });

  it('every card appears once', () => {
    const sheet = quickSheet(pack);
    const rules = sheet.sections.flatMap((s) => s.items.map((i) => i.rule));
    expect(rules.sort()).toEqual(pack.cards.map((c) => c.front).sort());
  });

  it('keeps a card whose concept is not listed, in a final section', () => {
    const odd = { ...pack, cards: [...pack.cards, card('t.card-05', 'zz')] } as unknown as TopicPack;
    const sheet = quickSheet(odd);
    expect(sheet.sections.flatMap((s) => s.items)).toHaveLength(5);
    expect(sheet.sections.at(-1)!.conceptId).toBe('zz');
    expect(sheet.sections.at(-1)!.title).toBe('Other rules');
  });
});
