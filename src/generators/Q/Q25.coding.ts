/**
 * Q25 change of origin and scale (c7). With u = (x − A) ÷ h and v = (y − B) ÷ k, the origins A and B
 * have no effect; the coefficients change by the scales: bvu = byx × h ÷ k and buv = bxy × k ÷ h,
 * while r keeps its size (and changes sign when exactly one of h and k is negative). Each verify
 * reads the coding back from the prompt and works through the standard deviations of the coded
 * variables (σu = σx ÷ |h|, σv = σy ÷ |k|) or by recomputing the sums.
 */
import type { McqQuestion } from '@/content/types';
import { rich } from '@/content/rich';
import type { Template } from '../api';
import type { Rng } from '../rng';
import { figureMcq, roundSafe, withRetries, type McqBody } from '../shared/objective';
import {
  DECIMALS,
  DP2,
  NOTATION,
  SIGNED2,
  err,
  exactAt,
  fig,
  fixed,
  codedScene,
  mcqMeta,
  num,
  paren,
  type CodedScene,
  showsSigned,
  signSlip,
  sum,
  valueOf,
} from './Q25.shared';

/** 'u = (x − 40) ÷ 5', or with the order reversed 'u = (40 − x) ÷ 5'. */
const codeText = (c: 'u' | 'v', v: 'x' | 'y', origin: number, scale: number, reversed = false) =>
  reversed ? `${c} = (${origin} − ${v}) ÷ ${scale}` : `${c} = (${v} − ${origin}) ÷ ${scale}`;

/** The signed scale of a coding as printed: h in u = (x − A) ÷ h, with (A − x) ÷ h read as a scale of −h. */
function scaleOf(text: string, c: 'u' | 'v'): number {
  const v = c === 'u' ? 'x' : 'y';
  const plain = new RegExp(`${c} = \\(${v} − (\\d+)\\) ÷ (\\d+)`).exec(text);
  if (plain) return num(plain[2]);
  const rev = new RegExp(`${c} = \\((\\d+) − ${v}\\) ÷ (\\d+)`).exec(text);
  return rev ? -num(rev[2]) : NaN;
}

/** Origins and scales come from the scene, so that they suit the figures it describes. */
function twoScales(rng: Rng, s: CodedScene): [number, number] | null {
  const h = rng.pick(s.hx);
  const k = rng.pick(s.ky);
  return h === k ? null : [h, k];
}

// ---------------------------------------------------------------- c7: a coefficient after coding

