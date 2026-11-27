/**
 * Q18 Blood relations: the topic pack (concepts, lesson, cards, hand-written questions, ladder and
 * glossary). Paper 3 is MCQ-only, so every question here is a four-option MCQ whose wrong options
 * are named slips. Every relation in a question is stated in words; the one family tree is in the
 * lesson, as teaching, and no question needs it.
 */
import { cardsLevel, definePack, lessonLevel, questionLevel } from '../pack';
import type { Card, Concept, LessonBlock, McqQuestion, OptionId, Question } from '../types';

const T = 'Q18';
const HW = 'hw';

// ---------------------------------------------------------------- concepts

const concepts: Concept[] = [
  {
    id: 'c1',
    title: 'Relation words',
    oneLiner: 'Each relation word names one path through a family: paternal is the father’s side, maternal the mother’s, and an in-law word comes through a marriage.',
    links: ['c2', 'c5'],
  },
  {
    id: 'c2',
    title: 'Chains of relations',
    oneLiner: '“A is the father of B” says what A is to B; join the links one at a time, from the person asked about.',
    links: ['c1', 'c4', 'c7'],
  },
  {
    id: 'c3',
    title: 'Pointing to a photograph',
    oneLiner: 'In a pointing statement “my” is the speaker; work the phrase outwards from the speaker, and let “only” fix who is meant.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c4',
    title: 'Coded relations',
    oneLiner: 'Decode each symbol into a relation with the left-hand letter as its subject, then join the links as in a chain.',
    links: ['c2'],
  },
  {
    id: 'c5',
    title: 'Relations through marriage',
    oneLiner: 'A husband’s or wife’s relatives, and a relative’s husband or wife, take the in-law words: father-in-law, son-in-law, brother-in-law and the rest.',
    links: ['c1', 'c2'],
  },
  {
    id: 'c6',
    title: 'What the statements fix',
    oneLiner: 'A relation word fixes its subject’s sex; marriages and a child’s other parent fix more; when the answer still depends on an unknown sex, it cannot be determined.',
    links: ['c2', 'c7'],
  },
  {
    id: 'c7',
    title: 'Family puzzles',
    oneLiner: 'Place the members in generations, pair husbands and wives through their children, then read any relation off the arrangement.',
    links: ['c2', 'c6'],
  },
];

// ---------------------------------------------------------------- lesson

/** The story's family, three generations. */
const TREE = {
  grandfather: 'Hari',
  grandmother: 'Kamala',
  son: 'Mohan',
  sonWife: 'Asha',
  daughter: 'Meena',
  daughterHusband: 'Dev',
  grandson: 'Kabir',
  granddaughter: 'Ritu',
};

/** A three-generation family tree: lines down from a couple to their children, a double line for a marriage. */
function treeDiagram(): string {
  const t = TREE;
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 230">',
    '<g fill="none" stroke="currentColor" stroke-width="1.5">',
    // generation 1 couple
    '<line x1="128" y1="30" x2="212" y2="30"/><line x1="128" y1="34" x2="212" y2="34"/>',
    '<line x1="170" y1="34" x2="170" y2="62"/><line x1="70" y1="62" x2="270" y2="62"/>',
    '<line x1="70" y1="62" x2="70" y2="92"/><line x1="270" y1="62" x2="270" y2="92"/>',
    // generation 2 couples
    '<line x1="96" y1="104" x2="124" y2="104"/><line x1="96" y1="108" x2="124" y2="108"/>',
    '<line x1="216" y1="104" x2="244" y2="104"/><line x1="216" y1="108" x2="244" y2="108"/>',
    '<line x1="110" y1="108" x2="110" y2="168"/><line x1="230" y1="108" x2="230" y2="168"/>',
    '</g>',
    '<g fill="currentColor" font-size="13" text-anchor="middle">',
    `<text x="96" y="36">${t.grandfather}</text>`,
    `<text x="244" y="36">${t.grandmother}</text>`,
    `<text x="62" y="110">${t.son}</text>`,
    `<text x="160" y="110">${t.sonWife}</text>`,
    `<text x="282" y="110">${t.daughter}</text>`,
    `<text x="190" y="128">${t.daughterHusband}</text>`,
    `<text x="110" y="186">${t.grandson}</text>`,
    `<text x="230" y="186">${t.granddaughter}</text>`,
    '<text x="170" y="218">= marriage; a line down = son or daughter</text>',
    '</g>',
    '</svg>',
  ].join('');
}

