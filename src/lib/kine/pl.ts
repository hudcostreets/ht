/**
 * Piecewise-linear (PL) functions of one variable (usually time → position).
 *
 * A `PL` is a sorted list of knots `(t, v)`, linearly interpolated between knots and extended past its ends with
 * constant slopes (`before`, `after`; default 0 = flat). These are exact building blocks for "who is where when"
 * schedules: holds, constant-speed moves, min/max envelopes, car-following.
 */

const { max, min } = Math

const EPS = 1e-9

export type Knot = { t: number, v: number }

export class PL {
  readonly knots: Knot[]
  readonly before: number
  readonly after: number

  constructor(knots: Knot[], { before = 0, after = 0 }: { before?: number, after?: number } = {}) {
    if (!knots.length) throw new Error('PL needs at least one knot')
    for (let i = 1; i < knots.length; i++) {
      if (knots[i].t < knots[i - 1].t) {
        throw new Error(`PL knots must be sorted by t: ${knots[i - 1].t} > ${knots[i].t}`)
      }
    }
    this.knots = dedupe(knots)
    this.before = before
    this.after = after
  }

  static const(v: number): PL {
    return new PL([{ t: 0, v }])
  }

  /** The line through `(t0, v0)` with slope `slope`, defined everywhere. */
  static line(t0: number, v0: number, slope: number): PL {
    return new PL([{ t: t0, v: v0 }], { before: slope, after: slope })
  }

  get start(): number { return this.knots[0].t }
  get end(): number { return this.knots[this.knots.length - 1].t }

