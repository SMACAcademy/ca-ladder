import { levelId } from './pack';
import type { LevelKind, Outline } from './types';

/**
 * The form of public/outline.2.json. Every device precaches this file, so each topic's share of it
 * counts against the app shell's budget. A topic is one tuple without the keys, and without what can
 * be worked out again: level ids follow from their position (the schema requires it), concept ids
 * usually do, and the concept count is the length of the list. `unpackOutline` gives back the full
 * shape, so screens never see this form.
 */
export const OUTLINE_FORMAT = 2;

const KIND_LETTERS: Record<LevelKind, string> = {
  lesson: 'l',
  cards: 'k',
  recognition: 'r',
  practice: 'p',
  guided: 'g',
  medium: 'm',
  complex: 'x',
  mixed: 'y',
  challenge: 'c',
  lookback: 'b',
  long: 'w',
};

const KINDS = new Map(Object.entries(KIND_LETTERS).map(([kind, letter]) => [letter, kind as LevelKind]));

/** A concept's title, or `[id, title]` when its id is not the usual `c<position>`. */
type WireConcept = string | [id: string, title: string];

type WireTopic = [
  id: string,
  title: string,
  order: number,
  /** One letter per level (`KIND_LETTERS`). */
  kinds: string,
  levelTitles: string[],
  concepts: WireConcept[],
  counts: [cards: number, handwritten: number, templates: number],
];

export interface WireOutline {
  format: typeof OUTLINE_FORMAT;
  generatedAt: string;
  courses: (Omit<Outline['courses'][number], 'units'> & {
    units: (Omit<Outline['courses'][number]['units'][number], 'topics'> & { topics: WireTopic[] })[];
  })[];
}

const conceptId = (position: number) => `c${position + 1}`;

function kindOf(letter: string): LevelKind {
  const kind = KINDS.get(letter);
  if (!kind) throw new Error('The topic outline is not in the expected form.');
  return kind;
}

export function packOutline(outline: Outline): WireOutline {
  return {
    format: OUTLINE_FORMAT,
    generatedAt: outline.generatedAt,
    courses: outline.courses.map((course) => ({
      ...course,
      units: course.units.map((unit) => ({
        id: unit.id,
        title: unit.title,
        topics: unit.topics.map((t) => [
          t.id,
          t.title,
          t.order,
          t.levels.map((l) => KIND_LETTERS[l.kind]).join(''),
          t.levels.map((l) => l.title),
          t.concepts.map((c, i) => (c.id === conceptId(i) ? c.title : [c.id, c.title])),
          [t.counts.cards, t.counts.handwritten, t.counts.templates],
        ]),
      })),
    })),
  };
}

/** The outline a screen uses. Throws on any other form of the file, or a level with no known kind, so the app offers Try again rather than failing later. */
export function unpackOutline(data: unknown): Outline {
  const wire = data as WireOutline | null;
  if (wire?.format !== OUTLINE_FORMAT) throw new Error('The topic outline is not in the expected form.');
  return {
    generatedAt: wire.generatedAt,
    courses: wire.courses.map((course) => ({
      ...course,
      units: course.units.map((unit) => ({
        id: unit.id,
        title: unit.title,
        topics: unit.topics.map(([id, title, order, kinds, levelTitles, concepts, [cards, handwritten, templates]]) => ({
          id,
          title,
          order,
          levels: levelTitles.map((levelTitle, i) => ({ id: levelId(id, i + 1), kind: kindOf(kinds.charAt(i)), title: levelTitle })),
          concepts: concepts.map((c, i) => (typeof c === 'string' ? { id: conceptId(i), title: c } : { id: c[0], title: c[1] })),
          counts: { concepts: concepts.length, cards, handwritten, templates },
        })),
      })),
    })),
  };
}