const lessonChecks: McqQuestion[] = [
  {
    id: 'lesson:Q18:01',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c1',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: { text: 'What is the brother of your mother to you?' },
    conventions: [
      'Relation words are used as in Indian English.',
      'A maternal uncle is a brother of one’s mother. A paternal uncle is a brother of one’s father. A maternal grandfather is the father of one’s mother. A cousin is a son or daughter of a brother or sister of one’s father or mother.',
    ],
    hints: ['Start from you: first your mother, then that person’s brother.'],
    working: [
      { title: 'Step 1', text: 'Your mother.' },
      { title: 'Step 2', text: 'Your mother’s brother: your maternal uncle.' },
    ],
    explanation: 'The link runs through your mother, so the word is maternal, and a parent’s brother is an uncle: maternal uncle.',
    options: [
      { id: 'a', text: 'Paternal uncle' },
      { id: 'b', text: 'Maternal uncle' },
      { id: 'c', text: 'Maternal grandfather' },
      { id: 'd', text: 'Cousin' },
    ],
    answer: 'b',
    errors: [
      { value: 'a', mistake: 'Mixed up the father’s side and the mother’s side.', why: 'Paternal means through the father; this link runs through the mother.', key: true },
      { value: 'c', mistake: 'Went one generation too high.', why: 'A mother’s father is a grandparent; a mother’s brother is in the mother’s own generation.' },
      { value: 'd', mistake: 'Gave the relation of the uncle’s child.', why: 'A son or daughter of the maternal uncle would be the cousin.' },
    ],
  },
  {
    id: 'lesson:Q18:02',
    templateId: 'lesson',
    topicId: T,
    conceptId: 'c3',
    kind: 'mcq',
    difficulty: 'easy',
    marks: 1,
    prompt: {
      text: 'Isha is a woman. Pointing to a photograph of a woman, Isha said, “This woman’s mother is the only daughter of my father.”\n\nHow is the woman in the photograph related to Isha?',
    },
    conventions: [
      'Different names stand for different people.',
      'The person in the photograph is not the speaker.',
      'Relation words are used as in Indian English. A granddaughter is a daughter of one’s son or daughter. A niece is a daughter of one’s brother or sister.',
    ],
    hints: ['Who is the only daughter of Isha’s father?'],
    working: [
      { title: 'The only daughter', text: 'Isha is a woman and a daughter of Isha’s father, so the only daughter of Isha’s father is Isha.' },
      { title: 'The photograph', text: 'The woman’s mother is Isha, so the woman is Isha’s daughter.' },
    ],
    explanation: 'Because Isha is the only daughter, “the only daughter of my father” is Isha, and the woman whose mother is Isha is Isha’s daughter.',
    options: [
      { id: 'a', text: 'Niece' },
      { id: 'b', text: 'Granddaughter' },
      { id: 'c', text: 'Daughter' },
      { id: 'd', text: 'Mother' },
    ],
    answer: 'c',
    errors: [
      { value: 'a', mistake: 'Took “only daughter” as “a daughter”.', why: 'Another daughter would be Isha’s sister, but “only” leaves Isha as the one daughter.', key: true },
      { value: 'b', mistake: 'Went one generation too low.', why: 'The woman’s mother is Isha, so the woman is one generation below Isha, not two.' },
      { value: 'd', mistake: 'Read the relation the wrong way round.', why: 'Isha is the woman’s mother; the question asks what the woman is to Isha.' },
    ],
  },
];

const lesson: LessonBlock[] = [
  {
    type: 'text',
    md: [
      '**One person, two words**',
      `At a family function, ${TREE.granddaughter} is introduced to ${TREE.son} as “your mother’s only brother”. ${TREE.grandson}, standing beside, calls ${TREE.son} “father”.`,
      '',
      `Both are right. To ${TREE.granddaughter}, ${TREE.son} is a maternal uncle; to ${TREE.grandson}, a father. A relation word never describes a person alone: it says what one person is to another, and it changes when you change the other person.`,
      '',
      `So every blood-relation question comes down to two things: who is being described, and to whom. Read the path between them one link at a time, and name it at the end.`,
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why the direction matters**',
      `“${TREE.son} is ${TREE.granddaughter}’s maternal uncle” and “${TREE.granddaughter} is ${TREE.son}’s niece” describe the same link from its two ends. Reading a statement the wrong way round gives the right family but the wrong word, and that wrong word is always among the options.`,
      'In “A is the father of B”, the word belongs to A: A is the father, B is the child. Keep the person asked about first and walk towards the other person.',
    ].join('\n'),
  },
  {
    type: 'table',
    table: {
      caption: 'Relation words and the paths they name',
      head: ['Path from a person', 'Word'],
      rows: [
        ['Father’s father (mother’s father)', 'Paternal (maternal) grandfather'],
        ['A grandparent’s father or mother', 'Great-grandfather or great-grandmother'],
        ['A grandchild’s son or daughter', 'Great-grandson or great-granddaughter'],
        ['Father’s brother or sister', 'Paternal uncle or paternal aunt'],
        ['Mother’s brother or sister', 'Maternal uncle or maternal aunt'],
        ['An aunt’s husband, an uncle’s wife', 'Uncle, aunt (on the same side)'],
        ['Brother’s or sister’s son (daughter)', 'Nephew (niece)'],
        ['Son or daughter of a parent’s brother or sister', 'Cousin'],
        ['Husband’s or wife’s father (mother)', 'Father-in-law (mother-in-law)'],
        ['Daughter’s husband (son’s wife)', 'Son-in-law (daughter-in-law)'],
        ['Husband’s or wife’s brother, or sister’s husband', 'Brother-in-law'],
        ['Husband’s or wife’s sister, or brother’s wife', 'Sister-in-law'],
      ],
    },
  },
  {
    type: 'diagram',
    svg: treeDiagram(),
    alt: `A family tree of three generations. ${TREE.grandfather} and ${TREE.grandmother} are married; their children are ${TREE.son} and ${TREE.daughter}. ${TREE.son} is married to ${TREE.sonWife} and their son is ${TREE.grandson}. ${TREE.daughter} is married to ${TREE.daughterHusband} and their daughter is ${TREE.granddaughter}.`,
  },
  { type: 'check', question: lessonChecks[0] as Question },
  {
    type: 'steps',
    title: 'Worked example: a chain of three links',
    steps: [
      { title: 'The facts', md: 'P is the son of Q. Q is the sister of R. R is the father of S. How is P related to S?' },
      { title: 'First link', md: 'Q is P’s parent, and Q is a sister, so female: Q is P’s mother.' },
      { title: 'Second link', md: 'R is Q’s brother, so R is P’s maternal uncle.' },
      { title: 'Third link', md: 'S is a child of R, so S is a child of P’s maternal uncle.' },
      { title: 'Name it', md: 'Children of a brother and a sister are cousins: P is S’s cousin. S’s sex is not given, but “cousin” does not depend on it.' },
    ],
  },
  {
    type: 'text',
    md: [
      '**From the story to the rules**',
      '• **Direct statements**: “A is the X of B” means A is B’s X. The word fixes A’s sex: father, son, brother and husband are male.',
      '• **Plain words in the options**: an exam option may say only “Uncle”, “Aunt” or “Grandfather”. Find the exact relation first; the plain word then names the same person.',
      '• **Chains**: start from the person asked about and take one link at a time, saying who each link reaches.',
      '• **Photographs and introductions**: “my” is the speaker, whether the speaker points to a photograph or introduces someone. Work the phrase from the speaker outwards; “only son of my father”, said by a man, is the speaker.',
      '• **Codes**: turn each symbol back into words with the left-hand letter as its subject, then treat the result as a chain.',
      '• **Marriage**: a child’s father and mother are married to each other; a husband’s or wife’s relatives take the in-law words.',
      '• **Puzzles**: put the members in generations first, then read any relation off the arrangement.',
      '• **Cannot be determined**: only when the statements fit two relations, usually because someone’s sex is never given. If that option is not offered, choose the option that fits the statements.',
    ].join('\n'),
  },
  {
    type: 'why',
    md: [
      '**Why “only” changes the answer**',
      'A son of my father could be me or my brother. The only son of my father, if I am a man, can only be me. So “the wife of my father’s only son”, said by a man, is the speaker’s own wife; drop the word “only” and it might be a brother’s wife, a sister-in-law.',
      'When a statement uses “only”, ask who already fills that place in the family. Usually it is the speaker or the speaker’s parent.',
    ].join('\n'),
  },
  { type: 'check', question: lessonChecks[1] as Question },
];

