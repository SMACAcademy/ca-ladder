/**
 * E14 equilibrium with unemployment or inflation (c4): the deflationary (recessionary) and the
 * inflationary gap, measured as the shortfall or excess of aggregate demand at the full-employment
 * level of output. The question states that basis, because the same words are also used for the
 * gap in output. Verify reads the printed figures and rebuilds the gap from them.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import { ANALYSTS, ECONOMIES, answerText, crore, err, mcqMeta, textMcq, withRetries, type McqBody } from './E14.shared';

const GAP_BASIS =
  'The gap is measured in aggregate demand: the difference between planned spending (C + I) at the full-employment level of output and that output itself.';
const deflationary = (d: number) => `A deflationary gap of ${crore(d)}`;
const inflationary = (d: number) => `An inflationary gap of ${crore(d)}`;
const NO_GAP = 'No gap: the economy is in equilibrium, so it must be at full employment';

/** Figure after a label in the prompt, in ₹ crore. */
function amountIn(text: string, label: string): number {
  const m = new RegExp(`${label} ₹ ([\\d,]+) crore`).exec(text);
  return m ? Number((m[1] ?? '').replace(/,/g, '')) : NaN;
}

export const gapTemplate: Template<McqQuestion> = {
  ...mcqMeta('deflationary-or-inflationary-gap', 'c4', 'medium'),
  generate: withRetries((rng): McqBody | null => {
    const yf = rng.step(2000, 9000, 100);
    const c = Math.round((yf * rng.int(70, 84)) / 100 / 10) * 10;
    const inv = Math.round((yf * rng.int(8, 26)) / 100 / 10) * 10;
    const ad = c + inv;
    const d = Math.abs(yf - ad);
    if (d < 20 || d > yf * 0.15) return null;
    const short = ad < yf;
    const noI = yf - c;
    if (noI === d || noI <= 0) return null;
    const correct = short ? deflationary(d) : inflationary(d);
    const who = rng.pick(ANALYSTS);
    const land = rng.pick(ECONOMIES);
    return textMcq(rng, {
      prompt: rich(
        `${who} studies the imaginary economy of ${land}. Its full-employment output is ${crore(yf)}. At that output, planned consumption is ${crore(c)} and planned investment is ${crore(inv)}. What gap is there, and how large is it?`,
      ),
      conventions: ['The economy has two sectors only: households and firms.', GAP_BASIS],
      hints: ['Add consumption and investment to get aggregate demand at full-employment output.', 'Demand below that output is deficient; demand above it is excess.'],
      working: [
        { title: 'Aggregate demand at full employment', text: `${crore(c)} + ${crore(inv)} = ${crore(ad)}` },
        { title: 'Compare with output', text: `${crore(ad)} against ${crore(yf)}: demand is ${short ? 'short' : 'in excess'} by ${crore(d)}` },
      ],
      explanation: short
        ? `Demand falls short of full-employment output by ${crore(d)}: a deflationary (recessionary) gap. Unsold stocks pile up and output and employment fall to an equilibrium below full employment.`
        : `Demand exceeds full-employment output by ${crore(d)}: an inflationary gap. Real output cannot rise further, so prices rise until nominal output matches demand.`,
      correct,
      errors: [
        err(short ? inflationary(d) : deflationary(d), 'Named the gap the wrong way round.', 'Demand below full-employment output is a deflationary gap; demand above it is an inflationary gap.', true),
        err(NO_GAP, 'Thought every equilibrium is at full employment.', 'Keynesian equilibrium can settle below or above full employment; that is why the gaps arise.'),
        err(deflationary(noI), 'Left investment out of aggregate demand.', 'Aggregate demand in two sectors is consumption plus investment.'),
      ],
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const yf = amountIn(t, 'full-employment output is');
    const ad = amountIn(t, 'planned consumption is') + amountIn(t, 'planned investment is');
    if (!Number.isFinite(yf) || !Number.isFinite(ad) || ad === yf) return false;
    return answerText(q) === (ad < yf ? deflationary(yf - ad) : inflationary(ad - yf));
  },
};
