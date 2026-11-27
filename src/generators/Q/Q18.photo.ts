/**
 * Q18 pointing to a photograph (c3) and relation words read as a path (c1): "This man is the only
 * son of my mother’s father." The speaker's sex and the photographed person's sex are printed;
 * the phrase is a walk through the hidden family, with "only" where the model makes it true. The
 * verify reads the printed phrase alone, allowing for any unnamed son, daughter, brother or sister
 * in it to be someone already named, and requires one relation either way.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { basicRel, buildClan, relationOf, shortestPath, walk, type Family } from './Q18.family';
import { fixOnly, onlyIsTrue, phraseFacts, renderPhrase, stepsOf, type Form, type Step } from './Q18.phrase';
import {
  FAMILY,
  NAMES,
  PHOTO,
  answersRelation,
  cap,
  mcqMeta,
  personName,
  relationMcq,
  relationSlips,
  withRetries,
  type McqBody,
  type Slip,
  type SlipKind,
} from './Q18.shared';
import { relationSet, type Basic, type Fact, type Problem, type Sex } from './Q18.solve';

const PHOTO_NAME = 'Photo';
const HEADS: Basic[] = ['father', 'mother', 'husband', 'wife', 'brother', 'sister'];

const noun = (s: Sex) => (s === 'M' ? 'man' : 'woman');

/** The problem the verify route reads from a photograph statement. */
function photoProblem(name: string, speaker: Sex, pictured: Sex, phrase: string, head: Basic | null): Problem {
  const { facts, node, open, nodes } = phraseFacts({ my: name }, phrase);
  const link: Fact = head === null ? { t: 'same', a: PHOTO_NAME, b: node } : { t: 'rel', a: node, rel: head, b: PHOTO_NAME };
  return {
    facts: [{ t: 'sex', a: name, sex: speaker }, { t: 'sex', a: PHOTO_NAME, sex: pictured }, ...facts, link],
    named: [name, PHOTO_NAME],
    // "This woman’s father is my mother’s father": the woman may be the mother herself
    open: head === null ? open : nodes,
    nodes,
  };
}

function photoText(name: string, speaker: Sex, pictured: Sex, phrase: string, head: Basic | null): string {
  const pm = noun(pictured);
  const subject = head === null ? `This ${pm}` : `This ${pm}’s ${head}`;
  return `${name} is a ${noun(speaker)}. Pointing to a photograph of a ${pm}, ${name} said, “${subject} is ${phrase}.”\n\nHow is the ${pm} in the photograph related to ${name}?`;
}

/** Read a photograph question back: the names, sexes, phrase and head word. */
function readPhoto(text: string): { name: string; speaker: Sex; pictured: Sex; phrase: string; head: Basic | null } | null {
  const m =
    /^([A-Z][a-z]+) is a (man|woman)\. Pointing to a photograph of a (man|woman), \1 said, “This (?:man|woman)(?:’s ([a-z]+))? is (.+?)\.”\n\nHow is the (?:man|woman) in the photograph related to \1\?$/.exec(
      text,
    );
  if (!m) return null;
  const head = (m[4] ?? null) as Basic | null;
  if (head !== null && !HEADS.includes(head)) return null;
  return { name: m[1] as string, speaker: m[2] === 'man' ? 'M' : 'F', pictured: m[3] === 'man' ? 'M' : 'F', phrase: m[5] as string, head };
}

function verifyPhoto(q: McqQuestion): boolean {
  const r = readPhoto(q.prompt.text);
  if (r === null) return false;
  return answersRelation(q, photoProblem(r.name, r.speaker, r.pictured, r.phrase, r.head), PHOTO_NAME, r.name);
}

const PHOTO_HINTS = [
  'Replace “my” by the speaker and work through the phrase from the speaker outwards.',
  'Say who each step reaches before taking the next one.',
];

/** Working lines: what each step of the phrase reaches, as a relation of the speaker. */
function stepLines(fam: Family, path: number[], steps: Step[], ego: number, name: string) {
  return steps.map((s, i) => {
    const at = path[i + 1] as number;
    const t = at === ego ? null : relationOf(fam, at, ego);
    const reach = at === ego ? name : t === null ? 'a relative' : `${name}’s ${t}`;
    return { title: `Step ${i + 1}`, text: `${s.only ? `Only ${s.word}` : cap(s.word)}: ${reach}.` };
  });
}