// ---------------------------------------------------------------- cards

const card = (n: number, conceptId: string, front: string, back: string, example: string, usualMistake: string): Card => ({
  id: `Q18.card-${String(n).padStart(2, '0')}`,
  conceptId,
  front,
  back,
  example,
  usualMistake,
});

const cards: Card[] = [
  card(
    1,
    'c1',
    'Paternal and maternal',
    'Paternal means on the father’s side of the family; maternal means on the mother’s side. The side is fixed by the parent the path goes through.',
    'Your father’s father is your paternal grandfather; your mother’s father is your maternal grandfather.',
    'Choosing the side from the sex of the relative instead of the parent the path goes through.',
  ),
  card(
    2,
    'c1',
    'Uncle, aunt, nephew, niece',
    'An uncle or aunt is a brother or sister of one’s father or mother. A nephew or niece is a son or daughter of one’s brother or sister. The two describe the same link from opposite ends.',
    'Mohan is Meena’s brother and Ritu is Meena’s daughter: Mohan is Ritu’s maternal uncle, and Ritu is Mohan’s niece.',
    'Giving “nephew” when the question asks what the uncle is: the relation read the wrong way round.',
  ),
  card(
    3,
    'c1',
    'Cousin',
    'A cousin is a son or daughter of a brother or sister of one’s father or mother. Cousins are in the same generation but do not share parents.',
    'Kabir is Mohan’s son and Ritu is Meena’s daughter; Mohan and Meena are brother and sister, so Kabir and Ritu are cousins.',
    'Calling cousins brother and sister, or putting a cousin one generation lower as a nephew or niece.',
  ),
  card(
    4,
    'c1',
    'Grandparents and grandchildren',
    'A grandparent is a parent’s parent, two generations up; a grandchild is a child’s child, two generations down. Grandparents take the side of the parent in between.',
    'Hari is the father of Meena, who is Ritu’s mother: Hari is Ritu’s maternal grandfather, and Ritu is Hari’s granddaughter.',
    'Stopping one generation short and giving father or son.',
  ),
  card(
    17,
    'c1',
    'Great-grandparents and great-grandchildren',
    'A great-grandfather or great-grandmother is a parent of a grandparent, three generations up. A great-grandson or great-granddaughter is a child of a grandchild, three generations down.',
    'Kabir is Mohan’s son, Mohan is Hari’s son, and Savitri is Hari’s mother: Savitri is Kabir’s great-grandmother, and Kabir is Savitri’s great-grandson.',
    'Counting two generations and answering grandmother or grandson.',
  ),
  card(
    18,
    'c5',
    'An uncle’s wife, an aunt’s husband',
    'The wife of an uncle is an aunt, and the husband of an aunt is an uncle, on the same side of the family. The word stays uncle or aunt; it does not become an in-law word.',
    'Mohan is Ritu’s maternal uncle, and Asha is Mohan’s wife, so Asha is Ritu’s maternal aunt.',
    'Answering “sister-in-law”, which is what the uncle’s wife is to the speaker’s parent, not to the speaker.',
  ),
  card(
    5,
    'c5',
    'Parents-in-law and children-in-law',
    'A father-in-law or mother-in-law is a parent of one’s husband or wife. A son-in-law is a daughter’s husband; a daughter-in-law is a son’s wife.',
    'Dev is married to Meena, Hari’s daughter: Hari is Dev’s father-in-law, and Dev is Hari’s son-in-law.',
    'Leaving out the marriage and answering “father” or “son”.',
  ),
  card(
    6,
    'c5',
    'Brother-in-law and sister-in-law',
    'A brother-in-law is a brother of one’s husband or wife, or the husband of one’s sister. A sister-in-law is a sister of one’s husband or wife, or the wife of one’s brother.',
    'Dev is the husband of Mohan’s sister Meena, so Dev is Mohan’s brother-in-law; Asha, Mohan’s wife, is Meena’s sister-in-law.',
    'Calling a sister’s husband a brother, leaving out the marriage link.',
  ),
  card(
    7,
    'c2',
    'Reading “A is the X of B”',
    'The relation word belongs to the first person: A is B’s X. The word also fixes A’s sex; it says nothing about B’s sex.',
    '“P is the sister of Q” makes P female and Q’s brother-or-sister, but leaves Q’s sex open.',
    'Taking the sex of the second person from the word as well.',
  ),
  card(
    8,
    'c2',
    'Working along a chain',
    'Start from the person asked about and take one statement at a time. After each link, say what that person is to the one just reached.',
    'K is the son of L. L is the brother of M. M is the mother of N: K is L’s son, M’s nephew, and N’s cousin.',
    'Stopping one link short, or answering from the wrong end of the chain.',
  ),
  card(
    9,
    'c3',
    'Pointing to a photograph',
    'In “This man is the son of my father’s sister”, “my” is the speaker. Work the phrase from the speaker: the speaker’s father, then that person’s sister, then that person’s son. “Introducing a man, a woman said …” is read the same way.',
    'The son of my father’s sister is my cousin; the brother of my mother is my maternal uncle.',
    'Starting from the person in the photograph instead of the speaker.',
  ),
  card(
    10,
    'c3',
    'Only son, only daughter',
    'An only son is the one son there is. If the speaker is a man, “my father’s only son” is the speaker; if the speaker’s father is an only son, “my grandfather’s only son” is that father.',
    'A man says, “This woman is the wife of my father’s only son”: the woman is the speaker’s wife.',
    'Reading “only son” as “a son” and inventing a brother, which gives sister-in-law.',
  ),
  card(
    11,
    'c4',
    'Decoding a code',
    'Each symbol stands for a relation with the left-hand letter as its subject. Decode every symbol into a sentence, then join the sentences as a chain.',
    'If “X + Y” means X is the father of Y and “X − Y” means X is the wife of Y, then “P + Q − R” says P is Q’s father and Q is R’s wife: P is R’s father-in-law.',
    'Reading a symbol with the letters swapped, so that P becomes the child instead of the father.',
  ),
  card(
    12,
    'c4',
    'Choosing an expression',
    'To find which expression means a relation, decode every option. Exactly one gives the relation; the others usually change one link’s sex, side or generation.',
    'For “P is the paternal uncle of S”, an option that makes the middle link a mother gives maternal uncle instead.',
    'Stopping at the first option that starts with the right symbol.',
  ),
  card(
    13,
    'c6',
    'Sex from the statements',
    'A relation word fixes the sex of its subject. A husband or wife fixes the partner’s sex too, and a child’s two parents have opposite sexes.',
    '“M is the wife of E” makes E male; “L is the son of P” with “Q is the father of L” makes P the mother.',
    'Counting only the people whose sex is named directly.',
  ),
  card(
    14,
    'c6',
    'Cannot be determined',
    'If the statements fit two relations, the relation cannot be determined. This happens when the answer depends on a sex that nothing fixes.',
    '“F is the sister of A. F is the daughter of T.” A could be T’s son or T’s daughter.',
    'Assuming a sex from a name or a letter, or choosing “cannot be determined” when the word does not depend on the unknown sex.',
  ),
  card(
    15,
    'c7',
    'Solving a family puzzle',
    'Place the members in generations, link each child to both parents, and mark every sex you can fix. Then read the asked relation off the arrangement.',
    'Six members, three generations: grandparents at the top, their children and the children’s wives or husbands next, grandchildren at the bottom.',
    'Answering from the order the statements are printed in instead of the family they describe.',
  ),
  card(
    16,
    'c7',
    'Finding a married couple',
    'A child’s father and mother are married to each other. Two members who are the parents of the same child are husband and wife, even when no statement says so.',
    '“S is the son of G. Q is the mother of S.” G and Q are both parents of S, so they are husband and wife.',
    'Pairing a brother and sister, or a parent and an in-law, as the couple.',
  ),
];

