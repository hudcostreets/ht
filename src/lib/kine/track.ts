/**
 * `Track<S>`: a state that varies over time, defined by keyframes, over a half-open span `[start, end)`.
 *
 * Between keyframes, numeric fields are linearly interpolated and other fields hold the earlier keyframe's value.
 * Outside its span a track has no value (the thing it describes doesn't exist then), which keeps "invisible, parked
 * somewhere" states out of the model.
 */

export type Key<S> = { t: number, s: S }

export type Lerp<S> = (a: S, b: S, f: number) => S

/** Interpolate numeric fields; hold the rest from `a`. */
export function lerpFields<S extends object>(a: S, b: S, f: number): S {
  const out = { ...a } as Record<string, unknown>
  for (const k in a) {
    const va = a[k], vb = b[k]
    if (typeof va === 'number' && typeof vb === 'number') out[k] = va + (vb - va) * f
  }
  return out as S
}

export type Instance<S> = { k: number, s: S }

export class Track<S extends object> {
  readonly keys: Key<S>[]
  readonly lerp: Lerp<S>

  constructor(keys: Key<S>[], lerp: Lerp<S> = lerpFields) {
    if (!keys.length) throw new Error('Track needs at least one key')
    for (let i = 1; i < keys.length; i++) {
      if (keys[i].t < keys[i - 1].t) throw new Error(`Track keys must be sorted: ${keys[i - 1].t} > ${keys[i].t}`)
    }
    this.keys = keys
    this.lerp = lerp
  }

  get start(): number { return this.keys[0].t }
  get end(): number { return this.keys[this.keys.length - 1].t }

  /** State at `t`, or `undefined` outside `[start, end)`. */
  at(t: number): S | undefined {
    const { keys } = this
    if (t < this.start || t >= this.end) return undefined
    let lo = 0, hi = keys.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (keys[mid].t <= t) lo = mid
      else hi = mid
    }
    const a = keys[lo], b = keys[hi]
    if (b.t === a.t) return b.s
    return this.lerp(a.s, b.s, (t - a.t) / (b.t - a.t))
  }

  /**
   * For a scene that repeats every `period`: every copy of this track visible at (wrapped) time `t`, i.e. each `k`
   * with `t + k·period ∈ [start, end)`. A lifecycle longer than `period` yields several simultaneous instances.
   */
  instancesAt(t: number, period: number): Instance<S>[] {
    const out: Instance<S>[] = []
    const k0 = Math.ceil((this.start - t) / period - 1e-12) + 0  // no -0
    for (let k = k0; t + k * period < this.end; k++) {
      const s = this.at(t + k * period)
      if (s) out.push({ k, s })
    }
    return out
  }

  shift(dt: number): Track<S> {
    return new Track(this.keys.map(({ t, s }) => ({ t: t + dt, s })), this.lerp)
  }

  map<T extends object>(fn: (s: S, t: number) => T, lerp?: Lerp<T>): Track<T> {
    return new Track(this.keys.map(({ t, s }) => ({ t, s: fn(s, t) })), lerp as Lerp<T> | undefined)
  }
}
