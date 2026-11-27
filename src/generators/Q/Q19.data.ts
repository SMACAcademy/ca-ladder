/**
 * Q19 templates on collecting, classifying and presenting data (c1 to c4, theory side): primary or
 * secondary data, methods of collecting primary data, attributes and variables, kinds of
 * classification, parts of a table and the choice of diagram. Each verify finds the printed situation
 * by its marker phrase and checks the answer against the situation's own label.
 */
import type { CommonError, McqQuestion } from '@/content/types';
import type { Template } from '../api';
import type { Rng } from '../rng';
import {
  answerText,
  cast,
  classifyMcq,
  classifyOk,
  err,
  mcqMeta,
  rupees,
  textMcq,
  withRetries,
  type McqBody,
  type Meanings,
  type Scenario,
} from './Q19.shared';

const chose = (label: string) => `Chose “${label}”.`;

// ---------------------------------------------------------------- c1: primary or secondary data

export const PRIMARY = 'Primary data: collected first-hand for the present enquiry';
export const SECONDARY = 'Secondary data: already collected by someone else, for another purpose';
const PRIMARY_PUBLISHED = 'Primary data: they come from an official or published source';
const SECONDARY_AGENTS = 'Secondary data: they were gathered through staff or a questionnaire, not personally';

interface Source {
  marker: string;
  text: (c: ReturnType<typeof cast>) => string;
}

const PRIMARY_SOURCES: Source[] = [
  { marker: 'sends its own staff to 120 shops', text: (c) => `${c.firm} sends its own staff to 120 shops in ${c.town} to note the selling prices of its products and of rival products, for a pricing study of its own.` },
  { marker: 'hires two field assistants', text: (c) => `${c.who}, a research student, hires two field assistants to interview 150 farmers near ${c.town} about crop loans, for a thesis.` },
  { marker: 'has its staff count the vehicles', text: (c) => `The municipal office of ${c.town} has its staff count the vehicles crossing the bus-stand junction every hour for a week, to plan a flyover.` },
  { marker: 'emails a short questionnaire', text: (c) => `${c.firm} emails a short questionnaire to its customers and studies their replies to improve its service.` },
];

const SECONDARY_SOURCES: Source[] = [
  { marker: 'from a government publication', text: (c) => `${c.firm} plans its sales of umbrellas using monthly rainfall figures for ${c.town} taken from a government publication.` },
  { marker: 'from the published census tables', text: (c) => `${c.who} takes the literacy rate of each district from the published census tables for a college project.` },
  { marker: 'collected and published last year', text: (c) => `${c.firm} studies wholesale prices of cotton yarn that a trade association collected and published last year.` },
  { marker: 'published annual reports', text: (c) => `${c.who} uses five years of a bank’s published annual reports to study the growth of its deposits.` },
];