// ---------------------------------------------------------------- hand-written questions

interface HwSpec {
  n: number;
  conceptId: string;
  difficulty: 'easy' | 'medium' | 'complex';
  text: string;
  tables?: { head: string[]; rows: string[][] }[];
  conventions: string[];
  hints: string[];
  working: [string, string][];
  explanation: string;
  /** Options in display order a to d. */
  options: [string, string, string, string];
  answer: OptionId;
  /** Mistakes for the three wrong options, by option id; `key` marks the most important one. */
  errors: Partial<Record<OptionId, { mistake: string; why: string; key?: true }>>;
}

const IDS: OptionId[] = ['a', 'b', 'c', 'd'];

function hw(s: HwSpec): McqQuestion {
  return {
    id: `hw:${T}:${String(s.n).padStart(2, '0')}`,
    templateId: HW,
    topicId: T,
    conceptId: s.conceptId,
    kind: 'mcq',
    difficulty: s.difficulty,
    marks: 1,
    prompt: s.tables === undefined ? { text: s.text } : { text: s.text, tables: s.tables },
    conventions: s.conventions,
    hints: s.hints,
    working: s.working.map(([title, text]) => ({ title, text })),
    explanation: s.explanation,
    options: s.options.map((text, i) => ({ id: IDS[i] as OptionId, text })),
    answer: s.answer,
    errors: IDS.filter((id) => id !== s.answer).map((id) => {
      const e = s.errors[id];
      if (!e) throw new Error(`hw ${s.n}: option ${id} has no mistake`);
      return e.key ? { value: id, mistake: e.mistake, why: e.why, key: true } : { value: id, mistake: e.mistake, why: e.why };
    }),
  };
}