/** The slip of stopping one step before the end of the phrase. */
function shortSlip(fam: Family, path: number[], steps: Step[], ego: number, name: string): Slip | null {
  if (steps.length < 2) return null;
  const at = path[path.length - 2] as number;
  if (at === ego) return null;
  const t = relationOf(fam, at, ego);
  if (t === null) return null;
  const partial = renderPhrase(name, steps.slice(0, -1), 'possessive');
  return {
    kind: 'short',
    value: t,
    mistake: 'Stopped one step before the end of the phrase.',
    why:
      steps.length === 2
        ? `${partial} is only the first step; the photograph shows that person’s ${(steps[steps.length - 1] as Step).word}.`
        : `${partial} is ${name}’s ${t}; the photograph shows that person’s ${(steps[steps.length - 1] as Step).word}.`,
  };
}

/** The slip of reading "only son" as "a son": the relation the phrase gives without that word. */
function onlySlip(problemWithout: Problem, truth: string, onlyPhrase: string, who: string, w: string): Slip | null {
  const other = [...relationSet(problemWithout, PHOTO_NAME, problemWithout.named[0] as string)].filter(
    (t) => t !== truth && t !== 'none' && t !== 'self',
  );
  const value = other[0];
  if (value === undefined) return null;
  return {
    kind: 'only',
    value,
    mistake: `Took “only ${w}” as “a ${w}”.`,
    why: `${onlyPhrase} can only be ${who}, so nobody else is meant.`,
  };
}

interface Built {
  body: McqBody | null;
}

function finish(
  rng: Rng,
  fam: Family,
  ego: number,
  x: number,
  name: string,
  text: string,
  working: { title: string; text: string }[],
  explanation: string,
  extra: (Slip | null)[],
  keyOrder: SlipKind[],
): Built {
  const truth = relationOf(fam, x, ego) as string;
  const pm = `the ${noun(fam.sexOf(x))}`;
  const slips = relationSlips({ fam, x, ego, answer: truth, label: (id) => (id === ego ? name : id === x ? pm : 'a relative') });
  for (const s of extra) if (s !== null && s.value !== truth && !slips.some((o) => o.value === s.value)) slips.unshift(s);
  return {
    body: relationMcq(
      rng,
      { prompt: rich(text), conventions: [NAMES, FAMILY, PHOTO], hints: PHOTO_HINTS, working, explanation },
      truth,
      slips,
      keyOrder,
    ),
  };
}

// ---------------------------------------------------------------- a walk from the speaker

function walkBody(rng: Rng, len: number, forms: Form[], keyOrder: SlipKind[]): McqBody | null {
  const { fam, core } = buildClan(rng);
  const ego = rng.pick(core);
  const path = walk(fam, rng, len, ego);
  if (path === null) return null;
  const x = path[len] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null) return null;
  const raw = stepsOf(fam, path);
  if (raw === null) return null;
  const name = personName(rng, fam.sexOf(ego));
  const form = rng.pick(forms);
  const speaker = fam.sexOf(ego);
  const pictured = fam.sexOf(x);
  const fixed = fixOnly(
    fam,
    path,
    raw,
    (steps) => ({ p: photoProblem(name, speaker, pictured, renderPhrase('my', steps, form), null), x: PHOTO_NAME, ego: name }),
    rng,
  );
  if (fixed === null) return null;
  if ([...fixed.set][0] !== truth) throw new Error(`Q18 photo: phrase gives ${[...fixed.set][0] ?? ''}, model gives ${truth}`);
  const phrase = renderPhrase('my', fixed.steps, form);
  return finish(
    rng,
    fam,
    ego,
    x,
    name,
    photoText(name, speaker, pictured, phrase, null),
    stepLines(fam, path, fixed.steps, ego, name),
    `Working out from ${name}, “${phrase}” is ${name}’s ${truth}.`,
    [shortSlip(fam, path, fixed.steps, ego, name)],
    keyOrder,
  ).body;
}

