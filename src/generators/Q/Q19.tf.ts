/**
 * Q19 statement templates on census and sampling, the parts of a table, and the graphs of a frequency
 * distribution. Paper 3 is all one-mark MCQ, so each template asks which of four statements is
 * correct (or not correct). Each statement carries its verdict, the model reason and the slip of a
 * learner who gives the other verdict; verify looks every printed option up in its pool. The ids keep
 * their earlier `tf-` names; version 2 replaced the two-mark true/false form.
 */
import { statementTemplate, type Statement } from './Q19.shared';

export const SAMPLING_STATEMENTS: Statement[] = [
  {
    text: 'A sample survey is the only practical method when testing destroys the item tested.',
    truth: true,
    reason: 'Testing every unit would destroy the whole lot, so only a sample can be examined.',
    mistake: 'Thought a census is still possible when testing destroys the item.',
    why: 'A census of a destructive test would leave nothing to sell or use.',
  },
  {
    text: 'A parameter describes the population, while a statistic is worked out from a sample.',
    truth: true,
    reason: 'A parameter, such as the population mean, belongs to the whole population; a statistic, such as the sample mean, is computed from the sample.',
    mistake: 'Swapped the meanings of parameter and statistic.',
    why: 'A statistic is computed from the sample and is used to estimate the parameter of the population.',
  },
  {
    text: 'In stratified sampling the population is split into groups that are alike within themselves, and a sample is drawn from every group.',
    truth: true,
    reason: 'Stratification forms groups that are alike within and different from one another, and every group is sampled.',
    mistake: 'Confused stratified sampling with cluster sampling.',
    why: 'Cluster sampling chooses only some groups; stratified sampling draws from every group.',
  },
  {
    text: 'Non-sampling errors can occur in a census as well as in a sample survey.',
    truth: true,
    reason: 'Errors in asking, recording and processing arise wherever data are collected, including in a census.',
    mistake: 'Took non-sampling errors as a feature of sample surveys only.',
    why: 'A census also collects and processes data, so it meets the same kinds of mistakes.',
  },
  {
    text: 'In simple random sampling without replacement, a unit once drawn cannot be drawn again.',
    truth: true,
    reason: 'Without replacement a unit drawn is kept out, so each unit can appear in the sample at most once.',
    mistake: 'Mixed up drawing without replacement with drawing with replacement.',
    why: 'Only when units are put back can the same unit be drawn twice.',
  },
  {
    text: 'A census is free from every kind of error.',
    truth: false,
    reason: 'A census has no sampling error, but non-sampling errors of collection, recording and processing still arise, often more than in a sample survey.',
    mistake: 'Thought complete coverage removes every error.',
    why: 'Covering every unit removes only the error of studying a part; mistakes in handling the data remain.',
  },
  {
    text: 'Making the sample larger removes the bias caused by a faulty method of selection.',
    truth: false,
    reason: 'A faulty method keeps favouring the same kind of units however many are drawn, so the bias stays.',
    mistake: 'Thought a larger sample cures bias.',
    why: 'A larger sample reduces sampling error, not bias built into the method.',
  },
  {
    text: 'In cluster sampling a few units are drawn at random from every cluster.',
    truth: false,
    reason: 'In cluster sampling whole clusters are chosen at random and every unit in them is studied; drawing from every group is stratified sampling.',
    mistake: 'Confused cluster sampling with stratified sampling.',
    why: 'Cluster sampling takes some clusters in full; it does not draw from every cluster.',
  },
  {
    text: 'Sampling errors can be removed completely by careful collection and recording of the data.',
    truth: false,
    reason: 'Sampling error comes from studying only a part of the population; careful work reduces non-sampling errors, not sampling error.',
    mistake: 'Mixed up sampling errors with errors of recording.',
    why: 'Only a larger sample, or a census, reduces sampling error.',
  },
  {
    text: 'In purposive sampling every unit has a known chance of being selected.',
    truth: false,
    reason: 'In purposive sampling the units are hand-picked by judgement, so no unit has a known chance of selection.',
    mistake: 'Took purposive sampling as a random method.',
    why: 'Nothing is left to chance in purposive sampling; the investigator chooses.',
  },
];

