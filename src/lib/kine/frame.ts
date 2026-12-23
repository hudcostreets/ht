/**
 * 2D coordinate frames. A `Frame` maps local coordinates `(u, v)` to screen `(x, y)` by rotation + translation, so
 * scene logic can be written once (e.g. "u along the direction of travel, v to the right") and placed/flipped by the
 * frame. Affine maps commute with linear interpolation, so keyframes can be mapped before or after interpolating.
 */

export type XY = { x: number, y: number }

export class Frame {
  /** Screen position of local origin. */
  readonly origin: XY
  /** Screen direction of local +u (unit vector). */
  readonly ux: XY
  /** Screen direction of local +v (unit vector). */
  readonly vx: XY

  constructor(origin: XY, ux: XY, vx: XY) {
    this.origin = origin
    this.ux = ux
    this.vx = vx
  }

  /** +u → screen right, +v → screen down. */
  static east(origin: XY): Frame {
    return new Frame(origin, { x: 1, y: 0 }, { x: 0, y: 1 })
  }

  /** +u → screen left, +v → screen up (`east` rotated 180°). */
  static west(origin: XY): Frame {
    return new Frame(origin, { x: -1, y: 0 }, { x: 0, y: -1 })
  }

  /** Inverse of `toScreen` (the axes are orthonormal). */
  toLocal({ x, y }: XY): { u: number, v: number } {
    const { origin, ux, vx } = this
    const dx = x - origin.x, dy = y - origin.y
    return { u: dx * ux.x + dy * ux.y, v: dx * vx.x + dy * vx.y }
  }

  toScreen(u: number, v: number): XY {
    const { origin, ux, vx } = this
    return {
      x: origin.x + u * ux.x + v * vx.x,
      y: origin.y + u * ux.y + v * vx.y,
    }
  }
}