const LETTERS = 'Each letter stands for a different person.';
const NAMES = 'Different names stand for different people.';
const FAMILY = 'Brothers and sisters share both parents, the father and mother of a child are married to each other, and nobody has married more than once.';
const PHOTO = 'The person in the photograph is not the speaker.';
const INDIAN = 'Relation words are used as in Indian English.';

const handwritten: Question[] = [
  hw({
    n: 1,
    conceptId: 'c1',
    difficulty: 'easy',
    text: 'What is the sister of your father to you?',
    conventions: [
      FAMILY,
      INDIAN,
      'A maternal aunt is a sister of one’s mother. A paternal aunt is a sister of one’s father. A paternal grandmother is the mother of one’s father. A paternal uncle is a brother of one’s father.',
    ],
    hints: ['First your father, then that person’s sister.'],
    working: [
      ['Step 1', 'Your father.'],
      ['Step 2', 'Your father’s sister: your paternal aunt.'],
    ],
    explanation: 'A sister of a parent is an aunt, and the path runs through your father, so that person is your paternal aunt.',
    options: ['Maternal aunt', 'Paternal uncle', 'Paternal aunt', 'Paternal grandmother'],
    answer: 'c',
    errors: {
      a: { mistake: 'Mixed up the father’s side and the mother’s side.', why: 'The path runs through your father, so the word is paternal.', key: true },
      b: { mistake: 'Took the wrong sex.', why: 'A sister is female, so the word is aunt, not uncle.' },
      d: { mistake: 'Went one generation too high.', why: 'A father’s sister is in the father’s generation; a father’s mother is a grandparent.' },
    },
  }),
  hw({
    n: 2,
    conceptId: 'c2',
    difficulty: 'easy',
    text: 'K is the father of L. L is the brother of M.\n\nHow is K related to M?',
    conventions: [LETTERS, FAMILY, INDIAN, 'A paternal grandfather is the father of one’s father.'],
    hints: ['Brothers and sisters share both parents.'],
    working: [
      ['Link 1', 'K is the father of L.'],
      ['Link 2', 'L and M share both parents, so K is M’s father too.'],
    ],
    explanation: 'L and M are brother and sister or brothers, so they have the same father: K is M’s father, whatever M’s sex.',
    options: ['Son', 'Father', 'Paternal grandfather', 'Brother'],
    answer: 'b',
    errors: {
      a: { mistake: 'Read the relation the wrong way round.', why: 'K is the parent; the question asks what K is to M.', key: true },
      c: { mistake: 'Went one generation too high.', why: 'M is in L’s generation, one step below K, not two.' },
      d: { mistake: 'Gave the relation of L instead of K.', why: 'L is M’s brother; the question asks about K, one link further on.' },
    },
  }),
  hw({
    n: 3,
    conceptId: 'c5',
    difficulty: 'easy',
    text: 'D is the mother of E. E is the wife of F.\n\nHow is D related to F?',
    conventions: [
      LETTERS,
      FAMILY,
      INDIAN,
      'A father-in-law is the father of one’s husband or wife. A mother-in-law is the mother of one’s husband or wife. A son-in-law is the husband of one’s daughter.',
    ],
    hints: ['D is related to F through F’s wife.'],
    working: [
      ['Link 1', 'D is the mother of E.'],
      ['Link 2', 'E is F’s wife, so D is the mother of F’s wife: F’s mother-in-law.'],
    ],
    explanation: 'The mother of one’s wife is one’s mother-in-law, so D is F’s mother-in-law.',
    options: ['Mother', 'Son-in-law', 'Father-in-law', 'Mother-in-law'],
    answer: 'd',
    errors: {
      a: { mistake: 'Left out the marriage link.', why: 'D is E’s mother; F is related to D only through the marriage, so the word ends in “-in-law”.', key: true },
      b: { mistake: 'Read the relation the wrong way round.', why: 'F is D’s son-in-law; the question asks what D is to F.' },
      c: { mistake: 'Took the wrong sex.', why: '“D is the mother of E” makes D female.' },
    },
  }),
  hw({
    n: 4,
    conceptId: 'c3',
    difficulty: 'easy',
    text: 'Kavya is a woman. Pointing to a photograph of a man, Kavya said, “This man is the only son of my mother’s father.”\n\nHow is the man in the photograph related to Kavya?',
    conventions: [
      NAMES,
      FAMILY,
      PHOTO,
      INDIAN,
      'A maternal grandfather is the father of one’s mother. A maternal uncle is a brother of one’s mother. A niece is a daughter of one’s brother or sister. A paternal uncle is a brother of one’s father.',
    ],
    hints: ['Start from Kavya: first Kavya’s mother, then that person’s father, then that person’s only son.'],
    working: [
      ['Step 1', 'Kavya’s mother.'],
      ['Step 2', 'Kavya’s mother’s father: Kavya’s maternal grandfather.'],
      ['Step 3', 'The only son of that grandfather is a brother of Kavya’s mother (the mother is a daughter, not a son): Kavya’s maternal uncle.'],
    ],
    explanation: 'The son of Kavya’s mother’s father is the mother’s brother, so the man is Kavya’s maternal uncle.',
    options: ['Maternal uncle', 'Maternal grandfather', 'Paternal uncle', 'Niece'],
    answer: 'a',
    errors: {
      b: { mistake: 'Stopped one step before the end of the phrase.', why: 'Kavya’s mother’s father is the maternal grandfather; the photograph shows that person’s son.' },
      c: { mistake: 'Mixed up the father’s side and the mother’s side.', why: 'The path runs through Kavya’s mother, so the word is maternal.', key: true },
      d: { mistake: 'Read the relation the wrong way round.', why: 'Kavya is the man’s niece; the question asks what the man is to Kavya.' },
    },
  }),
  hw({
    n: 5,
    conceptId: 'c4',
    difficulty: 'medium',
    text: 'The table gives the meaning of each code.\n\nIf P × Q + R, how is P related to R?',
    tables: [
      {
        head: ['Code', 'Meaning'],
        rows: [
          ['X + Y', 'X is the father of Y'],
          ['X − Y', 'X is the wife of Y'],
          ['X × Y', 'X is the sister of Y'],
          ['X ÷ Y', 'X is the son of Y'],
        ],
      },
    ],
    conventions: [
      LETTERS,
      FAMILY,
      INDIAN,
      'A maternal aunt is a sister of one’s mother. A paternal aunt is a sister of one’s father. A paternal grandmother is the mother of one’s father. A paternal uncle is a brother of one’s father.',
    ],
    hints: ['Decode “P × Q” and “Q + R” into sentences first.'],
    working: [
      ['P × Q', 'P is the sister of Q.'],
      ['Q + R', 'Q is the father of R.'],
      ['Together', 'P is a sister of R’s father: R’s paternal aunt.'],
    ],
    explanation: 'P is the sister of Q, and Q is R’s father, so P is R’s paternal aunt.',
    options: ['Paternal uncle', 'Maternal aunt', 'Paternal grandmother', 'Paternal aunt'],
    answer: 'd',
    errors: {
      a: { mistake: 'Took the wrong sex.', why: '“P × Q” says P is a sister, so P is female.' },
      b: { mistake: 'Mixed up the father’s side and the mother’s side.', why: 'The link runs through R’s father, Q, so the word is paternal.', key: true },
      c: { mistake: 'Went one generation too high.', why: 'P is in Q’s generation, one step above R, not two.' },
    },
  }),
  hw({
    n: 6,
    conceptId: 'c6',
    difficulty: 'medium',
    text: 'M is the son of N. P is the brother of M.\n\nHow is N related to P?',
    conventions: [LETTERS, FAMILY, 'Choose “Cannot be determined” only when the statements fit more than one relation.'],
    hints: ['Is N’s sex fixed by any statement?'],
    working: [
      ['Link 1', 'N is a parent of M.'],
      ['Link 2', 'P shares both parents with M, so N is a parent of P.'],
      ['Sex', 'Nothing fixes N’s sex: N could be P’s father or P’s mother.'],
    ],
    explanation: 'N is certainly P’s parent, but no statement says whether N is male or female, so the relation cannot be determined.',
    options: ['Father', 'Mother', 'Cannot be determined', 'Son'],
    answer: 'c',
    errors: {
      a: { mistake: 'Assumed N is male.', why: '“M is the son of N” fixes M’s sex, not N’s; N could equally be the mother.', key: true },
      b: { mistake: 'Assumed N is female.', why: 'Nothing in the statements gives N’s sex; N could equally be the father.' },
      d: { mistake: 'Read the relation the wrong way round.', why: 'P is N’s son; the question asks what N is to P.' },
    },
  }),
  hw({
    n: 7,
    conceptId: 'c7',
    difficulty: 'medium',
    text: 'Five members of a family are A, B, C, D and E.\n\nA is the father of B. C is the wife of B. D is the daughter of C. E is the sister of B.\n\nHow is E related to D?',
    conventions: [
      LETTERS,
      FAMILY,
      INDIAN,
      'A maternal aunt is a sister of one’s mother. A niece is a daughter of one’s brother or sister. A paternal aunt is a sister of one’s father. A sister-in-law is a sister of one’s husband or wife, or the wife of one’s brother.',
    ],
    hints: ['Who is D’s father?'],
    working: [
      ['Couple', 'C is B’s wife and D is C’s daughter, so B is D’s father.'],
      ['E', 'E is B’s sister, so E is a sister of D’s father.'],
    ],
    explanation: 'E is the sister of D’s father B, so E is D’s paternal aunt.',
    options: ['Maternal aunt', 'Paternal aunt', 'Niece', 'Sister-in-law'],
    answer: 'b',
    errors: {
      a: { mistake: 'Mixed up the father’s side and the mother’s side.', why: 'E is B’s sister, and B is D’s father, so the side is paternal.', key: true },
      c: { mistake: 'Read the relation the wrong way round.', why: 'D is E’s niece; the question asks what E is to D.' },
      d: { mistake: 'Gave the relation of E to C instead of to D.', why: 'E is C’s sister-in-law; the question asks about D, one generation below.' },
    },
  }),
  hw({
    n: 8,
    conceptId: 'c3',
    difficulty: 'complex',
    text: 'Arjun is a man. Pointing to a photograph of a woman, Arjun said, “This woman’s husband is the only son of my mother.”\n\nHow is the woman in the photograph related to Arjun?',
    conventions: [
      NAMES,
      FAMILY,
      PHOTO,
      INDIAN,
      'A daughter-in-law is the wife of one’s son. A sister-in-law is a sister of one’s husband or wife, or the wife of one’s brother.',
    ],
    hints: ['Who is the only son of Arjun’s mother?'],
    working: [
      ['The only son', 'Arjun is a man and a son of Arjun’s mother, so the only son is Arjun.'],
      ['The photograph', 'The woman’s husband is Arjun, so the woman is Arjun’s wife.'],
    ],
    explanation: 'Because Arjun is the only son, the woman’s husband is Arjun, which makes the woman Arjun’s wife.',
    options: ['Sister-in-law', 'Daughter-in-law', 'Wife', 'Husband'],
    answer: 'c',
    errors: {
      a: { mistake: 'Took “only son” as “a son”.', why: 'A brother’s wife would be a sister-in-law, but “only” leaves Arjun as the one son.', key: true },
      b: { mistake: 'Gave what the woman is to Arjun’s mother.', why: 'The woman is the mother’s daughter-in-law; the question asks what the woman is to Arjun.' },
      d: { mistake: 'Read the relation the wrong way round.', why: 'Arjun is the woman’s husband; the question asks what the woman is to Arjun.' },
    },
  }),
  hw({
    n: 9,
    conceptId: 'c4',
    difficulty: 'complex',
    text: 'The table gives the meaning of each code.\n\nWhich expression means that P is the maternal grandmother of S?',
    tables: [
      {
        head: ['Code', 'Meaning'],
        rows: [
          ['X + Y', 'X is the mother of Y'],
          ['X − Y', 'X is the father of Y'],
          ['X × Y', 'X is the daughter of Y'],
          ['X ÷ Y', 'X is the son of Y'],
        ],
      },
    ],
    conventions: [LETTERS, FAMILY, INDIAN, 'A maternal grandmother is the mother of one’s mother.'],
    hints: ['Decode each option into two sentences.', 'The middle person must be S’s mother.'],
    working: [
      ['P + Q', 'P is the mother of Q.'],
      ['Q + S', 'Q is the mother of S.'],
      ['Together', 'P is the mother of S’s mother: S’s maternal grandmother.'],
    ],
    explanation: 'Only P + Q + S makes P the mother of S’s mother.',
    options: ['P + Q − S', 'P − Q + S', 'P + Q + S', 'P × Q + S'],
    answer: 'c',
    errors: {
      a: { mistake: 'Used “−” (father) for the link from Q to S.', why: '“Q − S” makes Q S’s father, so P would be S’s paternal grandmother.', key: true },
      b: { mistake: 'Used “−” (father) for the link from P to Q.', why: '“P − Q” makes P a father, so P would be S’s maternal grandfather.' },
      d: { mistake: 'Used “×” (daughter) for the link from P to Q.', why: '“P × Q” makes P Q’s daughter, so P would be S’s sister.' },
    },
  }),
  hw({
    n: 10,
    conceptId: 'c7',
    difficulty: 'complex',
    text: 'Six members of a family are A, B, C, D, E and F.\n\nA is the father of B. B is the husband of C. D is the mother of C. E is the brother of B. F is the wife of E.\n\nWho among them is the father-in-law of F?',
    conventions: [LETTERS, FAMILY, INDIAN, 'A father-in-law is the father of one’s husband or wife.'],
    hints: ['Who is F’s husband, and who is that person’s father?'],
    working: [
      ['Husband', 'F is the wife of E.'],
      ['Father', 'E is B’s brother, and A is B’s father, so A is E’s father too.'],
      ['Answer', 'The father of F’s husband is A.'],
    ],
    explanation: 'F’s husband is E, and E’s father is A, so A is F’s father-in-law.',
    options: ['B', 'E', 'D', 'A'],
    answer: 'd',
    errors: {
      a: { mistake: 'Picked F’s husband’s brother.', why: 'B is F’s brother-in-law, in the husband’s own generation.' },
      b: { mistake: 'Picked F’s husband instead of the husband’s father.', why: 'E is F’s husband; the father-in-law is one generation above E.', key: true },
      c: { mistake: 'Picked a parent on the wrong side of the family.', why: 'D is the mother of C, B’s wife; D is not a parent of F’s husband.' },
    },
  }),
];