export const TABLE_STATEMENTS: Statement[] = [
  {
    text: 'The stub of a table holds the row headings.',
    truth: true,
    reason: 'The stub is the left-hand column of a table, where the row headings are written.',
    mistake: 'Confused the stub with the caption.',
    why: 'The caption is the column headings; the row headings form the stub.',
  },
  {
    text: 'A source note at the foot of a table names where the data came from.',
    truth: true,
    reason: 'The source note tells the reader where the figures were obtained, so that they can be checked.',
    mistake: 'Confused the source note with a footnote.',
    why: 'A footnote explains a particular figure; the source note names the source of the data.',
  },
  {
    text: 'A head note, placed just below the title, usually states the unit in which the figures are given.',
    truth: true,
    reason: 'A head note such as “(₹ in lakh)” sits below the title and gives the unit of the figures.',
    mistake: 'Confused the head note with a footnote.',
    why: 'A footnote sits below the body and explains an item; the unit below the title is the head note.',
  },
  {
    text: 'Tabulation makes comparison easier by setting related figures side by side in rows and columns.',
    truth: true,
    reason: 'Arranging figures in rows and columns brings related figures together, so they can be compared at a glance.',
    mistake: 'Thought a table only stores figures without helping comparison.',
    why: 'Placing related figures side by side is the main purpose of tabulation.',
  },
  {
    text: 'A table number is given so that the table can be referred to easily.',
    truth: true,
    reason: 'Numbering the tables lets the text and the reader refer to each one without confusion.',
    mistake: 'Thought the table number adds nothing.',
    why: 'Where a report has several tables, the number identifies each one.',
  },
  {
    text: 'The caption of a table holds the row headings.',
    truth: false,
    reason: 'The caption (box head) holds the column headings; the row headings form the stub.',
    mistake: 'Confused the caption with the stub.',
    why: 'Column headings run across the top as the caption; row headings run down the side as the stub.',
  },
  {
    text: 'A footnote is placed just below the title to state the unit of the figures.',
    truth: false,
    reason: 'The unit stated just below the title is the head note; a footnote sits below the body and explains a particular item.',
    mistake: 'Confused a footnote with the head note.',
    why: 'Notes are named by where they sit and what they do; the line below the title giving the unit is the head note.',
  },
  {
    text: 'The body of a table holds the column headings.',
    truth: false,
    reason: 'The body holds the figures themselves; the column headings are the caption.',
    mistake: 'Confused the body with the caption.',
    why: 'The body is the part of the table that holds the figures.',
  },
  {
    text: 'A source note explains a particular figure in the body of the table.',
    truth: false,
    reason: 'A note that explains a particular figure is a footnote; the source note names where the data came from.',
    mistake: 'Confused the source note with a footnote.',
    why: 'The source note answers only where the data came from.',
  },
  {
    text: 'The title of a table is written below the body.',
    truth: false,
    reason: 'The title goes at the top of the table, after the table number, so that the reader knows what the table shows before reading it.',
    mistake: 'Placed the title at the foot of the table.',
    why: 'The foot of the table carries the footnote and the source note, not the title.',
  },
];

