function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x;
}

/** An exact rational number, always held in lowest terms with a positive denominator. */
export class Fraction {
  readonly numerator: number;
  readonly denominator: number;

  constructor(n: number, d: number) {
    if (!Number.isInteger(n) || !Number.isInteger(d)) {
      throw new RangeError(`Fraction needs integer parts, got ${n}/${d}`);
    }
    if (d === 0) throw new RangeError('Fraction denominator cannot be zero');
    const divisor = gcd(n, d) * (d < 0 ? -1 : 1);
    // `+ 0` turns a negative zero into zero.
    this.numerator = n / divisor + 0;
    this.denominator = d / divisor;
  }

  add(f: Fraction): Fraction {
    return new Fraction(
      this.numerator * f.denominator + f.numerator * this.denominator,
      this.denominator * f.denominator,
    );
  }

  sub(f: Fraction): Fraction {
    return new Fraction(
      this.numerator * f.denominator - f.numerator * this.denominator,
      this.denominator * f.denominator,
    );
  }

  mul(f: Fraction): Fraction {
    return new Fraction(this.numerator * f.numerator, this.denominator * f.denominator);
  }

  div(f: Fraction): Fraction {
    return new Fraction(this.numerator * f.denominator, this.denominator * f.numerator);
  }

  eq(f: Fraction): boolean {
    return this.numerator === f.numerator && this.denominator === f.denominator;
  }

  toNumber(): number {
    return this.numerator / this.denominator;
  }

  /** 'a/b' in lowest terms, or just 'a' when the denominator is 1. */
  toString(): string {
    return this.denominator === 1 ? `${this.numerator}` : `${this.numerator}/${this.denominator}`;
  }

  /**
   * The closest fraction to `n` whose denominator is at most `maxDen`, found with continued fractions.
   * Stops early once the value is matched to within floating-point precision.
   */
  static from(n: number, maxDen = 10000): Fraction {
    if (!Number.isFinite(n)) throw new RangeError(`Fraction.from needs a finite number, got ${n}`);
    const target = Math.abs(n);
    // Convergents h/k with seeds h(-1)/k(-1) = 1/0 and h(-2)/k(-2) = 0/1.
    let hPrev = 0;
    let kPrev = 1;
    let h = 1;
    let k = 0;
    let x = target;
    for (let i = 0; i < 64; i++) {
      const a = Math.floor(x);
      const hNext = a * h + hPrev;
      const kNext = a * k + kPrev;
      if (kNext > maxDen) break;
      [hPrev, kPrev, h, k] = [h, k, hNext, kNext];
      const rest = x - a;
      if (Math.abs(target - h / k) <= 1e-12 * Math.max(1, target) || rest < 1e-12) break;
      x = 1 / rest;
    }
    return new Fraction(n < 0 ? -h : h, k);
  }
}