export const photoTwoStepsTemplate: Template<McqQuestion> = {
  ...mcqMeta('photo-two-steps', 'c3', 'easy'),
  generate: withRetries((rng) => walkBody(rng, 2, ['possessive', 'of-last'], ['side', 'sex', 'short', 'reverse', 'generation']), 40),
  verify: verifyPhoto,
};

export const photoNestedTemplate: Template<McqQuestion> = {
  ...mcqMeta('photo-three-steps', 'c3', 'complex'),
  generate: withRetries(
    (rng) => walkBody(rng, 3, ['possessive', 'of-last', 'of-all'], ['side', 'short', 'sex', 'reverse', 'generation']),
    40,
  ),
  verify: verifyPhoto,
};

// ---------------------------------------------------------------- "only" leads back to the speaker's own line

/**
 * A walk that goes up from the speaker one or two generations and comes back down by an "only"
 * son or daughter: the speaker (one up) or the speaker's parent (two up).
 */
function onlyLine(fam: Family, rng: Rng, ego: number): { path: number[]; line: number; at: number } | null {
  const up = rng.pick([1, 2]);
  if (up === 1) {
    const a = rng.pick(fam.parents(ego));
    const path = [ego, a, ego];
    return onlyIsTrue(fam, path, 1) ? { path, line: ego, at: 1 } : null;
  }
  const p = rng.pick(fam.parents(ego));
  const gps = fam.parents(p);
  if (gps.length === 0) return null;
  const a = rng.pick(gps);
  const path = [ego, p, a, p];
  return onlyIsTrue(fam, path, 2) ? { path, line: p, at: 2 } : null;
}

function onlyBody(rng: Rng): McqBody | null {
  const { fam, core } = buildClan(rng);
  const ego = rng.pick(core);
  const base = onlyLine(fam, rng, ego);
  if (base === null) return null;
  const nexts = fam.neighbours(base.line).filter((n) => n !== ego && !base.path.includes(n) && relationOf(fam, n, ego) !== null);
  if (nexts.length === 0) return null;
  const x = rng.pick(nexts);
  const path = [...base.path, x];
  const raw = stepsOf(fam, path);
  if (raw === null) return null;
  const steps = raw.map((s, i) => ({ ...s, only: i === base.at }));
  const truth = relationOf(fam, x, ego) as string;
  const name = personName(rng, fam.sexOf(ego));
  const speaker = fam.sexOf(ego);
  const pictured = fam.sexOf(x);
  const form = rng.pick<Form>(['possessive', 'of-last']);
  const phrase = renderPhrase('my', steps, form);
  const p = photoProblem(name, speaker, pictured, phrase, null);
  const set = relationSet(p, PHOTO_NAME, name);
  if (set.size !== 1) return null;
  if ([...set][0] !== truth) throw new Error(`Q18 photo-only: phrase gives ${[...set][0] ?? ''}, model gives ${truth}`);
  const without = photoProblem(name, speaker, pictured, renderPhrase('my', raw, form), null);
  const onlyWord = (steps[base.at] as Step).word;
  const onlyPhrase = renderPhrase(name, steps.slice(0, base.at + 1), 'possessive');
  const who = base.line === ego ? name : `${name}’s ${basicRel(fam, base.line, ego) ?? 'parent'}`;
  const slip = onlySlip(without, truth, cap(onlyPhrase), who, onlyWord);
  if (slip === null) return null;
  return finish(
    rng,
    fam,
    ego,
    x,
    name,
    photoText(name, speaker, pictured, phrase, null),
    stepLines(fam, path, steps, ego, name),
    `${cap(onlyPhrase)} is ${who} and nobody else, so “${phrase}” is ${name}’s ${truth}.`,
    [slip],
    ['only', 'side', 'sex', 'reverse', 'generation'],
  ).body;
}

export const photoOnlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('photo-only-child', 'c3', 'medium'),
  generate: withRetries(onlyBody, 40),
  verify: verifyPhoto,
};

// ---------------------------------------------------------------- "This man’s father is ..."