  at(t: number): number {
    const { knots } = this
    const first = knots[0]
    if (t <= first.t) return first.v + (t - first.t) * this.before
    const last = knots[knots.length - 1]
    if (t >= last.t) return last.v + (t - last.t) * this.after
    // Binary search for the segment containing `t`.
    let lo = 0, hi = knots.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (knots[mid].t <= t) lo = mid
      else hi = mid
    }
    const a = knots[lo], b = knots[hi]
    if (b.t === a.t) return b.v
    return a.v + (b.v - a.v) * (t - a.t) / (b.t - a.t)
  }

  /** Slope just after `t`. */
  slopeAt(t: number): number {
    const { knots } = this
    if (t < knots[0].t) return this.before
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[i], b = knots[i + 1]
      if (t >= a.t && t < b.t) return (b.v - a.v) / (b.t - a.t)
    }
    return this.after
  }

  /** Slope just before `t`. */
  slopeBefore(t: number): number {
    const { knots } = this
    if (t <= knots[0].t) return this.before
    for (let i = knots.length - 1; i > 0; i--) {
      const a = knots[i - 1], b = knots[i]
      if (t > a.t && t <= b.t) return (b.v - a.v) / (b.t - a.t)
    }
    return this.after
  }

  /** Knot times within `[t0, t1]`, plus the endpoints. */
  breaks(t0: number, t1: number): number[] {
    const ts = [t0]
    for (const { t } of this.knots) if (t > t0 && t < t1) ts.push(t)
    ts.push(t1)
    return ts
  }

  /** Restrict knots to `[t0, t1]` (values at the ends are interpolated/extrapolated). Slopes outside are kept. */
  clip(t0: number, t1: number): PL {
    return new PL(collinear(this.breaks(t0, t1).map(t => ({ t, v: this.at(t) }))), this)
  }

  shift(dt: number, dv = 0): PL {
    return new PL(this.knots.map(({ t, v }) => ({ t: t + dt, v: v + dv })), this)
  }

  /** `this + (a + b·t)` */
  addLine(a: number, b: number): PL {
    return new PL(
      this.knots.map(({ t, v }) => ({ t, v: v + a + b * t })),
      { before: this.before + b, after: this.after + b },
    )
  }

  /**
   * First `t` at which this (non-decreasing) function reaches `y`: `-Infinity` if it's already there arbitrarily
   * early, `undefined` if it never gets there.
   */
  reach(y: number): number | undefined {
    const { knots, before, after } = this
    const first = knots[0]
    if (first.v >= y - EPS) {
      return before > 0 ? first.t - (first.v - y) / before : -Infinity
    }
    for (let i = 0; i < knots.length - 1; i++) {
      const a = knots[i], b = knots[i + 1]
      if (b.v >= y - EPS) {
        return b.v === a.v ? b.t : a.t + (y - a.v) * (b.t - a.t) / (b.v - a.v)
      }
    }
    const last = knots[knots.length - 1]
    return after > 0 ? last.t + (y - last.v) / after : undefined
  }

  /** Exact integral over `[t0, t1]`. */
  integral(t0: number, t1: number): number {
    const ts = this.breaks(t0, t1)
    let sum = 0
    for (let i = 1; i < ts.length; i++) sum += (ts[i] - ts[i - 1]) * (this.at(ts[i]) + this.at(ts[i - 1])) / 2
    return sum
  }

  /** The inverse of a strictly increasing PL (with positive end slopes): its graph, mirrored across `v = t`. */
  inverse(): PL {
    const { knots, before, after } = this
    for (let i = 1; i < knots.length; i++) {
      if (!(knots[i].v > knots[i - 1].v)) throw new Error(`inverse: not strictly increasing at t=${knots[i].t}`)
    }
    if (!(before > 0 && after > 0)) throw new Error(`inverse: end slopes must be positive (${before}, ${after})`)
    return new PL(knots.map(({ t, v }) => ({ t: v, v: t })), { before: 1 / before, after: 1 / after })
  }

  /** `this(inner(t))`, exactly on `[t0, t1]`, for a non-decreasing `inner`. */
  of(inner: PL, t0: number, t1: number): PL {
    const ts = new Set(inner.breaks(t0, t1))
    // Kinks where `inner` crosses one of this function's knots.
    for (const { t: u } of this.knots) {
      const t = inner.reach(u)
      if (t !== undefined && t > t0 && t < t1) ts.add(t)
    }
    const knots = [...ts].sort((a, b) => a - b).map(t => ({ t, v: this.at(inner.at(t)) }))
    return new PL(collinear(knots), {
      before: this.slopeBefore(inner.at(t0)) * inner.slopeBefore(t0),
      after: this.slopeAt(inner.at(t1)) * inner.slopeAt(t1),
    })
  }

  /** Clamp values to `[lo, hi]`, exactly on `[t0, t1]`. */
  clamp(lo: number, hi: number, t0: number, t1: number): PL {
    return PL.min([PL.max([this, PL.const(lo)], t0, t1), PL.const(hi)], t0, t1)
  }

  /** Pointwise minimum of PLs, evaluated exactly on `[t0, t1]`. */
  static min(fs: PL[], t0: number, t1: number): PL {
    return envelope(fs, t0, t1, min)
  }

  static max(fs: PL[], t0: number, t1: number): PL {
    return envelope(fs, t0, t1, max)
  }

  /** `g(t) = min_{t0 ≤ τ ≤ t} f(τ)`, on `[t0, t1]`. */
  runningMin(t0: number, t1: number): PL {
    const ts = this.breaks(t0, t1)
    let m = this.at(t0)
    const out: Knot[] = [{ t: t0, v: m }]
    for (let i = 1; i < ts.length; i++) {
      const ta = ts[i - 1], tb = ts[i]
      const a = this.at(ta), b = this.at(tb)
      if (b < m) {
        if (a > m) {
          const tx = ta + (m - a) * (tb - ta) / (b - a)
          out.push({ t: tx, v: m })
        }
        m = b
      }
      out.push({ t: tb, v: m })
    }
    return new PL(collinear(out), { before: this.before, after: min(0, this.after) })
  }
}

