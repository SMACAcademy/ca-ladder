import type { TopicPack } from '@/content/types';

export interface SheetSection {
  conceptId: string;
  title: string;
  items: { rule: string; detail: string; example: string; watchOut: string }[];
}

/**
 * A topic's cards laid out for revision: one section per concept in pack order (concepts with no card
 * are left out), each card as a rule with its detail, example and "watch out" line, then the glossary.
 * A card whose concept is not listed still appears, in a section after the others.
 */
export function quickSheet(pack: TopicPack): { title: string; sections: SheetSection[]; glossary: TopicPack['glossary'] } {
  const sections = new Map<string, SheetSection>(pack.concepts.map((c) => [c.id, { conceptId: c.id, title: c.title, items: [] }]));
  for (const card of pack.cards) {
    let section = sections.get(card.conceptId);
    if (!section) {
      section = { conceptId: card.conceptId, title: 'Other rules', items: [] };
      sections.set(card.conceptId, section);
    }
    section.items.push({ rule: card.front, detail: card.back, example: card.example, watchOut: card.usualMistake });
  }
  return {
    title: pack.topic.title,
    sections: [...sections.values()].filter((s) => s.items.length > 0),
    glossary: pack.glossary,
  };
}