function equationBody(rng: Rng, viaOnly: boolean): McqBody | null {
  const { fam, core } = buildClan(rng);
  const ego = rng.pick(core);
  let path: number[];
  let onlyAt = -1;
  if (viaOnly) {
    const base = onlyLine(fam, rng, ego);
    if (base === null) return null;
    path = base.path;
    onlyAt = base.at;
  } else {
    const others = fam.people.map((q) => q.id).filter((id) => id !== ego);
    const n = rng.pick(others);
    const sp = shortestPath(fam, ego, n);
    if (sp === null || sp.length < 2 || sp.length > 3) return null;
    path = sp;
  }
  const n = path[path.length - 1] as number;
  // the person in the photograph: one link from n, described by that link
  const ts = fam
    .neighbours(n)
    .filter((t) => t !== ego && !path.includes(t) && HEADS.includes(basicRel(fam, n, t) as Basic) && relationOf(fam, t, ego) !== null);
  if (ts.length === 0) return null;
  const x = rng.pick(ts);
  const head = basicRel(fam, n, x) as Basic;
  const truth = relationOf(fam, x, ego) as string;
  const raw = stepsOf(fam, path);
  if (raw === null) return null;
  const name = personName(rng, fam.sexOf(ego));
  const speaker = fam.sexOf(ego);
  const pictured = fam.sexOf(x);
  const form = rng.pick<Form>(['possessive', 'of-last']);
  let steps: Step[];
  if (viaOnly) {
    steps = raw.map((s, i) => ({ ...s, only: i === onlyAt }));
    const set = relationSet(photoProblem(name, speaker, pictured, renderPhrase('my', steps, form), head), PHOTO_NAME, name);
    if (set.size !== 1) return null;
    if ([...set][0] !== truth) throw new Error(`Q18 equation: phrase gives ${[...set][0] ?? ''}, model gives ${truth}`);
  } else {
    const fixed = fixOnly(
      fam,
      path,
      raw,
      (ss) => ({ p: photoProblem(name, speaker, pictured, renderPhrase('my', ss, form), head), x: PHOTO_NAME, ego: name }),
      rng,
    );
    if (fixed === null) return null;
    if ([...fixed.set][0] !== truth) throw new Error(`Q18 equation: phrase gives ${[...fixed.set][0] ?? ''}, model gives ${truth}`);
    steps = fixed.steps;
  }
  const phrase = renderPhrase('my', steps, form);
  const pm = noun(pictured);
  const nTerm = n === ego ? null : relationOf(fam, n, ego);
  const extra: (Slip | null)[] = [];
  if (nTerm !== null)
    extra.push({
      kind: 'head',
      value: nTerm,
      mistake: `Gave the relation of the ${pm}’s ${head}, not of the ${pm}.`,
      why: `${cap(renderPhrase(name, steps, 'possessive'))} is ${name}’s ${nTerm} and is the ${pm}’s ${head}; the question asks about the ${pm}.`,
    });
  if (viaOnly) {
    const onlyWord = (steps[onlyAt] as Step).word;
    const onlyPhrase = renderPhrase(name, steps.slice(0, onlyAt + 1), 'possessive');
    const line = path[onlyAt + 1] as number;
    const who = line === ego ? name : `${name}’s ${basicRel(fam, line, ego) ?? 'parent'}`;
    extra.push(onlySlip(photoProblem(name, speaker, pictured, renderPhrase('my', raw, form), head), truth, cap(onlyPhrase), who, onlyWord));
    if (extra[extra.length - 1] === null) return null;
  }
  const nWho = n === ego ? name : `${name}’s ${nTerm ?? 'relative'}`;
  const working = [
    ...stepLines(fam, path, steps, ego, name),
    { title: 'The photograph', text: `The ${pm}’s ${head} is ${nWho}, so the ${pm} is ${name}’s ${truth}.` },
  ];
  return finish(
    rng,
    fam,
    ego,
    x,
    name,
    photoText(name, speaker, pictured, phrase, head),
    working,
    `“${cap(phrase)}” is ${nWho}. The ${pm}’s ${head} is ${nWho}, which makes the ${pm} ${name}’s ${truth}.`,
    extra,
    viaOnly ? ['only', 'head', 'reverse', 'sex'] : ['head', 'reverse', 'sex', 'side', 'generation'],
  ).body;
}

