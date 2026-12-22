/**
 * `Path<V>`: a polyline through vertices carrying arbitrary attributes (opacity, phase, heading, …), parameterized by
 * arc length. Combined with a `Motion` (arc length as a PL function of time) it compiles to an exact `Track`.
 */
import { lerpFields, type Lerp, Track } from './track'
import type { PL } from './pl'
import type { XY } from './frame'

const { hypot } = Math

export type Vertex = XY & { name?: string }

export class Path<V extends Vertex> {
  readonly verts: V[]
  /** Cumulative arc length at each vertex. */
  readonly cum: number[]
  readonly lerp: Lerp<V>

  constructor(verts: V[], lerp: Lerp<V> = lerpFields) {
    if (!verts.length) throw new Error('Path needs at least one vertex')
    this.verts = verts
    this.lerp = lerp
    const cum = [0]
    for (let i = 1; i < verts.length; i++) {
      const a = verts[i - 1], b = verts[i]
      cum.push(cum[i - 1] + hypot(b.x - a.x, b.y - a.y))
    }
    this.cum = cum
  }

  get length(): number { return this.cum[this.cum.length - 1] }

  /** Arc length at the (first) vertex named `name`. */
  s(name: string): number {
    const i = this.verts.findIndex(v => v.name === name)
    if (i < 0) throw new Error(`No vertex named ${name}`)
    return this.cum[i]
  }

  at(s: number): V {
    const { verts, cum } = this
    if (s <= 0) return verts[0]
    if (s >= this.length) return verts[verts.length - 1]
    let lo = 0, hi = cum.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (cum[mid] <= s) lo = mid
      else hi = mid
    }
    // At (or within rounding of) a vertex, return it: its held attributes apply from there on.
    const tol = 1e-9 * Math.max(1, this.length)
    if (Math.abs(cum[hi] - s) < tol) return verts[hi]
    if (Math.abs(cum[lo] - s) < tol) return verts[lo]
    const len = cum[hi] - cum[lo]
    return len ? this.lerp(verts[lo], verts[hi], (s - cum[lo]) / len) : verts[hi]
  }

  /**
   * Keyframes for an object moving along this path with arc length `motion(t)` (non-decreasing), over `[t0, t1]`.
   * Keys fall on the motion's knots and on the times it passes each vertex, so linear interpolation between keys is
   * exact.
   */
  compile<S extends object = V>(motion: PL, t0: number, t1: number, map?: (v: V, t: number) => S): Track<S> {
    const ts = new Set(motion.breaks(t0, t1))
    for (const s of this.cum) {
      const t = motion.reach(s)
      if (t !== undefined && t > t0 && t < t1) ts.add(t)
    }
    const sorted = [...ts].sort((a, b) => a - b)
    const fn = map ?? ((v: V) => v as unknown as S)
    return new Track(sorted.map(t => ({ t, s: fn(this.at(motion.at(t)), t) })))
  }
}
