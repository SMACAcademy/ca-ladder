/** A class interval of grouped data. */
export interface ClassInterval {
  lo: number;
  hi: number;
}

/** One row of a frequency table: the class, its frequency and the cumulative frequency up to it. */
export interface FrequencyRow extends ClassInterval {
  f: number;
  cf: number;
}

/** A row of grouped data as the grouped measures read it: `cf`, when present, is ignored. */
export type GroupedRow = ClassInterval & { f: number };

/** Two class limits closer than this are the same limit (floating-point noise in boundaries like 0.95). */
const SAME = 1e-9;

/**
 * Throws a RangeError unless `classes` are exclusive classes in ascending order: each has lo < hi, and
 * each starts where the one before it ends. Inclusive classes (10–19, 20–29) leave a gap: convert them
 * with `toExclusive` first.
 */
export function checkClasses(classes: readonly ClassInterval[]): void {
  classes.forEach((c, i) => {
    if (!(c.lo < c.hi)) throw new RangeError(`Class ${i + 1} (${c.lo}–${c.hi}) needs a lower limit below its upper limit`);
    const before = classes[i - 1];
    if (before === undefined) return;
    if (c.lo < before.hi - SAME) throw new RangeError(`Class ${i + 1} (${c.lo}–${c.hi}) is out of order or overlaps the class before it`);
    if (c.lo > before.hi + SAME) {
      throw new RangeError(`Class ${i + 1} (${c.lo}–${c.hi}) does not start where the class before it ends: convert inclusive classes with toExclusive`);
    }
  });
}

/**
 * Inclusive classes (such as 10–19, 20–29) as exclusive class boundaries (9.5–19.5, 19.5–29.5): each
 * limit moves out by half the gap between one class's upper limit and the next one's lower limit.
 * The gap is read from the classes (it must be the same between every pair) or given as `gap`, which
 * a single class needs. Other fields of each class are kept. Throws a RangeError when the gap is
 * missing, not positive or not the same throughout.
 */
export function toExclusive<T extends ClassInterval>(classes: readonly T[], gap?: number): T[] {
  const gaps = classes.slice(1).map((c, i) => c.lo - (classes[i] as T).hi);
  const step = gap ?? gaps[0];
  if (step === undefined) throw new RangeError('A single inclusive class needs its gap given');
  if (!(step > 0)) throw new RangeError(`The gap between inclusive classes must be above 0, got ${step}`);
  if (gaps.some((g) => Math.abs(g - step) > SAME)) throw new RangeError('The gap between inclusive classes must be the same throughout');
  return classes.map((c) => ({ ...c, lo: c.lo - step / 2, hi: c.hi + step / 2 }));
}

/**
 * The frequency table of `values` over `classes`, which must be exclusive and ascending (see
 * `checkClasses`; convert inclusive classes with `toExclusive` first): a value counts in the class
 * with lo ≤ value < hi, and the upper limit of the last class counts in that class. Throws a
 * RangeError when there is no class, the classes are not exclusive and ascending, or a value falls in
 * none of them.
 */
export function frequencyTable(values: readonly number[], classes: readonly ClassInterval[]): FrequencyRow[] {
  if (classes.length === 0) throw new RangeError('A frequency table needs at least one class');
  checkClasses(classes);
  const counts = classes.map(() => 0);
  const last = classes.length - 1;
  for (const v of values) {
    const at = classes.findIndex((c, i) => (v >= c.lo && v < c.hi) || (i === last && v === c.hi));
    if (at < 0) throw new RangeError(`The value ${v} falls in none of the classes`);
    counts[at] = (counts[at] as number) + 1;
  }
  let cf = 0;
  return classes.map((c, i) => {
    const f = counts[i] as number;
    cf += f;
    return { lo: c.lo, hi: c.hi, f, cf };
  });
}

/**
 * The total frequency N of grouped rows; throws a RangeError when it is not positive, or when the
 * classes are not exclusive and ascending (see `checkClasses`). Every grouped measure checks through it.
 */
export function totalFrequency(rows: readonly GroupedRow[]): number {
  checkClasses(rows);
  const n = rows.reduce((sum, r) => sum + r.f, 0);
  if (!(n > 0)) throw new RangeError('Grouped data needs a positive total frequency');
  return n;
}

/**
 * The value of the variable at which the cumulative frequency reaches `target` (0 ≤ target ≤ N),
 * read linearly inside its class: L + (target − cf before the class) / f × h. With target N/2 it is
 * the median, N/4 and 3N/4 the quartiles, kN/100 a percentile. Cumulative frequencies are worked out
 * from `f`, in row order; classes with no frequency are passed over.
 */
export function interpolate(rows: readonly GroupedRow[], target: number): number {
  const n = totalFrequency(rows);
  if (!(target >= 0 && target <= n)) throw new RangeError(`The cumulative frequency ${target} is outside 0 to ${n}`);
  let before = 0;
  for (const r of rows) {
    if (r.f > 0 && before + r.f >= target) return r.lo + ((target - before) / r.f) * (r.hi - r.lo);
    before += r.f;
  }
  // Unreachable: the total frequency is positive and target is at most N.
  throw new RangeError(`No class reaches the cumulative frequency ${target}`);
}
