/**
 * Shared pieces for the E23 templates (Indian economy): the `own` wrapper that gives a recognition
 * builder of E01 its E23 id, and the current figures of the topic. Every current figure is read here
 * through `fact()` on one pinned date, printed with the date of its source, so a newer figure is one
 * entry in the facts module and one change of `FIGURES_ON`. Historic dates and figures of past policy
 * stay literal in the banks.
 */
import { factEntry } from '@/content/facts';
import type { Question } from '@/content/types';
import type { Template } from '../api';

export const TOPIC = 'E23';

/** The shared builder writes “Which of these describes the term of the 1991 reforms “X”?”; the plain form reads better. */
export function plainAsk(text: string): string {
  return text.replace(/^Which of these describes the .+? “(.+)”\?$/, 'Which of these describes “$1”?');
}

/** A template made by a recognition builder of E01, under its E23 id, with the plain form of the ask. */
export function own<Q extends Question>(t: Template<Q>): Template<Q> {
  return {
    ...t,
    id: t.id.replace(/^E01\./, `${TOPIC}.`),
    topicId: TOPIC,
    generate(rng, ctx) {
      const q = t.generate(rng, ctx);
      if (q === null) return null;
      return { ...q, prompt: { ...q.prompt, text: plainAsk(q.prompt.text) } };
    },
  };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** '2026-01-29' becomes '29 January 2026'. */
export function longDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** The date on which the current figures of the topic are read. */
export const FIGURES_ON = '2026-10-30';

const services = factEntry('indiaServicesGvaSharePct', FIGURES_ON);
const farmWorkers = factEntry('indiaAgricultureWorkforcePct', FIGURES_ON);
const innovation = factEntry('indiaInnovationRank', FIGURES_ON);
const doingBusiness = factEntry('indiaDoingBusinessRank', FIGURES_ON);
const msp = factEntry('mspCostMultiple', FIGURES_ON);

/** The current figures, with the date of each source written out. */
export const FIGURES = {
  servicesShare: services.value,
  servicesBasis: 'the Provisional Estimates for 2025-26, at current prices on the base year 2022-23',
  servicesAsOf: longDate(services.from),
  farmWorkers: farmWorkers.value,
  farmWorkersAsOf: longDate(farmWorkers.from),
  innovationRank: innovation.value,
  innovationAsOf: longDate(innovation.from),
  innovationYear: innovation.from.slice(0, 4),
  innovationRankFirst: factEntry('indiaInnovationRank', '2015-12-31').value,
  doingBusinessRank: doingBusiness.value,
  doingBusinessAsOf: longDate(doingBusiness.from),
  doingBusinessRankBefore: factEntry('indiaDoingBusinessRank', '2019-01-01').value,
  mspMultiple: msp.value,
  mspAsOf: longDate(msp.from),
};
