/**
 * The scheme's parameters, in physical units (minutes, miles, mph). Layout (pixels) lives in `layout.ts`.
 *
 * Times within a tunnel's cycle are "tunnel-relative": 0 is when its bike pen opens, which is `offsets[dir]` on the
 * clock.
 */

export type Dir = 'eb' | 'wb'

/**
 * How the pen holds bikes and lets them out:
 * - `slots`: each takes the next free spot (row by row from the gate) and waits there until it's released.
 * - `snake`: they line up along a serpentine through the pen (rows alternating direction, as in an airport queue), head
 *   at the gate, and step up a place each time someone ahead leaves.
 */
export type PenQueue = 'slots' | 'snake'
export const PEN_QUEUES: PenQueue[] = ['slots', 'snake']

export type Config = {
  /** The scene repeats every `period` minutes. */
  period: number
  lengthMi: number
  /** Clock minute at which each direction's bike pen opens. */
  offsets: Record<Dir, number>
  /** Pen is open (bikes enter) for `[0, penOpenMins)`. */
  penOpenMins: number
  /** Sweep van enters the tunnel at this (tunnel-relative) minute. */
  sweepStart: number
  /** Pace car enters at this minute; R-lane cars follow it back in. */
  paceStart: number
  mph: {
    car: number
    bikeDown: number
    bikeUp: number
    /** Bikes on the level (approaching, leaving the pen, exiting). */
    bikeFlat: number
    sweep: number
    pace: number
  }
  carsPerMin: number
  bikesPerMin: number
  bikesReleasedPerMin: number
  penQueue: PenQueue
  /**
   * Riders side by side in the lane; that many leave the pen together (at the same overall rate). Bikes are drawn at
   * `1 / abreast` of a car's size, so with two abreast, a car's footprint holds 2×2 bikes.
   */
  abreast: 1 | 2
}

export const DEFAULT_CONFIG: Config = {
  period: 60,
  lengthMi: 2,
  offsets: { eb: 45, wb: 15 },
  penOpenMins: 3,
  sweepStart: 5,
  paceStart: 10,
  mph: {
    car: 24,
    bikeDown: 15,
    bikeUp: 8,
    bikeFlat: 12,
    sweep: 12,
    pace: 20,
  },
  carsPerMin: 1,
  bikesPerMin: .25,
  bikesReleasedPerMin: 5,
  penQueue: 'snake',
  abreast: 1,
}

export const DIRS: Dir[] = ['wb', 'eb']

export const dirLabel: Record<Dir, string> = { eb: 'E/b', wb: 'W/b' }

/** Wrap `x` into `[0, m)`. */
export const mod = (x: number, m: number) => ((x % m) + m) % m

/** Transit time (mins) for `mi` miles at `mph`. */
export const mins = (mi: number, mph: number) => mi / mph * 60

/** `:mm` (floored), or `:mm.m` with `decimals`. */
export function clockLabel(t: number, period = 60, decimals = 0): string {
  const m = mod(t, period)
  const s = decimals ? m.toFixed(decimals).padStart(3 + decimals, '0') : String(Math.floor(m + 1e-9) % period).padStart(2, '0')
  return `:${s}`
}

/** `:mm`, or `:mm.m` when not on a whole minute (to the nearest tenth). */
export function minLabel(t: number, period = 60): string {
  const m = mod(Math.round(t * 10) / 10, period)
  return Number.isInteger(m) ? clockLabel(m, period) : clockLabel(m, period, 1)
}

export type Phase = {
  label: string
  /** Tunnel-relative start/end (mins). */
  start: number
  end: number
}

/** A tunnel's schedule, in tunnel-relative minutes. */
export function schedule({ penOpenMins, sweepStart, paceStart, period, lengthMi, mph }: Config): Phase[] {
  const paceDone = paceStart + Math.ceil(mins(lengthMi, mph.pace))
  return [
    { label: 'Bikes enter tunnel', start: 0, end: penOpenMins },
    { label: 'Buffer (before Sweep)', start: penOpenMins, end: sweepStart },
    { label: 'Sweep vehicle', start: sweepStart, end: paceStart },
    { label: 'Pace car (cars resume)', start: paceStart, end: paceDone },
    { label: 'Normal traffic (cars)', start: paceDone, end: period },
  ]
}