// ---------------------------------------------------------------- ladder

const hwIds = (...ns: number[]) => ns.map((n) => `hw:${T}:${String(n).padStart(2, '0')}`);

const ladder = [
  lessonLevel(T, 1, 'Lesson: one person, two words'),
  cardsLevel(T, 2, 'Cards: words and rules'),
  questionLevel(T, 3, 'recognition', 'Spot the relation', 10, 0.8, {
    templateIds: ['Q18.relation-word-meaning', 'Q18.relation-turned-round', 'Q18.relation-of-a-path', 'Q18.chain-two-links', 'Q18.photo-two-steps'],
    handwrittenIds: hwIds(1),
  }),
  questionLevel(T, 4, 'practice', 'First chains', 10, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy'],
    handwrittenIds: hwIds(2, 3, 4),
  }),
  questionLevel(T, 5, 'guided', 'Guided practice', 8, 0.7, { kinds: ['mcq'], difficulty: ['medium'], handwrittenIds: hwIds(6) }, { hintsOpen: true }),
  questionLevel(T, 6, 'medium', 'Chains, photographs and codes', 10, 0.7, {
    templateIds: [
      'Q18.chain-three-links',
      'Q18.possessive-three-steps',
      'Q18.photo-only-child',
      'Q18.photo-relative-of-pictured',
      'Q18.code-three-links',
      'Q18.code-which-expression-three',
    ],
    handwrittenIds: hwIds(5),
  }),
  questionLevel(T, 7, 'medium', 'Marriages, sexes and puzzles', 10, 0.7, {
    templateIds: ['Q18.in-law-three-links', 'Q18.count-male-or-female', 'Q18.puzzle-relation-five', 'Q18.puzzle-married-couple'],
    handwrittenIds: hwIds(7),
  }),
  questionLevel(T, 8, 'complex', 'Harder problems', 8, 0.7, {
    kinds: ['mcq'],
    difficulty: ['complex'],
    handwrittenIds: hwIds(8, 9, 10),
  }),
  questionLevel(T, 9, 'mixed', 'Mixed review', 12, 0.7, {
    kinds: ['mcq'],
    difficulty: ['easy', 'medium', 'complex'],
    handwrittenIds: hwIds(5, 9),
  }),
  questionLevel(T, 10, 'challenge', 'Challenge: exam pace', 20, 0.6, { kinds: ['mcq'], difficulty: ['medium', 'complex'] }, { timerSeconds: 45 }),
];

