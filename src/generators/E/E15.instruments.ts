/**
 * E15 instruments against an external cost (c8): a direct control (an emission standard), a
 * Pigouvian tax, tradable permits (cap and trade) and a corrective subsidy. The scene describes how
 * the instrument works without naming it; verify reads the scene's own marker words.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { TOWNS, answerText, err, mcqMeta, textMcq, withRetries, type McqBody } from './E15.shared';

type Instrument = 'standard' | 'tax' | 'permits' | 'subsidy';

const NAME: Record<Instrument, string> = {
  standard: 'A direct control: an emission standard',
  tax: 'A Pigouvian tax on pollution',
  permits: 'Tradable emission permits (cap and trade)',
  subsidy: 'A corrective subsidy',
};

const MEANS: Record<Instrument, string> = {
  standard: 'A direct control sets a legal limit on what each firm may emit and punishes any firm that goes over it; no price is involved.',
  tax: 'A Pigouvian tax charges the polluter for each unit of pollution, so the polluter pays and the price of the good rises.',
  permits: 'Tradable permits fix the total pollution allowed (the cap) and let firms buy and sell the right to pollute, so cleaner firms sell and dirtier firms buy.',
  subsidy: 'A corrective subsidy pays part of the cost of an activity with external benefits, to raise its output or use.',
};

/** The likeliest confusion for each instrument. */
const KEY: Record<Instrument, Instrument> = { standard: 'permits', tax: 'permits', permits: 'tax', subsidy: 'tax' };

function scene(rng: Rng, kind: Instrument): string {
  const town = rng.pick(TOWNS);
  switch (kind) {
    case 'standard':
      return rng.pick([
        `The pollution board tells every dyeing unit near ${town} that it may not discharge more than a fixed amount of waste a day, and any unit found above the legal limit is fined and may be shut.`,
        `Brick kilns around ${town} are ordered to fit filters and keep their smoke below a legal limit, on pain of fines and closure.`,
      ]);
    case 'tax':
      return rng.pick([
        `Each cement plant near ${town} must now pay the government a fixed sum for every tonne of dust it releases, so the more it pollutes, the more it pays.`,
        `Factories in ${town} are charged a levy on every kilolitre of untreated waste they release into the river, raising their cost of production.`,
      ]);
    case 'permits':
      return rng.pick([
        `The government issues a fixed number of certificates, each allowing one tonne of emissions, to the power plants near ${town}; plants that pollute less sell their spare certificates to plants that pollute more.`,
        `Steel mills near ${town} may emit only as much as the certificates they hold allow; the total number of certificates is fixed, and mills buy and sell them in an organised market.`,
      ]);
    case 'subsidy':
      return rng.pick([
        `Farmers near ${town} are paid part of the cost of planting trees on their land, because the trees protect the soil and the air for everyone around.`,
        `Households in ${town} get part of the cost of rooftop solar panels paid by the government, because cleaner power benefits the whole town.`,
      ]);
  }
}

const MARKERS: [Instrument, RegExp][] = [
  ['standard', /legal limit/],
  ['tax', /for every tonne of dust|a levy on every kilolitre/],
  ['permits', /certificates/],
  ['subsidy', /paid part of the cost|part of the cost of rooftop/],
];

export const instrumentTemplate: Template<McqQuestion> = {
  ...mcqMeta('pollution-instrument', 'c8', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const kind = rng.pick<Instrument>(['standard', 'tax', 'permits', 'subsidy']);
    const others = (['standard', 'tax', 'permits', 'subsidy'] as const).filter((k) => k !== kind);
    return textMcq(rng, {
      prompt: rich(`${scene(rng, kind)} Which kind of intervention is this?`),
      conventions: [],
      hints: ['Is a quantity set by law, a price charged per unit, a fixed total that firms can trade, or a payment made to encourage something?'],
      working: [{ title: 'How it works', text: MEANS[kind] }],
      explanation: `${NAME[kind]}. ${MEANS[kind]}`,
      correct: NAME[kind],
      errors: others.map((k) => err(NAME[k], `Took it for ${NAME[k].charAt(0).toLowerCase()}${NAME[k].slice(1)}.`, MEANS[k], k === KEY[kind] ? true : undefined)),
    });
  }),
  verify(q) {
    const hit = MARKERS.filter(([, m]) => m.test(q.prompt.text)).map(([k]) => k);
    return hit.length === 1 && answerText(q) === NAME[hit[0] as Instrument];
  },
};