export const primaryOrSecondaryTemplate: Template<McqQuestion> = {
  ...mcqMeta('primary-or-secondary', 'c1', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const primary = rng.bool();
    const s = rng.pick(primary ? PRIMARY_SOURCES : SECONDARY_SOURCES);
    const errors: CommonError<string>[] = primary
      ? [
          err(SECONDARY_AGENTS, 'Judged the data by how they were gathered.', 'Figures collected for the enquiry by its own staff, assistants or questionnaire are still primary; what matters is who collected them and for what purpose.', true),
          err(SECONDARY, 'Called first-hand figures secondary.', 'The figures are collected afresh for this very enquiry; nobody had collected them before.'),
          err(PRIMARY_PUBLISHED, 'Gave the right kind of data for a wrong reason.', 'These figures are not taken from any publication; they are primary because they are collected first-hand for this enquiry.'),
        ]
      : [
          err(PRIMARY_PUBLISHED, 'Took official or published figures as primary.', 'Published figures were collected by someone else for their own purpose, so for this user they are secondary data.', true),
          err(PRIMARY, 'Called borrowed figures first-hand.', 'The user did not collect these figures; another body collected them earlier.'),
          err(SECONDARY_AGENTS, 'Gave the right kind of data for a wrong reason.', 'The figures are secondary because someone else had already collected and published them, not because of how they were gathered.'),
        ];
    return textMcq(rng, {
      prompt: { text: `${s.text(cast(rng))}\n\nFor this enquiry, are the figures primary or secondary data?` },
      conventions: [],
      hints: ['Ask who first collected the figures, and for what purpose.', 'The method of collection (in person, through staff or by questionnaire) does not decide the kind of data.'],
      working: [{ title: 'Who collected the figures?', text: primary ? 'They are collected afresh, for this enquiry, by the user or the user’s own staff.' : 'They were collected earlier by another body and are taken from its publication.' }],
      explanation: primary
        ? 'Data collected for the first time for the enquiry in hand are primary data, whether the investigator, hired staff or a questionnaire gathers them.'
        : 'Data that someone else collected earlier for another purpose are secondary data for a later user, even when they come from an official source.',
      correct: primary ? PRIMARY : SECONDARY,
      errors,
    });
  }),
  verify(q) {
    // Every situation that uses published figures is secondary; every other situation is primary.
    const secondary = /publish|publication/.test(q.prompt.text);
    const known = [...PRIMARY_SOURCES, ...SECONDARY_SOURCES].filter((s) => q.prompt.text.includes(s.marker));
    return known.length === 1 && answerText(q) === (secondary ? SECONDARY : PRIMARY);
  },
};

// ---------------------------------------------------------------- c1: method of collecting primary data

const METHODS: Meanings = {
  'Direct personal interview': 'The investigator meets each respondent face to face and records the answers.',
  'Indirect oral interview': 'Third parties who know the facts are questioned, because the people concerned cannot or will not be approached directly.',
  'Telephone interview': 'Respondents are questioned over the phone and their answers are noted.',
  'Mailed questionnaire': 'A questionnaire is posted or emailed to respondents, who fill it in themselves and send it back.',
  Observation: 'The investigator watches and records what happens, without putting questions to anyone.',
  'Questionnaire filled by enumerators': 'Trained enumerators visit the respondents, put the questions and fill in the forms themselves.',
};

const PERSONAL_KEY = 'No team of enumerators is involved; the investigator meets every respondent personally.';
const INDIRECT_KEY = 'The people questioned are not the subject of the enquiry; they are others who know the facts, so the interview is indirect.';
const PHONE_KEY = 'The respondents are not met face to face; they are questioned over the phone.';
const MAILED_KEY = 'Nobody visits the respondents; they fill in the form themselves and send it back.';
const OBSERVE_KEY = 'No questions are asked; the investigator only watches and records, which is observation.';
const ENUMERATOR_KEY = 'The respondents do not fill in the forms; enumerators put the questions and write the answers.';