export const photoEquationTemplate: Template<McqQuestion> = {
  ...mcqMeta('photo-relative-of-pictured', 'c3', 'medium'),
  generate: withRetries((rng) => equationBody(rng, false), 40),
  verify: verifyPhoto,
};

export const photoEquationOnlyTemplate: Template<McqQuestion> = {
  ...mcqMeta('photo-relative-only-child', 'c3', 'complex'),
  generate: withRetries((rng) => equationBody(rng, true), 40),
  verify: verifyPhoto,
};

// ---------------------------------------------------------------- c1: "What is your father’s sister’s son to you?"

const YOU = 'You';

function youProblem(phrase: string): { p: Problem; node: string } {
  const { facts, node, open, nodes } = phraseFacts({ your: YOU }, phrase);
  return { p: { facts, named: [YOU], open, nodes }, node };
}

function pathBody(rng: Rng): McqBody | null {
  const { fam, core } = buildClan(rng);
  const ego = rng.pick(core);
  const len = rng.bool(0.7) ? 2 : 3;
  const path = walk(fam, rng, len, ego);
  if (path === null) return null;
  const x = path[len] as number;
  const truth = relationOf(fam, x, ego);
  if (truth === null || ['brother', 'sister', 'son', 'daughter', 'father', 'mother', 'husband', 'wife'].includes(truth)) return null;
  const raw = stepsOf(fam, path);
  if (raw === null) return null;
  const form = rng.pick<Form>(['possessive', 'of-last']);
  const fixed = fixOnly(
    fam,
    path,
    raw,
    (ss) => {
      const { p, node } = youProblem(renderPhrase('your', ss, form));
      return { p, x: node, ego: YOU };
    },
    rng,
  );
  if (fixed === null) return null;
  if ([...fixed.set][0] !== truth) throw new Error(`Q18 your-path: phrase gives ${[...fixed.set][0] ?? ''}, model gives ${truth}`);
  const phrase = renderPhrase('your', fixed.steps, form);
  const slips = relationSlips({ fam, x, ego, answer: truth, label: (id) => (id === ego ? 'you' : 'this relative') }).filter(
    (s) => s.kind !== 'reverse',
  );
  const short = shortSlip(fam, path, fixed.steps, ego, 'you');
  if (short !== null && !slips.some((s) => s.value === short.value) && short.value !== truth)
    slips.push({
      ...short,
      why:
        fixed.steps.length === 2
          ? `“${cap(renderPhrase('your', fixed.steps.slice(0, -1), 'possessive'))}” is only the first step; the phrase goes on to that person’s ${(fixed.steps[1] as Step).word}.`
          : `${cap(renderPhrase('your', fixed.steps.slice(0, -1), 'possessive'))} is your ${short.value}; the phrase goes one step further.`,
    });
  const working = fixed.steps.map((s, i) => {
    const at = path[i + 1] as number;
    const t = relationOf(fam, at, ego);
    return { title: `Step ${i + 1}`, text: `${cap(renderPhrase('your', fixed.steps.slice(0, i + 1), 'possessive'))}${t === null ? '' : `: your ${t}`}.` };
  });
  return relationMcq(
    rng,
    {
      prompt: rich(`What is ${phrase} to you?`),
      conventions: [FAMILY],
      hints: ['Take the relation words one at a time, starting from you.', 'Name the person each step reaches before the next step.'],
      working,
      explanation: `${cap(phrase)} is your ${truth}.`,
    },
    truth,
    slips,
    ['side', 'sex', 'generation', 'inlaw', 'short'],
  );
}

function verifyPath(q: McqQuestion): boolean {
  const m = /^What is (.+) to you\?$/.exec(q.prompt.text);
  if (!m) return false;
  const { p, node } = youProblem(m[1] as string);
  return answersRelation(q, p, node, YOU);
}

export const pathWordsTemplate: Template<McqQuestion> = {
  ...mcqMeta('relation-of-a-path', 'c1', 'easy'),
  generate: withRetries(pathBody, 40),
  verify: verifyPath,
};
