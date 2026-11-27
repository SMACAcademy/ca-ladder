import type { MarkResult, Response } from '@/content/types';
import { roundTo } from '@/engine/math/money';

/** What one answer did to the net score of a negative-marking run: +1 right, −¼ wrong, 0 for a skip or timeout. */
export function markChange(response: Response, result: MarkResult): { text: string; spoken: string } {
  if (response.kind === 'skip' || response.kind === 'timeout') return { text: '0', spoken: 'no mark lost' };
  return result.correct ? { text: '+1', spoken: 'plus one mark' } : { text: '−¼', spoken: 'minus a quarter mark' };
}

/** The mark change drawn for sighted learners and spoken in words for screen readers. */
export function MarkChange({ response, result }: { response: Response; result: MarkResult }) {
  const { text, spoken } = markChange(response, result);
  return (
    <>
      <span aria-hidden="true">{text}</span>
      <span className="sr-only">{spoken}</span>
    </>
  );
}

/** A net score with its sign: "+3.75", "−1.25", or "0". */
export function netText(net: number): string {
  const n = roundTo(net, 2);
  return n === 0 ? '0' : `${n > 0 ? '+' : '−'}${Math.abs(n)}`;
}