export const GRAPH_STATEMENTS: Statement[] = [
  {
    text: 'In a histogram, the area of each bar is in proportion to the class frequency.',
    truth: true,
    reason: 'A histogram shows frequencies by areas, which is why bars of wider classes are drawn lower.',
    mistake: 'Thought the height, not the area, always shows the frequency.',
    why: 'Height shows frequency only when every class has the same width.',
  },
  {
    text: 'A less-than ogive is plotted against the upper class boundaries.',
    truth: true,
    reason: 'The number of values below a class is complete only at its upper boundary, so the less-than count is plotted there.',
    mistake: 'Plotted the less-than ogive against the lower boundaries.',
    why: 'At the lower boundary none of the class’s own values have yet been counted.',
  },
  {
    text: 'A frequency polygon can be drawn by joining the mid-points of the tops of the bars of a histogram.',
    truth: true,
    reason: 'The mid-point of the top of each bar is the point (mid-value, frequency), which is what the polygon joins.',
    mistake: 'Thought a frequency polygon is plotted at class boundaries.',
    why: 'A polygon uses mid-values; class boundaries are used for ogives and for the edges of histogram bars.',
  },
  {
    text: 'The less-than and more-than ogives of a distribution meet at the value that splits the observations into two equal halves.',
    truth: true,
    reason: 'Where the two curves meet, the number below the value equals the number above it, each half the total.',
    mistake: 'Thought the two ogives never meet.',
    why: 'One curve rises from zero to the total and the other falls from the total to zero, so they must cross.',
  },
  {
    text: 'The bars of a histogram touch one another because the classes run on without gaps.',
    truth: true,
    reason: 'A histogram is drawn on class boundaries, so each bar ends where the next one begins.',
    mistake: 'Drew histogram bars with gaps, like a bar diagram.',
    why: 'Gaps suit separate items; continuous classes meet at their boundaries.',
  },
  {
    text: 'In a histogram with unequal class widths, the bar heights equal the class frequencies.',
    truth: false,
    reason: 'With unequal widths the heights must be frequency densities (frequency per unit of width), so that the areas stay in proportion to the frequencies.',
    mistake: 'Drew every bar to its class frequency.',
    why: 'A wide class drawn to its full frequency would show too large an area.',
  },
  {
    text: 'A more-than ogive is plotted against the upper class boundaries.',
    truth: false,
    reason: 'A more-than ogive plots the number at or above each lower class boundary against that lower boundary.',
    mistake: 'Plotted the more-than ogive against the upper boundaries.',
    why: 'The count “or more” starts from the lower boundary of each class.',
  },
  {
    text: 'A frequency polygon is closed at the lower boundary of the first class and the upper boundary of the last class.',
    truth: false,
    reason: 'It is closed at the mid-values of the empty classes just below the first class and just above the last class.',
    mistake: 'Closed the polygon at the outer class boundaries.',
    why: 'The polygon joins mid-values, so it meets the axis at the mid-values of the empty classes at each end.',
  },
  {
    text: 'A less-than ogive falls from left to right.',
    truth: false,
    reason: 'The number of values below a point can only grow as the point moves right, so a less-than ogive rises.',
    mistake: 'Mixed up the less-than and more-than ogives.',
    why: 'It is the more-than ogive that falls from left to right.',
  },
  {
    text: 'The class mark is the difference between the upper and lower class boundaries.',
    truth: false,
    reason: 'The class mark is the mid-value of the class, half the sum of its limits; the difference of the boundaries is the class width.',
    mistake: 'Confused the class mark with the class width.',
    why: 'The class mark is the middle of a class, not its width.',
  },
];

export const tfSamplingTemplate = statementTemplate({
  name: 'tf-sampling',
  conceptId: 'c7',
  difficulty: 'easy',
  version: 2,
  leads: [
    (c) => `${c.who} is revising census and sampling.`,
    (c) => `A survey team at ${c.firm} is weighing a census against a sample survey.`,
    (c) => `A statistics club in ${c.town} is discussing sample surveys.`,
  ],
  statements: SAMPLING_STATEMENTS,
  hints: ['Sampling error comes from studying a part; non-sampling errors come from handling the data.', 'Recall what each method of sampling leaves to chance.'],
});

export const tfTablesTemplate = statementTemplate({
  name: 'tf-tables',
  conceptId: 'c3',
  difficulty: 'medium',
  version: 2,
  leads: [
    (c) => `${c.who} is revising the parts of a statistical table.`,
    (c) => `${c.firm} is setting out its sales figures in a table.`,
    (c) => `A statistics club in ${c.town} is discussing how tables are built.`,
  ],
  statements: TABLE_STATEMENTS,
  hints: ['Caption: column headings. Stub: row headings. Body: the figures.', 'Head note below the title; footnote below the body; source note at the foot.'],
});

export const tfGraphsTemplate = statementTemplate({
  name: 'tf-graphs',
  conceptId: 'c6',
  difficulty: 'medium',
  version: 2,
  leads: [
    (c) => `${c.who} is revising the graphs of a frequency distribution.`,
    (c) => `${c.firm} is drawing graphs of the wages of its workers.`,
    (c) => `A statistics club in ${c.town} is discussing histograms, polygons and ogives.`,
  ],
  statements: GRAPH_STATEMENTS,
  hints: ['Histograms show frequency by area; polygons use mid-values; ogives use class boundaries.'],
});