export const METHOD_SCENARIOS: Scenario[] = [
  { marker: 'asks each owner in person', text: (c) => `${c.who} visits 60 tea stalls in ${c.town} and asks each owner in person about the day’s sales.`, answer: 'Direct personal interview', key: 'Questionnaire filled by enumerators', keyWhy: PERSONAL_KEY },
  { marker: 'sits with each of 40 weavers', text: (c) => `${c.who} sits with each of 40 weavers in ${c.town} and notes their answers about weekly earnings.`, answer: 'Direct personal interview', key: 'Questionnaire filled by enumerators', keyWhy: PERSONAL_KEY },
  { marker: 'questions neighbours and passers-by', text: (c) => `An enquiry into a fire at a godown in ${c.town} questions neighbours and passers-by who saw what happened.`, answer: 'Indirect oral interview', key: 'Direct personal interview', keyWhy: INDIRECT_KEY },
  { marker: 'cannot be traced', text: (c) => `${c.firm} wants to know why some credit customers in ${c.town} stopped paying; as those customers cannot be traced, it questions local shopkeepers who know them.`, answer: 'Indirect oral interview', key: 'Direct personal interview', keyWhy: INDIRECT_KEY },
  { marker: 'rings 500 customers', text: (c) => `The call centre of ${c.firm} rings 500 customers in ${c.town} and notes the rating each gives to its service.`, answer: 'Telephone interview', key: 'Direct personal interview', keyWhy: PHONE_KEY },
  { marker: 'calls 120 chemists', text: (c) => `${c.who} calls 120 chemists in ${c.town} on the phone to ask about their opening hours.`, answer: 'Telephone interview', key: 'Direct personal interview', keyWhy: PHONE_KEY },
  { marker: 'posts a questionnaire to 2,000 dealers', text: (c) => `${c.firm} posts a questionnaire to 2,000 dealers across India with a stamped envelope for the reply.`, answer: 'Mailed questionnaire', key: 'Questionnaire filled by enumerators', keyWhy: MAILED_KEY },
  { marker: 'emails a form to its former students', text: (c) => `A college in ${c.town} emails a form to its former students, who fill in details of their present jobs and return it.`, answer: 'Mailed questionnaire', key: 'Questionnaire filled by enumerators', keyWhy: MAILED_KEY },
  { marker: 'counts the two-wheelers', text: (c) => `${c.who} stands at a crossing in ${c.town} and counts the two-wheelers that pass each hour.`, answer: 'Observation', key: 'Direct personal interview', keyWhy: OBSERVE_KEY },
  { marker: 'times each packer', text: (c) => `A supervisor at ${c.firm} times each packer filling a carton, without speaking to anyone.`, answer: 'Observation', key: 'Direct personal interview', keyWhy: OBSERVE_KEY },
  { marker: 'go from house to house', text: (c) => `For a household survey in ${c.town}, trained enumerators go from house to house, put the questions to each family and fill in the forms themselves.`, answer: 'Questionnaire filled by enumerators', key: 'Mailed questionnaire', keyWhy: ENUMERATOR_KEY },
  { marker: 'field staff of a statistics office', text: (c) => `The field staff of a statistics office visit farmers near ${c.town}, ask the questions in the local language and complete the forms on the spot.`, answer: 'Questionnaire filled by enumerators', key: 'Mailed questionnaire', keyWhy: ENUMERATOR_KEY },
];

