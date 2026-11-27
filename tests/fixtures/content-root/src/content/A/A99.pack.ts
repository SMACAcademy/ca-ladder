import type { Card, Concept, Question, TopicPack } from '@/content/types';

const concepts: Concept[] = [
  { id: 'c1', title: 'First idea', oneLiner: 'The first idea in this fixture topic.', links: ['c2'] },
  { id: 'c2', title: 'Second idea', oneLiner: 'The second idea in this fixture topic.', links: [] },
  { id: 'c3', title: 'Third idea', oneLiner: 'The third idea in this fixture topic.', links: [] },
  { id: 'c4', title: 'Fourth idea', oneLiner: 'The fourth idea in this fixture topic.', links: [] },
  { id: 'c5', title: 'Fifth idea', oneLiner: 'The fifth idea in this fixture topic.', links: [] },
];

const cards: Card[] = Array.from({ length: 12 }, (_, i) => ({
  id: `A99.card-${String(i + 1).padStart(2, '0')}`,
  conceptId: `c${(i % 5) + 1}`,
  front: `Front of card ${i + 1}`,
  back: `Back of card ${i + 1}`,
  example: `Example for card ${i + 1}`,
  usualMistake: `Usual mistake for card ${i + 1}`,
}));

const handwritten: Question[] = [
  {
    id: 'hw:A99:01',
    templateId: 'hw',
    topicId: 'A99',
    conceptId: 'c1',
    kind: 'tf',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'The fixture topic has five concepts.' },
    conventions: [],
    hints: ['Count the concepts.'],
    working: [{ title: 'Count', text: 'There are five concepts.' }],
    explanation: 'The fixture lists five concepts.',
    answer: true,
    reason: 'Five concepts are listed.',
    errors: [],
  },
];

export const pack: TopicPack = {
  topic: {
    id: 'A99',
    courseId: 'A',
    unitId: 'A99U1',
    unitTitle: 'Fixture unit',
    title: 'Fixture topic',
    summary: 'A minimal valid pack used by the catalogue tests.',
    order: 99,
  },
  concepts,
  lesson: [
    { type: 'text', md: 'Start with the first idea.' },
    { type: 'example', title: 'A small example', md: 'Work through one case.' },
    { type: 'steps', title: 'Steps', steps: [{ title: 'Look', md: 'Read the question.' }] },
    { type: 'table', table: { head: ['Item', 'Value'], rows: [['One', '1']] } },
    { type: 'check', question: handwritten[0] as Question },
    { type: 'why', md: 'This matters because it keeps records consistent.' },
  ],
  cards,
  handwritten,
  ladder: [
    { id: 'A99.L01', kind: 'lesson', title: 'Lesson', count: 0, passMark: 1, source: {} },
    { id: 'A99.L02', kind: 'cards', title: 'Cards', count: 0, passMark: 1, source: {} },
    {
      id: 'A99.L03',
      kind: 'recognition',
      title: 'Recognition',
      count: 5,
      passMark: 0.8,
      source: { templateIds: ['A99.simple-tf'], handwrittenIds: ['hw:A99:01'] },
    },
  ],
  glossary: [{ term: 'Fixture', definition: 'A fixed setup used in tests.' }],
};