export const codedCoefficientTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-after-coding', 'c7', 'easy', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = codedScene(rng);
    const hk = twoScales(rng, s);
    if (hk === null) return null;
    const [h, k] = hk;
    const A = rng.pick(s.ax);
    const B = rng.pick(s.ay);
    const b = s.sign * rng.pick(DECIMALS);
    // Four directions: given byx find bvu, given bvu find byx, and the same for bxy and buv.
    const dir = rng.int(0, 3);
    const yOnSide = dir < 2;
    const toCoded = dir % 2 === 0;
    const factor = yOnSide ? h / k : k / h; // coded = original × factor
    const [givenName, wantName] = yOnSide ? (toCoded ? ['byx', 'bvu'] : ['bvu', 'byx']) : toCoded ? ['bxy', 'buv'] : ['buv', 'bxy'];
    const answer = toCoded ? b * factor : b / factor;
    if (roundSafe(answer, 2) === null) return null;
    const rule = yOnSide ? 'bvu = byx × h ÷ k' : 'buv = bxy × k ÷ h';
    const wantText = { bvu: 'bvu, the regression coefficient of v on u', byx: 'byx, the regression coefficient of y on x', buv: 'buv, the regression coefficient of u on v', bxy: 'bxy, the regression coefficient of x on y' }[wantName];
    return figureMcq(rng, {
      prompt: rich(`${s.lead(rng)} The figures are coded as ${codeText('u', 'x', A, h)} and ${codeText('v', 'y', B, k)}. It is found that ${givenName} = ${fig(b)}. Find ${wantText}.`),
      conventions: [NOTATION, DP2],
      hints: ['Subtracting a constant (a change of origin) leaves a regression coefficient unchanged.', `With u = (x − A) ÷ h and v = (y − B) ÷ k: ${rule}.`],
      working: [
        { title: 'Origins', text: `Subtracting ${A} and ${B} has no effect.` },
        { title: 'Scales', text: toCoded ? `${wantName} = ${fig(b)} × ${yOnSide ? h : k} ÷ ${yOnSide ? k : h} = ${fixed(answer)}` : `${wantName} = ${fig(b)} × ${yOnSide ? k : h} ÷ ${yOnSide ? h : k} = ${fixed(answer)}` },
      ],
      explanation: `${rule}, so ${wantName} = ${fixed(answer)}; the origins ${A} and ${B} do not matter.`,
      answer,
      errors: [
        err(toCoded ? b / factor : b * factor, 'Used the ratio of the scales the wrong way up.', `${rule}: dividing ${yOnSide ? 'y by k' : 'x by h'} divides the coefficient by it.`, true),
        err(b, 'Thought a change of scale leaves the coefficient alone.', 'Only a change of origin leaves a regression coefficient unchanged; a change of scale alters it.'),
        err(toCoded ? b * h * k : b / (h * k), 'Multiplied by both scales.', `The coefficient changes by the ratio of the scales, ${yOnSide ? 'h ÷ k' : 'k ÷ h'}.`),
        err(toCoded ? b * factor * factor : b / (factor * factor), 'Squared the ratio of the scales.', 'A regression coefficient is a ratio of a covariance to a variance, so one power of the ratio remains.'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const h = scaleOf(t, 'u');
    const k = scaleOf(t, 'v');
    // Take σx = σy = 1 and the given coefficient as r: σu = 1 ÷ h, σv = 1 ÷ k.
    const names = ['byx', 'bvu', 'bxy', 'buv'] as const;
    const g = names.find((n) => Number.isFinite(valueOf(t, n)));
    if (g === undefined) return false;
    const b = valueOf(t, g);
    const coded = { bvu: (s: number) => (s * (1 / k)) / (1 / h), buv: (s: number) => (s * (1 / h)) / (1 / k) };
    if (g === 'byx') return showsSigned(q, coded.bvu(b));
    if (g === 'bxy') return showsSigned(q, coded.buv(b));
    if (g === 'bvu') return showsSigned(q, b / coded.bvu(1));
    return showsSigned(q, b / coded.buv(1));
  },
};

// ---------------------------------------------------------------- c7: r from one original and one coded coefficient

export const rAfterCodingTemplate: Template<McqQuestion> = {
  ...mcqMeta('r-from-coded-coefficient', 'c7', 'medium', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = codedScene(rng);
    const hk = twoScales(rng, s);
    if (hk === null) return null;
    const [h, k] = hk;
    const r = s.sign * rng.pick([0.4, 0.5, 0.6, 0.8, 0.9]);
    const byx = s.sign * rng.pick(DECIMALS);
    const bxy = (r * r) / byx;
    const buv = (bxy * k) / h;
    if (!exactAt(buv, 3) || Math.abs(buv) < 0.05 || Math.abs(buv) > 20) return null;
    const A = rng.pick(s.ax);
    const B = rng.pick(s.ay);
    const answer = r;
    return figureMcq(rng, {
      prompt: rich(
        `${s.lead(rng)} It is found that byx = ${fig(byx)}. With the figures coded as ${codeText('u', 'x', A, h)} and ${codeText('v', 'y', B, k)}, the regression coefficient of u on v works out as buv = ${fig(buv, 3)}. Find the correlation coefficient r between x and y.`,
      ),
      conventions: [NOTATION, DP2],
      hints: ['buv = bxy × k ÷ h, so bxy = buv × h ÷ k.', 'r = ±√(byx × bxy), with the sign of the coefficients.'],
      working: [
        { title: 'bxy', text: `${fig(buv, 3)} × ${h} ÷ ${k} = ${fig(bxy, 4)}` },
        { title: 'r', text: `${s.sign < 0 ? '−' : ''}√(${fig(byx)} × ${paren(bxy)}) = ${s.sign < 0 ? '−' : ''}√${fig(byx * bxy, 4)} = ${fixed(answer)}` },
      ],
      explanation: `Undoing the scales gives bxy = ${fig(bxy, 4)}; then r = ${fixed(answer)}, which a change of origin and scale would not alter in size.`,
      answer,
      errors: [
        err(s.sign * Math.sqrt(byx * buv), 'Multiplied byx by the coded coefficient without undoing the change of scale.', 'buv belongs to the coded variables; convert it back to bxy first.', true),
        err(s.sign * Math.sqrt((byx * buv * k) / h), 'Undid the scales the wrong way up.', 'buv = bxy × k ÷ h, so bxy = buv × h ÷ k.'),
        err(byx * bxy, 'Gave r² = byx × bxy, not its square root.', 'r is the square root of the product of the coefficients.'),
        ...signSlip(answer, 'r'),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const h = scaleOf(t, 'u');
    const k = scaleOf(t, 'v');
    const byx = valueOf(t, 'byx');
    const buv = valueOf(t, 'buv');
    // r of u and v equals r of x and y for positive scales: r² = bvu × buv, with bvu = byx × h ÷ k.
    const bvu = (byx * h) / k;
    return showsSigned(q, Math.sign(byx) * Math.sqrt(bvu * buv));
  },
};

// ---------------------------------------------------------------- c7: a coefficient from coded sums

export const codedSumsTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-from-coded-sums', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = codedScene(rng);
    const hk = twoScales(rng, s);
    if (hk === null) return null;
    const [h, k] = hk;
    const n = rng.int(5, 8);
    const us = rng.shuffle([-4, -3, -2, -1, 0, 1, 2, 3, 4]).slice(0, n);
    const slope = s.sign * rng.pick([0.5, 0.75, 1, 1.25]);
    const vs = us.map((u) => Math.round(slope * u + rng.int(-1, 1)));
    const Su = sum(us);
    const Sv = sum(vs);
    const Suu = sum(us.map((u) => u * u));
    const Svv = sum(vs.map((v) => v * v));
    const Suv = sum(us.map((u, i) => u * (vs[i] as number)));
    const top = n * Suv - Su * Sv;
    const du = n * Suu - Su * Su;
    const dv = n * Svv - Sv * Sv;
    if (top === 0 || dv === 0) return null;
    const r = top / Math.sqrt(du * dv);
    if (Math.abs(r) < 0.5) return null;
    const A = rng.pick(s.ax);
    const B = rng.pick(s.ay);
    const askYx = rng.bool();
    const coded = askYx ? top / du : top / dv;
    const factor = askYx ? k / h : h / k;
    const answer = coded * factor;
    if (roundSafe(answer, 2) === null) return null;
    const what = askYx ? 'byx' : 'bxy';
    const codedName = askYx ? 'bvu' : 'buv';
    return figureMcq(rng, {
      prompt: rich(
        `${s.lead(rng)} To ease the working, the figures were coded as ${codeText('u', 'x', A, h)} and ${codeText('v', 'y', B, k)}. For n = ${n} pairs: Σu = ${fig(Su)}, Σv = ${fig(Sv)}, Σu² = ${Suu}, Σv² = ${Svv} and Σuv = ${fig(Suv)}. Find ${what}.`,
      ),
      conventions: [NOTATION, DP2],
      hints: [`${codedName} = (nΣuv − ΣuΣv) ÷ (n${askYx ? 'Σu² − (Σu)²' : 'Σv² − (Σv)²'}).`, askYx ? 'byx = bvu × k ÷ h.' : 'bxy = buv × h ÷ k.'],
      working: [
        { title: codedName, text: `(${n} × ${paren(Suv)} − ${paren(Su)} × ${paren(Sv)}) ÷ (${n} × ${askYx ? Suu : Svv} − ${paren(askYx ? Su : Sv)}²) = ${fig(top)} ÷ ${fig(askYx ? du : dv)} = ${fig(coded, 4)}` },
        { title: what, text: `${fig(coded, 4)} × ${askYx ? k : h} ÷ ${askYx ? h : k} = ${fixed(answer)}` },
      ],
      explanation: `The coded coefficient is ${codedName} = ${fig(coded, 4)}; undoing the scales gives ${what} = ${fixed(answer)}. The origins ${A} and ${B} play no part.`,
      answer,
      errors: [
        err(coded, `Stopped at ${codedName}: did not undo the change of scale.`, `The coded coefficient must be multiplied by ${askYx ? 'k ÷ h' : 'h ÷ k'}.`, true),
        err(coded / factor, 'Undid the scales the wrong way up.', askYx ? 'byx = bvu × k ÷ h.' : 'bxy = buv × h ÷ k.'),
        err((Suv / (askYx ? Suu : Svv)) * factor, `Divided Σuv by ${askYx ? 'Σu²' : 'Σv²'} without correcting for the means.`, 'The raw sums must be corrected: nΣuv − ΣuΣv over the matching bracket.'),
        err((top / (askYx ? dv : du)) * factor, `Used the ${askYx ? 'v' : 'u'} bracket in the denominator.`, `For ${what} the denominator uses ${askYx ? 'u, the coded x' : 'v, the coded y'}.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const h = scaleOf(t, 'u');
    const k = scaleOf(t, 'v');
    const n = valueOf(t, 'n');
    const mu = valueOf(t, 'Σu') / n;
    const mv = valueOf(t, 'Σv') / n;
    // Covariance and variances of the coded figures, then scaled back to x and y.
    const cuv = valueOf(t, 'Σuv') / n - mu * mv;
    const cxy = cuv * h * k;
    if (/Find byx\./.test(t)) return showsSigned(q, cxy / ((valueOf(t, 'Σu²') / n - mu * mu) * h * h));
    return showsSigned(q, cxy / ((valueOf(t, 'Σv²') / n - mv * mv) * k * k));
  },
};

// ---------------------------------------------------------------- c7: a coding that reverses one variable

export const reversedCodingTemplate: Template<McqQuestion> = {
  ...mcqMeta('coefficient-after-reversed-coding', 'c7', 'complex', 2),
  generate: withRetries((rng): McqBody | null => {
    const s = codedScene(rng);
    const hk = twoScales(rng, s);
    if (hk === null) return null;
    const [h, k] = hk;
    const A = rng.pick(s.ax);
    const B = rng.pick(s.ay);
    const reverseU = rng.bool();
    const hs = reverseU ? -h : h;
    const ks = reverseU ? k : -k;
    const byx = s.sign * rng.pick(DECIMALS);
    const askVu = rng.bool();
    // bvu = byx × h ÷ k; buv = bxy × k ÷ h, with the signed scales.
    const bxy = s.sign * rng.pick(DECIMALS.filter((d) => d * Math.abs(byx) <= 0.9 && d * Math.abs(byx) >= 0.15));
    const given = askVu ? byx : bxy;
    const factor = askVu ? hs / ks : ks / hs;
    const answer = given * factor;
    if (roundSafe(answer, 2) === null || !Number.isFinite(bxy)) return null;
    const [gName, wName] = askVu ? ['byx', 'bvu'] : ['bxy', 'buv'];
    const rule = askVu ? 'bvu = byx × h ÷ k' : 'buv = bxy × k ÷ h';
    const written = reverseU ? `${A} − x = −(x − ${A}), so h = −${h}` : `${B} − y = −(y − ${B}), so k = −${k}`;
    return figureMcq(rng, {
      prompt: rich(
        `${s.lead(rng)} The figures are coded as ${codeText('u', 'x', A, h, reverseU)} and ${codeText('v', 'y', B, k, !reverseU)}. It is found that ${gName} = ${fig(given)}. Find ${wName}, the regression coefficient of ${askVu ? 'v on u' : 'u on v'}.`,
      ),
      conventions: [NOTATION, DP2],
      hints: ['Write each coding as (x − A) ÷ h: a reversed difference makes the scale negative.', `${rule}, with the signs of h and k.`],
      working: [
        { title: 'Signed scales', text: written },
        { title: wName, text: `${fig(given)} × ${paren(askVu ? hs : ks)} ÷ ${paren(askVu ? ks : hs)} = ${fixed(answer)}` },
      ],
      explanation: `Reversing one difference reverses the direction of that variable, so ${wName} = ${fixed(answer)} has the opposite sign to ${gName}.`,
      answer,
      errors: [
        err(given * Math.abs(factor), 'Ignored the minus sign that comes from the reversed difference.', `Writing ${reverseU ? `${A} − x` : `${B} − y`} turns the scale negative, so the coefficient changes sign.`, true),
        err(given / factor, 'Used the ratio of the scales the wrong way up.', `${rule}.`),
        err(given / Math.abs(factor), 'Ignored the minus sign and used the ratio of the scales the wrong way up.', `${rule}, with the signed scales.`),
        err(-given, 'Changed only the sign, leaving out the scales.', `The scales ${h} and ${k} also change the size of the coefficient.`),
      ],
      format: SIGNED2,
    });
  }),
  verify(q) {
    const t = q.prompt.text;
    const h = scaleOf(t, 'u');
    const k = scaleOf(t, 'v');
    // σu = σx ÷ |h| and σv = σy ÷ |k|; r changes sign with h × k. With σx = σy = 1 and r = the given coefficient:
    const vu = /Find bvu/.test(t);
    const g = vu ? valueOf(t, 'byx') : valueOf(t, 'bxy');
    const ruv = g * Math.sign(h * k);
    const su = 1 / Math.abs(h);
    const sv = 1 / Math.abs(k);
    return showsSigned(q, vu ? (ruv * sv) / su : (ruv * su) / sv);
  },
};