export const collectionMethodTemplate: Template<McqQuestion> = {
  ...mcqMeta('collection-method', 'c1', 'easy'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: METHOD_SCENARIOS,
      meanings: METHODS,
      ask: (s) => `${s} Which method of collecting primary data is used?`,
      hints: ['Who asks the questions, if anyone, and who writes down the answers?', 'Are the people questioned the subject of the enquiry, or others who know about it?'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, METHOD_SCENARIOS),
};

// ---------------------------------------------------------------- c1: which method suits the enquiry

const SUITS: Meanings = {
  'Mailed questionnaire': 'Cheap for a wide area, but it works only when the respondents can read and write and are willing to reply.',
  'Questionnaire filled by enumerators': 'Suits a large enquiry over a wide area, including respondents who cannot read or write, but it needs money for trained staff.',
  'Direct personal interview': 'Suits a small enquiry in a small area where accurate, first-hand answers are needed.',
  'Indirect oral interview': 'Suits an enquiry where the people concerned cannot be reached or would not answer truly, so others who know the facts are questioned.',
};

export const SUIT_SCENARIOS: Scenario[] = [
  {
    marker: 'all of whom read English',
    text: (c) => `${c.firm} wants the views of 3,000 dealers spread across India, all of whom read English, and its budget is small.`,
    answer: 'Mailed questionnaire',
    key: 'Direct personal interview',
    keyWhy: 'Meeting 3,000 dealers across the country in person would be slow and costly; dealers who read can answer a posted form.',
  },
  {
    marker: 'of its graduates now living in many states',
    text: (c) => `A university in ${c.town} wants to hear from 5,000 of its graduates now living in many states, and it has little money to spend.`,
    answer: 'Mailed questionnaire',
    key: 'Direct personal interview',
    keyWhy: 'Visiting graduates spread over many states would cost far more than the budget allows; educated respondents can fill in a form themselves.',
  },
  {
    marker: 'many cannot read or write',
    text: () => 'A state government wants facts from lakhs of households in villages where many cannot read or write, and it can pay trained field staff.',
    answer: 'Questionnaire filled by enumerators',
    key: 'Mailed questionnaire',
    keyWhy: 'Respondents who cannot read or write cannot fill in a posted form.',
  },
  {
    marker: 'every farm household in a district',
    text: (c) => `A survey must reach every farm household in a district near ${c.town}, where many farmers cannot read, and the budget allows trained staff.`,
    answer: 'Questionnaire filled by enumerators',
    key: 'Mailed questionnaire',
    keyWhy: 'Farmers who cannot read cannot fill in a posted form, so trained staff must put the questions.',
  },
  {
    marker: '30 shopkeepers in one market',
    text: (c) => `${c.who} needs exact, first-hand answers from 30 shopkeepers in one market in ${c.town}.`,
    answer: 'Direct personal interview',
    key: 'Questionnaire filled by enumerators',
    keyWhy: 'Thirty respondents in one place do not need a team of paid enumerators; the investigator can meet each of them.',
  },
  {
    marker: '25 nurses of one hospital',
    text: (c) => `${c.who} wants detailed and accurate answers from the 25 nurses of one hospital in ${c.town}.`,
    answer: 'Direct personal interview',
    key: 'Questionnaire filled by enumerators',
    keyWhy: 'A small group in one place can be met by the investigator; hiring enumerators is not needed.',
  },
  {
    marker: 'would not give true answers',
    text: (c) => `An enquiry into losses at the depot of ${c.firm} in ${c.town} expects that the staff involved would not give true answers, so it must rely on others who know the facts.`,
    answer: 'Indirect oral interview',
    key: 'Direct personal interview',
    keyWhy: 'Questioning the people concerned would not bring out the truth; questioning others who know the facts is the indirect method.',
  },
  {
    marker: 'have left the town',
    text: (c) => `${c.firm} wants to know why its former workers in ${c.town} left; most have left the town, so it must ask their old neighbours and colleagues.`,
    answer: 'Indirect oral interview',
    key: 'Direct personal interview',
    keyWhy: 'The workers themselves cannot be reached, so others who know the facts are questioned instead.',
  },
];

export const collectionSuitsTemplate: Template<McqQuestion> = {
  ...mcqMeta('collection-method-suits', 'c1', 'medium'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: SUIT_SCENARIOS,
      meanings: SUITS,
      ask: (s) => `${s} Which method of collecting the primary data suits this enquiry best?`,
      hints: ['Weigh the area to be covered, the money available and whether the respondents can read and write.', 'Ask whether the people concerned can be reached and will answer truly.'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, SUIT_SCENARIOS),
};

// ---------------------------------------------------------------- c2: attributes, discrete and continuous variables

type Kind = 'discrete' | 'continuous' | 'attribute';

export const CHARACTERISTICS: Record<Kind, string[]> = {
  discrete: [
    'Number of children in a family',
    'Number of rooms in a house',
    'Number of cars sold by a dealer in a day',
    'Number of misprints on a page',
    'Number of workers absent on a day',
    'Number of goals scored in a match',
  ],
  continuous: [
    'Height of a student',
    'Weight of a parcel',
    'Time taken to finish a race',
    'Temperature at noon in a city',
    'Rainfall in a month',
    'Distance covered by a taxi in a day',
  ],
  attribute: [
    'Blood group of a patient',
    'Colour of a car',
    'Mother tongue of a student',
    'Marital status of an employee',
    'Honesty of a cashier',
    'Literacy of a voter',
  ],
};

const KIND_NAME: Record<Kind, string> = { discrete: 'a discrete variable', continuous: 'a continuous variable', attribute: 'an attribute' };
const KIND_BARE: Record<Kind, string> = { discrete: 'discrete variable', continuous: 'continuous variable', attribute: 'attribute' };
const KIND_WHY: Record<Kind, string> = {
  discrete: 'it is counted, so it moves in whole steps with gaps between: a discrete variable.',
  continuous: 'it is measured and can take any value within a range: a continuous variable.',
  attribute: 'it is a quality described in words, not measured or counted: an attribute.',
};

export function kindOf(text: string): Kind | undefined {
  return (Object.keys(CHARACTERISTICS) as Kind[]).find((k) => CHARACTERISTICS[k].includes(text));
}

export const variableTypeTemplate: Template<McqQuestion> = {
  ...mcqMeta('variable-type', 'c2', 'easy'),
  generate: withRetries((rng): McqBody | null => {
    const target = rng.pick<Kind>(['discrete', 'continuous', 'attribute']);
    const keyKind: Kind = target === 'discrete' ? 'continuous' : 'discrete';
    const otherKind: Kind = (['discrete', 'continuous', 'attribute'] as Kind[]).find((k) => k !== target && k !== keyKind) as Kind;
    const correct = rng.pick(CHARACTERISTICS[target]);
    const keyItem = rng.pick(CHARACTERISTICS[keyKind]);
    const other = rng.pick(CHARACTERISTICS[otherKind]);
    const thirdKind = rng.pick([keyKind, otherKind]);
    const third = rng.pick(CHARACTERISTICS[thirdKind].filter((x) => x !== keyItem && x !== other));
    const slipName: Record<Kind, string> = {
      discrete: 'Picked a characteristic that is counted.',
      continuous: 'Picked a characteristic that is measured.',
      attribute: 'Picked a quality that is not expressed in numbers.',
    };
    const why = (item: string, kind: Kind) => `${item}: ${KIND_WHY[kind]}`;
    const c = cast(rng);
    return textMcq(rng, {
      prompt: {
        text: rng.pick([
          `Which of the following is ${KIND_NAME[target]}?`,
          `${c.who} is sorting the characteristics recorded in a survey by ${c.firm}. Which of them is ${KIND_NAME[target]}?`,
          `A survey in ${c.town} records the characteristics below. Which one is ${KIND_NAME[target]}?`,
        ]),
      },
      conventions: [],
      hints: ['Is the characteristic described in words, counted, or measured?', 'Counts move in whole steps; measurements can take any value within a range.'],
      working: [{ title: 'Classify', text: why(correct, target) }],
      explanation: `${correct}: ${KIND_WHY[target]}`,
      correct,
      errors: [
        err(keyItem, slipName[keyKind], why(keyItem, keyKind), true),
        err(other, slipName[otherKind], why(other, otherKind)),
        err(third, slipName[thirdKind], why(third, thirdKind)),
      ],
    });
  }),
  verify(q) {
    const target = (Object.keys(KIND_NAME) as Kind[]).find((k) => q.prompt.text.endsWith(`${KIND_NAME[k]}?`));
    if (target === undefined) return false;
    const fits = q.options.filter((o) => kindOf(o.text) === target);
    return q.options.every((o) => kindOf(o.text) !== undefined) && fits.length === 1 && fits[0]?.id === q.answer;
  },
};

export const variableMatchTemplate: Template<McqQuestion> = {
  ...mcqMeta('variable-match', 'c2', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const pair = (item: string, kind: Kind) => `${item}: ${KIND_BARE[kind]}`;
    const rightKind = rng.pick<Kind>(['discrete', 'continuous', 'attribute']);
    const right = rng.pick(CHARACTERISTICS[rightKind]);
    const measured = rng.pick(CHARACTERISTICS.continuous.filter((x) => x !== right));
    const counted = rng.pick(CHARACTERISTICS.discrete.filter((x) => x !== right));
    const quality = rng.pick(CHARACTERISTICS.attribute.filter((x) => x !== right));
    const p1 = rng.bool()
      ? err(pair(counted, 'continuous'), 'Took a count as continuous.', `${counted}: ${KIND_WHY.discrete}`)
      : err(pair(counted, 'attribute'), 'Took a count as an attribute.', `${counted}: ${KIND_WHY.discrete}`);
    const p2 = rng.bool()
      ? err(pair(quality, 'discrete'), 'Took an attribute as a counted variable.', `${quality}: ${KIND_WHY.attribute}`)
      : err(pair(quality, 'continuous'), 'Took an attribute as a measured variable.', `${quality}: ${KIND_WHY.attribute}`);
    const correct = pair(right, rightKind);
    const c = cast(rng);
    return textMcq(rng, {
      prompt: {
        text: rng.pick([
          `${c.who} has matched some characteristics from a survey by ${c.firm} with the kind of data each gives. Which pair is correctly matched?`,
          `A survey in ${c.town} records the characteristics below. Which one is matched with the right kind of data?`,
          `${c.who} is revising for a statistics test in ${c.town}. Which of these pairs is correctly matched?`,
        ]),
      },
      conventions: [],
      hints: ['For each pair, ask whether the characteristic is described in words, counted, or measured.'],
      working: [{ title: 'Check each pair', text: `${right}: ${KIND_WHY[rightKind]}` }],
      explanation: `“${correct}” is the right match. ${right}: ${KIND_WHY[rightKind]}`,
      correct,
      errors: [
        err(pair(measured, 'discrete'), 'Took a measurement as discrete because it is often written in whole units.', `${measured}: ${KIND_WHY.continuous}`, true),
        p1,
        p2,
      ],
    });
  }),
  verify(q) {
    const matches = (text: string) => {
      const m = /^(.+): (discrete variable|continuous variable|attribute)$/.exec(text);
      if (!m) return undefined;
      const kind = kindOf(m[1] ?? '');
      return kind !== undefined && KIND_BARE[kind] === m[2];
    };
    const verdicts = q.options.map((o) => matches(o.text));
    const right = q.options.filter((_, i) => verdicts[i] === true);
    return verdicts.every((v) => v !== undefined) && right.length === 1 && right[0]?.id === q.answer;
  },
};

// ---------------------------------------------------------------- c2: kinds of classification

const CLASSIFICATIONS: Meanings = {
  'Chronological (time series)': 'The data are arranged by time, such as years or months.',
  'Geographical (spatial)': 'The data are arranged by place, such as states, districts or towns.',
  'Qualitative (by attribute)': 'The data are grouped by an attribute, such as literacy or mother tongue, that is described in words.',
  'Quantitative (by class intervals)': 'The data are grouped into classes of a measured or counted variable, such as wages or marks.',
};

const TIME_KEY = 'The years or months are points in time, not classes of a measured variable, so the data form a time series.';
const PLACE_KEY = 'The groups are places, so the classification is geographical, not by an attribute of the units.';
const QUALITY_KEY = 'The groups are qualities described in words, not class intervals of a measured variable.';
const QUANTITY_KEY = 'The groups are class intervals of a measured variable, so the classification is quantitative.';

export const CLASSIFICATION_SCENARIOS: Scenario[] = [
  { marker: 'for each year from 2019–20 to 2025–26', text: (c) => `A table shows the sales of ${c.firm} for each year from 2019–20 to 2025–26.`, answer: 'Chronological (time series)', key: 'Quantitative (by class intervals)', keyWhy: TIME_KEY },
  { marker: 'for each month from April to March', text: (c) => `A table shows the rainfall in ${c.town} for each month from April to March.`, answer: 'Chronological (time series)', key: 'Quantitative (by class intervals)', keyWhy: TIME_KEY },
  { marker: 'in each district of a state', text: () => 'A table shows the number of bank branches in each district of a state.', answer: 'Geographical (spatial)', key: 'Qualitative (by attribute)', keyWhy: PLACE_KEY },
  { marker: 'in five states in one year', text: () => 'A table shows the yield of wheat per hectare in five states in one year.', answer: 'Geographical (spatial)', key: 'Qualitative (by attribute)', keyWhy: PLACE_KEY },
  { marker: 'as graduates and non-graduates', text: (c) => `The employees of ${c.firm} are shown in two groups, as graduates and non-graduates.`, answer: 'Qualitative (by attribute)', key: 'Quantitative (by class intervals)', keyWhy: QUALITY_KEY },
  { marker: 'grouped by mother tongue', text: (c) => `The voters of a ward in ${c.town} are grouped by mother tongue.`, answer: 'Qualitative (by attribute)', key: 'Quantitative (by class intervals)', keyWhy: QUALITY_KEY },
  { marker: 'by daily wage in classes', text: (c) => `The workers of ${c.firm} are grouped by daily wage in classes ${rupees(400)}–500, ${rupees(500)}–600 and so on.`, answer: 'Quantitative (by class intervals)', key: 'Qualitative (by attribute)', keyWhy: QUANTITY_KEY },
  { marker: 'by marks in classes', text: (c) => `The students of a college in ${c.town} are grouped by marks in classes 0–10, 10–20 and so on.`, answer: 'Quantitative (by class intervals)', key: 'Qualitative (by attribute)', keyWhy: QUANTITY_KEY },
];

export const classificationTypeTemplate: Template<McqQuestion> = {
  ...mcqMeta('classification-type', 'c2', 'easy'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: CLASSIFICATION_SCENARIOS,
      meanings: CLASSIFICATIONS,
      ask: (s) => `${s} On what basis are these data classified?`,
      hints: ['Look at what the groups are: periods of time, places, qualities, or classes of numbers.'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, CLASSIFICATION_SCENARIOS),
};

// ---------------------------------------------------------------- c3: parts of a table

const TABLE_PARTS: Meanings = {
  'Table number': 'The number given to a table so that it can be referred to.',
  Title: 'The heading that says what the table shows, where and when.',
  'Head note': 'A short note just below the title, usually stating the unit of the figures.',
  Caption: 'The column headings, written across the top of the columns.',
  Stub: 'The row headings, written down the left-hand side.',
  Body: 'The figures themselves, set out in the rows and columns.',
  Footnote: 'A note just below the body that explains a particular item or figure.',
  'Source note': 'A note at the foot of the table that names where the data came from.',
};

const tablePart = (marker: string, answer: string, key: string, keyWhy: string): Scenario => ({
  marker,
  text: (c) => `${c.firm} sets out its sales in three regions over three years in a table. Look at ${marker}.`,
  answer,
  key,
  keyWhy,
});

export const TABLE_SCENARIOS: Scenario[] = [
  tablePart('the years written across the top of the columns', 'Caption', 'Stub', 'The stub holds the row headings down the left-hand side; headings across the top of the columns form the caption.'),
  tablePart('the region names written down the left-hand side', 'Stub', 'Caption', 'The caption holds the column headings across the top; the row headings down the side form the stub.'),
  tablePart('the line “(₹ in lakh)” just below the title', 'Head note', 'Footnote', 'A footnote sits below the body and explains a particular item; the unit stated just below the title is the head note.'),
  tablePart('the sales figures in the rows and columns', 'Body', 'Caption', 'The caption is only the column headings; the figures themselves form the body.'),
  tablePart('the line “* Figures for 2025–26 are provisional” just below the figures', 'Footnote', 'Source note', 'A source note names where the data came from; a note that explains a particular figure is a footnote.'),
  tablePart('the line “Source: sales records of the firm” at the foot of the table', 'Source note', 'Footnote', 'A footnote explains a particular figure; the line naming where the data came from is the source note.'),
  tablePart('the heading “Sales by region, 2023–24 to 2025–26” at the top', 'Title', 'Head note', 'The head note is the short line below the title that gives the unit; the heading that says what the table shows is the title.'),
  tablePart('the label “Table 4” above the heading', 'Table number', 'Title', 'The title says what the table shows; “Table 4” only numbers the table so that it can be referred to.'),
];

export const tablePartTemplate: Template<McqQuestion> = {
  ...mcqMeta('table-part', 'c3', 'easy'),
  generate: withRetries((rng) =>
    classifyMcq(rng, {
      scenarios: TABLE_SCENARIOS,
      meanings: TABLE_PARTS,
      ask: (s) => `${s} What is this part of the table called?`,
      hints: ['Column headings and row headings have different names.', 'Notes are named by where they sit: below the title, below the body, or at the foot naming the source.'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, TABLE_SCENARIOS),
};

// ---------------------------------------------------------------- c4: which diagram suits the data

const DIAGRAMS: Meanings = {
  'Line diagram': 'Points plotted against time and joined, showing how one variable moves from period to period.',
  'Pie chart': 'A circle cut into sectors in proportion to the parts of one total.',
  Histogram: 'Touching bars over the classes of a frequency distribution, with areas in proportion to the frequencies.',
  'Simple bar diagram': 'Separate bars of equal width for single figures of different items or periods.',
  'Multiple bar diagram': 'Bars for two or more related series placed side by side for each item or period.',
  'Sub-divided bar diagram': 'One bar for each total, split into its parts.',
  Ogive: 'Cumulative frequencies plotted against class boundaries, so the number below or above any value can be read off.',
  'Frequency polygon': 'Points plotted at the mid-values of the classes against their frequencies, and joined.',
};

export const DIAGRAM_SCENARIOS: Scenario[] = [
  {
    marker: 'yearly sales of the last twelve years',
    text: (c) => `${c.firm} wants to show its yearly sales of the last twelve years and how they have moved over time.`,
    answer: 'Line diagram',
    key: 'Histogram',
    keyWhy: 'A histogram shows a frequency distribution; a time series is shown by a line diagram, also called a historigram.',
    exclude: ['Simple bar diagram', 'Multiple bar diagram', 'Sub-divided bar diagram'],
  },
  {
    marker: 'is split between food, rent, travel, savings and other items',
    text: (c) => `${c.who} wants to show how a monthly spending of ${rupees(40000)} is split between food, rent, travel, savings and other items.`,
    answer: 'Pie chart',
    key: 'Line diagram',
    keyWhy: 'A line diagram shows change over time; the parts of one total are shown by the sectors of a pie chart.',
    exclude: ['Simple bar diagram', 'Sub-divided bar diagram', 'Multiple bar diagram'],
  },
  {
    marker: 'over daily-wage classes',
    text: (c) => `${c.firm} wants a diagram of the frequency distribution of its 200 workers over daily-wage classes ${rupees(300)}–400, ${rupees(400)}–500 and so on.`,
    answer: 'Histogram',
    key: 'Simple bar diagram',
    keyWhy: 'Separate bars suit separate items; wage classes run on without gaps, so the bars must touch, as in a histogram.',
    exclude: ['Frequency polygon', 'Ogive'],
  },
  {
    marker: 'exports and imports, side by side',
    text: () => 'A trade body wants to compare India’s exports and imports, side by side, for each of five years.',
    answer: 'Multiple bar diagram',
    key: 'Sub-divided bar diagram',
    keyWhy: 'Exports and imports are two separate series, not parts of one total, so their bars stand side by side.',
    exclude: ['Line diagram', 'Simple bar diagram'],
  },
  {
    marker: 'split into material, labour and overheads',
    text: (c) => `${c.firm} wants one bar for each year’s total cost, split into material, labour and overheads, for three years.`,
    answer: 'Sub-divided bar diagram',
    key: 'Multiple bar diagram',
    keyWhy: 'Bars side by side would not show each year’s total; one bar per total, split into its parts, is a sub-divided bar diagram.',
    exclude: ['Pie chart', 'Simple bar diagram'],
  },
  {
    marker: 'how many students scored less than any given mark',
    text: (c) => `A school in ${c.town} wants a graph from which it can read off how many students scored less than any given mark.`,
    answer: 'Ogive',
    key: 'Frequency polygon',
    keyWhy: 'A frequency polygon plots the frequency of each class; the number below any value is read from the cumulative curve, the ogive.',
    exclude: ['Line diagram'],
  },
];

export const diagramChoiceTemplate: Template<McqQuestion> = {
  ...mcqMeta('diagram-choice', 'c4', 'easy'),
  generate: withRetries((rng: Rng) =>
    classifyMcq(rng, {
      scenarios: DIAGRAM_SCENARIOS,
      meanings: DIAGRAMS,
      ask: (s) => `${s} Which diagram suits this best?`,
      hints: ['Are the data a time series, parts of one total, two series to compare, or a frequency distribution?'],
      mistake: chose,
    }),
  ),
  verify: (q) => classifyOk(q, DIAGRAM_SCENARIOS),
};