function envelope(fs: PL[], t0: number, t1: number, pick: (...xs: number[]) => number): PL {
  const set = new Set<number>([t0, t1])
  for (const f of fs) for (const t of f.breaks(t0, t1)) set.add(t)
  const ts = [...set].sort((a, b) => a - b)
  const knots: Knot[] = []
  for (let i = 0; i < ts.length; i++) {
    const t = ts[i]
    if (i > 0) {
      // Add crossings between every pair within (ts[i-1], t)
      const tp = ts[i - 1]
      const xs: number[] = []
      for (let a = 0; a < fs.length; a++) {
        for (let b = a + 1; b < fs.length; b++) {
          const da0 = fs[a].at(tp) - fs[b].at(tp)
          const da1 = fs[a].at(t) - fs[b].at(t)
          if ((da0 < 0 && da1 > 0) || (da0 > 0 && da1 < 0)) {
            xs.push(tp + da0 * (t - tp) / (da0 - da1))
          }
        }
      }
      xs.sort((a, b) => a - b)
      for (const x of xs) knots.push({ t: x, v: pick(...fs.map(f => f.at(x))) })
    }
    knots.push({ t, v: pick(...fs.map(f => f.at(t))) })
  }
  return new PL(collinear(knots), {
    before: pick(...fs.map(f => -f.before)) * -1,
    after: pick(...fs.map(f => f.after)),
  })
}

/** Drop interior knots that lie on the line through their neighbors. */
function collinear(knots: Knot[]): Knot[] {
  const out: Knot[] = []
  for (const k of dedupe(knots)) {
    while (out.length >= 2) {
      const a = out[out.length - 2], b = out[out.length - 1]
      const cross = (b.t - a.t) * (k.v - a.v) - (b.v - a.v) * (k.t - a.t)
      if (Math.abs(cross) > EPS * Math.max(1, Math.abs(k.t - a.t) * Math.abs(k.v - a.v))) break
      out.pop()
    }
    out.push(k)
  }
  return out
}

function dedupe(knots: Knot[]): Knot[] {
  const out: Knot[] = []
  for (const k of knots) {
    const prev = out[out.length - 1]
    if (prev && Math.abs(prev.t - k.t) < EPS && Math.abs(prev.v - k.v) < EPS) continue
    out.push(k)
  }
  return out
}

/**
 * Fluent builder for non-decreasing PL "motions" `s(t)`: holds, constant-speed moves, timed moves.
 */
export class Motion {
  private knots: Knot[]

  constructor(t0: number, s0 = 0) {
    this.knots = [{ t: t0, v: s0 }]
  }

  get t(): number { return this.knots[this.knots.length - 1].t }
  get s(): number { return this.knots[this.knots.length - 1].v }

  /** Stay put until time `t` (no-op if already past it). */
  hold(t: number): this {
    if (t > this.t) this.knots.push({ t, v: this.s })
    return this
  }

  /** Move to arc-length `s` at constant `speed` (units per time). */
  go(s: number, speed: number): this {
    if (speed <= 0) throw new Error(`speed must be positive: ${speed}`)
    if (s < this.s - EPS) throw new Error(`Motion is non-decreasing: ${this.s} → ${s}`)
    if (s > this.s) this.knots.push({ t: this.t + (s - this.s) / speed, v: s })
    return this
  }

  /** Move to `s`, arriving at time `t` (constant speed). */
  arrive(s: number, t: number): this {
    if (t < this.t - EPS) throw new Error(`Can't arrive in the past: ${t} < ${this.t}`)
    this.knots.push({ t: Math.max(t, this.t), v: s })
    return this
  }

  /** Move to `s`, arriving at `t` if possible, but no faster than `speed` (later arrival if needed). */
  arriveBy(s: number, t: number, speed: number): this {
    const dur = (s - this.s) / speed
    return this.hold(t - dur).go(s, speed)
  }

  /** Append raw knots (must not go backwards). */
  then(knots: Knot[]): this {
    for (const k of knots) {
      if (k.t < this.t - EPS) throw new Error(`Motion knots must be sorted: ${this.t} > ${k.t}`)
      this.knots.push(k)
    }
    return this
  }

  done(opts?: { before?: number, after?: number }): PL {
    return new PL(this.knots, opts)
  }
}
