/**
 * Q14 reader: turns an expression as the app prints it ('3x⁴/4', '(1/10) log ((x − 5)/(x + 5))',
 * 'e^(2x)/3', 'x√x', '|x − 2|') into a function, so `verify` can work a question again from its
 * printed text: differentiate an option numerically and compare it with the printed integrand, or
 * add up a definite integral by Simpson's rule. This route shares nothing with the generators'
 * exact arithmetic. In calculus `log` is to base e, so it reads as Math.log here.
 */

export type Fn = (x: number) => number;

const SUP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-', 'ˣ': 'x',
};

class Reader {
  private i = 0;
  private readonly s: string;

  constructor(text: string) {
    this.s = text.replace(/\s+/g, '').replace(/−/g, '-').replace(/,/g, '');
  }

  private peek(): string {
    return this.s[this.i] ?? '';
  }

  private take(c: string): boolean {
    if (this.peek() !== c) return false;
    this.i++;
    return true;
  }

  whole(): Fn {
    const f = this.expr();
    if (this.i !== this.s.length) throw new SyntaxError(`cannot read "${this.s}" at ${this.i}`);
    return f;
  }

  private expr(): Fn {
    let sign = 1;
    if (this.take('-')) sign = -1;
    const first = this.term();
    let f: Fn = sign === 1 ? first : (x) => -first(x);
    for (;;) {
      const left = f;
      if (this.take('+')) {
        const r = this.term();
        f = (x) => left(x) + r(x);
      } else if (this.take('-')) {
        const r = this.term();
        f = (x) => left(x) - r(x);
      } else return f;
    }
  }

  private term(): Fn {
    let f = this.factor();
    for (;;) {
      const left = f;
      const c = this.peek();
      if (this.take('/')) {
        const r = this.factor();
        f = (x) => left(x) / r(x);
      } else if (this.take('×')) {
        const r = this.factor();
        f = (x) => left(x) * r(x);
      } else if (/[0-9xel(√]/.test(c) && c !== '') {
        const r = this.factor();
        f = (x) => left(x) * r(x);
      } else return f;
    }
  }

  private factor(): Fn {
    const base = this.primary();
    let raw = '';
    while (SUP[this.peek()] !== undefined) {
      raw += SUP[this.peek()];
      this.i++;
    }
    if (raw !== '') {
      const index = new Reader(raw).whole();
      return (x) => base(x) ** index(x);
    }
    if (this.take('^')) {
      if (!this.take('(')) throw new SyntaxError(`index needs a bracket in "${this.s}"`);
      const index = this.expr();
      if (!this.take(')')) throw new SyntaxError(`unclosed index in "${this.s}"`);
      return (x) => base(x) ** index(x);
    }
    return base;
  }

  private primary(): Fn {
    const c = this.peek();
    if (this.take('(')) {
      const f = this.expr();
      if (!this.take(')')) throw new SyntaxError(`unclosed bracket in "${this.s}"`);
      return f;
    }
    if (this.take('|')) {
      const f = this.expr();
      if (!this.take('|')) throw new SyntaxError(`unclosed bar in "${this.s}"`);
      return (x) => Math.abs(f(x));
    }
    if (this.take('x')) return (x) => x;
    if (this.take('√')) {
      const f = this.factor();
      return (x) => Math.sqrt(f(x));
    }
    if (this.s.startsWith('log', this.i)) {
      this.i += 3;
      const f = this.factor();
      return (x) => Math.log(f(x));
    }
    if (this.take('e')) return () => Math.E;
    const m = /^\d+(\.\d+)?/.exec(this.s.slice(this.i));
    if (m) {
      this.i += m[0].length;
      const v = Number(m[0]);
      return () => v;
    }
    throw new SyntaxError(`unexpected "${c}" in "${this.s}"`);
  }
}

/** A printed expression as a function of x; a trailing ' + c' and a leading 'C(x) = ' are ignored. */
export function readExpression(text: string): Fn {
  const body = text.replace(/ \+ c$/, '').replace(/^[^=]*= /, '');
  return new Reader(body).whole();
}

/** Central difference with one step of extrapolation. */
export function slope(f: Fn, x: number): number {
  const h = 1e-4 * Math.max(1, Math.abs(x));
  const d = (s: number) => (f(x + s) - f(x - s)) / (2 * s);
  return (4 * d(h / 2) - d(h)) / 3;
}

const POINTS = [0.37, 0.83, 1.27, 1.73, 2.31, 3.14, 4.71, 5.93, 7.31, 8.62, 11.2, 13.4];

/**
 * True when `F` differentiates to `f` at every sample point where both are defined, with at least
 * three such points. A point where the slope or `f` is not a finite number does not count.
 */
export function isAntiderivative(F: Fn, f: Fn, points: readonly number[] = POINTS): boolean {
  let used = 0;
  for (const x of points) {
    const a = slope(F, x);
    const b = f(x);
    if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
    used++;
    if (Math.abs(a - b) > 1e-5 * Math.max(1, Math.abs(b))) return false;
  }
  return used >= 3;
}

/** Simpson's rule over [a, b], with a fixed even number of strips. */
export function simpson(f: Fn, a: number, b: number, strips = 20000): number {
  const h = (b - a) / strips;
  let s = f(a) + f(b);
  for (let i = 1; i < strips; i++) s += f(a + i * h) * (i % 2 === 0 ? 2 : 4);
  return (s * h) / 3;
}