// ---------------------------------------------------------------- glossary

const glossary = [
  { term: 'Paternal', definition: 'On the father’s side of the family.' },
  { term: 'Maternal', definition: 'On the mother’s side of the family.' },
  { term: 'Paternal uncle', definition: 'A brother of one’s father, or the husband of a sister of one’s father; the sister, or the brother’s wife, is a paternal aunt.' },
  { term: 'Maternal uncle', definition: 'A brother of one’s mother, or the husband of a sister of one’s mother; the sister, or the brother’s wife, is a maternal aunt.' },
  { term: 'Great-grandparent', definition: 'A father or mother of a grandparent, three generations up.' },
  { term: 'Nephew and niece', definition: 'A son and a daughter of one’s brother or sister.' },
  { term: 'Cousin', definition: 'A son or daughter of a brother or sister of one’s father or mother.' },
  { term: 'Father-in-law', definition: 'The father of one’s husband or wife; the mother is the mother-in-law.' },
  { term: 'Son-in-law', definition: 'The husband of one’s daughter; the wife of one’s son is the daughter-in-law.' },
  { term: 'Brother-in-law', definition: 'A brother of one’s husband or wife, or the husband of one’s sister.' },
  { term: 'Sister-in-law', definition: 'A sister of one’s husband or wife, or the wife of one’s brother.' },
  { term: 'Generation', definition: 'One step up or down a family: parents are one generation above their children.' },
  { term: 'Only son', definition: 'The one son a person has; when the speaker is a son, “my father’s only son” is the speaker.' },
];

export const pack = definePack({
  topic: {
    id: T,
    courseId: 'Q',
    unitId: 'Q-U12',
    unitTitle: 'Blood Relations',
    title: 'Blood relations',
    summary:
      'Relation words and the paths they name, chains of relations stated directly, pointing to a photograph, coded relations, relations through marriage, what the statements can and cannot fix, and small family puzzles, all stated in words.',
    order: 18,
  },
  concepts,
  lesson,
  cards,
  handwritten,
  ladder,
  glossary,
});
